// Synthetic instructor walk-through. Uses the student controls in an empty
// browser. Reads the local results after each lesson and never writes them.
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { faultTrace } from '../src/core/flight.ts'
import { plans } from '../src/core/calendar.ts'
import { example, practiceTrial } from '../src/core/teaching.ts'
const { BASE = 'http://127.0.0.1:4198/MASC/', OUT = 'test-results/practice', MOBILE } = process.env
mkdirSync(OUT, { recursive: true })
const browser = await chromium.launch({ channel: 'chromium', args: ['--disable-audio-output'] })
const page = await browser.newPage({
  serviceWorkers: 'block',
  viewport: MOBILE ? { width: 390, height: 844 } : { width: 1440, height: 920 },
})
const errors = [],
  checks = []
page.on('pageerror', (e) => errors.push(e.message))
const dialog = page.getByRole('dialog')
const click = async (name, root = dialog) => root.getByRole('button', { name, exact: true }).evaluate((b) => b.click())
const result = () => dialog.locator('.observation').innerText()
const close = () => click('Save & close')
page.setDefaultTimeout(10000)
try {
  await page.goto(BASE + '#/learn/f1')
  for (const p of plans) {
    const id = p.lessonId,
      fixture = example(p)
    await page.evaluate((id) => (location.hash = '#/learn/' + id), id)
    await page.waitForFunction(
      (n) => document.querySelector('.modeBar span')?.innerText.endsWith('/ ' + n + ' of 190'),
      p.number,
    )
    const card = page.locator('article .mission').first()
    assert.ok((await page.locator('.intro .watch').innerText()).includes(p.watch), id)
    await click('Show me how', card)
    assert.equal(await card.locator('.namedSteps li').count(), 3)
    await click('Fold example', card)
    await click('Inspect a fault', card)
    const choose = async (value) => dialog.getByLabel(value, { exact: true }).evaluate((b) => b.click())
    const submit = () => click('Rerun copy')
    const measurement = async (fixed) => {
      const probe = faultTrace(p.number, fixed)
      const fmt = (v) => String(v) + (probe.unit ? ' ' + probe.unit : '')
      const description =
        probe.measure +
        ' · Before ' +
        fmt(probe.before) +
        ' → after ' +
        fmt(probe.after) +
        '. Expected ' +
        fmt(probe.goal)
      assert.ok((await result()).includes(description), id + ' missing measurement ' + description)
      return probe
    }
    assert.equal(
      await dialog.locator('.sample').evaluate((el, fault) => el.textContent.includes(fault), p.fault),
      false,
      id,
    )
    await choose(fixture.wrong)
    await submit()
    assert.match(await result(), /Try again/, id)
    await measurement(false)
    await click('Retry this case')
    await choose(fixture.repair)
    await submit()
    assert.match(await result(), /Matched/, id)
    const observed = await measurement(true)
    await close()
    await click('Try a change', card)
    const queries = []
    let overflow = 0
    for (const seed of [0, 1]) {
      if (seed) await click('Fresh conditions')
      const trial = practiceTrial({ id, stage: 'change' }, seed)
      assert.ok(!queries.includes(trial.query), id + ' duplicate question')
      queries.push(trial.query)
      assert.ok(
        await dialog.locator('.sample').evaluate((el, query) => el.textContent.includes(query), trial.query),
        id + ' wrong problem',
      )
      if (trial.alternative) await choose(trial.answer)
      else await dialog.getByLabel('Result in').fill(String(trial.answer))
      await click('Check result')
      assert.match(await result(), /Matched · independent/, id)
      overflow = Math.max(overflow, await dialog.evaluate((el) => el.scrollWidth - el.clientWidth))
    }
    await close()
    const state = await page.evaluate((id) => {
      const c = JSON.parse(localStorage.getItem('masc-core-2'))
      return {
        xp: c.xp,
        passes: Object.keys(c.passed).length,
        history: c.practice.runs.filter((r) => r.id === id).map((r) => [r.stage, r.ok, r.assisted]),
      }
    }, id)
    assert.deepEqual(
      state,
      {
        xp: 0,
        passes: 0,
        history: [
          ['repair', false, false],
          ['repair', true, true],
          ['change', true, false],
          ['change', true, false],
        ],
      },
      id,
    )
    assert.deepEqual(errors, [], id)
    assert.ok(overflow <= 1, id + ' horizontal overflow ' + overflow)
    checks.push({ id, mod: p.module, overflow, wrong: true, repair: true, changed: true, queries, observed })
    if (p.number % 20 === 0) console.log(p.number, id)
  }
} finally {
  writeFileSync(
    OUT + '/trials.json',
    JSON.stringify({ base: BASE, mobile: !!MOBILE, checked: new Date().toISOString(), checks, errors }, null, 1) + '\n',
  )
  console.log(checks.length, 'complete.', errors)
  await browser.close()
}
