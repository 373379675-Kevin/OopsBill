import test from 'node:test'
import assert from 'node:assert/strict'
import { decode, encode, greedy, offers, report, solve, validate } from '../src/engine.js'

function example() {
  const option = (id, price, terms = {}) => ({
    id,
    price,
    name: ['选项', id],
    note: ['测试条款', 'Example terms'],
    ...terms,
  })
  const mod = (delta, ...conditions) => ({ if: conditions, delta, label: ['调整', 'Adjustment'] })
  const round = (...options) => ({
    title: ['选择', 'Choose'],
    task: ['完成任务', 'Complete task'],
    insight: ['比较总价', 'Compare totals'],
    tag: ['价格', 'Price'],
    options,
  })
  return {
    id: 'fest',
    title: ['音乐节', 'Festival'],
    desc: ['体验四个项目', 'Try four activities'],
    budget: 20,
    rounds: [
      round(
        option('pass', 8, { spread: 2, perk: ['多次折扣', 'Discounts'] }),
        option('basic', 3, { later: 10 }),
        option('plain', 7),
      ),
      round(
        option('shuttle', 7, { spread: 1, mods: [mod(-5, 'pass'), mod(1, '!pass'), mod(2, 'basic')] }),
        option('bus', 4),
        option('taxi', 10),
      ),
      round(
        option('snack', 5, {
          mods: [mod(-2, '!pass', '!basic'), mod(-4, 'pass', 'shuttle'), mod(1, 'pass', '!shuttle')],
        }),
        option('bake', 6),
        option('extra', 3, { later: 4 }),
      ),
      round(
        option('merch', 8, {
          mods: [
            mod(-4, 'pass'),
            mod(-4, 'pass', 'shuttle', 'snack'),
            mod(1, '!basic'),
            mod(-2, '!pass', 'bus'),
          ],
        }),
        option('photo', 4),
        option('ship', 2, { later: 9 }),
      ),
    ],
  }
}

function freeze(value) {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(freeze)
    Object.freeze(value)
  }
  return value
}

const story = freeze(example())
const seed = 'classic'

test('offers distinguish sticker price, conditional price and scheduled payments', () => {
  assert.deepEqual(validate(story), [])
  const start = offers(story, seed)
  assert.deepEqual(
    start.map((o) => [o.base, o.now, o.later]),
    [
      [8, 8, 0],
      [3, 3, 10],
      [7, 7, 0],
    ],
  )
  assert.notEqual(start[0], story.rounds[0].options[0])
  const shuttle = offers(story, seed, [1])[0]
  assert.equal(shuttle.base, 7)
  assert.equal(shuttle.now, 10)
  assert.deepEqual(
    shuttle.applied.map((m) => m.delta),
    [1, 2],
  )
  assert.equal(offers(story, seed, [0])[0].now, 2)
  assert.equal(offers(story, seed, [2, 2])[0].now, 3)
  assert.equal(offers(story, seed, [0, 1])[0].now, 6)
  assert.equal(offers(story, seed, [0, 0, 0])[0].now, 1)
  assert.deepEqual(offers(story, seed, [0, 0, 0, 0]), [])
})

test('delayed charges count even when the bill exceeds the budget', () => {
  const cheapest = { path: [0, 0, 0, 0], total: 12 }
  const impulsive = { path: [1, 1, 2, 2], total: 35 }
  assert.deepEqual(solve(story, seed), cheapest)
  assert.deepEqual(greedy(story, seed), impulsive)
  const partial = report(story, seed, [1])
  assert.deepEqual([partial.now, partial.later, partial.total], [3, 10, 13])
  assert.deepEqual(partial.best, { path: [1, 1, 0, 1], total: 26 })
  assert.equal(partial.regret, 14)
  const full = report(story, seed, impulsive.path)
  assert.deepEqual([full.now, full.later, full.total], [12, 23, 35])
  assert.deepEqual(full.optimal, cheapest)
  assert.deepEqual(full.best, impulsive)
  assert.equal(full.regret, 23)
  assert.deepEqual(
    full.steps.map((s) => s.regret),
    [14, 0, 2, 7],
  )
  assert.deepEqual(
    full.steps.map((s) => s.alternatives),
    [
      [12, 26, 18],
      [32, 26, 32],
      [26, 27, 28],
      [30, 28, 35],
    ],
  )
})

