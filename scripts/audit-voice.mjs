import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
const browser = await chromium.launch({ channel: 'chromium', args: ['--mute-audio'] })
try {
  const url = process.env.MASC_URL || 'http://localhost:5173/MASC/'
  const p = await browser.newPage({ viewport: { width: 1672, height: 941 } })
  await p.addInitScript(() => {
    const engine = window.speechSynthesis,
      original = engine.speak.bind(engine)
    window.events = []
    engine.speak = (u) => {
      for (const event of ['start', 'end', 'pause', 'resume', 'error'])
        u.addEventListener(event, (e) =>
          window.events.push({
            event,
            t: Math.round(performance.now()),
            text: u.text.slice(0, 45),
            error: e.error,
          }),
        )
      original(u)
    }
  })
  await p.goto(url + '#/lab/heading')
  const btn = (name) => p.getByRole('button', { name, exact: true })
  await p.locator('.live.connected').waitFor({ timeout: 95000 })
  await btn('Listen').click()
  const voice = p.getByRole('combobox', { name: 'Voice', exact: true })
  const available = await voice.locator('option').allTextContents()
  const english =
    available.find((s) => s.includes('Samantha')) || available.find((s) => s.includes('en-US'))
  if (english) await voice.selectOption({ label: english })
  await p.getByRole('combobox', { name: 'Playback speed' }).selectOption('1.5')
  await btn('Read laboratory instructions').click()
  await p.waitForFunction(() => window.events.some((e) => e.event === 'start'))
  await p.waitForTimeout(650)
  await btn('Pause narration').click()
  await p.waitForTimeout(900)
  const paused = await p.evaluate(() => speechSynthesis.paused)
  await btn('Resume narration').click()
  await p.waitForFunction(
    () =>
      window.events.some(
        (e) => (e.event === 'end' && e.text.includes('Build depth and speed')) || e.event === 'error',
      ),
    null,
    { timeout: 160000 },
  )
  const instructions = await p.evaluate(() => window.events)
  await btn('Explain selected code').click()
  await p.waitForFunction(
    (n) => window.events.length >= n + 2 && !speechSynthesis.speaking,
    instructions.length,
    { timeout: 40000 },
  )
  const events = await p.evaluate(() => window.events)
  const stats = {
    url,
    browser: browser.version(),
    voice: english,
    paused,
    starts: events.filter((e) => e.event === 'start').length,
    ends: events.filter((e) => e.event === 'end').length,
    errors: events.filter((e) => e.event === 'error'),
    events,
  }
  console.log(JSON.stringify(stats))
  if (process.env.MASC_AUDIT)
    writeFileSync(process.env.MASC_AUDIT, JSON.stringify(stats, null, 2) + '\n')
  assert.equal(stats.starts, stats.ends)
  assert.equal(stats.errors.length, 0)
  assert.ok(instructions.some((e) => e.text.includes('Accept waypoint')))
  assert.ok(paused)
} finally {
  await browser.close()
}
