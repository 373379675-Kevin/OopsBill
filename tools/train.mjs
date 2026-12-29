// Offline supervised learning. Run with Node 20+ from any directory.
import { writeFileSync } from 'node:fs'
import { catalog } from '../src/catalog.js'
import { offers, solve, validate, greedy } from '../src/engine.js'

const H = 20, CLASSES = 81, TRAIN = 5000, TEST = 1000
const EPOCHS = 30, BATCH = 64
const models = {}

// These functions are also emitted into the browser module. A price schedule
// change requires retraining. Copy edits do not change the game economics.
function rules(story) {
  return JSON.stringify(story.rounds.map(r => r.options.map(o => [
    o.id, o.price, o.spread ?? 0, o.later ?? 0, (o.mods ?? []).map(m => [m.if, m.delta])
  ])))
}

function prices(story, seed) {
  // The zero prefix only opens each menu. No adjusted price is used as input.
  return [[], [0], [0, 0], [0, 0, 0]].flatMap(path => offers(story, seed, path).map(o => o.base))
}

function features(base, center) {
  const x = base.map((v, i) => (v - center[i]) / 4)
  // A common shift in one round adds exactly the same cost to every route.
  for (let j = 0; j < 12; j += 3) {
    const mean = (x[j] + x[j + 1] + x[j + 2]) / 3
    for (let i = j; i < j + 3; i++) x[i] -= mean
  }
  return x
}

function forward(x, w, hidden, logits) {
  let k = 0
  for (let j = 0; j < H; j++) {
    let z = w[k++]
    for (let i = 0; i < 12; i++) z += w[k++] * x[i]
    hidden[j] = z < 0 ? 0.1 * z : z
  }
  let best = 0
  for (let j = 0; j < CLASSES; j++) {
    let z = w[k++]
    for (let i = 0; i < H; i++) z += w[k++] * hidden[i]
    logits[j] = z
    if (z > logits[best]) best = j
  }
  return best
}

function rival(story, seed) {
  const model = Object.hasOwn(models, story.id) && models[story.id]
  if (!model || model.rules !== rules(story)) throw Error('No trained rival for these story rules')
  const x = features(prices(story, seed), model.center)
  const prediction = forward(x, model.w, new Float64Array(H), new Float64Array(CLASSES))
  const path = [...prediction.toString(3).padStart(4, '0')].map(Number)
  // The four choices are final before we look up any fees or discounts.
  let total = 0
  for (let r = 0; r < 4; r++) {
    const o = offers(story, seed, path.slice(0, r))[path[r]]
    total += o.now + o.later
  }
  return { total, path }
}

function samples(story, center, prefix, count, seen) {
  const rows = []
  for (let i = 0; rows.length < count; i++) {
    if (i >= count * 20) throw Error('Insufficient price diversity')
    const seed = prefix + i
    const base = prices(story, seed)
    // Match duplicates after preprocessing too, including common price shifts.
    const key = base.map((price, j) => price - base[j - j % 3]).join(',')
    if (seen.has(key)) continue
    seen.add(key)
    const { path, total } = solve(story, seed)
    const label = parseInt(path.join(''), 3)
    rows.push({ x: features(base, center), label, total, seed })
  }
  return rows
}

