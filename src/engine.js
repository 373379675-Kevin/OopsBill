// OopsBill v1. Prices and totals are always integer yuan.
const ID = /^[a-zA-Z][a-zA-Z0-9]{0,31}$/
const SEED = /^[a-zA-Z0-9_-]{1,32}$/
const ROUNDS = 4
const OPTIONS = 3
const integer = (n, min, max) => Number.isInteger(n) && min <= n && n <= max
const isId = (value) => typeof value === 'string' && ID.test(value)

function list(value, min, max = min) {
  if (!Array.isArray(value) || !integer(value.length, min, max)) return false
  for (let i = 0; i < value.length; i++) {
    if (!Object.hasOwn(value, i)) return false
  }
  return true
}

function bilingual(value, limit) {
  return (
    list(value, 2) &&
    value.every(
      (s) =>
        typeof s === 'string' &&
        s.length <= limit &&
        s.trim().length > 0 &&
        !/[\p{Cc}\p{Cs}\u2028\u2029\u202a-\u202e\u2066-\u2069]/u.test(s),
    )
  )
}

function applies(mod, selected) {
  return mod.if.every((id) => (id.startsWith('!') ? !selected.has(id.slice(1)) : selected.has(id)))
}

function adjusted(base, applied) {
  return applied.reduce((amount, mod) => amount + mod.delta, base)
}

// Check actual combinations. Two discounts for mutually exclusive tickets cannot stack.
function checkPrices(story, errors) {
  let histories = [new Set()]
  for (const { options } of story.rounds) {
    for (const { id, mods = [], price, spread = 0 } of options) {
      mods.forEach((mod, i) => {
        if (!histories.some((s) => applies(mod, s))) errors.push(`${id}.mods[${i}] can never apply`)
      })
      if (
        histories.some(
          (s) =>
            adjusted(
              price - spread,
              mods.filter((m) => applies(m, s)),
            ) < 0,
        )
      ) {
        errors.push(`${id} can have a negative price`)
      }
    }
    histories = histories.flatMap((s) => options.map((option) => new Set([...s, option.id])))
  }
}

/** Return all schema errors for a plain JSON story, or [] if it is playable. */
export function validate(story) {
  const errors = []
  function record(value, where, fields) {
    if (
      value === null ||
      typeof value !== 'object' ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(value))
    ) {
      errors.push(`${where} must be a plain object`)
      return false
    }
    for (const key of Reflect.ownKeys(value)) {
      const descriptor = Object.getOwnPropertyDescriptor(value, key)
      if (!fields.includes(key) || !descriptor.enumerable || !('value' in descriptor)) {
        errors.push(`${where} contains an unsupported field`)
        return false
      }
    }
    return true
  }
  function textFields(value, where, limits) {
    for (const [key, max] of Object.entries(limits)) {
      if (!bilingual(value[key], max)) {
        errors.push(`${where}.${key} must contain two non-empty strings of at most ${max} characters each`)
      }
    }
  }

  if (!record(story, 'story', ['id', 'budget', 'title', 'desc', 'rounds'])) return errors
  if (!isId(story.id)) errors.push('Invalid story.id')
  if (!integer(story.budget, 1, 10000)) errors.push('story.budget must be an integer from 1 to 10000')
  textFields(story, 'story', { title: 80, desc: 320 })
  if (!list(story.rounds, ROUNDS)) return [...errors, 'Expected exactly four rounds']

  const seen = new Map()
  story.rounds.forEach((round, r) => {
    const at = `rounds[${r}]`
    if (!record(round, at, ['title', 'task', 'insight', 'tag', 'options'])) return
    textFields(round, at, { title: 80, task: 320, insight: 320, tag: 100 })
    if (!list(round.options, OPTIONS)) {
      errors.push(`${at} needs exactly three options`)
      return
    }
    round.options.forEach((o, i) => {
      const key = `${at}.options[${i}]`
      if (!record(o, key, ['id', 'name', 'note', 'price', 'spread', 'later', 'mods', 'perk'])) return
      if (!isId(o.id) || seen.has(o.id)) errors.push(`${key}.id is invalid or duplicated`)
      else seen.set(o.id, r)
      textFields(o, key, { name: 100, note: 320 })
      if (Object.hasOwn(o, 'perk')) textFields(o, key, { perk: 100 })
      if (!integer(o.price, 0, 10000)) errors.push(`${key}.price must be an integer from 0 to 10000`)
      if (Object.hasOwn(o, 'spread') && !integer(o.spread, 0, 100)) {
        errors.push(`${key}.spread must be an integer from 0 to 100`)
      }
      if (Object.hasOwn(o, 'later') && !integer(o.later, 0, 10000)) {
        errors.push(`${key}.later must be an integer from 0 to 10000`)
      }
      if (!Object.hasOwn(o, 'mods')) return
      if (!list(o.mods, 0, 12)) {
        errors.push(`${key}.mods must be an array of at most 12 modifiers`)
        return
      }
      o.mods.forEach((mod, j) => {
        const loc = `${key}.mods[${j}]`
        if (!record(mod, loc, ['if', 'delta', 'label'])) return
        textFields(mod, loc, { label: 100 })
        if (!integer(mod.delta, -10000, 10000))
          errors.push(`${loc}.delta must be an integer from -10000 to 10000`)
        if (!list(mod.if, 1, 9) || new Set(mod.if).size !== mod.if.length) {
          errors.push(`${loc}.if must contain 1 to 9 distinct conditions`)
          return
        }
        for (const condition of mod.if) {
          const ref = typeof condition === 'string' ? condition.replace(/^!/, '') : ''
          if (!isId(ref) || !seen.has(ref) || seen.get(ref) >= r) {
            errors.push(`${loc}.if must reference options from earlier rounds`)
          }
        }
      })
    })
  })
  if (!errors.length) checkPrices(story, errors)
  return errors
}