test('ties prefer the earliest index, but another minimizer costs no regret', () => {
  const tied = example()
  for (const round of tied.rounds) {
    round.options = round.options.map(({ id, note, name }) => ({ id, note, name, price: 0 }))
  }
  const prefix = Object.freeze([2, 1])
  assert.deepEqual(greedy(tied, seed), { total: 0, path: [0, 0, 0, 0] })
  assert.deepEqual(solve(tied, seed, prefix), { total: 0, path: [2, 1, 0, 0] })
  const { steps } = report(tied, seed, prefix)
  assert.deepEqual(
    steps.map((s) => [s.index, s.bestIndex, s.regret]),
    [
      [2, 0, 0],
      [1, 0, 0],
    ],
  )
})

// A second, hand-written bill for this fixture only. No generic rule evaluation
// or dynamic-programming code is shared with the implementation.
function bill([a, b, c, d], passPrice, shuttlePrice) {
  const shuttle = shuttlePrice + [-5, 3, 1][a]
  const snack = a === 0 ? (b === 0 ? 1 : 6) : [0, 5, 3][a]
  let merch = [5, 8, 9][a]
  if (a === 0 && b === 0 && c === 0) merch -= 4
  if (a !== 0 && b === 1) merch -= 2
  const now = [[passPrice, 3, 7][a], [shuttle, 4, 10][b], [snack, 6, 3][c], [merch, 4, 2][d]].reduce(
    (sum, n) => sum + (n ?? 0),
    0,
  )
  const later = (a === 1 ? 10 : 0) + (c === 2 ? 4 : 0) + (d === 2 ? 9 : 0)
  return { now, later, total: now + later }
}

const paths = Array.from({ length: 81 }, (_, n) => Array.from(n.toString(3).padStart(4, '0'), Number))
const prefixes = Array.from({ length: 5 }, (_, n) => paths.slice(0, 3 ** n).map((p) => p.slice(4 - n))).flat()

test('every prefix matches independent enumeration, including all three counterfactual bills', () => {
  assert.equal(prefixes.length, 121)
  for (const day of ['classic', '2026-03-18', 'test']) {
    const pass = offers(story, day)[0].base
    const shuttle = offers(story, day, [1])[0].base
    const ranked = paths
      .map((path) => ({ path, total: bill(path, pass, shuttle).total }))
      .sort((a, b) => a.total - b.total)
    const best = (prefix) => ranked.find((row) => prefix.every((n, r) => row.path[r] === n))
    for (const prefix of prefixes) {
      const result = report(story, day, prefix)
      const { now, later, total } = result
      assert.deepEqual({ now, later, total }, bill(prefix, pass, shuttle))
      assert.deepEqual(result.optimal, ranked[0])
      assert.deepEqual(result.best, best(prefix))
      assert.deepEqual(solve(story, day, prefix), best(prefix))
      assert.deepEqual(result.greedy, greedy(story, day))
      assert.equal(result.steps.length, prefix.length)
      assert.equal(result.regret, best(prefix).total - ranked[0].total)
      assert.equal(
        result.steps.reduce((sum, step) => sum + step.regret, 0),
        result.regret,
      )
      result.steps.forEach((step, r) => {
        const before = prefix.slice(0, r)
        const costs = [0, 1, 2].map((i) => best([...before, i]).total)
        assert.deepEqual(step.alternatives, costs)
        assert.equal(step.index, prefix[r])
        assert.deepEqual(step.choice, offers(story, day, before)[prefix[r]])
        assert.equal(step.bestIndex, costs.indexOf(Math.min(...costs)))
        assert.equal(step.regret, costs[prefix[r]] - Math.min(...costs))
      })
    }
  }
})

