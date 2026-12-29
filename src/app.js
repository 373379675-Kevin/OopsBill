import { league, roundSeed, isSlip, slipSeed } from './league.js'
import { catalog } from './catalog.js'
import { validate, offers, report, encode, decode } from './engine.js'
import { esc, icon, money, letter, num, codes, idArt, get, save, download } from './ui.js'
import { editor } from './editor.js'
import { poster } from './poster.js'
import { results, explore, duel } from './review.js'

const $ = (s) => document.querySelector(s)
const page = $('#page'),
  dialog = $('dialog')
const store = {
  lang: get('lang', 0) === 1 ? 1 : 0,
  story: catalog[0],
  path: [],
  seed: 'classic',
  pick: null,
  screen: 'home',
  custom: false,
}
const t = (zh, en) => (store.lang ? en : zh)
const tr = (pair) => esc(pair[store.lang])
const art = (id) => 'assets/' + idArt(id) + '.webp'
const dateSeed = () => new Date().toISOString().slice(0, 10)
const seedText = (s) =>
  isSlip(s)
    ? t('AI 失手局', 'Blind spots')
    : s === 'classic'
      ? t('经典', 'Classic')
      : s === dateSeed()
        ? t('今日', 'Today')
        : s
const serial = () => encode(store.story, store.seed, store.path)
const records = () => {
  const list = get('history', [])
  if (!Array.isArray(list)) return []
  return list.slice(0, 100).flatMap((s) => {
    try {
      const r = decode(s.code, catalog)
      return r.path.length === 4 && Number.isFinite(s.time) ? [{ ...r, time: s.time, code: s.code }] : []
    } catch {
      return []
    }
  })
}
function remember() {
  if (store.custom) return
  const entry = { code: serial(), time: Date.now() }
  if (store.path.length === 4) {
    const history = [
      entry,
      ...records()
        .filter((x) => x.code !== entry.code)
        .map(({ time, code }) => ({ time, code })),
    ].slice(0, 100)
    if (!save('history', history))
      toast(t('存储不可用，请复制回放码', 'Storage unavailable. Copy the replay code instead.'))
    save(key(), null)
    save('recent', null)
  } else {
    save(key(), entry.code)
    save('recent', entry.code)
  }
}
function key() {
  return 'resume.' + store.story.id + '.' + store.seed
}
function progress() {
  if (store.custom) return null
  try {
    const r = decode(get(key(), ''), catalog)
    return r.story === store.story && r.seed === store.seed && r.path.length > 0 && r.path.length < 4 ? r : null
  } catch {
    return null
  }
}
let timer
function toast(s) {
  $('#toast').textContent = s
  clearTimeout(timer)
  timer = setTimeout(() => ($('#toast').textContent = ''), 3000)
}
function modal(title, body) {
  dialog.innerHTML = `<div class="row modalhead"><h2 id="dlg-title">${title}</h2><button class="toolbtn" data-act="close" aria-label="${t('关闭', 'Close')}">${icon('x', 23)}</button></div><div class="modalbody">${body}</div>`
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}
async function copy(text, success = t('已复制', 'Copied')) {
  try {
    await navigator.clipboard.writeText(text)
    if (dialog.open) dialog.close()
    toast(success)
  } catch {
    modal(
      t('请手动复制', 'Copy this text'),
      `<textarea id="manualcopy" rows="7" readonly>${esc(text)}</textarea>`,
    )
    $('#manualcopy').select()
  }
}
const btn = (action, label, symbol = '', css = 'btn') =>
  `<button class="${css}" data-act="${action}">${symbol ? icon(symbol) : ''}${label}</button>`
