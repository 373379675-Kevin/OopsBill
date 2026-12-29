import { rival } from './rival.js'
import { report, offers, encode } from './engine.js'
import { icon, num, letter, money, codes, esc } from './ui.js'

function enumerate(story, seed) {
  const collection = []
  function visit(path, subtotal) {
    if (path.length === 4) {
      collection.push({ path, total: subtotal })
      return
    }
    offers(story, seed, path).forEach((o, i) => visit([...path, i], subtotal + o.now + o.later))
  }
  visit([], 0)
  return collection
}

function comparison({ story, seed, path, bill, step, i, t, tr }) {
  const menu = offers(story, seed, path.slice(0, i))
  const paid = bill.steps.slice(0, i).reduce((sum, s) => sum + s.choice.now + s.choice.later, 0)
  const cost = menu.map((o) => o.now + o.later)
  const later = step.alternatives.map((total, k) => total - cost[k] - paid)
  const best = step.bestIndex,
    mine = step.index
  const upfront = cost[best] - cost[mine],
    future = later[mine] - later[best]
  const reason =
    step.regret > 0 && upfront > 0
      ? t(
          `换成「${tr(menu[best].name)}」要先多花 ${money(upfront)}，后面却能少付 ${money(future)}，全程反而省 ${money(step.regret)}。`,
          `Choosing ${tr(menu[best].name)} costs ${money(upfront)} more here but saves ${money(future)} at later stops, for a net saving of ${money(step.regret)}.`,
        )
      : step.regret > 0 && future < 0
        ? t(
            `选「${tr(menu[best].name)}」本站可省 ${money(-upfront)}。即使后面多付 ${money(-future)}，仍能省 ${money(step.regret)}。`,
            `Choosing ${tr(menu[best].name)} saves ${money(-upfront)} here. Even with ${money(-future)} more at later stops, you keep ${money(step.regret)}.`,
          )
        : step.regret > 0
          ? t(
              `当时改选「${tr(menu[best].name)}」，全程最低价可以再降 ${money(step.regret)}。`,
              `Choosing ${tr(menu[best].name)} would have lowered the best possible bill by ${money(step.regret)}.`,
            )
          : t(
              '在前面选择已定的情况下，这一步保留了最低价。',
              'Given your earlier picks, this choice keeps the best possible bill in reach.',
            )
  return `<p>${reason}</p>
    <p class="sub small gapline">${t(`此前花费 ${money(paid)}。本站含后付，后续按最省组合计算。`, `Already committed ${money(paid)}. This stop includes fees. Remaining stops are optimized.`)}</p>
    <table class="compare"><thead><tr><th>${t('选项', 'Option')}</th><th>${t('本站', 'Here')}</th><th>${t('后续', 'Rest')}</th><th>${t('全程', 'Total')}</th></tr></thead><tbody>
    ${menu.map((o, k) => `<tr class="${mine === k ? 'mine' : ''}"><td>${letter(k)} · ${tr(o.name)} ${mine === k ? icon('check', 14) : ''}</td><td>${money(cost[k])}</td><td>${money(later[k])}</td><td class="${step.alternatives[k] === step.alternatives[best] ? 'green' : ''}"><b>${money(step.alternatives[k])}</b></td></tr>`).join('')}</tbody></table>`
}

