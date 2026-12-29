import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { catalog } from '../src/catalog.js'
import { offers, solve } from '../src/engine.js'
import { rival } from '../src/rival.js'

test('the offline network imports only price menus and fits its byte budget', () => {
  const source = readFileSync(new URL('../src/rival.js', import.meta.url), 'utf8')
  assert.deepEqual(source.match(/^import .*$/gm), ["import {offers} from './engine.js'"])
  assert.doesNotMatch(source, /\b(solve|greedy|report|fetch|eval|import\s*\()\b/)
  assert.ok(Buffer.byteLength(source) < 200000)
})

test('each trained model varies its route and bills the exact four choices', () => {
  for (const story of catalog) {
    const routes = new Set()
    let optimal = 0
    for (let i = 0; i < 50; i++) {
      const seed = i ? 'rivalCheck' + i : 'classic'
      const predicted = rival(story, seed)
      const { path, total } = predicted
      assert.deepEqual(predicted, rival(story, seed))
      assert.match(path.join(''), /^[012]{4}$/)
      routes.add(path.join(''))
      let bill = 0
      for (let r = 0; r < 4; r++) {
        const o = offers(story, seed, path.slice(0, r))[path[r]]
        bill += o.now + o.later
      }
      assert.equal(total, bill)
      const minimum = solve(story, seed).total
      assert.ok(total >= minimum)
      if (total === minimum) optimal++
    }
    assert.ok(routes.size > 1, story.id)
    assert.ok(optimal >= 40, story.id)
  }
})

test('a real miss can be beaten without changing the pricing rules', () => {
  const market = catalog.find((story) => story.id === 'market')
  const seed = 'rivalCheck46'
  assert.deepEqual(rival(market, seed), { total: 79, path: [1, 1, 1, 0] })
  assert.deepEqual(solve(market, seed), { total: 78, path: [2, 1, 0, 0] })
})

test('rejects untrained rules, allowing copy edits and rejecting invalid seeds', () => {
  const story = catalog[0]
  const revised = structuredClone(story)
  revised.title = ['新版', 'Revised']
  revised.budget++
  assert.deepEqual(rival(revised, 'classic'), rival(story, 'classic'))
  revised.rounds[0].options[1].later = 100
  assert.throws(() => rival(revised, 'classic'), /No trained rival/)
  for (const id of ['unknown', 'constructor', '__proto__']) {
    assert.throws(() => rival({ ...story, id }, 'classic'), /No trained rival/)
  }
  assert.throws(() => rival(story, 'x.y'), /seed/)
})