test('price draws stay in range, are keyed by option, and do not depend on the route', () => {
  const seen = new Set()
  for (let i = 0; i < 64; i++) {
    const day = 'day_' + i
    const start = offers(story, day)
    assert.equal(start[1].base, 3)
    assert.equal(start[2].base, 7)
    seen.add(start[0].base)
    const fares = [2, 1, 0].map((index) => offers(story, day, [index])[0].base)
    assert.equal(new Set(fares).size, 1)
    assert.ok([6, 7, 8].includes(fares[0]))
    assert.deepEqual(offers(story, day), start)
  }
  assert.deepEqual(seen, new Set([6, 7, 8, 9, 10]))
  assert.equal(offers(story, '2026-03-18')[0].base, 9)
  assert.equal(offers(story, '2026-03-18', [1])[0].base, 8)
})

test('v1 replay round trips every prefix, including the empty route and maximum field lengths', () => {
  const date = '2026-03-18'
  assert.equal(encode(story, date, [1, 1, 2, 2]), 'v1.fest.2026-03-18.1122.fed34457')
  const other = { ...story, id: 'Other' }
  for (const path of prefixes) {
    const code = encode(story, date, path)
    assert.match(code, /^[a-zA-Z0-9_.-]+$/)
    const replay = decode(code, [other, story])
    assert.equal(replay.story, story)
    assert.deepEqual(replay, { story, seed: date, path })
  }
  const max = { ...story, id: 'A'.repeat(32) }
  const longest = '_-a1'.repeat(8)
  const full = [0, 2, 0, 1]
  const code = encode(max, longest, full)
  assert.equal(code.length, 82)
  assert.deepEqual(decode(code, [max]), { story: max, seed: longest, path: full })
})

test('replay detects changed fields, story drift and ambiguity, but ignores JSON key order', () => {
  const path = [0, 1, 2]
  const code = encode(story, seed, path)
  const reordered = JSON.parse(
    JSON.stringify(story, (_, item) =>
      item && typeof item === 'object' && !Array.isArray(item)
        ? Object.fromEntries(Object.entries(item).reverse())
        : item,
    ),
  )
  assert.equal(encode(reordered, seed, path), code)
  assert.equal(decode(code, [reordered]).story, reordered)
  const changed = example()
  changed.rounds[3].options[1].name[1] = 'Revised'
  for (const catalog of [null, [], [story, story], [changed]]) {
    assert.throws(() => decode(code, catalog))
  }
  for (const invalid of [
    null,
    {},
    '',
    'bad',
    code + '.',
    code + '\n',
    code.replace('012', '0120'),
    code.replace('012', '01222'),
    code.replace('012', '0a2'),
    code.replace('v1.', 'v2.'),
  ]) {
    assert.throws(() => decode(invalid, [story]))
  }
  for (let i = 0; i < code.length; i++) {
    const altered = code.slice(0, i) + (code[i] === '1' ? '0' : '1') + code.slice(i + 1)
    assert.throws(() => decode(altered, [story]))
  }
})

test('all public operations reject malformed paths, seeds and unplayable stories', () => {
  for (const operation of [offers, solve, report, encode]) {
    for (const badPath of [null, {}, '12', [-1], [3], [false], ['1'], [0.5], [0, 0, 0, 0, 0], Array(2)]) {
      assert.throws(() => operation(story, seed, badPath))
    }
  }
  for (const operation of [offers, solve, greedy, report, encode]) {
    for (const invalid of ['', 'a'.repeat(33), 'a.b', 'a b', 'a\n', '中文', null, 123, ['abc']]) {
      assert.throws(() => operation(story, invalid, []))
    }
    assert.throws(() => operation({ ...story, budget: 0 }, seed, []))
  }
})