// Recognize project Pages URLs only. Offline copies make no network calls.
function projectLink() {
  const user = location.hostname.match(/^([a-z0-9-]+)\.github\.io$/i)?.[1]
  const repo = location.pathname.split('/')[1]
  if (!user || !repo || !/^[a-z0-9_-][a-z0-9_.-]*$/i.test(repo) || repo === 'index.html') return ''
  return (
    '<a class="repo" href="https://github.com/' +
    user +
    '/' +
    repo +
    '" target="_blank" rel="noopener noreferrer">' +
    icon('star', 16) +
    ' Star on GitHub</a>'
  )
}
function display(screen, reset = true) {
  if (dialog.open) dialog.close()
  store.screen = screen
  document.documentElement.lang = t('zh-CN', 'en')
  document.title = 'OopsBill · ' + t('冤枉钱挑战', 'Spend wisely')
  $('header').innerHTML =
    `<button class="brand" data-act="home"><img src="assets/ticket.svg" alt="">OopsBill</button>
  <nav class="nav">${[
    ['home', t('挑战大厅', 'Play')],
    ['league', t('人机赛场', 'VS AI')],
    ['history', t('我的账本', 'Receipts')],
    ['editor', t('剧本工坊', 'Workshop')],
  ]
    .map(
      ([s, n]) =>
        `<button class="${s === screen || (s === 'home' && ['game', 'result'].includes(screen)) ? 'active' : ''}" data-act="${s}">${n}</button>`,
    )
    .join('')}</nav>
  <div class="tools">${btn('help', t('玩法', 'How to play'), 'info', '')}${btn('lang', t('EN', '中文'), 'globe', '')}</div>`
  $('footer').innerHTML =
    `<span class="mono">OOPSBILL &nbsp;/&nbsp; v0.1 &nbsp;·&nbsp; ${t('虚构场景，无真实消费', 'Fictional scenarios · No real purchases')}</span>${projectLink()}<div class="inline">${btn('load', t('输入挑战码', 'Enter code'), 'ticket', '')} &nbsp; ${btn('method', t('评分规则', 'Scoring'), 'book', '')}</div>`
  if (screen === 'home') home()
  if (screen === 'history') historyPage()
  if (screen === 'league')
    league({ ...store, root: page, t, tr, art, btn, dateSeed, records: records(), modes })
  if (screen === 'game') game()
  if (screen === 'result') results({ ...store, root: page, t, tr, art, btn })
  if (screen === 'editor')
    editor({
      root: page,
      story: store.story,
      lang: store.lang,
      toast,
      play(story) {
        const errors = validate(story)
        if (errors.length) return toast(errors[0])
        Object.assign(store, { custom: true, story, seed: 'classic', path: [], pick: null })
        display('game')
      },
    })
  if (reset) {
    window.scrollTo(0, 0)
    page.focus({ preventScroll: true })
  }
}
function modes() {
  return (
    '<div class="tabs">' +
    [
      ['classic', t('经典模式', 'Classic'), 'stack', store.seed === 'classic'],
      ['daily', t('每日挑战', 'Daily'), 'calendar', store.seed === dateSeed()],
      ['slip', t('AI 失手局', 'Blind spots'), 'robot', isSlip(store.seed)],
    ]
      .map(([a, n, i, on]) => btn(a, n, i, on ? 'active' : ''))
      .join('') +
    '</div>'
  )
}
function home() {
  const { story, seed } = store,
    classic = seed === 'classic',
    daily = seed === dateSeed()
  const index = catalog.indexOf(story),
    left = progress()
  const played = new Set(
    records()
      .filter((r) => r.seed === roundSeed(r.story, seed))
      .map((r) => r.story.id),
  )
  page.innerHTML = `<div class="row head wrap">
    <div><h1>${t('100 元，能剩多少？', 'How far can ¥100 go?')}</h1>
    <p>${isSlip(seed) ? t('专挑本地模型算错的价目表。每个故事，都有机会赢它。', 'Hand-picked mistakes from our local model. You can beat it in every story.') : t('走完四站，把现在付的和以后扣的都算上，找出最省钱的路线。', 'Four stops. One budget. Find the lowest total, including deferred fees.')}</p></div>
    ${modes()}</div>
    <section class="hero"><div class="art"><img src="${art(story.id)}" alt="${tr(story.title)}"></div>
      <div class="ticketinfo">
        <div class="row"><span class="kicker red">${icon('ticket', 20)} STORY &nbsp;${num(index + 1)} / ${num(catalog.length)}</span><span class="barcode" aria-hidden="true"></span></div>
        <div><h2>${tr(story.title)}</h2><p>${tr(story.desc)}</p></div>
        <div><div class="inline specs"><span class="inline">${icon('wallet')}${t('预算', 'Budget')} <strong>${money(story.budget)}</strong></span><span class="inline">${icon('route')}${t('4 站', '4 stops')}</span><span class="inline">${icon('clock')}${t('约 3 分钟', '~3 min')}</span></div>
        <div class="inline">${btn(left ? 'resume' : 'start', (left ? t('继续第 ' + (left.path.length + 1) + ' 站', 'Resume stop ' + (left.path.length + 1)) : t('开始挑战', 'Start challenge')) + icon('right', 21), '', 'btn primary big grow')}
        <button class="btn big" data-act="reroll" aria-label="${t('随机换一组价格', 'Shuffle prices')}" title="${t('随机换一组价格', 'Shuffle prices')}">${icon('dice', 20)}</button></div>
        ${!classic || left ? `<div class="row mt small sub wrap"><span class="mono">${daily ? 'UTC ' : classic ? '' : '#'}${esc(seed)}</span>${left ? btn('start', t('从头玩', 'Start over'), 'replay', 'textbtn') : btn('invite', t('邀好友同题', 'Invite a friend'), 'ticket', 'textbtn')}</div>` : ''}
        </div>
      </div>
    </section>
    <section class="catalogue"><div class="row"><h2>${t('换个故事', 'More stories')}</h2><span class="sub small">${t('本组已完成', 'Completed')} &nbsp;<b class="mono">${played.size} / ${catalog.length}</b></span></div>
    <div class="deck">${catalog.map((s, i) => (s === story ? '' : `<button class="cover" data-act="select" data-i="${i}"><span class="art"><img src="${art(s.id)}" alt=""><span class="badge">${played.has(s.id) ? icon('check', 14) : num(i + 1)}</span></span><span class="row"><span>${tr(s.title)}</span>${icon('upRight', 17)}</span></button>`)).join('')}</div></section>`
}
function game() {
  const { story, seed, path, pick, custom } = store
  const r = path.length,
    round = story.rounds[r],
    menu = offers(story, seed, path)
  page.innerHTML = `<div class="row toolbar"><div class="inline">${btn(custom ? 'editor' : 'home', custom ? t('工坊', 'Workshop') : t('大厅', 'Lobby'), 'left', 'textbtn')}<span class="sub mono">/ &nbsp;${tr(story.title)}</span></div>${btn('menu', t('全程价目表', 'All prices'), 'book', 'textbtn')}</div>
    <div class="game"><section>
    <div class="art scene"><img src="${art(story.id)}" alt=""><div><span class="mono">STOP ${num(r + 1)} &nbsp;/&nbsp; 04</span><h2>${tr(round.title)}</h2></div></div>
    <div class="stops">${story.rounds.map((a, i) => `<span class="${i < r ? 'past' : i === r ? 'current' : ''}">${i < r ? icon('check', 15) : num(i + 1)} ${tr(a.title)}</span>`).join('')}</div>
    <p class="task">${tr(round.task)}</p>
    <div class="choices">${menu
      .map(
        (
          o,
          i,
        ) => `<button data-act="pick" data-i="${i}" aria-pressed="${i === pick}" class="choice ${i === pick ? 'selected' : ''}"><span class="letter">${letter(i)}</span>
      <span class="grow wraptext"><strong>${tr(o.name)}</strong>
      <small>${tr(o.note)}${o.perk ? ' · ' + tr(o.perk) : ''}</small>
      ${o.applied.map((m) => `<small class="${m.delta < 0 ? 'green' : 'red'}">${tr(m.label)} ${m.delta > 0 ? '+' : ''}${money(m.delta)} ${t('已计入', 'included')}</small>`).join('')}</span>
      <span class="value">${o.base === o.now ? '' : `<del>${money(o.base)}</del>`}<b>${money(o.now)}</b>${o.later ? `<small>+ ${money(o.later)} ${t('后付', 'later')}</small>` : ''}</span></button>`,
      )
      .join('')}</div>
    <div class="row actionbar"><span class="sub small">${t('确认后进入下一站', 'Confirm to lock in')}</span><button class="btn dark big" id="confirm" data-act="confirm" ${pick === null ? 'disabled' : ''}>${r === 3 ? t('结算账单', 'Check out') : t('确认选择', 'Confirm')} ${icon('right', 19)}</button></div>
    </section><aside id="ledger" aria-live="polite"></aside></div>`
  ledger()
}
function ledger() {
  const { story, seed, path, pick } = store,
    bill = report(story, seed, path)
  const left = story.budget - bill.total,
    chosen = offers(story, seed, path)[pick]
  $('#ledger').innerHTML =
    `<div class="bill"><div class="row"><b class="caps">OopsBill / ${t('随身账单', 'Receipt')}</b>${icon('receipt')}</div>
  <div class="dash"></div><div class="row"><span class="sub">${t('初始预算', 'Opening budget')}</span><b class="mono">${money(story.budget)}</b></div>
  ${bill.steps.map(({ choice: o }, i) => `<div class="row"><span>${num(i + 1)} &nbsp; ${tr(o.name)}</span><b>${money(o.now + o.later)}</b></div>`).join('')}
  ${!path.length ? `<p class="sub small">${t('尚未记账', 'No purchases yet')}</p>` : ''}
  <div class="dash"></div>
  <div class="row sub"><span>${t('已付', 'Paid now')}</span><b>${money(bill.now)}</b></div>
  <div class="row sub"><span>${t('待扣', 'Due later')}</span><b>${money(bill.later)}</b></div>
  <div class="row"><b>${t('可用余额', 'Available')}</b><b class="sum ${left < 0 ? 'red' : ''}">${money(left)}</b></div>
  ${chosen ? `<div class="pending"><div class="row"><b>${t('本次合计', 'This choice')}</b><b>${money(chosen.now + chosen.later)}</b></div><div class="row red"><span>${t('确认后余额', 'After confirmation')}</span><b>${money(left - chosen.now - chosen.later)}</b></div></div>` : ''}
  <div class="barcode stamp"></div><div class="mono center sub small">${esc(seed)}</div></div>
  <div class="inline wrap mt sub small">${icon('info', 16)}${t('待扣已从余额中预留，超支也能完成。', 'Balance reserves all deferred fees. Overspending is allowed.')}</div>`
}
function prices() {
  const { story, seed, path } = store
  const names = Object.fromEntries(story.rounds.flatMap((r) => r.options.map((o) => [o.id, tr(o.name)])))
  modal(
    t('全程价目表', 'Full price list'),
    `<p class="sub mb">${t('以下是各站原价。符合条件的调整会叠加，后付费用单独计算。', 'Base prices before adjustments. All qualifying adjustments stack. Deferred charges are extra.')}</p>` +
      story.rounds
        .map(
          (
            r,
            i,
          ) => `<details ${i === path.length ? 'open' : ''}><summary>${num(i + 1)} &nbsp; ${tr(r.title)}</summary>
    <p class="small sub">${tr(r.task)}</p>${offers(story, seed, Array(i).fill(0))
      .map(
        (
          o,
        ) => `<div class="mt"><div class="row"><strong>${tr(o.name)}</strong><b>${money(o.base)} ${o.later ? ' + ' + money(o.later) + t(' 后付', ' later') : ''}</b></div>
    <div class="sub small">${tr(o.note)} ${o.perk ? tr(o.perk) : ''}</div>
    ${(o.mods || []).map((m) => `<p class="green small">${m.if.map((id) => (id[0] === '!' ? t('未选 ', 'No ') + names[id.slice(1)] : names[id])).join(' + ')} → ${tr(m.label)} ${m.delta > 0 ? '+' : ''}${money(m.delta)}</p>`).join('')}</div>`,
      )
      .join('')}</details>`,
        )
        .join(''),
  )
}

