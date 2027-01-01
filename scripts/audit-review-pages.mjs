// A route, interval and fallback audit. No player API, media request or claim of playback.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { reviewOrder, noteFor } from '../src/core/assignments.ts'
import { rows, clips } from '../src/core/catalogue.ts'
import { originals } from '../src/core/videos.ts'
import { stamp, sourceUrl } from '../src/core/segment.ts'

const { BASE = 'http://127.0.0.1:4173/MASC/', OUT, REVISION, LIMIT } = process.env
const legacy = new Set(
  readdirSync('src/content')
    .filter((f) => f.endsWith('.md'))
    .flatMap((f) => Array.from(readFileSync('src/content/' + f, 'utf8').matchAll(/^## (\S+)/gm), (m) => m[1])),
)
assert.equal(legacy.size, 64)
const browser = await chromium.launch({ channel: 'chromium' })
const profile = await browser.newContext({ viewport: { width: 1366, height: 900 }, serviceWorkers: 'block' })
const page = await profile.newPage()
const audit = {
  date: new Date().toISOString(),
  base: BASE,
  revision: REVISION ?? null,
  browser: browser.version(),
  media: 'No Play gesture in this route check',
  checks: [],
}
const issues = []
const clean = (s) => s.replace(/\s+/g, ' ').trim()
const short = (t) => stamp(t).replace(/^00:/, '')
page.on('pageerror', (e) => issues.push([page.url(), e.message]))
page.on('request', (r) => {
  if (/youtube(-nocookie)?\.com\/(embed|iframe_api)/.test(r.url())) issues.push([page.url(), r.url()])
})
page.setDefaultTimeout(15000)
try {
  await page.goto(BASE + '#/review', { waitUntil: 'domcontentloaded', timeout: 60000 })
  await page.locator('.review h2').waitFor()
  const options = await page
    .locator('.review select[aria-label=Lesson] option')
    .evaluateAll((all) => all.map((o) => o.value))
  assert.deepEqual(
    options,
    reviewOrder.map((c) => c.id),
  )
  audit.entryScript = await page.locator('script[type=module][src]').first().getAttribute('src')
  for (const c of reviewOrder.slice(0, Number(LIMIT) || undefined)) {
    const row = rows[c.n - 1],
      released = clips[c.n - 1],
      local = !!originals[c.id]
    await page.evaluate((id) => (location.hash = '#/review/' + id), c.id)
    await page.locator('.review a[href="#/learn/' + c.id + '"]').waitFor()
    const review = await page.locator('.review').evaluate((el) => ({
      title: el.querySelector('h2').textContent,
      source: el.querySelector('.clip')?.dataset.source,
      href: el.querySelector('.leadCard a').getAttribute('href'),
      label: el.querySelector('.leadCard strong').textContent,
      clock: el.querySelector('.clipFacts span')?.textContent,
      body: el.querySelector('section').textContent,
      reader: el.querySelectorAll('.reviewRead p').length,
      frames: document.querySelectorAll('iframe').length,
      overflow: document.documentElement.scrollWidth - innerWidth,
    }))
    assert.equal(review.source, c.v, c.id)
    assert.equal(review.href, sourceUrl(c.v, c.start))
    assert.equal(review.label, c.basis + ' · ' + stamp(c.start) + ' to ' + stamp(c.end))
    assert.equal(review.title, c.n + ' · ' + row.title)
    assert(review.clock.endsWith(short(c.start) + ' to ' + short(c.end)), c.id)
    assert(clean(review.body).includes(clean(noteFor(c).question.replaceAll('`', ''))), c.id + ' question')
    assert(review.reader > 0 && review.body.includes('Listen') && review.body.includes('Play clip'), c.id)
    assert.equal(review.frames, 0)
    assert(review.overflow <= 1, c.id + ' overflow')
    await page.locator('.review a[href="#/learn/' + c.id + '"]').evaluate((el) => el.click())
    await page.locator('.read .intro').waitFor()
    const learner = await page.locator('.read').evaluate((el) => ({
      title: el.querySelector('h1').textContent,
      source: el.querySelector('.intro .clip')?.dataset.source,
      action: el.querySelector('.introActions button').textContent,
      watch: el.querySelector('.watch').textContent,
      voice: el.querySelectorAll('[data-narrate=lesson]').length,
      frames: el.querySelectorAll('iframe').length,
    }))
    assert.equal(learner.title, row.title)
    assert.equal(learner.source, local ? undefined : released.v, c.id)
    assert(learner.voice > 3 && learner.watch.length > 8 && learner.action.includes('Skip'), c.id)
    assert.equal(learner.frames, 0)
    if (legacy.has(c.id)) {
      await page.evaluate((id) => (location.hash = '#/lesson/' + id), c.id)
      const reader = page.locator('[data-reader-intro="' + c.id + '"]')
      await reader.waitFor()
      assert.equal(await reader.locator('a[href^="#/learn/"]').getAttribute('href'), '#/learn/' + c.id)
      assert.equal(await page.locator('.video > a[target=_blank]').count(), 1)
      assert.equal(await page.locator('.video iframe').count(), 0)
      assert.deepEqual(
        await reader.locator('.clip').evaluateAll((els) => els.map((el) => el.dataset.source)),
        local ? [] : [released.v],
      )
    }
    audit.checks.push({
      id: c.id,
      review: c.v + '@' + c.start + '-' + c.end,
      exercise: row.title,
      intro: local ? 'local' : released.v,
      reader: legacy.has(c.id),
    })
    if (audit.checks.length % 10 === 0) console.log(audit.checks.length, 'review and student routes matched')
  }
  assert.deepEqual(issues, [])
  if (!LIMIT) assert.equal(audit.checks.filter((s) => s.reader).length, 64)
  if (OUT) writeFileSync(OUT, JSON.stringify(audit, null, 1) + '\n')
  console.log('OK', audit.entryScript, audit.checks.length)
} finally {
  await browser.close()
}
