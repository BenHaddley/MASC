// A fresh, public student journey. No edits to browser storage or player responses.
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { lesson } from '../src/core/lessons.ts'
const { BASE = 'http://127.0.0.1:4198/MASC/', OUT = 'test-results/teaching' } = process.env
mkdirSync(OUT, { recursive: true })
const browser = await chromium.launch({ channel: 'chromium', args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await browser.newPage({ serviceWorkers: 'block', viewport: { width: 1672, height: 941 } })
  const log = { base: BASE, engine: browser.version(), at: new Date().toISOString() }
  const shot = async (name) => p.screenshot({ path: OUT + '/' + name + '.png' })
  const button = (name) => p.getByRole('button', { name, exact: true })
  const click = (name) => button(name).click()
  const t = performance.now()
  await p.goto(BASE + '#/learn/l2', { waitUntil: 'domcontentloaded' })
  await button('Mission trial').waitFor({ state: 'attached', timeout: 60000 })
  log.coldLessonMs = Math.round(performance.now() - t)
  log.asset = await p.locator('script[type=module][src*="index-"]').first().getAttribute('src')
  await click('70 m')
  await click('Show me how')
  await p.locator('.cm-content').fill(lesson('l2').task.solution)
  const boot = performance.now()
  await click('Submit')
  await p.locator('.won').waitFor({ timeout: 130000 })
  log.firstCompileAndRunMs = Math.round(performance.now() - boot)
  const position = async () =>
    p.evaluate(() => {
      document.querySelector('.work').scrollTop = 0
      const aside = document.querySelector('.read')
      const start = aside.querySelector('[data-stop]')
      aside.scrollTop += start.getBoundingClientRect().top - aside.getBoundingClientRect().top - 12
    })
  await position()
  await p.evaluate(() => document.fonts.ready)
  await shot('exercise')
  await click('Try a change')
  await p.getByLabel('Result in').fill('10 m')
  await click('Check result')
  await p
    .getByRole('dialog')
    .locator('.observation')
    .getByText(/Matched/)
    .waitFor()
  await click('Save & close')
  await p.goto(BASE + '#/learn/l21')
  await click('Mission trial')
  await p.getByLabel('Result in').fill('10 m')
  await click('Check result')
  await click('Test saved range function')
  await p
    .getByRole('dialog')
    .getByText(/Both agree/)
    .waitFor({ timeout: 90000 })
  await p.getByRole('dialog').evaluate((el) => (el.scrollTop = 0))
  await shot('transfer')
  await click('Save & close')
  await p.goto(BASE + '#/learn/l12')
  await click('Mission trial')
  await p.getByLabel('Result in').fill('4.25 s')
  await click('Check result')
  await p
    .getByRole('dialog')
    .getByText(/First bit 4.25/)
    .waitFor()
  await p.getByRole('dialog').locator('table').scrollIntoViewIfNeeded()
  await shot('acoustics')
  await click('Save & close')
  log.progress = await p.evaluate(() => {
    const c = JSON.parse(localStorage.getItem('masc-core-2'))
    return {
      xp: c.xp,
      revision: c.checkpoints.l2.revision,
      firstPrediction: c.guesses.l2,
      observations: c.practice.runs.map((r) => ({
        id: r.id,
        stage: r.stage,
        ok: r.ok,
        assisted: r.assisted,
        replay: r.replay,
      })),
    }
  })
  assert.equal(log.progress.xp, 10)
  assert.equal(log.progress.observations.length, 3)
  assert.match(log.progress.observations[1].replay, /Both agree/)
  const lab = performance.now()
  await p.goto(BASE + '#/lab/heading')
  await p.locator('.terminal').getByText('Controller running at 20 Hz').waitFor({ timeout: 125000 })
  log.labStartMs = Math.round(performance.now() - lab)
  await p.waitForTimeout(4300)
  log.lab = await p
    .locator('.live')
    .first()
    .evaluate((el) => ({ ...el.dataset }))
  await shot('lab')
  log.heapMiB = await p.evaluate(() => Math.round(performance.memory.usedJSHeapSize / 1048576))
  // Keep the editable depth, the last measured depth and the question distinct.
  await p.goto(BASE + '#/learn/masc-007')
  const depth = p.getByLabel('Depth', { exact: true })
  const assessment = p.getByRole('form', { name: 'Separate assessment case' })
  assert.equal(await depth.inputValue(), '0')
  await click('Run')
  await depth.fill('6')
  await p.getByText('Settings changed.', { exact: false }).waitFor()
  await p.reload()
  await p.getByText('Settings changed.', { exact: false }).waitFor()
  log.depthCheck = {
    set: await depth.inputValue(),
    observed: await p.getByText('Last run · Depth 0 m', { exact: false }).innerText(),
    task: await assessment.locator('h3').innerText(),
  }
  assert.equal(log.depthCheck.set, '6')
  assert.match(log.depthCheck.task, /12 m/)
  await shot('depth')
  await click('Run')
  await p.getByText('Last run · Depth 6 m', { exact: false }).waitFor()
  assert.equal(await p.getByText('Settings changed.', { exact: false }).count(), 0)
  assert.equal(await assessment.locator('h3').innerText(), log.depthCheck.task)
  writeFileSync(OUT + '/journey.json', JSON.stringify(log, null, 2) + '\n')
  console.log(log)
} finally {
  await browser.close()
}