function historyPage() {
  const rows = records(),
    bills = rows.map((r) => report(r.story, r.seed, r.path))
  page.innerHTML = `<div class="row head wrap"><div><h1>${t('我的账本', 'My receipts')}</h1><p>${t('仅保留本机最近 100 条不同路线。相同的重玩会更新日期。', 'Up to 100 distinct routes on this device. Replays refresh the date.')}</p></div>${btn('load', t('导入回放', 'Open replay'), 'ticket')}</div>
    ${
      !rows.length
        ? `<div class="panel center"><h3>${t('第一张小票还在等你', 'Ready for your first receipt?')}</h3><p class="sub mt mb">${t('完成一个故事，就能回来查看每笔消费。', 'Finish a story to see the breakdown here.')}</p>${btn('home', t('去挑战', 'Choose a story'), 'right', 'btn primary')}</div>`
        : `<div class="grid list">${rows.map(({ story, seed, time, code }, i) => `<button class="historyitem" data-act="open" data-code="${code}"><img src="${art(story.id)}" alt=""><div class="grow"><h3>${tr(story.title)}</h3><div class="sub small wraptext">${new Date(time).toLocaleDateString(t('zh-CN', 'en'))} · ${esc(seedText(seed))}</div></div><div class="right"><strong>${money(bills[i].total)}</strong><div class="small ${bills[i].regret ? 'red' : 'green'}">${bills[i].regret ? t('多花 ', 'Extra ') + money(bills[i].regret) : t('最优路线', 'Optimal')}</div></div>${icon('right')}</button>`).join('')}</div>
    <div class="row mt">${btn('exportlog', t('导出账本', 'Export receipts'), 'download', 'textbtn')}${btn('clear', t('清空记录', 'Clear history'), '', 'textbtn sub')}</div>`
    }`
}
function help(method = false) {
  const guide = [
    [
      t('01 / 每站只选一次', '01 / One choice per stop'),
      t(
        '四站三选一，所有选项都能完成任务。可以先翻全程价目表，算好后再确认。每个剧本单独结算。',
        'Make one of three valid choices at each stop. You can open the entire price list before committing. Each story is scored separately.',
      ),
    ],
    [
      t('02 / 看清后付和联动', '02 / Read the terms'),
      t(
        '大数字是这一步的即时价，满足条件的折扣和加价已计入。后付标在下方，单独收一次。余额提前预留了后付金额。',
        'The big price includes any active adjustments. Deferred charges are listed below it and counted once. Your balance reserves them immediately.',
      ),
    ],
    [
      t('03 / 目标是最低总价', '03 / Minimize the final bill'),
      t(
        '预算是参照线，超支仍能完成。经典模式价格固定，每日模式在世界协调时零点换价，骰子会给你一组新的价格。',
        'The budget is a reference, not a spending limit. Classic prices stay fixed. Daily prices change at midnight UTC. The dice roll a new price sheet.',
      ),
    ],
    [
      t('04 / 邀请朋友或 AI', '04 / Try a head-to-head'),
      t(
        '结算后分享不含答案的挑战码，或把题面交给 AI 作答。平台不会自动联网，所有分数均在本机计算。',
        'Send a challenge code without your answers, or copy the puzzle into an AI chat. Nothing is sent automatically. Scores are calculated locally.',
      ),
    ],
  ]
  const scoring = [
    [
      t('总价', 'Final bill'),
      t(
        '四笔即时支出加四笔后付金额。游戏会逐一计算 81 条路线，所有达到最低总价的路线都算最优。',
        'Add up four immediate payments and four deferred charges. Every route tied for the minimum among 81 routes is optimal.',
      ),
    ],
    [
      t('多花的钱归在哪一站？', 'Which stop cost you extra?'),
      t(
        '保留之前做的选择不动，再看本次确认前后，全程最低可能花费涨了多少。假设确认前最低能花 82 元，确认后即使后面全选对也要 86 元，这一站就记 4 元。每站相加正好等于最终多花的钱。',
        'Keep earlier picks fixed. If the cheapest reachable total rises from ¥82 to ¥86 after a choice, this stop adds ¥4. These increases sum exactly to your final excess spend.',
      ),
    ],
    [
      t('对手怎么选？', 'Comparison rules'),
      t(
        '“只看眼前”每站都挑即时价最低的选项，同价选靠前的。它是固定规则。本地模型根据 12 个标价预测整条路线。外部 AI 的成绩按你导入的答案核算。',
        'The short-sighted rule picks the lowest immediate price and breaks ties in menu order. Our local model predicts a route from 12 prices. External AI scores use the answers you import.',
      ),
    ],
    [
      t('回放的边界', 'Limits of replays'),
      t(
        '回放码记录剧本、价格种子和选项。重放会重新计算账单。校验能发现错字或剧本版本不一致，不能证明身份或防作弊。',
        'A replay encodes the story, seed and choices. Totals are recomputed. A checksum detects typos or changed stories. Anyone can generate a code.',
      ),
    ],
  ]
  modal(
    method ? t('怎么算分', 'Scoring') : t('玩法说明', 'How to play'),
    (method ? scoring : guide).map(([a, b]) => `<h3>${a}</h3><p class="sub">${b}</p>`).join('') +
      `<div class="mt">${btn(method ? 'help' : 'method', method ? t('玩法说明', 'How to play') : t('查看评分规则', 'Scoring rules'), 'right', 'textbtn')}</div>`,
  )
}
function loadCode(value) {
  try {
    const code = value.trim().split('#ob=').pop()
    const r = decode(code, catalog)
    Object.assign(store, r, { custom: false, pick: null })
    display(r.path.length === 4 ? 'result' : 'game')
  } catch {
    const msg = t('挑战码无效，或剧本版本已更新。', 'Invalid code or different story version.')
    if ($('#loadError')) $('#loadError').textContent = msg
    else toast(msg)
  }
}
function share(replay) {
  const code = encode(store.story, store.seed, replay ? store.path : [])
  const url =
    location.protocol.startsWith('http') && !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
      ? location.href.split('#')[0] + '#ob=' + code
      : ''
  modal(
    replay ? t('分享回放', 'Share replay') : t('邀请同题挑战', 'Challenge a friend'),
    `<p class="sub">${replay ? t('包含你的路线和结果。', 'Includes your route and score.') : t('对方将拿到相同的价格和任务，看不到你的答案。', 'Same story and prices. Your choices stay hidden.')}</p>
    <p>${t('在页底的「输入挑战码」打开。', 'Open via “Enter code” in the footer.')}</p>
    <input class="full mono mt" aria-label="Code" readonly value="${code}"><div class="inline mt wrap">${btn('copycode', t('复制代码', 'Copy code'), 'copy', 'btn primary')}${url ? btn('copyurl', t('复制链接', 'Copy link'), 'ticket') : ''}</div>`,
  )
  $('[data-act="copycode"]').onclick = () => copy(code)
  if (url) $('[data-act="copyurl"]').onclick = () => copy(url)
}
function fresh(seed = store.seed) {
  Object.assign(store, { seed, path: [], pick: null })
  display('game')
}
function choose(i) {
  if (store.screen !== 'game' || !(i >= 0 && i < 3)) return
  store.pick = i
  document.querySelectorAll('.choice').forEach((b, j) => {
    b.classList.toggle('selected', i === j)
    b.setAttribute('aria-pressed', String(i === j))
  })
  $('#confirm').disabled = false
  ledger()
}
function confirmChoice() {
  if (store.screen !== 'game' || store.pick === null) return
  store.path.push(store.pick)
  store.pick = null
  remember()
  display(store.path.length < 4 ? 'game' : 'result')
}
const actions = {
  home() {
    if (store.custom) Object.assign(store, { story: catalog[0], seed: 'classic', custom: false })
    display('home')
  },
  editor() {
    display('editor')
  },
  history() {
    display('history')
  },
  lang() {
    store.lang = 1 - store.lang
    save('lang', store.lang)
    display(store.screen, false)
  },
  close() {
    dialog.close()
  },
  help() {
    help()
  },
  method() {
    help(true)
  },
  menu: prices,
  classic() {
    store.seed = 'classic'
    display(store.screen)
  },
  daily() {
    store.seed = dateSeed()
    display(store.screen)
  },
  slip() {
    store.seed = slipSeed(store.story)
    display(store.screen)
  },
  league() {
    if (store.custom) Object.assign(store, { story: catalog[0], seed: 'classic', custom: false })
    display('league')
  },
  round(el) {
    store.story = catalog[+el.dataset.i]
    store.seed = roundSeed(store.story, store.seed)
    actions.resume()
  },
  model() {
    modal(
      t('认识你的对手', 'Meet the local rival'),
      '<h3>' +
        t('从 25,000 道练习题学习', 'Trained on 25,000 price sheets') +
        '</h3><p>' +
        t(
          '每个故事有一个小型神经网络。训练时，它从 5,000 组变价中学习最低价路线。比赛时，它只读 12 个基础价格，一次选完四站，不读取你的选择。',
          'Each story has a small neural network trained to choose an optimal route on 5,000 price sheets. At play time it sees only the 12 base prices, never your decisions.',
        ) +
        '</p><h3>' +
        t('为什么会失手？', 'Why does it miss?') +
        '</h3><p>' +
        t(
          '价格接近时，几元的变动就能让另一条路线胜出。它擅长这五套固定规则，不会读剧本文字，也不代表通用大模型。评分器会另外算完 81 条路线。',
          'Small price changes can flip the best route. These five specialists do not read text or represent general language models. An independent scorer checks all 81 routes.',
        ) +
        '</p><h3>' +
        t('能赢它吗？', 'Can you beat it?') +
        '</h3><p>' +
        t(
          '经典五场模型都选对了，打平就是满分。想挑战它的弱点，请选 AI 失手局。',
          'It solves every classic story. A tie is perfect. For a winnable challenge, try Blind spots.',
        ) +
        '</p>',
    )
  },
  reroll() {
    store.seed = 'r' + Math.random().toString(36).slice(2, 9)
    display(store.screen)
    toast(t('已换一组价格', 'New price sheet'))
  },
  select(el) {
    store.story = catalog[+el.dataset.i]
    store.seed = roundSeed(store.story, store.seed)
    display('home')
  },
  start() {
    fresh()
  },
  resume() {
    const r = progress()
    if (!r) return fresh()
    Object.assign(store, r, { pick: null })
    display('game')
  },
  pick(el) {
    choose(+el.dataset.i)
  },
  confirm: confirmChoice,
  next() {
    const idx = (catalog.indexOf(store.story) + 1) % catalog.length
    store.story = catalog[idx]
    store.seed = roundSeed(store.story, store.seed)
    store.custom = false
    display('home')
  },
  invite() {
    share(false)
  },
  share() {
    share(true)
  },
  open(el) {
    loadCode(el.dataset.code)
  },
  load() {
    modal(
      t('输入挑战码', 'Enter code'),
      `<form id="loadcode"><label>${t('挑战码、回放码或链接', 'Challenge, replay code or link')}<input name="code" required autofocus maxlength="1500" autocomplete="off" placeholder="v1.…"></label><p class="error mt" id="loadError" role="alert"></p><button class="btn primary mt">${t('打开', 'Open')} ${icon('right')}</button></form>`,
    )
    $('#loadcode').onsubmit = (e) => {
      e.preventDefault()
      loadCode(e.target.elements.code.value)
    }
  },
  clear() {
    modal(
      t('清空本机账本？', 'Clear local history?'),
      `<p>${t('已完成的记录会被清除。进行中的游戏和工坊草稿会保留。', 'Completed receipts will be removed. Drafts and ongoing games will remain.')}</p><div class="inline mt">${btn('close', t('取消', 'Cancel'))}${btn('erase', t('确认清空', 'Clear records'), '', 'btn primary')}</div>`,
    )
  },
  erase() {
    save('history', [])
    display('history')
  },
  exportlog() {
    download(
      'OopsBill-receipts.json',
      JSON.stringify(
        records().map(({ story, seed, path, code, time }) => ({
          story: story.id,
          seed,
          path,
          code,
          time,
          total: report(story, seed, path).total,
        })),
        null,
        2,
      ),
      'application/json',
    )
  },
  explore() {
    explore({ ...store, t, tr, modal, btn })
  },
  duel() {
    duel({ ...store, t, tr, modal, btn, copy })
  },
  async poster(el) {
    const { story, seed, path, lang } = store
    el.disabled = true
    try {
      const blob = await poster({
        story,
        seed,
        path,
        lang,
        art: art(story.id),
        report: report(story, seed, path),
        challenge: store.custom ? null : encode(story, seed, []),
      })
      if (!(blob instanceof Blob)) throw Error('Missing poster')
      download(`OopsBill-${story.id}-${seed}.png`, blob)
    } catch (err) {
      console.error(err)
      toast(t('图片生成失败，请用离线版或本地服务器。', 'Use the offline build or a local server.'))
    } finally {
      el.disabled = false
    }
  },
}
document.addEventListener('click', (e) => {
  const el = e.target.closest('button[data-act]')
  if (el && !el.disabled && Object.hasOwn(actions, el.dataset.act)) actions[el.dataset.act](el)
})
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey || dialog.open || store.screen !== 'game' || e.repeat) return
  const i = 'abc'.indexOf(e.key.toLowerCase())
  if (i !== -1) {
    choose(i)
    $('#confirm').focus({ preventScroll: true })
  }
  if (e.key === 'Enter' && e.target === document.body) confirmChoice()
})
dialog.onclick = (e) => {
  if (e.target === dialog) {
    const r = dialog.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close()
  }
}
function route() {
  if (location.hash.startsWith('#ob=')) {
    const code = location.hash.slice(4)
    try {
      window.history.replaceState(null, '', location.pathname + location.search)
    } catch {}
    loadCode(code)
  }
}
window.addEventListener('hashchange', route)
try {
  const last = decode(get('recent', ''), catalog)
  if (last.path.length < 4) Object.assign(store, { story: last.story, seed: last.seed })
} catch {}
display('home')
route()