function check(story, seed, path) {
  if (typeof seed !== 'string' || !SEED.test(seed)) throw new Error('Invalid seed')
  if (!list(path, 0, ROUNDS) || !path.every((i) => integer(i, 0, OPTIONS - 1))) {
    throw new Error('Invalid choice path')
  }
  const errors = validate(story)
  if (errors.length) throw new Error(errors.join('\n'))
}

// FNV-1a on JS string code units. Each price depends only on its own key, so
// visiting another branch first never changes today's menu.
function hash(text) {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 0x01000193)
  }
  return h >>> 0
}

function menu(story, seed, path) {
  if (path.length === ROUNDS) return []
  const selected = new Set(path.map((index, r) => story.rounds[r].options[index].id))
  return story.rounds[path.length].options.map((o) => {
    const { price, spread = 0, mods = [], later = 0 } = o
    const base =
      seed === 'classic' || !spread
        ? price
        : price - spread + (hash(`${seed}.${story.id}.${o.id}`) % (2 * spread + 1))
    const applied = mods.filter((mod) => applies(mod, selected))
    return { ...o, base, now: adjusted(base, applied), later, applied }
  })
}

export function offers(story, seed, path = []) {
  check(story, seed, path)
  return menu(story, seed, path)
}

// With just 81 leaves we can price every route. Back up the minimum total
// at every prefix, keeping the first branch on ties for lexicographic order.
function tree(story, seed, path = [], total = 0) {
  if (path.length === ROUNDS) return { best: { path, total } }
  const choices = menu(story, seed, path)
  const next = choices.map((o, i) => tree(story, seed, [...path, i], total + o.now + o.later))
  const best = next.reduce((a, b) => (b.best.total < a.best.total ? b : a)).best
  return { choices, next, best }
}

export function solve(story, seed, path = []) {
  check(story, seed, path)
  const root = tree(story, seed)
  return path.reduce((node, i) => node.next[i], root).best
}

function payLeastNow(story, seed) {
  const path = []
  let total = 0
  while (path.length < ROUNDS) {
    const choices = menu(story, seed, path)
    const index = choices.reduce((best, o, i) => (o.now < choices[best].now ? i : best), 0)
    path.push(index)
    total += choices[index].now + choices[index].later
  }
  return { total, path }
}

export function greedy(story, seed) {
  check(story, seed, [])
  return payLeastNow(story, seed)
}

/** Explain a partial or complete run. Each step only accounts for the
 * increase in the minimum achievable bill caused by this particular pick. */
export function report(story, seed, path) {
  check(story, seed, path)
  let node = tree(story, seed)
  const optimal = node.best
  let now = 0
  let later = 0
  const steps = path.map((index, r) => {
    const choice = node.choices[index]
    now += choice.now
    later += choice.later
    const bestIndex = node.best.path[r]
    const alternatives = node.next.map((child) => child.best.total)
    const regret = alternatives[index] - node.best.total
    node = node.next[index]
    return { choice, index, bestIndex, regret, alternatives }
  })
  const best = node.best
  return {
    now,
    later,
    total: now + later,
    optimal,
    greedy: payLeastNow(story, seed),
    best,
    regret: best.total - optimal.total,
    steps,
  }
}

// Canonicalize JSON object keys but preserve array order. The checksum detects
// stale content and copy errors. Anyone can create a valid replay.
function canonical(story) {
  return JSON.stringify(story, (_, value) => {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return value
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((k) => [k, value[k]]),
    )
  })
}

export function encode(story, seed, path) {
  check(story, seed, path)
  const body = `v1.${story.id}.${seed}.${path.join('')}`
  const checksum = hash(`${body}.${canonical(story)}`)
    .toString(16)
    .padStart(8, '0')
  return `${body}.${checksum}`
}

export function decode(code, stories) {
  if (typeof code !== 'string' || code.length > 82 || !Array.isArray(stories)) {
    throw new Error('Invalid replay')
  }
  const parts = code.split('.')
  if (parts.length !== 5 || parts[0] !== 'v1') throw new Error('Invalid replay version or format')
  const [, id, seed, digits, checksum] = parts
  if (!isId(id) || !SEED.test(seed) || !/^[012]{0,4}$/.test(digits) || !/^[a-f0-9]{8}$/.test(checksum)) {
    throw new Error('Invalid replay fields')
  }
  const matches = stories.filter((story) => story?.id === id)
  if (matches.length !== 1) throw new Error('Unknown or ambiguous story')
  const [story] = matches
  const path = Array.from(digits, Number)
  if (encode(story, seed, path) !== code) throw new Error('Replay or story has changed')
  return { story, seed, path }
}
