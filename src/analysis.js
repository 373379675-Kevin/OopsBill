import { offers, solve, greedy } from './engine.js'

/** Describe the current price sheet and probe its sensitivity to 30 fixed seeds.
 * Each probe counts just one optimal route, using the engine's normal tie break.
 */
export function audit(story, seed = 'classic') {
  const totals = []
  function visit(path, paid) {
    const choices = offers(story, seed, path)
    choices.forEach(({ now, later }, index) => {
      const total = paid + now + later
      const next = [...path, index]
      if (next.length === story.rounds.length) totals.push(total)
      else visit(next, total)
    })
  }
  visit([], 0)
  totals.sort((a, b) => a - b)
  const min = totals[0]

  const routes = new Set()
  const options = new Set()
  for (let i = 1; i <= 30; i++) {
    const { path } = solve(story, 'audit' + i)
    routes.add(path.join(''))
    path.forEach((index, round) => options.add(story.rounds[round].options[index].id))
  }

  return {
    min,
    max: totals.at(-1),
    median: totals[Math.floor(totals.length / 2)],
    greedyGap: greedy(story, seed).total - min,
    optimalCount: totals.filter((total) => total === min).length,
    variation: routes.size,
    coverage: options.size,
  }
}
