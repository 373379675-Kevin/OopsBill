import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { catalog } from '../src/catalog.js'
import { offers } from '../src/engine.js'

const cli = fileURLToPath(new URL('../tools/bench.mjs', import.meta.url))
// audit1 also exercises cinema's tied minima. Submit the last tied route below.
const batch = ['--seeds', 'classic,audit1']

function run(args, input = '', failure) {
  const p = spawnSync(process.execPath, [cli, ...args], { input, encoding: 'utf8', maxBuffer: 4 * 1024 * 1024 })
  assert.ifError(p.error)
  if (failure) {
    assert.equal(p.status, 1)
    assert.match(p.stderr, failure)
    assert.equal(p.stdout, '', 'invalid input must not produce a partial score')
  } else {
    assert.equal(p.status, 0, p.stderr)
    assert.equal(p.stderr, '')
  }
  return p.stdout
}

function json(args, input) {
  return JSON.parse(run([...args, '--format', 'json'], input))
}

// Recover every route independently from the exact information given to the
// player. Check both the table and the written adjustment rules at every prefix.
function routes(task) {
  const story = catalog.find((s) => s.id === task.story)
  const result = []
  function visit(path, ids, total, greedyNow, greedyFull) {
    const round = task.rounds[path.length]
    if (!round) {
      result.push({ choices: ids, total, greedyNow, greedyFull })
      return
    }
    const choices = offers(story, task.seed, path)
    const rows = round.prices?.filter((r) => r.after.every((id) => ids.includes(id)))
    if (rows) assert.equal(rows.length, 1)
    const now = round.options.map((o, i) => {
      assert.equal(o.id, choices[i].id)
      assert.equal(o.base, choices[i].base)
      assert.equal(o.later, choices[i].later)
      let cost = o.base
      for (const mod of o.mods ?? []) {
        if (mod.if.every((id) => (id.startsWith('!') ? !ids.includes(id.slice(1)) : ids.includes(id)))) {
          cost += mod.delta
        }
      }
      assert.equal(cost, choices[i].now)
      assert.equal(cost, rows ? rows[0].now[o.id] : o.base)
      return cost
    })
    const full = now.map((cost, i) => cost + round.options[i].later)
    round.options.forEach((o, i) =>
      visit(
        [...path, i],
        [...ids, o.id],
        total + full[i],
        greedyNow && i === now.indexOf(Math.min(...now)),
        greedyFull && i === full.indexOf(Math.min(...full)),
      ),
    )
  }
  visit([], [], 0, true, true)
  assert.equal(result.length, 81)
  return result
}

test('default report covers every story and both languages', () => {
  const text = run([])
  assert.match(text, /平均多花/)
  assert.match(text, /classic/)
  catalog.forEach((story) => assert.ok(text.includes(story.title[0])))
  assert.match(run(['--lang', 'en']), /Uniform random/)
})

test('export is deterministic, localized and omits solutions and debriefs', () => {
  const tasks = json(['export', ...batch])
  assert.equal(tasks.length, 2 * catalog.length)
  assert.equal(new Set(tasks.map((t) => t.task)).size, tasks.length)
  const lines = run(['export', ...batch, '--format', 'ndjson'])
    .trim()
    .split('\n')
  assert.deepEqual(
    lines.map((line) => JSON.parse(line)),
    tasks,
  )
  assert.doesNotMatch(
    JSON.stringify(tasks),
    /"(?:optimal|insight|tag|greedy|solution|regret|best|path|spread|total|applied)":/,
  )
  const [en] = json(['export', '--story', tasks[0].story, '--lang', 'en'])
  assert.equal(en.title, catalog[0].title[1])
  assert.notEqual(en.task, tasks[0].task)
  assert.ok(en.rules.every((rule) => /^[\x00-\x7f]+$/.test(rule)))
})

