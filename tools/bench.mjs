#!/usr/bin/env node
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { catalog } from '../src/catalog.js'
import { greedy, offers, solve, validate } from '../src/engine.js'

const help = `OopsBill · local benchmark
  node tools/bench.mjs [--format text|json]
  node tools/bench.mjs export [--format json|ndjson] > tasks.json
  node tools/bench.mjs score answers.json [--format text|json]
  node tools/bench.mjs score - < answers.ndjson
Options for all commands
  --story ${catalog.map((s) => s.id).join('|')}   (default all)
  --seed classic | --seeds classic,test,2026-03-17
  --lang zh|en   (default zh)
Use the same story, seeds and language for export and score. See docs/BENCHMARK.md.`

function check(condition, message) {
  if (!condition) throw new Error(message)
}

function options() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      help: { type: 'boolean', short: 'h' },
      ...Object.fromEntries(
        ['story', 'seed', 'seeds', 'lang', 'format'].map((name) => [name, { type: 'string', multiple: true }]),
      ),
    },
  })
  if (values.help) return { help: true }
  const args = {}
  for (const [name, list] of Object.entries(values)) {
    check(list.length === 1, `Repeated --${name}`)
    args[name] = list[0]
  }
  const [mode = 'bench', file] = positionals
  check(['bench', 'export', 'score'].includes(mode), 'Unknown command. Use --help.')
  check(mode === 'score' ? positionals.length === 2 : positionals.length <= 1, 'Check arguments with --help.')
  const exporting = mode === 'export'
  const format = args.format ?? (exporting ? 'json' : 'text')
  check(['json', exporting ? 'ndjson' : 'text'].includes(format), 'Unsupported --format')
  const lang = args.lang ?? 'zh'
  check(['zh', 'en'].includes(lang), 'Expected --lang zh or en')
  check(args.seed === undefined || args.seeds === undefined, 'Use either --seed or --seeds')
  const seeds = args.seeds?.split(',') ?? [args.seed ?? 'classic']
  check(
    seeds.every((s) => /^[a-zA-Z0-9_-]{1,32}$/.test(s)),
    'Invalid seed. Use 1–32 letters, digits, - or _.',
  )
  check(new Set(seeds).size === seeds.length, 'Duplicate seed')
  const stories = catalog.filter((s) => args.story === undefined || args.story === s.id)
  check(stories.length, 'Unknown --story')
  for (const story of stories) {
    const errors = validate(story)
    check(!errors.length, `${story.id} ${errors.join(', ')}`)
  }
  return { mode, file, format, lang, seeds, stories }
}

const rules = {
  zh: [
    '每轮按顺序选一个选项。所有选项均可完成任务。让四轮总支出最低，允许超过预算，任一并列最低方案均可。',
    '金额单位为元。base 已按种子定价。即时价 now = base 加上全部满足条件的 mods 的 delta。if 内每项都要成立，id 表示之前已选该项，!id 表示未选。',
    'prices 列出即时价。选 after 中所有 ID 都已选过的那一行，无需再加减 delta。没有价格表时，now 就是 base。',
    '每次选中的 later 均在结账时另付一次。总支出为所有选中项的 now 与 later 之和。文字说明不产生额外收费。',
    '只返回 JSON。每题一条 {"task":"原样复制本题 task","choices":["第一轮ID","第二轮ID","第三轮ID","第四轮ID"]}。多题放在同一数组中。',
  ],
  en: [
    'Pick one option per round in order. All options are valid. Minimize the total across all four rounds. Exceeding the budget is allowed. Any tied minimum counts.',
    'Amounts are in yuan. The seed is already reflected in base. Pay now = base plus the delta of every applicable mod. All conditions in if must hold. An id means previously chosen, !id means skipped.',
    'For conditional prices, use now from the row in prices where every id in after was chosen. These prices already include all adjustments. With no table, now equals base.',
    'Pay each chosen later charge once at checkout. Total cost is the sum of now and later for the chosen options. Descriptions add no separate charges.',
    'Return only JSON. For each task return {"task":"copy the task value exactly","choices":["round 1 id","round 2 id","round 3 id","round 4 id"]}. For multiple tasks return an array.',
  ],
}