test('schema rejects malformed story, round, option and modifier fields', () => {
  for (const bad of [null, undefined, [], {}, 1, 'story']) assert.ok(validate(bad).length)
  const invalid = [
    (s) => {
      s.id = '1fest'
    },
    (s) => {
      s.id = 'hi-there'
    },
    (s) => {
      s.id = 'a'.repeat(33)
    },
    (s) => {
      s.budget = 10001
    },
    (s) => {
      s.budget = -1
    },
    (s) => {
      s.budget = '20'
    },
    (s) => {
      s.title = 'festival'
    },
    (s) => {
      s.desc = [' ', 'Festival']
    },
    (s) => {
      s.title[1] = 'a'.repeat(81)
    },
    (s) => {
      s.desc[0] = 'a'.repeat(321)
    },
    (s) => {
      s.title[0] = 'a\x00'
    },
    (s) => {
      s.desc[1] = 'a\u202e'
    },
    (s) => {
      s.rounds.pop()
    },
    (s) => {
      s.rounds[1] = []
    },
    (s) => {
      delete s.rounds[3]
    },
    (s) => {
      s.unknown = true
    },
    (_, r) => {
      r.task = [1, 2]
    },
    (_, r) => {
      delete r.insight
    },
    (_, r) => {
      r.options.length = 4
    },
    (_, r) => {
      r.tag = ['标签']
    },
    (_, r) => {
      r.extra = 1
    },
    (_, r) => {
      r.options[1] = null
    },
    (_, r, o) => {
      o.id = 'pass'
    },
    (_, r, o) => {
      o.id = '!a'
    },
    (_, r, o) => {
      o.name = ['中', 'en', 'extra']
    },
    (_, r, o) => {
      o.note[1] = '\n'
    },
    (_, r, o) => {
      o.perk = ['中', 'a'.repeat(101)]
    },
    (_, r, o) => {
      o.perk = undefined
    },
    (_, r, o) => {
      o.price = 2.5
    },
    (_, r, o) => {
      o.price = 10001
    },
    (_, r, o) => {
      o.price = NaN
    },
    (_, r, o) => {
      o.later = -5
    },
    (_, r, o) => {
      o.later = Infinity
    },
    (_, r, o) => {
      o.later = 10001
    },
    (_, r, o) => {
      o.spread = -1
    },
    (_, r, o) => {
      o.spread = 101
    },
    (_, r, o) => {
      o.spread = '2'
    },
    (_, r, o) => {
      o.now = 0
    },
    (_, r, o) => {
      o.mods = null
    },
    (_, r, o) => {
      o.mods = Array(13).fill(o.mods[0])
    },
    (_, r, o, m) => {
      m.delta = '2'
    },
    (_, r, o, m) => {
      m.delta = -10001
    },
    (_, r, o, m) => {
      m.label = null
    },
    (_, r, o, m) => {
      m.code = 5
    },
  ]
  invalid.forEach((change) => {
    const draft = example()
    const round = draft.rounds[1]
    const option = round.options[0]
    change(draft, round, option, option.mods[0])
    assert.ok(validate(draft).length, String(change))
  })
})

test('modifiers must reference a feasible set of earlier choices', () => {
  for (const conditions of [
    null,
    [],
    'pass',
    [0],
    [null],
    ['!'],
    ['!!plain'],
    ['missing'],
    ['shuttle'],
    ['!bus'],
    ['snack'],
    ['pass', 'pass'],
    ['plain', '!plain'],
    ['basic', 'pass'],
    ['!basic', '!pass', '!plain'],
  ]) {
    const draft = example()
    draft.rounds[1].options[0].mods[0].if = conditions
    assert.ok(validate(draft).length, JSON.stringify(conditions))
  }
})

test('minimum possible price uses the entire spread and exactly the stackable adjustments', () => {
  const draft = example()
  const fare = draft.rounds[1].options[0]
  fare.mods = ['pass', 'basic', 'plain'].map((id) => ({ if: [id], delta: -6, label: ['折扣', 'Deal'] }))
  assert.deepEqual(validate(draft), []) // 7 - 1 - 6 = 0 at the lowest possible draw
  fare.mods.push({ if: ['!pass'], delta: -1, label: ['优惠', 'Coupon'] })
  assert.match(validate(draft).join(' '), /negative/)
  fare.spread = 0
  assert.deepEqual(validate(draft), [])
  draft.rounds[0].options[0].spread = 9
  assert.match(validate(draft).join(' '), /negative/)
})
