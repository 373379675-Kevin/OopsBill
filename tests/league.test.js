import test from 'node:test'
import assert from 'node:assert/strict'
import { catalog } from '../src/catalog.js'
import { leagueTable, roundSeed, slipSeed } from '../src/league.js'
import { report, solve, greedy, encode, decode, validate } from '../src/engine.js'
import { rival } from '../src/rival.js'

test('all 405 classic routes replay, balance and attribute each extra yuan once', () => {
  assert.equal(new Set(catalog.map((s) => s.id)).size, 5)
  for (const story of catalog) {
    assert.deepEqual(validate(story), [])
    for (let i = 0; i < 81; i++) {
      const path = [...i.toString(3).padStart(4, '0')].map(Number)
      const seed = 'classic'
      const bill = report(story, seed, path)
      assert.equal(bill.now + bill.later, bill.total)
      assert.equal(
        bill.total - bill.optimal.total,
        bill.steps.reduce((sum, s) => sum + s.regret, 0),
      )
      assert.deepEqual(decode(encode(story, seed, path), catalog), { story, path, seed })
    }
  }
})
test('even when all prices rise to the maximum the budget is reachable', () => {
  for (const s of catalog) {
    const story = structuredClone(s)
    for (const r of story.rounds) for (const o of r.options) o.price += o.spread ?? 0
    assert.ok(solve(story, 'classic').total <= story.budget, story.id)
  }
})
test('each blind spot beats the network by planning ahead, not by always taking the cheapest item', () => {
  for (const story of catalog) {
    const seed = slipSeed(story)
    assert.equal(roundSeed(story, 'classic'), 'classic')
    assert.equal(roundSeed(story, slipSeed(catalog[0])), seed)
    assert.ok(solve(story, seed).total < rival(story, seed).total)
    assert.ok(rival(story, seed).total < greedy(story, seed).total)
  }
})
test('five-story cup takes the latest local run per story with matched prices', () => {
  const runs = catalog.map((story) => ({
    story,
    seed: slipSeed(story),
    path: solve(story, slipSeed(story)).path,
    code: 'current',
  }))
  const latest = [...runs, ...runs.map((r) => ({ ...r, code: 'older', path: [1, 0, 1, 0] }))]
  const scored = leagueTable(latest, runs[2].seed)
  assert.ok(scored.every((r) => r.code === 'current' && r.human < r.ai))
  assert.equal(
    scored.reduce((sum, r) => sum + r.delta, 0),
    7,
  )
  assert.equal(leagueTable(runs, 'classic').filter((r) => r.code).length, 0)
})

test('the workshop example matches the built-in story',async()=>{
  const {readFile}=await import('node:fs/promises')
  const sample=JSON.parse(await readFile(new URL('../examples/cinema.json',import.meta.url),'utf8'))
  assert.deepEqual(sample,catalog[0])
})
