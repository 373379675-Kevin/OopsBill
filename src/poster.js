// Draw at print resolution, independent of viewport, display scale and UI state.
export async function poster({ story, seed, path, lang, art, report, challenge }) {
  const en = lang === 1
  const t = (zh, english) => (en ? english : zh)
  if (report.steps.length !== story.rounds.length || path.length !== report.steps.length) {
    throw new Error(t('完成所有选择后才能生成战报。', 'Complete every round before creating a receipt.'))
  }
  const image = new Image()
  if (!/^(data|blob):/.test(art)) image.crossOrigin = 'anonymous'
  image.src = art
  await image.decode()

  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1440
  const ctx = canvas.getContext('2d')
  const paper = '#f8f5eb',
    ink = '#191b19',
    orange = '#fa4f25',
    muted = '#626259'
  const mono = '"SFMono-Regular", Menlo, Consolas, "Liberation Mono", monospace'
  const sans = '"Helvetica Neue", Arial, "PingFang SC", "Microsoft YaHei", sans-serif'
  const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter() : null

  function rect(x, y, w, h, color) {
    ctx.fillStyle = color
    ctx.fillRect(x, y, w, h)
  }
  function rule(y, dashed = false, color = ink, weight = 2) {
    ctx.beginPath()
    ctx.moveTo(60, y)
    ctx.lineTo(1020, y)
    ctx.setLineDash(dashed ? [10, 9] : [])
    ctx.strokeStyle = color
    ctx.lineWidth = weight
    ctx.stroke()
    ctx.setLineDash([])
  }
  function label(text, x, y, size, width, { color = ink, align = 'left', font = mono, min = size } = {}) {
    ctx.font = `bold ${size}px ${font}`
    if (ctx.measureText(text).width > width) {
      const ratio = width / ctx.measureText(text).width
      ctx.font = `bold ${Math.max(min, Math.floor(size * ratio))}px ${font}`
      if (ctx.measureText(text).width > width) {
        const units = segmenter ? Array.from(segmenter.segment(text), (s) => s.segment) : Array.from(text)
        do {
          units.pop()
        } while (units.length && ctx.measureText(units.join('') + '…').width > width)
        text = units.join('') + '…'
      }
    }
    ctx.fillStyle = color
    ctx.textAlign = align
    ctx.textBaseline = 'middle'
    ctx.fillText(text, x, y)
  }

  rect(0, 0, 1080, 1440, paper)
  const scale = Math.max(1008 / image.naturalWidth, 500 / image.naturalHeight)
  const w = 1008 / scale,
    h = 500 / scale
  const focalY = story.id === 'cinema' ? 0 : story.id === 'transit' ? 0.15 : 0.42
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(
    image,
    (image.naturalWidth - w) / 2,
    (image.naturalHeight - h) * focalY,
    w,
    h,
    36,
    36,
    1008,
    500,
  )

  label(story.title[lang], 58, 606, 70, 655, { font: sans, min: 40 })
  const perfect = report.total === report.optimal.total
  const stamp = perfect
    ? t('最优账单', 'BEST BILL')
    : report.total > story.budget
      ? t('超出预算', 'OVER BUDGET')
      : t('预算之内', 'IN BUDGET')
  ctx.save()
  ctx.translate(889, 605)
  ctx.rotate(-0.075)
  ctx.strokeStyle = orange
  ctx.lineWidth = 5
  ctx.strokeRect(-126, -38, 252, 76)
  ctx.lineWidth = 1.7
  ctx.strokeRect(-118, -30, 236, 60)
  label(stamp, 0, 2, en ? 31 : 38, 218, { color: '#d53b16', align: 'center', font: en ? mono : sans })
  ctx.restore()

  rule(675, false, ink, 4)
  const columns = [663, 834, 1020]
  const headings = [t('即时付', 'NOW'), t('后付', 'LATER'), t('小计', 'TOTAL')]
  const heading = { color: muted, font: en ? mono : sans }
  label(t('我的选择', 'MY PICKS'), 61, 715, 27, 432, heading)
  headings.forEach((text, i) => label(text, columns[i], 715, 27, 152, { ...heading, align: 'right' }))
  rule(750, true, '#928f85')
  report.steps.forEach(({ choice }, i) => {
    const y = 788 + 61 * i
    label(`0${i + 1}/${'ABC'[path[i]]}`, 60, y, 29, 98, { color: muted })
    label(choice.name[lang], 157, y, 34, 338, { font: sans, min: 25 })
    ;[choice.now, choice.later, choice.now + choice.later].forEach((n, j) => {
      label('¥' + n, columns[j], y, 35, j === 2 ? 167 : 151, {
        align: 'right',
        min: 24,
        color: j === 2 || n > 0 ? ink : '#85857a',
      })
    })
  })
  rule(1010, false, ink, 5)
  const figures = [report.total, report.optimal.total, report.regret]
  const labels = [t('我的账单', 'MY BILL'), t('最低账单', 'MINIMUM'), t('多花金额', 'EXTRA PAID')]
  ctx.font = `bold 108px ${mono}`
  const widest = Math.max(...figures.map((n) => ctx.measureText('¥' + n).width))
  const amountSize = Math.floor(108 * Math.min(1, 286 / widest))
  labels.forEach((text, i) => {
    const x = 60 + i * 338
    const color = i === 2 ? orange : ink
    if (i) rect(x - 29, 1045, 2, 136, '#ccc8bb')
    label(text, x, 1065, 31, 286, { font: en ? mono : sans, color: i === 2 ? '#c93410' : ink })
    label('¥' + figures[i], x - 4, 1150, amountSize, 294, { color, min: 42 })
  })

  // Serrated receipt edge above the invitation.
  rect(0, 1234, 1080, 206, ink)
  ctx.beginPath()
  for (let x = 0; x < 1080; x += 30) {
    ctx.moveTo(x, 1234)
    ctx.lineTo(x + 15, 1219)
    ctx.lineTo(x + 30, 1234)
  }
  ctx.fillStyle = ink
  ctx.fill()
  const invite = perfect
    ? t('你也能拿到最低价吗？', 'Can you match this bill?')
    : t('换你选，能比我少花多少？', 'Can you spend less?')
  label(invite, 1020, 1307, 42, 610, { color: paper, align: 'right', font: sans })
  label(challenge ? 'CODE / ' + challenge : 'SEED / ' + seed, 1020, 1372, 27, 610, {
    color: '#e3decf',
    align: 'right',
    min: 21,
  })

  // The same smiling receipt mark as the game, without a second image load.
  ctx.save()
  ctx.translate(46, 1285)
  ctx.scale(2.1, 2.1)
  ctx.translate(22, 22)
  ctx.rotate((-11 * Math.PI) / 180)
  ctx.translate(-22, -22)
  ctx.fillStyle = orange
  ctx.fill(new Path2D('M6 3h32v38l-5.33-3-5.33 3L22 38l-5.33 3-5.34-3L6 41z'))
  ctx.lineCap = 'round'
  ctx.lineWidth = 3.6
  ctx.strokeStyle = paper
  ctx.stroke(new Path2D('M16 13v4m11-4v4m-12 7q7 8 14 0'))
  ctx.restore()
  ctx.font = 'italic 900 65px Arial, sans-serif'
  ctx.textAlign = 'left'
  ctx.fillStyle = paper
  ctx.strokeStyle = paper
  ctx.lineWidth = 1.9
  ctx.letterSpacing = '-3px'
  ctx.strokeText('OopsBill', 145, 1335)
  ctx.fillText('OopsBill', 145, 1335)

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error(t('无法生成战报图片。', 'Could not create the receipt image.')))
    }, 'image/png'),
  )
}
