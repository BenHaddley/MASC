// Live media handoff and offline replay. Observe native audio playback without
// replacing the player, the network, the clock or browser speech events.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const base = process.env.BASE || 'https://benhaddley.github.io/MASC/'
const browser = await chromium.launch({ channel: 'chromium', args: ['--disable-audio-output'] })
try {
  const context = await browser.newContext()
  const page = await context.newPage()
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      if (this instanceof HTMLAudioElement) window.reading = this
      return play.call(this)
    }
  })
  const button = (name) => page.getByRole('button', { name, exact: true })
  const heard = async () => {
    await page.waitForFunction(
      () => window.reading && !window.reading.paused && !window.reading.seeking && window.reading.currentTime > 0,
    )
    const from = await page.evaluate(() => window.reading.currentTime)
    await page.waitForFunction((from) => window.reading.currentTime > from + 0.3, from)
    return page.locator('.speaking').innerText()
  }
  await page.goto(base + '#/learn/l2', { waitUntil: 'domcontentloaded' })
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await page.waitForFunction(() => navigator.serviceWorker.controller)
  await button('Listen').click()
  console.log('Playing recording', await heard())
  await button('Play clip').click()
  await page.waitForFunction(
    () => {
      const el = document.querySelector('.clip')
      return el?.dataset.phase === 'playing' && Number(el.dataset.time) > 5
    },
    null,
    { timeout: 90000 },
  )
  assert(await page.evaluate(() => window.reading.paused && !document.querySelector('.speaking')))
  const frame = page.frames().find((f) => f.url().startsWith('https://www.youtube.com/embed/'))
  assert(frame && (await frame.evaluate(() => document.querySelector('video')?.currentTime > 0)))
  await page.locator('.listen').getByLabel('Next paragraph').click()
  const text = await heard()
  await page.waitForFunction(() => document.querySelector('.clip')?.dataset.phase === 'paused')
  const time = Number(await page.locator('.clip').getAttribute('data-time'))
  assert(await frame.evaluate(() => document.querySelector('video')?.paused))
  await page.locator('.listen').getByRole('button', { name: 'Pause', exact: true }).click()
  console.log('Video paused', time, 'reading resumed', text)
  await page.reload({ waitUntil: 'domcontentloaded' })
  const restored = Number(await page.locator('.clip').getAttribute('data-time'))
  assert.equal(restored, Math.floor(time))
  await context.setOffline(true)
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.locator('.intro .walkthrough').waitFor()
  await button('Resume reading').click()
  assert.equal(await heard(), text)
  assert(await page.evaluate(() => window.reading.src.startsWith('blob:') && !navigator.onLine))
  console.log('Independent video position', restored, 'and cached narration after offline reload', text)
} finally {
  await browser.close()
}
