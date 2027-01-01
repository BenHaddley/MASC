// Observe real Web Speech events in a fresh profile. No fake clock or utterances.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chromium', args: ['--mute-audio'] })
try {
  const page = await browser.newPage({ serviceWorkers: 'block' })
  await page.addInitScript(() => {
    const engine = window.speechSynthesis
    const original = engine.speak.bind(engine)
    window.chunks = []
    engine.speak = (u) => {
      const entry = { text: u.text.slice(0, 35), queued: performance.now() }
      window.chunks.push(entry)
      for (const e of ['start', 'end', 'error'])
        u.addEventListener(e, (event) => {
          entry[e] = performance.now()
          if (event.error) entry.detail = event.error
        })
      original(u)
    }
  })
  await page.goto((process.env.BASE || 'http://127.0.0.1:5190/MASC/') + '#/survey')
  const start = Date.now()
  for (const stage of ['Dockside', 'Steering', 'Telemetry', 'Survey', 'Debrief']) {
    const controls = page.getByRole('navigation', { name: 'Survey stages' })
    await controls.getByRole('button', { name: new RegExp('^\\d.*' + stage + '$') }).click()
    if (stage === 'Survey') {
      await page.getByLabel('Adaptive route', { exact: true }).check()
      await page.getByRole('button', { name: 'Run both surveys' }).click()
    }
    await page.evaluate(() => (window.chunks = []))
    const play = page.getByRole('button', { name: 'Listen', exact: true })
    await play.click()
    await page.getByRole('button', { name: 'Stop', exact: true }).waitFor({ timeout: 5000 })
    await play.waitFor({ timeout: 230000 })
    const chunks = await page.evaluate(() => window.chunks)
    const errors = chunks.filter((t) => t.error || !(t.end > t.start))
    const gap = Math.max(0, ...chunks.slice(1).map((t, i) => Math.round(t.start - chunks[i].end)))
    console.log(
      stage,
      chunks.length,
      'utterances',
      errors.length,
      'failures, max gap',
      gap,
      'ms. Elapsed',
      Math.round((Date.now() - start) / 1000),
      's',
    )
    assert.deepEqual(errors, [])
    assert(chunks.length > 2)
    assert(!(await page.evaluate(() => speechSynthesis.pending || speechSynthesis.speaking)))
  }
} finally {
  await browser.close()
}