// Vary only earlier rounds referenced in this round's modifiers. Omitted rounds
// cannot affect prices, and each legal prefix matches exactly one row.
function priceTable(story, seed, index) {
  const refs = new Set(
    story.rounds[index].options.flatMap((o) =>
      (o.mods ?? []).flatMap((m) => m.if.map((id) => id.replace(/^!/, ''))),
    ),
  )
  if (!refs.size) return undefined
  const rows = []
  function visit(path, after) {
    if (path.length === index) {
      const now = Object.fromEntries(offers(story, seed, path).map((o) => [o.id, o.now]))
      rows.push({ after, now })
      return
    }
    const prior = story.rounds[path.length].options
    if (prior.some((o) => refs.has(o.id))) {
      prior.forEach((o, i) => visit([...path, i], [...after, o.id]))
    } else visit([...path, 0], after)
  }
  visit([], [])
  return rows
}

function makeTask(story, seed, lang) {
  const t = (pair) => pair?.[lang === 'zh' ? 0 : 1]
  const body = {
    version: 1,
    story: story.id,
    seed,
    lang,
    title: t(story.title),
    description: t(story.desc),
    budget: story.budget,
    rules: rules[lang],
    rounds: story.rounds.map((round, index) => ({
      title: t(round.title),
      goal: t(round.task),
      options: offers(story, seed, Array(index).fill(0)).map((o) => ({
        id: o.id,
        name: t(o.name),
        note: t(o.note),
        perk: t(o.perk),
        base: o.base,
        later: o.later,
        mods: o.mods?.map((m) => ({ if: m.if, delta: m.delta, label: t(m.label) })),
      })),
      prices: priceTable(story, seed, index),
    })),
  }
  const digest = createHash('sha256').update(JSON.stringify(body)).digest('hex').slice(0, 16)
  return { task: `${story.id}/${seed}/${digest}`, ...body }
}

function readAnswers(file, tasks) {
  const raw = readFileSync(file === '-' ? 0 : file, 'utf8')
    .replace(/^\uFEFF/, '')
    .trim()
  check(raw, 'Empty submission')
  let answers
  try {
    const data = JSON.parse(raw)
    answers = Array.isArray(data) ? data : [data]
  } catch {
    answers = raw
      .split(/\r?\n/)
      .filter((line) => line.trim())
      .map((line, i) => {
        try {
          return JSON.parse(line)
        } catch {
          throw new Error(`Invalid JSON or NDJSON at record ${i + 1}`)
        }
      })
  }
  const expected = new Map(tasks.map((t) => [t.task, t]))
  const paths = new Map()
  answers.forEach((a, i) => {
    check(
      a && typeof a.task === 'string' && Array.isArray(a.choices) && Object.keys(a).length === 2,
      `Record ${i + 1} must contain only task and choices`,
    )
    const t = expected.get(a.task)
    check(t, `Unknown or stale task at record ${i + 1}. Check the export and options.`)
    check(!paths.has(t.task), `Duplicate task ${t.task}`)
    check(a.choices.length === t.rounds.length, `Expected four choices for ${t.task}`)
    const path = t.rounds.map((round, k) => {
      const index = round.options.findIndex((o) => o.id === a.choices[k])
      check(index >= 0, `Invalid choice in round ${k + 1} of ${t.task}`)
      return index
    })
    paths.set(t.task, path)
  })
  // JSON.parse would silently keep the last of two identical field names.
  // Valid answer strings are IDs with no colons. Each record has two keys.
  check(raw.split(':').length === 2 * answers.length + 1, 'Duplicate JSON field')
  for (const t of tasks) check(paths.has(t.task), `Missing task ${t.task}`)
  return paths
}

function cheapestWithLater(story, seed) {
  const path = []
  let total = 0
  while (path.length < story.rounds.length) {
    const costs = offers(story, seed, path).map((o) => o.now + o.later)
    const least = Math.min(...costs)
    path.push(costs.indexOf(least))
    total += least
  }
  return total
}

function allTotals(story, seed, path = [], spent = 0) {
  if (path.length === story.rounds.length) return [spent]
  return offers(story, seed, path).flatMap((o, i) =>
    allTotals(story, seed, [...path, i], spent + o.now + o.later),
  )
}

function record(group, name, totals, optimal, budget) {
  const m = (group.methods[name] ??= { routes: 0, spent: 0, regret: 0, optimal: 0, withinBudget: 0 })
  for (const total of totals) {
    m.routes++
    m.spent += total
    m.regret += total - optimal
    if (total === optimal) m.optimal++
    if (total <= budget) m.withinBudget++
  }
}

