import test from 'node:test'
import assert from 'node:assert/strict'
import { audit } from '../src/analysis.js'
import { offers } from '../src/engine.js'

function example() {
  const label = ['测试', 'Test']
  return {
    id: 'test',
    title: label,
    desc: label,
    budget: 20,
    rounds: Array.from({ length: 4 }, (_, r) => ({
      title: label,
      task: label,
      insight: label,
      tag: label,
      options: [0, 1, 2].map((i) => ({ id: 'o' + r + i, name: label, note: label, price: 10 })),
    })),
  }
}

test('audit counts all tied runs but only one preferred route per probe', () => {
  assert.deepEqual(audit(example()), {
    min: 40,
    max: 40,
    median: 40,
    greedyGap: 0,
    optimalCount: 81,
    variation: 1,
    coverage: 4,
  })
})

test('audit includes delayed charges and dependencies in its distribution', () => {
  const story = example()
  for (const round of story.rounds) {
    round.options.forEach((o, i) => {
      o.price = 3 + i
    })
  }
  story.rounds[0].options[0].later = 6
  story.rounds[1].options[1].mods = [{ if: ['o01'], delta: -3, label: ['折扣', 'Deal'] }]
  // First two rounds yield 12,13,14,7,5,9,8,9,10. Each has nine endings costing 6..10.
  assert.deepEqual(audit(story), {
    min: 11,
    max: 24,
    median: 17,
    greedyGap: 7,
    optimalCount: 1,
    variation: 1,
    coverage: 4,
  })
})

test('distribution follows the supplied seed while both diversity counts use audit1 through audit30', () => {
  const story = example()
  for (const round of story.rounds) {
    round.options.forEach((o) => {
      o.spread = 4
    })
  }
  // Independent prices make the minimum sticker price at each step globally optimal.
  const routes = new Set()
  const ids = new Set()
  for (let i = 1; i <= 30; i++) {
    const path = []
    for (let r = 0; r < 4; r++) {
      const menu = offers(story, 'audit' + i, path)
      const prices = menu.map((o) => o.now)
      const index = prices.indexOf(Math.min(...prices))
      path.push(index)
      ids.add(menu[index].id)
    }
    routes.add(path.join(''))
  }
  const classic = audit(story)
  const daily = audit(story, 'audit30')
  assert.equal(classic.optimalCount, 81)
  assert.ok(daily.optimalCount < 81)
  assert.ok(daily.min < daily.median && daily.median < daily.max)
  assert.ok(routes.size > 1 && ids.size > 4)
  for (const result of [classic, daily]) {
    assert.equal(result.variation, routes.size)
    assert.equal(result.coverage, ids.size)
    assert.equal(result.greedyGap, 0)
  }
})