export function results({ root, story, seed, path, tr, t, btn, art, custom }) {
  const bill = report(story, seed, path),
    diff = bill.regret
  const list = enumerate(story, seed),
    worse = list.filter((x) => x.total > bill.total).length
  const max = Math.max(...list.map((x) => x.total))
  const worstStep = bill.steps.reduce((a, b) => (a.regret >= b.regret ? a : b))
  const lines = [
    [t('你的路线', 'Your route'), bill.total, path, 'player'],
    [t('只看眼前', 'Cheapest now'), bill.greedy.total, bill.greedy.path, 'short'],
    [t('全程最优', 'Optimal'), bill.optimal.total, bill.optimal.path, 'opt'],
  ]
  const ai = custom ? null : rival(story, seed)
  if (ai) lines.splice(1, 0, [t('本地模型', 'Local AI'), ai.total, ai.path, 'ai'])
  const gap = ai ? ai.total - bill.total : 0
  root.innerHTML = `<div class="row toolbar wrap">${btn(custom ? 'editor' : 'home', custom ? t('工坊', 'Workshop') : t('大厅', 'Lobby'), 'left', 'textbtn')}<span class="mono sub wraptext">${tr(story.title)} &nbsp;/&nbsp; ${esc(seed)}</span></div>
  <div class="game receipt-page"><section>
  <div class="art scene done"><img src="${art(story.id)}" alt=""><div><span class="kicker">${t('结算完成', 'CHECKOUT')} &nbsp; / &nbsp; 04 of 04</span><h1>${diff ? t('多花了 ' + money(diff), 'You spent ' + money(diff) + ' extra') : t('一分也没多花', 'A perfect bill')}</h1>
  <p>${t('在 81 条路线里，你比其中 ' + worse + ' 条更省钱。', 'You spent less than ' + worse + ' of the 81 possible routes.')}</p></div></div>
  <div class="panel mt"><div class="row wrap mb"><h2>${t('同场比价', 'Same prices, different plans')}</h2>${btn('method', t('怎么算', 'Scoring'), 'info', 'textbtn sub')}</div>
  ${lines.map(([label, total, way, cl]) => `<div class="costline ${cl}"><span>${label}</span><div><div class="meter"><i style="width:${(100 * total) / (max || 1)}%"></i></div></div><span class="mono">${codes(way)}</span><b>${money(total)}</b></div>`).join('')}
  ${ai ? `<div class="row ai-note wrap"><b>${gap === 0 ? t('你与本地模型打平', 'You tied the local AI') : gap > 0 ? t('你比本地模型少花 ', 'You beat the local AI by ') + money(gap) : t('本地模型比你少花 ', 'The local AI saved ') + money(-gap)}</b>${btn('model', t('了解模型', 'About the AI'), 'robot', 'textbtn')}</div>` : ''}
  <div class="inline mt wrap">${btn('explore', t('探索 81 条路线', 'Explore 81 routes'), 'route', 'btn dark')}${btn('duel', t('挑战外部 AI', 'Bring an AI'), 'robot')}</div></div>
  <div class="row mt mb"><h2>${t('哪一步花多了？', 'Where the money went')}</h2></div>
  <div class="panel breakdown">
  ${bill.steps
    .map((step, i) => {
      const round = story.rounds[i]
      return `<details ${step === worstStep ? 'open' : ''}><summary><div class="row"><div class="inline"><span class="tag">${num(i + 1)}</span><b>${tr(round.title)}</b></div><span class="inline ${step.regret ? 'red' : 'green'}">${step.regret ? '+' + money(step.regret) : t('没多花', 'Optimal')} ${icon('down', 16)}</span></div></summary>
    ${comparison({ story, seed, path, bill, step, i, t, tr })}
    <p class="insight"><b>${tr(round.tag)}</b> &nbsp; ${tr(round.insight)}</p></details>`
    })
    .join('')}</div></section>
  <aside><div class="bill">
    <div class="row"><b class="caps">OOPSBILL / ${t('消费小票', 'Receipt')}</b>${icon('receipt')}</div><div class="dash"></div>
    ${bill.steps.map(({ choice: o }, i) => `<div class="row"><div class="grow wraptext">${num(i + 1)} &nbsp; ${tr(o.name)}${o.later ? `<div class="sub small">${money(o.now)} + ${money(o.later)} ${t('后付', 'later')}</div>` : ''}</div><b>${money(o.now + o.later)}</b></div>`).join('')}
    <div class="dash"></div>
    <div class="row sub"><span>${t('即时支出', 'Paid now')}</span><b>${money(bill.now)}</b></div>
    <div class="row sub"><span>${t('后付支出', 'Deferred')}</span><b>${money(bill.later)}</b></div>
    <div class="row"><b>${t('总计', 'Total')}</b><b class="sum">${money(bill.total)}</b></div>
    <div class="row sub"><span>${t('预算结余', 'Balance')}</span><b>${money(story.budget - bill.total)}</b></div>
    <div class="barcode stamp"></div><div class="mono center sub">${codes(path)}</div></div>
    <div class="grid mt actions">
    ${btn('poster', t('保存战报海报', 'Save poster'), 'download', 'btn primary')}
    ${custom ? '' : `<div class="inline">${btn('invite', t('邀朋友', 'Challenge'), 'ticket', 'btn grow')}${btn('share', t('发回放', 'Replay code'), 'copy', 'btn grow')}</div>`}
    ${custom ? '' : btn('league', t('人机赛场', 'Five-story cup'), 'flag', 'textbtn')}${btn('start', t('再玩一次', 'Play again'), 'replay', 'textbtn')}
    ${custom ? btn('editor', t('回工坊修改', 'Edit draft'), 'left', 'textbtn') : btn('next', t('下个故事', 'Next story'), 'right', 'textbtn')}
    </div></aside></div>`
}

