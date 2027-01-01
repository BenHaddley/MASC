import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { example } from '../src/laboratory/cruise.ts'
const dir = process.env.MASC_SHOTS || 'docs/VirtualLab/evidence'
mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chromium', args: ['--enable-unsafe-swiftshader'] })
const url = process.env.MASC_URL || 'http://localhost:5173/MASC/'
const captures = [],
  timings = [],
  errors = []
try {
  const p = await browser.newPage({ viewport: { width: 1672, height: 941 } })
  const sea = p.locator('.sea')
  const btn = (name) => p.getByRole('button', { name, exact: true })
  const rate = (v) => p.getByLabel('Simulation speed').selectOption(v + '×')
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 280))
  })
  await p.goto(url + '#/lab/heading')
  async function ready() {
    await p.waitForSelector('.sea[data-ready="15"]', { timeout: 30000 })
  }
  async function shot(label, scene = false) {
    await p.mouse.move(0, 0)
    await p.waitForTimeout(480)
    const stats = await p.evaluate(() => ({
      screen: [innerWidth, innerHeight],
      page: [document.body.scrollWidth, document.body.scrollHeight],
      model: { ...document.querySelector('.sea')?.dataset },
      panels: Object.fromEntries(
        [
          ...document.querySelectorAll(
            'nav,.filetabs,.viewtabs,.dleft,.dview,.consoleBox,.graphBox,.meters,.cm-line:nth-child(14),header,footer',
          ),
        ].map((el) => [
          el.className.trim() || el.localName,
          ['x', 'y', 'width', 'height'].map((k) => Math.round(el.getBoundingClientRect()[k])),
        ]),
      ),
      graph: { ...document.querySelector('.scope>svg')?.dataset },
      values: document.querySelector('.meters').innerText.split('\n'),
    }))
    console.log(label, stats.model?.t, stats.model?.fps, stats.panels.dview)
    assert.deepEqual(stats.screen, stats.page)
    captures.push({ label, ...stats })
    await (scene ? p.locator('.dview') : p).screenshot({ path: dir + '/' + label + '.png' })
  }
  async function breakAt(n) {
    await btn('Run and debug').click()
    await p.getByLabel('Pause at mission second').fill(String(n))
    await btn('Close panel').click()
  }
  async function paused() {
    await p.locator('.live').filter({ hasText: 'Paused' }).waitFor({ timeout: 35000 })
    await rate(1)
  }
  await ready()
  await p.locator('.live.connected').waitFor({ timeout: 95000 })
  await breakAt(28.95)
  await rate(10)
  await paused()
  await breakAt(30)
  await btn('Pause or resume').click()
  await shot('workstation')
  await paused()
  async function saveCSV(name) {
    await btn('Graph controls').click()
    const [file] = await Promise.all([p.waitForEvent('download'), btn('CSV').click()])
    await file.saveAs(dir + '/' + name + '.csv')
    await btn('Close').click()
  }
  await saveCSV('baseline')
  for (const [width, height] of [
    [1672, 941],
    [1280, 720],
    [1366, 768],
    [1440, 900],
    [1512, 982],
    [1920, 1080],
    [2560, 1440],
    [3840, 2160],
  ]) {
    await p.setViewportSize({ width, height })
    await shot(width + 'x' + height)
  }
  await p.setViewportSize({ width: 1672, height: 941 })
  for (const [mode, label] of [
    ['Side elevation', 'side'],
    ['Top-down camera', 'above'],
    ['Orbit camera', 'orbit'],
    ['Engineering inspection', 'inspection'],
  ]) {
    await p.getByLabel('Camera', { exact: true }).selectOption(mode)
    await ready()
    if (label === 'orbit') {
      await p.mouse.move(1040, 380)
      await p.mouse.down()
      await p.mouse.move(924, 435, { steps: 20 })
      await p.mouse.up()
      await p.waitForTimeout(850)
    }
    if (label === 'inspection') {
      await btn('Explode').click()
      await btn('Close panel').click()
    }
    await shot(label, true)
  }
  await p.getByLabel('Camera', { exact: true }).selectOption('Follow camera')
  await ready()
  for (const [label, text] of [
    ['south', example.replace('90.0', '180.0')],
    ['lower-gain', example.replace('kp = 0.6', 'kp = 0.25')],
    ['zero', example.replace('setRudder(rudder)', 'setRudder(0)')],
    ['diagnostic', example.replace('kp * error;', 'kp * error')],
  ]) {
    await p.locator('.cm-content').first().click()
    await p.keyboard.press('ControlOrMeta+a')
    await p.keyboard.insertText(text)
    await breakAt(30)
    await rate(10)
    await btn('Build & Run').click()
    if (label === 'diagnostic') await p.locator('.errorLink').first().waitFor()
    else {
      await p.locator('.live.connected').waitFor()
      await paused()
    }
    await shot(label)
    if (label !== 'diagnostic') await saveCSV(label)
  }
  await p.getByRole('button', { name: 'File explorer' }).click()
  p.once('dialog', (e) => e.accept())
  await btn('Starter').click()
  await btn('Close panel').click()
  await rate(1)
  await breakAt(0)
  await btn('Build & Run').click()
  await p.locator('.live.connected').waitFor()
  await btn('Chart').click()
  await shot('chart')
  await btn('Sensors').click()
  await shot('sensors')
  await btn('3D Simulation').click()
  await ready()
  await btn('Run and debug').click()
  await btn('Versions').click()
  const [project] = await Promise.all([p.waitForEvent('download'), btn('Download project ZIP').click()])
  if (process.env.MASC_NATIVE) await project.saveAs(process.env.MASC_NATIVE)
  await btn('Close panel').click()
  for (const q of ['Low', 'Medium', 'High', 'Ultra']) {
    await p.getByLabel('Vehicle', { exact: true }).selectOption('Graphics & overlays')
    await p.getByLabel('Quality', { exact: true }).selectOption(q)
    await btn('Close panel').click()
    await ready()
    await p.waitForTimeout(1900)
    const fps = []
    for (let i = 0; i < 3; i++) {
      await p.waitForTimeout(1650)
      fps.push(Number(await sea.getAttribute('data-fps')))
    }
    const result = {
      q,
      fps,
      gpu: await sea.getAttribute('data-gpu'),
      canvas: await sea.locator('canvas').evaluate((c) => [c.width, c.height]),
    }
    console.log(result)
    timings.push(result)
  }
  assert.deepEqual(errors, [])
} finally {
  writeFileSync(
    dir + '/observations.json',
    JSON.stringify({ url, browser: browser.version(), captures, timings, errors }, null, 2) + '\n',
  )
  await browser.close()
}