test('every disclosed price, baseline and aggregate agrees with exhaustive play', () => {
  const tasks = json(['export', ...batch])
  const report = json(batch)
  const answers = []
  let allRegret = 0
  for (const group of report.cases) {
    const stats = group.methods
    let cheapestNow = 0,
      cheapestWithLater = 0,
      minimum = 0,
      spent = 0,
      wins = 0,
      budget = 0
    for (const t of tasks.filter((t) => t.story === group.story)) {
      const rows = routes(t)
      const min = Math.min(...rows.map((r) => r.total))
      const best = rows.filter((r) => r.total === min)
      answers.push({ task: t.task, choices: best.at(-1).choices })
      cheapestNow += rows.find((r) => r.greedyNow).total
      cheapestWithLater += rows.find((r) => r.greedyFull).total
      minimum += min
      spent += rows.reduce((a, r) => a + r.total, 0)
      wins += best.length
      budget += rows.filter((r) => r.total <= t.budget).length
    }
    assert.equal(group.count, 2)
    assert.equal(stats.optimal.meanTotal, minimum / 2)
    assert.equal(stats.optimal.meanRegret, 0)
    assert.equal(stats.cheapestNow.meanTotal, cheapestNow / 2)
    assert.equal(stats.cheapestWithLater.meanTotal, cheapestWithLater / 2)
    assert.equal(stats.uniform.routes, 162)
    assert.equal(stats.uniform.meanTotal, spent / 162)
    assert.equal(stats.uniform.meanRegret, (spent - 81 * minimum) / 162)
    assert.equal(stats.uniform.optimalRate, wins / 162)
    assert.equal(stats.uniform.budgetRate, budget / 162)
    allRegret += spent - 81 * minimum
  }
  assert.equal(report.overall.count, tasks.length)
  assert.equal(report.overall.methods.uniform.meanRegret, allRegret / (tasks.length * 81))
  const input = answers
    .reverse()
    .map((a) => JSON.stringify(a))
    .join('\n')
  const scored = json(['score', '-', ...batch], input)
  assert.equal(scored.overall.methods.submission.optimalRate, 1)
  assert.equal(scored.overall.methods.submission.meanRegret, 0)
  assert.equal(scored.results.length, tasks.length)
  for (const row of scored.results) assert.equal(row.now + row.later, row.optimal)
})

test('a valid costly route receives its actual overspend, including later charges', () => {
  const args = ['--story', 'cinema', '--seed', 'test']
  const [t] = json(['export', ...args])
  const sorted = routes(t).sort((a, b) => a.total - b.total)
  const last = sorted.at(-1)
  const answer = { task: t.task, choices: last.choices }
  const result = json(['score', '-', ...args], JSON.stringify(answer))
  const [row] = result.results
  assert.equal(row.total, last.total)
  assert.equal(row.regret, last.total - sorted[0].total)
  assert.ok(row.regret > 0)
  assert.equal(row.withinBudget, last.total <= t.budget)
  assert.deepEqual(json(['score', '-', ...args], JSON.stringify([answer])), result)
})

test('rejects stale, tampered, missing, duplicate and invalid responses before scoring', () => {
  const args = ['--story', 'cinema', ...batch]
  const [a, b] = json(['export', ...args]).map((t) => ({
    task: t.task,
    choices: t.rounds.map((r) => r.options[0].id),
  }))
  const fail = (value, message) => run(['score', '-', ...args], JSON.stringify(value), message)
  fail([a], /Missing/)
  fail([a, a], /Duplicate/)
  fail([a, b, b], /Duplicate/)
  fail([{ ...a, task: a.task + '0' }, b], /stale/)
  fail([{ ...a, total: 0 }, b], /only task and choices/)
  fail([{ ...a, choices: a.choices.slice(1) }, b], /four choices/)
  fail([{ ...a, choices: [...a.choices].reverse() }, b], /Invalid choice/)
  fail([{ ...a, choices: [0, 1, 2, 0] }, b], /Invalid choice/)
  run(['score', '-', ...args, '--lang', 'en'], JSON.stringify([a, b]), /stale/)
  run(
    ['score', '-', ...args],
    JSON.stringify([a, b]).replace('{"task"', '{"task":"x","task"'),
    /Duplicate JSON/,
  )
  run(['score', '-', ...args], 'process.exit(0)', /Invalid JSON/)
})

test('rejects ambiguous batches, invalid seeds, stories and modes', () => {
  run(['--seed', 'invalid!'], '', /Invalid seed/)
  run(['--seeds', 'test,test'], '', /Duplicate seed/)
  run(['--seeds', 'a,b', '--seed', 'c'], '', /either/)
  run(['--seed', 'a', '--seed', 'b'], '', /Repeated/)
  run(['--story', 'missing'], '', /Unknown/)
  run(['export', '--format', 'text'], '', /Unsupported/)
  run(['score'], '', /arguments/)
})
