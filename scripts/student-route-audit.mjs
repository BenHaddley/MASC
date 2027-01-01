import { chromium } from 'playwright'
import { rows } from '../src/core/catalogue.ts'
import { authored } from '../src/core/lessons.ts'
import { material } from '../src/core/speechPlan.ts'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const { BASE = 'http://127.0.0.1:4198/MASC/', OUT = 'test-results/offline', DEV, MOBILE } = process.env
mkdirSync(OUT, { recursive: true })
const browser = await chromium.launch({ args: ['--disable-audio-output'] })
const ctx = await browser.newContext({ viewport: MOBILE ? { width: 390, height: 844 } : { width: 1400, height: 900 } })
const page = await ctx.newPage()
const errors = [],
  checks = []
page.setDefaultTimeout(12000)
page.on('pageerror', (err) => errors.push(String(err)))
try {
  await page.goto(BASE + '#/learn/f1', { waitUntil: 'domcontentloaded', timeout: 90000 })
  await page.locator('.read h1').waitFor({ timeout: 60000 })
  if (!DEV) {
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
    await ctx.setOffline(true)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.locator('.walkthrough').waitFor()
  } else await ctx.setOffline(true)
  for (const r of rows) {
    const i = r.n - 1,
      l = authored[i]
    await page.evaluate((id) => (location.hash = '#/learn/' + id), r.id)
    await page.waitForFunction((title) => document.querySelector('.read h1')?.textContent === title, r.title)
    const trial = await page.evaluate((recorded) => {
      const node = (selector) => document.querySelector(selector)
      const count = (selector) => document.querySelectorAll(selector).length
      const lines = Array.from(document.querySelectorAll('.read [data-narrate]'), (el) =>
        (el.dataset.speech || el.textContent || '').replaceAll(String.fromCharCode(96), '').trim(),
      )
      return {
        passages: lines.length,
        missing: lines.filter((line) => !recorded.includes(line)),
        intro: count('.intro .walkthrough svg[role=img],.intro .depthReplay svg[role=img]'),
        frame: count('iframe'),
        speak: count('[data-narrate=lesson]'),
        voice: count('.listen'),
        questions: count('.read .choice'),
        steps: count('.steps li'),
        work: count('.core section.work'),
        overflow: Math.max(
          document.documentElement.scrollWidth - innerWidth,
          ...['.read', '.work'].map((s) => node(s).scrollWidth - node(s).clientWidth),
        ),
      }
    }, [...material(l),...(l.equation?[l.equation[1]]:[])])
    const ok =
      trial.intro >= 1 &&
      trial.frame === 0 &&
      trial.speak > 3 &&
      trial.voice === 1 &&
      trial.missing.length === 0 &&
      trial.overflow <= 1 &&
      trial.questions === l.predict.choices.length &&
      trial.steps === l.steps.length &&
      trial.work === 1 &&
      !errors.length
    const choices = page.locator('.read .choice')
    await choices.nth(l.predict.choices.findIndex((c) => !c.right)).evaluate((b) => b.click())
    await page.locator('.read .choice.wrong').waitFor({ state: 'attached' })
    await choices.nth(l.predict.choices.findIndex((c) => c.right)).evaluate((b) => b.click())
    await page.locator('.read .choice.right').waitFor({ state: 'attached' })
    if (r.id !== 'masc-086') {
      await page.locator('.walkthrough [aria-label="Next step"]').evaluate((b) => b.click())
      await page.locator('.walkthrough[data-step="2"]').waitFor()
    }
    checks.push({ id: r.id, ok, ...trial, errors: errors.splice(0) })
    if (!ok || trial.overflow > 1 || r.n % 20 === 0) console.log(r.id, ok, trial.overflow)
    writeFileSync(OUT + '/routes.json', JSON.stringify({ base: BASE, reloadOffline: !DEV, mobile: !!MOBILE, checks }))
  }
  assert.equal(checks.filter((c) => c.ok).length, rows.length)
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('masc-core-2')).xp), 0)
  console.log('All', checks.length, 'lessons, local diagrams, question retries, assignments. XP remains zero.')
} finally {
  console.log(errors)
  await browser.close()
}
