// Open every original deep link in a fresh document. Follow the reader's
// assignment link and compare its actual lesson with the independent path list.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { rows } from '../src/core/catalogue.ts'

const { BASE = 'https://benhaddley.github.io/MASC/', OUT } = process.env
const source = new URL('../src/content/', import.meta.url)
const reader = readdirSync(source).filter((file) => file.endsWith('.md')).sort().flatMap((file) =>
  Array.from(readFileSync(new URL(file, source), 'utf8').matchAll(/^## (\S+) [^|]+ \| (.+)$/gm),
    ([, id, title]) => ({ id, title })),
)
assert.equal(reader.length, 64)
assert.equal(new Set(reader.map((r) => r.id)).size, 64)
const browser = await chromium.launch({ channel: 'chromium', args: ['--disable-audio-output'] })
const errors = []
const checks = []
try {
  const profile = await browser.newContext({ viewport: { width: 1400, height: 900 } })
  for (const item of reader) {
    const expected = rows.find((r) => r.id === item.id)
    assert(expected, item.id)
    const page = await profile.newPage()
    page.on('pageerror', (e) => errors.push([item.id, e.message]))
    await page.goto(BASE + '#/lesson/' + item.id, { waitUntil: 'domcontentloaded', timeout: 60000 })
    const title = await page.locator('h1[data-read="title"]').innerText()
    assert.equal(title, item.title)
    const link = page.getByRole('link', { name: /Interactive lesson and assignment/ })
    assert.equal(await link.getAttribute('href'), '#/learn/' + item.id)
    await link.click()
    const opened = await page.locator('.read h1').innerText()
    assert.equal(opened, expected.title)
    assert.equal(page.url(), BASE + '#/learn/' + item.id)
    assert.equal(await page.locator('.intro').count(), 1)
    const earned = await page.evaluate(() => JSON.parse(localStorage.getItem('masc-core-2') || '{}').xp ?? 0)
    assert.equal(earned, 0)
    checks.push({ id: item.id, reader: title, order: expected.n, assignment: opened })
    await page.close()
    if (checks.length % 16 === 0) console.log(checks.length, 'reader links matched')
  }
  assert.deepEqual(errors, [])
  const report = { base: BASE, date: new Date().toISOString(), browser: browser.version(), errors, checks }
  if (OUT) writeFileSync(OUT, JSON.stringify(report, null, 1) + '\n')
} finally {
  await browser.close()
}
