const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const path = require('path')
const fs = require('fs')
const dir = path.resolve('dist/qa')
fs.mkdirSync(dir, { recursive: true })
const { pathToFileURL } = require('url')
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  process.env.PORT = '0'
  const { server } = await import('./serve.mjs')
  if (!server.listening) await require('node:events').once(server, 'listening')
  const err = []
  try {
    const p = await browser.newPage({ viewport: { width: 1360, height: 940 }, acceptDownloads: true })
    p.on('pageerror', (e) => {
      console.log('Error', e)
      err.push(String(e))
    })
    p.on('console', (e) => {
      if (e.type() === 'error') console.log('ErrorLog', e.text())
    })
    const snap = async (n) =>
      p.screenshot({ path: path.join(dir, n + '.png'), fullPage: true, animations: 'disabled' })
    const action = (name, i = 0) =>
      p
        .locator('[data-act="' + name + '"]')
        .nth(i)
        .click()
    const check = async () => {
      const result = await p.evaluate(() => ({
        sw: document.body.scrollWidth,
        w: innerWidth,
        title: document.querySelector('h1,h2')?.innerText,
      }))
      if (result.sw > result.w) {
        err.push(JSON.stringify(result))
        console.log(result)
      }
    }
    const size = async (w) => {
      await p.setViewportSize({ width: w, height: w < 500 ? 795 : 940 })
      await check()
    }
    const ready = async () => {
      await p.waitForSelector('.hero')
      await p.evaluate(() => Promise.all([...document.images].map((x) => x.decode())))
    }
    p.setDefaultTimeout(4000)
    await p.goto(pathToFileURL(path.resolve('dist/OopsBill.html')).href)
    await ready()
    await snap('home')
    await size(390)
    await snap('mobile')
    await size(1360)
    await action('start')
    await action('pick', 2)
    await snap('game')
    await action('menu')
    await action('close')
    for (let i = 0; i < 4; i++) {
      await action('pick', i % 3)
      if (i === 1) {
        await size(390)
        await snap('small-play')
        await size(1360)
      }
      await action('confirm')
    }
    await snap('result')
    await action('explore')
    await snap('map')
    await action('best')
    await p.locator('[data-pair="10"]').click()
    await action('close')
    const save = p.waitForEvent('download')
    await action('poster')
    await (await save).saveAs(path.join(dir, 'poster.png'))
    await action('duel')
    await p.locator('dialog summary').click()
    const task = JSON.parse((await p.locator('dialog textarea').first().inputValue()).split('\n').at(-1))
    await p.fill('#opponent', '{}')
    await action('score')
    await p.waitForSelector('#matched .error')
    await p.fill(
      '#opponent',
      JSON.stringify({ task: task.task, choices: task.stops.map((s) => s.offers[1].id) }),
    )
    await action('score')
    await p.waitForSelector('#matched h3')
    await action('close')
    await action('share')
    const replay = await p.locator('dialog input').inputValue()
    await action('close')
    await action('home')
    await action('load')
    await p.fill('[name="code"]', replay)
    await p.locator('#loadcode button').click()
    await p.waitForSelector('.done')
    await action('history')
    await p.waitForSelector('.historyitem')
    await action('editor')
    await snap('editor')
    await p.locator('[data-work="play"]').click()
    for (let i = 0; i < 4; i++) {
      await action('pick', 1)
      await action('confirm')
    }
    await p.waitForSelector('.done')
    assert.equal(await p.locator('.ai-note').count(), 0)
    await action('league')
    await action('slip')
    await snap('league')
    for (let j = 0; j < 5; j++) {
      await action('round', j)
      for (let i = 0; i < 4; i++) {
        await action('pick', i % 3)
        await action('confirm')
      }
      await p.waitForSelector('.ai-note')
      await action('league')
    }
    assert.equal(await p.locator('.match [data-act="open"]').count(), 5)
    await snap('standings')
    await action('model')
    await action('close')
    await action('classic')
    await action('home')
    await action('start')
    await action('pick', 0)
    await action('confirm')
    await p.reload()
    await action('resume')
    assert.equal(await p.locator('.stops .past').count(), 1)
    await action('home')
    await p.goto('http://127.0.0.1:' + server.address().port + '/')
    await ready()
    await action('daily')
    await action('select', 2)
    await action('start')
    await action('pick', 2)
    await action('confirm')
    await action('home')
    await action('resume')
    await action('lang')
    for (let i = 1; i < 4; i++) {
      await action('pick', i % 3)
      await action('confirm')
    }
    await action('home')
    await action('classic')
    await action('select', 0)
    await p.mouse.move(0, 0)
    await ready()
    await snap('en')
    for (const w of [320, 375, 430, 768, 915, 1120]) {
      await size(w)
      await action('league')
      await check()
      await action('home')
      await check()
      await action('start')
      for (let i = 0; i < 4; i++) {
        await action('pick', 2)
        await check()
        await action('confirm')
      }
      await check()
      await action('history')
      await check()
      await action('home')
    }
    console.log('Steps complete', err)
    assert.equal(err.length, 0)
  } finally {
    server.close()
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