function fit(rows) {
  let state = 273727
  const random = () => (state = state * 16807 % 2147483647) / 2147483647
  const size = H * 13 + CLASSES * (H + 1)
  const w = Float64Array.from({ length: size }, () => (random() - 0.5) * 0.65)
  const grad = new Float64Array(size)
  const moment = new Float64Array(size), variance = new Float64Array(size)
  const h = new Float64Array(H), dh = new Float64Array(H)
  const y = new Float64Array(CLASSES)
  let step = 0
  for (let epoch = 0; epoch < EPOCHS; epoch++) {
    for (let i = rows.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      const temp = rows[i]
      rows[i] = rows[j]
      rows[j] = temp
    }
    for (let a = 0; a < rows.length; a += BATCH) {
      const end = Math.min(rows.length, a + BATCH)
      grad.fill(0)
      for (let n = a; n < end; n++) {
        const { x, label } = rows[n]
        const max = y[forward(x, w, h, y)]
        let sum = 0
        for (let i = 0; i < CLASSES; i++) {
          y[i] = Math.exp(y[i] - max)
          sum += y[i]
        }
        // Gradient of softmax cross entropy, back through the output layer.
        dh.fill(0)
        let k = 13 * H
        for (let i = 0; i < CLASSES; i++) {
          const d = y[i] / sum - (i === label ? 1 : 0)
          grad[k++] += d
          for (let j = 0; j < H; j++) {
            dh[j] += d * w[k]
            grad[k++] += d * h[j]
          }
        }
        k = 0
        for (let i = 0; i < H; i++) {
          const d = h[i] < 0 ? 0.1 * dh[i] : dh[i]
          grad[k++] += d
          for (let j = 0; j < 12; j++) grad[k++] += d * x[j]
        }
      }
      // Adam with a fixed linear learning-rate schedule.
      step++
      const lr = 0.015 * (1 - 0.9 * epoch / EPOCHS)
      const mScale = 1 / (1 - 0.9 ** step), vScale = 1 / (1 - 0.999 ** step)
      for (let k = 0; k < size; k++) {
        const d = grad[k] / (end - a)
        moment[k] = 0.9 * moment[k] + 0.1 * d
        variance[k] = 0.999 * variance[k] + 0.001 * d * d
        w[k] -= lr * moment[k] * mScale / (Math.sqrt(variance[k] * vScale) + 1e-8)
      }
    }
  }
  if (!w.every(Number.isFinite)) throw Error('Non-finite model parameters')
  return Array.from(w, value => +value.toFixed(6))
}

function evaluate(story, rows) {
  let exact = 0, optimal = 0, regret = 0, greedyRegret = 0, worse = 0
  for (const row of rows) {
    const result = rival(story, row.seed)
    const baseline = greedy(story, row.seed)
    if (parseInt(result.path.join(''), 3) === row.label) exact++
    if (result.total === row.total) optimal++
    if (result.total > baseline.total) worse++
    regret += result.total - row.total
    greedyRegret += baseline.total - row.total
  }
  return { exact, optimal, regret, greedyRegret, worse, n: rows.length }
}

if (catalog.length !== 5 || new Set(catalog.map(s => s.id)).size !== catalog.length) throw Error('Expected five distinct stories')
for (const story of catalog) {
  const errors = validate(story)
  if (errors.length) throw Error(story.id + ': ' + errors.join(', '))
}
const splits = new Map()
for (const story of catalog) {
  const center = prices(story, 'classic')
  const seen = new Set([center.map((v, j) => v - center[j - j % 3]).join(',')])
  const rows = samples(story, center, 'fit', TRAIN, seen)
  models[story.id] = { center, rules: rules(story), w: fit(rows) }
  splits.set(story, seen)
  console.log('Trained', story.id)
}

const lines = [
  '// Generated by node tools/train.mjs. Rebuild after pricing changes.',
  "import {offers} from './engine.js'",
  'const H = ' + H + ', CLASSES = ' + CLASSES,
  'const models = ' + JSON.stringify(models),
  ...[rules, prices, features, forward].map(fn => '\n' + fn.toString()),
  '\nexport ' + rival.toString(), ''
]
const source = lines.join('\n')
if (Buffer.byteLength(source) >= 200000) throw Error('Model too large')
writeFileSync(new URL('../src/rival.js', import.meta.url), source)
console.log('Model bytes:', Buffer.byteLength(source))

// Test rows and labels are first constructed after all weights are committed.
for (const story of catalog) {
  const rows = samples(story, models[story.id].center, 'holdout', TEST, splits.get(story))
  console.log(story.id, JSON.stringify(evaluate(story, rows)))
}
