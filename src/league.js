import { catalog } from './catalog.js'
import { report } from './engine.js'
import { rival } from './rival.js'
import { num, icon, money, esc } from './ui.js'

// A curated challenge, deliberately separate from unbiased evaluation.
const slips = {
  cinema: 'slip375',
  transit: 'slip2123',
  studio: 'slip1099',
  market: 'slip42',
  festival: 'slip36',
}
export const isSlip = (seed) => Object.values(slips).includes(seed)
export const slipSeed = (story) => slips[story.id]
export const roundSeed = (story, seed) => (isSlip(seed) ? slipSeed(story) : seed)

// Score only a player's latest completed run for each story in a price set.
// Imported or custom replays never add points.
export function leagueTable(records, seed) {
  return catalog.map((story) => {
    const run = records.find((r) => r.story === story && r.seed === roundSeed(story, seed))
    if (!run) return { story }
    const human = report(story, run.seed, run.path)
    const ai = rival(story, run.seed)
    return { story, code: run.code, human: human.total, ai: ai.total, delta: ai.total - human.total }
  })
}
export function league({ seed, root, t, tr, art, btn, records, modes }) {
  const rows = leagueTable(records, seed),
    done = rows.filter((r) => r.code),
    n = done.length
  const mine = done.reduce((s, r) => s + r.human, 0),
    ai = done.reduce((s, r) => s + r.ai, 0)
  const gap = ai - mine
  const label = !n
    ? t('尚未开赛', 'Not started')
    : gap === 0
      ? t('打平', 'Tied')
      : gap > 0
        ? t('你领先 ', 'You lead by ') + money(gap)
        : t('模型领先 ', 'Model leads by ') + money(-gap)
  root.innerHTML = `<div class="row head wrap">
    <div><h1>${t('人机五场赛', 'The five-story cup')}</h1><p>${t('同一组价格，五个故事。你能比本地模型花得更少吗？', 'Five stories, identical prices. Can you spend less than the local model?')}</p></div>
    ${modes()}
    </div>
    <section class="arena">
    <div class="duelboard">
      <div class="row"><span class="kicker">${icon('flag')} ${n === rows.length ? t('完赛', 'FINISH') : t('已完成', 'PLAYED')} ${n} / ${rows.length}</span><span class="mono">${isSlip(seed) ? 'BLIND SPOTS' : esc(seed)}</span></div>
      <div class="row duelnums"><div><span>${t('我的总支出', 'My spend')}</span><strong>${n ? money(mine) : '—'}</strong></div><span class="vs">VS</span><div class="right"><span>${t('本地模型', 'Local AI')}</span><strong>${n ? money(ai) : '—'}</strong></div></div>
      <div class="row wrap"><b class="leader">${label}</b>${btn('model', t('认识对手', 'Meet your rival'), 'robot', 'textbtn')}</div>
    </div>
    <div class="panel"><h2>${isSlip(seed) ? t('AI 失手局', 'Blind spots') : t('赛制', 'Rules')}</h2>
      ${isSlip(seed) ? '<p>' + t('五份价格表均特意选自模型的错题。每场都能赢它，请别把本组成绩当成模型的平均水平。', 'All five price sheets were selected because the model made a mistake. This set is deliberately biased.') + '</p>' : ''}
      <p>${t('每个故事有 100 元独立预算。按已完成的场次累计全价，合计花费更低的一方获胜。', 'Each story gets ¥100. Compare the sum of final bills on completed stories. Lower wins.')}</p>
      <p>${t('每场取本机账本里最近一次完成的路线。重玩可以改写成绩。导入回放和工坊试玩不计分。', 'Each story uses your latest completed run from local history. Replays can improve it. Imported scores and drafts do not count.')}</p></div>
    </section>
    <div class="row mt mb"><h2>${t('分场成绩', 'Scorecard')}</h2>${btn('reroll', t('新价格开赛', 'New prices'), 'dice', 'textbtn')}</div>
    <div class="grid list">${rows
      .map(
        ({ story, human, ai, delta, code }, i) => `<div class="historyitem match">
      <img src="${art(story.id)}" alt=""><div class="grow"><span class="caps sub">ROUND ${num(i + 1)}</span><h3>${tr(story.title)}</h3>
      <small class="sub">${code ? t('你 ', 'You ') + money(human) + ' · AI ' + money(ai) : t('完成后揭晓对手成绩', 'Rival score hidden until you finish')}</small></div>
      ${code ? `<button class="textbtn ${delta < 0 ? 'red' : 'green'}" data-act="open" data-code="${code}">${delta === 0 ? t('平局', 'Tied') : (delta > 0 ? t('少花 ', 'Saved ') : t('多花 ', 'Extra ')) + money(Math.abs(delta))} ${icon('upRight', 16)}</button>` : ''}
      <button class="btn ${code ? '' : 'dark'}" data-act="round" data-i="${i}">${code ? t('重玩', 'Retry') : t('开始', 'Play')} ${icon('right', 16)}</button>
    </div>`,
      )
      .join('')}</div>`
}