// A 9 by 9 matrix, row = first two selections, column = last two.
// Each cell is a real evaluated route. Selecting one never changes saved history.
export function explore({ story, seed, path, tr, t, modal, btn }) {
  const rows = enumerate(story, seed),
    actual = report(story, seed, path)
  const low = actual.optimal.total,
    high = Math.max(...rows.map((o) => o.total))
  const idFor = (p) => p.reduce((v, n) => v * 3 + n, 0)
  const pair = (i) => letter(Math.floor(i / 3)) + letter(i % 3)
  let selection = path.slice()
  const pathIndex = idFor(path),
    best = idFor(actual.optimal.path)
  modal(
    t('路线实验室', 'Route lab'),
    `<p class="sub small mb">${t('行是前两站，列是后两站。点任意格子查看总价，或在下方切换一站。', 'Rows are the first two picks, columns the last two. Inspect a cell or change one pick below.')}</p>
    <div class="map"><i></i>${Array.from({ length: 9 }, (_, i) => `<span>${pair(i)}</span>`).join('')}
    ${rows
      .map(({ path: p, total }, i) => {
        const v = (total - low) / Math.max(1, high - low)
        return (
          (i % 9 ? '' : `<span>${pair(i / 9)}</span>`) +
          `<button class="cell ${total === low ? 'lowest' : ''}" style="--heat:${Math.round(v * 68)}%" data-cell="${i}" title="${codes(p)} · ${money(total)}" aria-label="${p.map(letter).join(' ')} ${money(total)}">${total}</button>`
        )
      })
      .join('')}</div>
    <div class="row mt small wrap"><span class="green">${t('最低', 'Low')} ${money(low)}</span><span class="red">${t('最高', 'High')} ${money(high)}</span><div class="inline">${btn('mine', t('我的', 'My route'), '', 'textbtn')}${btn('best', t('最优', 'Optimal'), '', 'textbtn')}</div></div>
    <div class="dash"></div><div class="row mb"><h3 id="compare"></h3><span id="offset" aria-live="polite"></span></div>
    <div id="mix"></div>`,
  )
  const box = document.querySelector('dialog')
  function render() {
    const bill = report(story, seed, selection),
      d = bill.total - actual.total
    box
      .querySelectorAll('[data-cell]')
      .forEach((el) => el.setAttribute('aria-pressed', String(+el.dataset.cell === idFor(selection))))
    box.querySelector('#compare').textContent = codes(selection) + '   ' + money(bill.total)
    box.querySelector('#offset').textContent = t('比原路线 ', 'vs yours ') + (d > 0 ? '+' : '') + money(d)
    box.querySelector('#offset').className = d > 0 ? 'red' : 'green'
    box.querySelector('#mix').innerHTML = bill.steps
      .map(({ choice: o }, i) => {
        const orig = actual.steps[i].choice
        const delta = o.now + o.later - orig.now - orig.later
        return `<div class="row mixrow"><div class="grow"><b>${tr(o.name)}</b> <small class="sub">${money(o.now + o.later)}</small> ${delta ? `<small class="${delta > 0 ? 'red' : 'green'}">(${delta > 0 ? '+' : ''}${money(delta)})</small>` : ''}<div class="sub small">${o.applied.map((m) => tr(m.label)).join(' · ')}</div></div>
        <div class="inline">${[0, 1, 2].map((k) => `<button data-pair="${i}${k}" aria-label="${num(i + 1)} ${tr(story.rounds[i].options[k].name)}" aria-pressed="${selection[i] === k}">${letter(k)}</button>`).join('')}</div></div>`
      })
      .join('')
    box.querySelectorAll('[data-pair]').forEach(
      (el) =>
        (el.onclick = () => {
          const [i, k] = el.dataset.pair.split('').map(Number)
          selection[i] = k
          render()
          box.querySelector(`[data-pair="${i}${k}"]`).focus({ preventScroll: true })
        }),
    )
  }
  const set = (i) => {
    selection = rows[i].path.slice()
    render()
  }
  box.querySelectorAll('[data-cell]').forEach((el) => (el.onclick = () => set(+el.dataset.cell)))
  box.querySelector('[data-act="mine"]').onclick = () => set(pathIndex)
  box.querySelector('[data-act="best"]').onclick = () => set(best)
  render()
}

