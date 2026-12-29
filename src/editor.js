import { icon, esc, money, num, letter, download, get, save } from './ui.js'
import { validate } from './engine.js'
import { audit } from './analysis.js'

const DRAFT = 'workshop.v1'
const LIMIT = 512 * 1024
const copy = (value) => JSON.parse(JSON.stringify(value))
const pretty = (value) => JSON.stringify(value, null, 2)
let sessionDraft

export function editor({ root, story, lang, play, toast }) {
  const t = (zh, en) => (lang ? en : zh)
  const saved = sessionDraft ?? get(DRAFT, null)
  let model = copy(story)
  let round = [0, 1, 2, 3].includes(saved?.round) ? saved.round : 0
  let language = lang
  let raw = null
  let dirty = false
  let timer, fields
  if (saved && typeof saved.data === 'string') {
    try {
      const parsed = JSON.parse(saved.data)
      if (!validate(parsed).length) model = parsed
      else raw = saved.data
      if (typeof saved.raw === 'string') raw = saved.raw
      dirty = true
    } catch {
      raw = saved.data
    }
  }

  const button = (action, text, symbol, classes = 'btn') =>
    `<button type="button" class="${classes}" data-work="${action}">${symbol ? icon(symbol, 17) : ''}${esc(text)}</button>`
  root.innerHTML = `<div class="workshop">
    <div class="row wrap head">
      <div><h1>${t('剧本工坊', 'Story workshop')}</h1>
      <p>${t('改写四轮消费选择，给玩家一个难忘的结账时刻。', 'Write four buying decisions and a final bill worth a second look.')}</p></div>
      <div class="inline wrap">
        ${button('template', t('使用当前模板', 'Use template'), 'replay')}
        ${button('import', t('导入 JSON', 'Import JSON'), 'upload')}
        <input hidden type="file" accept=".json,application/json" aria-label="${t('导入剧本', 'Import story')}">
      </div>
    </div>
    <div class="work-grid">
      <section class="panel">
        <div class="row wrap work-mode">
          <div class="tabs">
            ${button('form', t('表单', 'Form'), null, '')}
            ${button('source', 'JSON', null, '')}
          </div>
          <div class="inline work-save small sub"></div>
        </div>
        ${button('review', t('查看体检与试玩', 'Check story & playtest'), 'down', 'work-jump textbtn')}
        <div class="work-fields"></div>
      </section>
      <aside class="bill">
        <div class="row"><h2>${t('剧本体检', 'Story check')}</h2>${icon('receipt', 22)}</div>
        <div class="work-results" aria-live="polite"></div>
        <div class="work-actions">
          ${button('play', t('本地试玩', 'Playtest'), 'right', 'btn primary full')}
          ${button('export', t('下载 JSON', 'Download JSON'), 'download', 'btn full')}
        </div>
        ${button('edit', t('回到编辑区', 'Back to editor'), 'left', 'work-jump textbtn')}
        <p class="small sub mt">${t('只保存一份本地草稿。试玩不会改动原关卡，换设备前请下载备份。', 'One local draft. Playtesting leaves the original intact. Download a copy before switching devices.')}</p>
      </aside>
    </div>
    <dialog class="work-confirm">
      <div class="modalbody"><h2>${t('替换当前草稿？', 'Replace this draft?')}</h2>
      <p class="mt wraptext"></p>
      <div class="inline wrap mt">
        ${button('cancel', t('取消', 'Cancel'))}
        ${button('replace', t('替换草稿', 'Replace draft'), null, 'btn dark')}
      </div></div>
    </dialog>
  </div>`
  const app = root.querySelector('.workshop')
  const find = (selector) => app.querySelector(selector)
  const panel = find('.work-fields')
  const results = find('.work-results')
  const file = find('input[type=file]')
  const dialog = find('dialog')
  const act = (key) => find(`[data-work="${key}"]`)

  function persist() {
    sessionDraft = { data: pretty(model), raw, round }
    const ok = save(DRAFT, sessionDraft)
    find('.work-save').innerHTML = ok
      ? icon('check', 16) + t('已在本机保存', 'Saved on this device')
      : t('仅本次会话有效，请下载备份', 'Session only. Download a copy.')
  }

  // Fields keep their own bindings. Keystrokes update the draft and the
  // independent receipt, leaving the current control and caret untouched.
  function field(target, key, label, options = {}) {
    const { max = 100, min = 0, lines = 0, number = false, optional = false, conditions = false } = options
    const value = conditions ? target[key].join(', ') : (target[key] ?? (number && optional ? 0 : ''))
    const id =
      fields.push((input) => {
        if (conditions)
          target[key] = input.value
            .trim()
            .split(/[,，\s]+/)
            .filter(Boolean)
        else if (number) {
          if (input.value === '' && optional) delete target[key]
          else target[key] = Number.isFinite(input.valueAsNumber) ? input.valueAsNumber : null
        } else target[key] = input.value
      }) - 1
    const attrs = `data-field="${id}" ${optional ? '' : 'required'}`
    const control = lines
      ? `<textarea rows="${lines}" maxlength="${max}" ${attrs}>${esc(value)}</textarea>`
      : `<input ${attrs} ${number ? `type="number" min="${min}" max="${max}" step="1"` : `type="text" maxlength="${max}"`} value="${esc(value)}">`
    return `<label><span>${esc(label)}</span>${control}</label>`
  }

  function words(obj, key, label, max = 100, lines = 0) {
    return field(obj[key], language, label, { max, lines })
  }

  function perkField(option) {
    const id =
      fields.push((input) => {
        const perk = option.perk ?? ['', '']
        perk[language] = input.value
        if (perk.every((s) => !s)) delete option.perk
        else option.perk = perk
      }) - 1
    return `<label><span>${t('权益提示（选填，需中英双语）', 'Perk (optional, both languages)')}</span>
      <input data-field="${id}" maxlength="100" value="${esc(option.perk?.[language])}"></label>`
  }

  function rules(option, i) {
    if (!round) return ''
    const mods = option.mods ?? []
    const before = model.rounds
      .slice(0, round)
      .map(
        (r, n) =>
          `<div><b>${num(n + 1)}</b> ${r.options.map((o) => `<code>${esc(o.id)}</code> ${esc(o.name[language])}`).join(' · ')}</div>`,
      )
      .join('')
    return `<details data-rules="${i}"><summary>${t('联动调价', 'Conditional pricing')} (${mods.length})</summary>
      <p class="small sub">${t('填前面选过的选项 ID，逗号表示同时满足，! 表示未选。减价填负数。多条规则可叠加。', 'Enter earlier option IDs. A comma means AND, ! means not chosen. Use negative amounts for discounts. Rules stack.')}</p>
      <div class="work-ids small wraptext">${before}</div>
      ${mods
        .map(
          (m, j) => `<div class="work-rule">
        <div class="row"><b>${t('规则', 'Rule')} ${j + 1}</b>${button('remove-' + i + '-' + j, t('删除', 'Remove'), 'x', 'textbtn red')}</div>
        <div class="work-pair">
          ${field(m, 'if', t('条件 ID', 'Required IDs'), { max: 320, conditions: true })}
          ${field(m, 'delta', t('调价 ¥', 'Change ¥'), { number: true, min: -10000, max: 10000 })}
        </div>
        ${words(m, 'label', t('调价说明', 'Adjustment label'))}
      </div>`,
        )
        .join('')}
      ${mods.length < 12 ? button('add-' + i, t('+ 新增规则', '+ Add rule'), null, 'textbtn') : ''}
    </details>`
  }

  function optionCard(o, i) {
    return `<section class="work-option">
      <div class="inline"><span class="tag">${letter(i)}</span><span class="mono sub">${esc(o.id)}</span></div>
      ${words(o, 'name', t('选项名称', 'Option name'))}
      <div class="work-prices">
        ${field(o, 'price', t('原价 ¥', 'Price ¥'), { number: true, max: 10000 })}
        ${field(o, 'spread', t('浮动 ±¥', 'Range ±¥'), { number: true, max: 100, optional: true })}
        ${field(o, 'later', t('后付 ¥', 'Later ¥'), { number: true, max: 10000, optional: true })}
      </div>
      ${words(o, 'note', t('购买条款', 'Terms'), 320, 2)}
      ${perkField(o)}
      ${rules(o, i)}
    </section>`
  }

  function draw() {
    fields = []
    const coding = raw !== null
    for (const key of ['form', 'source']) {
      const active = key === (coding ? 'source' : 'form')
      act(key).classList.toggle('active', active)
      act(key).setAttribute('aria-pressed', active)
    }
    if (coding) {
      panel.innerHTML = `<div class="row wrap mb"><p class="small sub">${t('中英文按顺序成对填写。校验通过后可切回表单。', 'Use [Chinese, English] pairs. Fix errors before switching to the form.')}</p>
        ${button('undo', t('撤销本次源码编辑', 'Discard JSON edits'), 'replay', 'textbtn')}</div>
        <label>JSON<textarea class="work-code" spellcheck="false" autocapitalize="off" maxlength="${LIMIT}" data-source></textarea></label>`
      find('[data-source]').value = raw
    } else {
      const r = model.rounds[round]
      panel.innerHTML = `<div class="row wrap">
          <h2>${t('剧本信息', 'Story details')}</h2>
          <div class="inline wrap"><span class="small sub">${t('编辑文案', 'Edit copy')}</span>
            <div class="tabs">${['中文', 'English']
              .map(
                (name, i) =>
                  `<button data-work="lang-${i}" class="${i === language ? 'active' : ''}" aria-pressed="${i === language}">${name}</button>`,
              )
              .join('')}</div>
          </div>
        </div>
        <div class="work-set">
          ${words(model, 'title', t('剧本名称', 'Story title'), 80)}
          <div class="work-pair">
            ${field(model, 'id', t('剧本 ID · 英文字母开头，仅限字母和数字', 'Story ID · start with a letter, then letters or digits'), { max: 32 })}
            ${field(model, 'budget', t('预算 ¥', 'Budget ¥'), { number: true, min: 1, max: 10000 })}
          </div>
          ${words(model, 'desc', t('简介', 'Description'), 320, 2)}
        </div>
        <div class="work-rounds">${model.rounds
          .map(
            (item, i) =>
              `<button data-work="round-${i}" aria-pressed="${round === i}" class="${round === i ? 'active' : ''}"><span class="mono">${num(i + 1)}</span><span>${esc(item.title[language])}</span></button>`,
          )
          .join('')}</div>
        <div class="work-set">
          <div class="work-pair">
            ${words(r, 'title', t('本轮标题', 'Round title'), 80)}
            ${words(r, 'tag', t('复盘标签', 'Debrief tag'))}
          </div>
          ${words(r, 'task', t('本轮任务', 'Task'), 320, 2)}
          ${words(r, 'insight', t('结账后的提示', 'After the reveal'), 320, 2)}
        </div>
        <h3 class="mt">${t('三个选项', 'Three choices')}</h3>
        <p class="small sub">${t('条款要写清后续影响。从第二轮起，可展开「联动调价」设置优惠或加价。', 'Explain future effects in the terms. From round two, use conditional pricing to add discounts or fees.')}</p>
        ${r.options.map(optionCard).join('')}
        <div class="row wrap mt">${round ? button('round-' + (round - 1), t('上一轮', 'Previous round'), 'left') : '<span></span>'}
          ${round < 3 ? button('round-' + (round + 1), t('下一轮', 'Next round'), 'right') : button('try', t('本地试玩', 'Playtest'), 'right', 'btn primary')}
        </div>`
    }
    inspect()
  }

  function explain(error) {
    if (lang) return error
    return error
      .replace(/rounds\[(\d)\]/g, (_, i) => '第' + (+i + 1) + '轮')
      .replace(/\.options\[(\d)\]/g, (_, i) => '选项' + letter(+i))
      .replace(/\.mods\[(\d+)\]/g, (_, i) => '规则' + (+i + 1))
      .replace('Invalid story.id', '剧本 ID 需以英文字母开头，最多 32 个字母或数字')
      .replace('Expected exactly four rounds', '每个剧本需要四轮选择')
      .replace('needs exactly three options', '需要三个选项')
      .replace('must be a plain object', '必须为 JSON 对象')
      .replace('contains an unsupported field', '含有不支持的字段')
      .replace('is invalid or duplicated', '不合法或重复')
      .replace(/must be an integer from (-?\d+) to (\d+)/, '应填 $1 至 $2 之间的整数')
      .replace(
        /must contain two non-empty strings of at most (\d+) characters each/,
        '中英文均需填写，每项限 $1 字，不可换行',
      )
      .replace('can have a negative price', '叠加优惠和浮动后可能出现负价')
      .replace('can never apply', '条件互相冲突')
      .replace('must reference options from earlier rounds', '只能引用之前轮次的选项 ID')
      .replace('must contain 1 to 9 distinct conditions', '需填写 1 至 9 个不同条件')
      .replace('must be an array of at most 12 modifiers', '应为规则数组，最多 12 条')
  }

  function parse(text) {
    if (text.length > LIMIT) return { errors: [t('剧本过大，最多 512 KB。', 'Story exceeds 512 KB.')] }
    try {
      const data = JSON.parse(text)
      return { data, errors: validate(data) }
    } catch (error) {
      const location = error.message.match(/line (\d+) column (\d+)/i)
      const where = location
        ? t(`第 ${location[1]} 行第 ${location[2]} 列`, `Line ${location[1]}, column ${location[2]}`)
        : ''
      return {
        errors: [t('JSON 格式有误，请检查引号和逗号。', 'Invalid JSON. Check quotes and commas. ') + where],
      }
    }
  }
  function current() {
    return raw === null ? { data: model, errors: validate(model) } : parse(raw)
  }

  function inspect(delayed = false) {
    clearTimeout(timer)
    const { data, errors } = current()
    for (const action of ['export', 'play', 'try']) {
      const control = act(action)
      if (control) control.disabled = errors.length > 0
    }
    if (errors.length) {
      results.innerHTML = `<div class="work-errors"><b>${t('待修正', 'Needs attention')} · ${errors.length}</b>
        <ul>${errors
          .slice(0, 6)
          .map((e) => `<li>${esc(explain(e))}</li>`)
          .join('')}</ul>
        ${errors.length > 6 ? t('修正后会显示更多问题。', 'Fix these to see more issues.') : ''}</div>`
      return
    }
    const preview = () => {
      if (!root.contains(app)) return
      const a = audit(data)
      const row = (caption, n) => `<div class="row"><span>${caption}</span><strong>${n}</strong></div>`
      results.innerHTML = `<div class="inline green small">${icon('check', 17)}${t('校验通过 · 81 条完整路线', 'Valid · 81 complete routes')}</div>
        <div class="dash"></div>
        <p class="small sub">${t('经典价格下的最低总账', 'Minimum at classic prices')}</p>
        <div class="sum">${money(a.min)}</div>
        ${row(t('中位数', 'Median'), money(a.median))}
        ${row(t('最高总账', 'Maximum'), money(a.max))}
        ${row(t('只看现价会多花', 'Extra if cheapest now'), money(a.greedyGap))}
        ${row(t('最优路线', 'Optimal routes'), a.optimalCount + ' / 81')}
        <div class="dash"></div>
        <div class="caps sub">${t('30 组变价测试', '30 price variations')}</div>
        ${row(t('不同首选路线', 'Distinct best routes'), a.variation)}
        ${row(t('首选覆盖的选项', 'Options used'), a.coverage + ' / 12')}
        <p class="small sub">${
          a.min > data.budget
            ? t(
                '最低总账也超出预算。可以调高预算或降低价格。',
                'Even the cheapest route exceeds the budget. Try a larger budget or lower prices.',
              )
            : a.variation === 1
              ? t(
                  '变价后首选路线相同。试试调整浮动范围。',
                  'All probes prefer the same route. Try varying the ranges.',
                )
              : t('同价时只计排序靠前的一条路线。', 'For tied prices, probes count the first optimal route.')
        }</p>`
    }
    if (delayed) timer = setTimeout(preview, 160)
    else preview()
  }

  function changed() {
    dirty = true
    persist()
    inspect(true)
  }

  panel.addEventListener('input', (event) => {
    const input = event.target
    if (input.hasAttribute('data-source')) raw = input.value
    else if (input.hasAttribute('data-field')) {
      fields[Number(input.dataset.field)](input)
      act('round-' + round).lastElementChild.textContent = model.rounds[round].title[language]
    } else return
    changed()
  })

  let pending
  function replace(data) {
    model = copy(data)
    raw = null
    round = 0
    dirty = true
    persist()
    draw()
    toast(t('已载入新草稿', 'Draft loaded'))
  }
  function load(data) {
    if (!dirty) return replace(data)
    pending = data
    dialog.querySelector('p').textContent = t(
      '将用《' + data.title[lang] + '》替换当前草稿。需要保留旧稿时，请先下载。',
      'Replace your draft with “' + data.title[lang] + '”? Download the current draft first to keep it.',
    )
    dialog.showModal()
  }
  file.addEventListener('change', async () => {
    const selected = file.files?.[0]
    file.value = ''
    if (!selected) return
    if (selected.size > LIMIT)
      return toast(t('请选择不超过 512 KB 的 JSON。', 'Choose a JSON file up to 512 KB.'))
    try {
      const { data, errors } = parse((await selected.text()).replace(/^\uFEFF/, ''))
      if (!root.contains(app)) return
      if (errors.length) return toast(t('未导入 · ', 'Import failed · ') + explain(errors[0]))
      load(data)
    } catch {
      toast(t('无法读取文件，原草稿未更改。', 'Could not read the file. Your draft is unchanged.'))
    }
  })

  app.addEventListener('click', (event) => {
    const control = event.target.closest('button[data-work]')
    if (!control) return
    const [action, i, j] = control.dataset.work.split('-')
    if (action === 'review' || action === 'edit') {
      const section = find(action === 'review' ? '.bill' : '.panel')
      section.tabIndex = -1
      section.focus({ preventScroll: true })
      return section.scrollIntoView({ block: 'start' })
    }
    if (action === 'import') return file.click()
    if (action === 'template') return load(story)
    if (action === 'cancel') return dialog.close()
    if (action === 'replace') {
      dialog.close()
      return replace(pending)
    }
    if (action === 'play' || action === 'try' || action === 'export') {
      const { data, errors } = current()
      if (errors.length) return toast(explain(errors[0]))
      if (action === 'export')
        return download(data.id + '.json', pretty(data) + '\n', 'application/json;charset=utf-8')
      persist()
      return play(copy(data))
    }
    if (action === 'source') {
      if (raw !== null) return
      raw = pretty(model)
    } else if (action === 'form') {
      if (raw === null) return
      const { data, errors } = current()
      if (errors.length) return toast(explain(errors[0]))
      model = data
      raw = null
    } else if (action === 'undo') {
      raw = null
    } else if (action === 'lang') {
      language = Number(i)
    } else if (action === 'round') {
      round = Number(i)
    } else if (action === 'add' || action === 'remove') {
      const option = model.rounds[round].options[i]
      const mods = (option.mods ??= [])
      if (action === 'add' && mods.length < 12) {
        mods.push({
          if: [model.rounds[round - 1].options[0].id],
          delta: 0,
          label: ['价格调整', 'Price adjustment'],
        })
      } else if (action === 'remove') {
        mods.splice(Number(j), 1)
        if (!mods.length) delete option.mods
      }
      dirty = true
    }
    persist()
    draw()
    if (action === 'add' || action === 'remove') {
      const details = find(`[data-rules="${i}"]`)
      details.open = true
      if (action === 'add') details.querySelector('.work-rule:last-of-type input').focus()
    }
    if (action === 'round') find('.work-rounds').scrollIntoView({ block: 'nearest' })
  })

  draw()
  if (saved) persist()
  else find('.work-save').textContent = t('编辑后自动保存', 'Autosaves on edit')
}