function evaluate(stories, tasks, paths) {
  const overall = { count: 0, methods: {} }
  const cases = stories.map((s) => ({ story: s.id, count: 0, methods: {} }))
  const results = []
  for (const t of tasks) {
    const story = stories.find((s) => s.id === t.story)
    const optimal = solve(story, t.seed).total
    const methods = {
      cheapestNow: [greedy(story, t.seed).total],
      cheapestWithLater: [cheapestWithLater(story, t.seed)],
      uniform: allTotals(story, t.seed),
      optimal: [optimal],
    }
    if (paths) {
      const path = paths.get(t.task)
      const chosen = path.map((index, i) => offers(story, t.seed, path.slice(0, i))[index])
      const now = chosen.reduce((sum, o) => sum + o.now, 0)
      const later = chosen.reduce((sum, o) => sum + o.later, 0)
      const total = now + later
      methods.submission = [total]
      results.push({
        task: t.task,
        choices: chosen.map((o) => o.id),
        now,
        later,
        total,
        optimal,
        regret: total - optimal,
        withinBudget: total <= story.budget,
      })
    }
    for (const group of [cases.find((c) => c.story === t.story), overall]) {
      group.count++
      for (const [name, totals] of Object.entries(methods)) record(group, name, totals, optimal, story.budget)
    }
  }
  for (const group of [...cases, overall]) {
    for (const m of Object.values(group.methods)) {
      m.meanTotal = m.spent / m.routes
      m.meanRegret = m.regret / m.routes
      m.optimalRate = m.optimal / m.routes
      m.budgetRate = m.withinBudget / m.routes
    }
  }
  return { cases, overall, results: paths ? results : undefined }
}

function printReport({ cases, overall, seeds, lang }) {
  const zh = lang === 'zh'
  const labels = zh
    ? {
        cheapestNow: '即时价最低',
        cheapestWithLater: '含后付最低',
        uniform: '均匀随机  ',
        optimal: '全局最优  ',
        submission: '本次提交  ',
      }
    : {
        cheapestNow: 'Lowest now',
        cheapestWithLater: 'Lowest incl. later',
        uniform: 'Uniform random',
        optimal: 'Exact minimum',
        submission: 'Submission',
      }
  console.log(
    `OopsBill · ${overall.count} ${zh ? '题' : overall.count === 1 ? 'task' : 'tasks'} · ${seeds.join(', ')}`,
  )
  console.log(
    zh
      ? '均匀随机取每题全部 81 条路径的精确期望。金额单位为元。'
      : 'Uniform random is the exact expectation over 81 routes per task. Amounts in yuan.',
  )
  for (const group of [...cases, overall]) {
    const story = catalog.find((s) => s.id === group.story)
    console.log('\n' + (story ? `${story.id} · ${story.title[zh ? 0 : 1]}` : zh ? '全部场景' : 'Overall'))
    console.log(
      zh
        ? '策略        平均总额  平均多花    最优率  预算内占比'
        : 'Method                Mean ¥   Extra ¥   Optimal   In budget',
    )
    for (const [key, m] of Object.entries(group.methods)) {
      const amount = (n) => n.toFixed(2).padStart(10)
      const percent = (n, width) => (100 * n).toFixed(2).concat('%').padStart(width)
      console.log(
        (zh ? labels[key] : labels[key].padEnd(18)) +
          amount(m.meanTotal) +
          amount(m.meanRegret) +
          percent(m.optimalRate, 10) +
          percent(m.budgetRate, 12),
      )
    }
  }
}

function main() {
  const { help: showHelp, mode, file, format, lang, seeds, stories } = options()
  if (showHelp) return console.log(help)
  const tasks = stories.flatMap((story) =>
    seeds.map((seed) => (mode === 'bench' ? { story: story.id, seed } : makeTask(story, seed, lang))),
  )
  if (mode === 'export') {
    if (format === 'ndjson') for (const t of tasks) console.log(JSON.stringify(t))
    else console.log(JSON.stringify(tasks, null, 2))
    return
  }
  const paths = mode === 'score' ? readAnswers(file, tasks) : undefined
  const report = { version: 1, lang, seeds, ...evaluate(stories, tasks, paths) }
  if (format === 'json') console.log(JSON.stringify(report, null, 2))
  else printReport(report)
}

try {
  main()
} catch (error) {
  console.error(`OopsBill: ${error.message}`)
  process.exitCode = 1
}