// Portable, answer-free task. The optional opponent is never called implicitly.
export function duel({ story, seed, path, tr, t, lang, modal, copy, btn }) {
  const key = encode(story, seed, [])
  const task = {
    task: key,
    budget: story.budget,
    story: story.title[lang],
    stops: story.rounds.map((r, i) => ({
      goal: r.task[lang],
      offers: offers(story, seed, Array(i).fill(0)).map((o) => ({
        id: o.id,
        label: o.name[lang],
        note: o.note[lang],
        perk: o.perk?.[lang],
        base: o.base,
        later: o.later,
        mods: o.mods?.map((m) => ({ if: m.if, delta: m.delta })),
      })),
    })),
  }
  const prompt =
    t(
      '在以下虚构游戏中，每站必选一项。求四站最小总开支，可以超预算。单项成本为 base + later + 满足条件的全部 delta。if 数组中的条件必须同时满足，id 表示之前选过，!id 表示之前没选过。文字不重复计费。只返回 JSON 对象，原样复制 task 字段，choices 为按顺序选择的四个 id 字符串。',
      'For this fictional game choose one offer per stop, minimizing total spend. Overspending is allowed. Each cost is base + later + all qualifying deltas. Every condition in if must hold. An id means previously chosen, !id means previously skipped. Text adds no fees. Reply only with a JSON object with task copied verbatim and choices as a list of the four selected id strings in order.',
    ) +
    '\n' +
    JSON.stringify(task)
  modal(
    t('与 AI 对决', 'Challenge an AI'),
    `<p>${t('复制同一份题面，发给你选择的 AI，再把它返回的 JSON 粘贴到下方。题面不含你的路线和标准答案。', 'Copy the same task to any AI, then paste its JSON reply below. The task omits your picks and the solution.')}</p>
    <details class="mt"><summary>${t('检查题面', 'Inspect task')}</summary><textarea rows="6" readonly aria-label="Task">${esc(prompt)}</textarea></details>
    <div class="inline mb">${btn('copytask', t('复制题面', 'Copy prompt'), 'copy')}</div>
    <label>${t('对手的回答', 'Opponent reply')}<textarea rows="4" id="opponent" maxlength="8000" placeholder='{"task":"…","choices":["…","…","…","…"]}'></textarea></label>
    <div class="inline mt">${btn('score', t('核算对手账单', 'Score reply'), 'robot', 'btn primary')}<span class="green small" id="copied"></span></div>
    <div id="matched" class="mt" aria-live="polite"></div>
    <p class="sub small">${t('离线复算，仅核验选择与题号，不验证回答来自哪个模型。', 'Scored locally. The task and choices are checked. Model identity is unverified.')}</p>`,
  )
  const $ = (q) => document.querySelector('dialog ' + q)
  $('[data-act="copytask"]').onclick = async () => {
    try {
      await navigator.clipboard.writeText(prompt)
      $('#copied').textContent = t('已复制', 'Copied')
    } catch {
      $('details').open = true
      $('textarea').select()
      $('#copied').textContent = t('已选中，请手动复制', 'Selected. Copy manually.')
    }
  }
  $('[data-act="score"]').onclick = () => {
    const out = $('#matched')
    try {
      const data = JSON.parse(
        $('#opponent')
          .value.trim()
          .replace(/^\x60{3}(?:json)?\s*|\s*\x60{3}$/gi, ''),
      )
      if (data.task !== key || !Array.isArray(data.choices) || data.choices.length !== 4) throw Error()
      const opponent = data.choices.map((id, i) => story.rounds[i].options.findIndex((o) => o.id === id))
      const rival = report(story, seed, opponent),
        me = report(story, seed, path),
        gap = rival.total - me.total
      out.innerHTML = `<h3>${gap === 0 ? t('平局', 'Tie') : gap > 0 ? t('你少花了 ', 'You saved ') + money(gap) : t('对手少花了 ', 'Opponent saved ') + money(-gap)}</h3>
      <div class="row"><b>${t('你', 'You')}</b><span>${codes(path)} · ${money(me.total)}</span></div>
      <div class="row"><b>${t('对手', 'Opponent')}</b><span>${codes(opponent)} · ${money(rival.total)}</span></div>
      ${rival.steps.map(({ choice: o }, i) => `<div class="row small sub"><span>${num(i + 1)} ${tr(o.name)}</span><b>${money(o.now + o.later)}</b></div>`).join('')}<hr>`
    } catch {
      out.innerHTML = `<p class="error">${t('检查 JSON 格式、题号和按顺序排列的四个选项 ID。', 'Check the JSON, task key and four option IDs in order.')}</p>`
    }
  }
}
