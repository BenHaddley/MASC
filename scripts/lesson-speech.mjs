import { chromium } from 'playwright'
const browser = await chromium.launch({ channel: 'chromium', args: ['--disable-audio-output'] })
try {
  const page = await browser.newPage()
  await page.addInitScript(() => {
    const send = speechSynthesis.speak.bind(speechSynthesis)
    window.events = []
    const media = HTMLMediaElement.prototype.play
    const pause = HTMLMediaElement.prototype.pause
    HTMLMediaElement.prototype.pause = function () {
      if (this._run) {
        this._run.to = this.currentTime
        this._run.until = Date.now()
        this._run = null
      }
      return pause.call(this)
    }
    window.audioRuns = []
    HTMLMediaElement.prototype.play = function () {
      if (this instanceof HTMLAudioElement) {
        const run = { from: this.currentTime, at: Date.now(), text: document.querySelector('.speaking')?.textContent?.slice(0, 45) }
        window.audioRuns.push(run)
        this._run = run
      }
      return media.call(this)
    }
    speechSynthesis.speak = (u) => {
      const events = window.events
      for (const type of ['start', 'end', 'error'])
        u.addEventListener(type, (e) => events.push([type, Date.now(), e.error || '', u.text.slice(0, 30)]))
      return send(u)
    }
  })
  const base = process.env.BASE || 'http://127.0.0.1:4198/MASC/'
  await page.goto(base + '#/learn/f1')
  await page.locator('.listen').waitFor()
  const start = Date.now()
  for (const lesson of ['f1', 'masc-002', 'masc-003', 'l2']) {
    await page.goto(base + '#/learn/' + lesson)
    await page.waitForFunction((lesson) => location.hash === '#/learn/' + lesson, lesson)
    await page.locator('.listen').getByRole('button', { name: 'Listen', exact: true }).click({ timeout: 45000 })
    await page.waitForFunction(() => document.querySelector('.listen')?.textContent.includes('Your turn'), null, {
      timeout: 300000,
    })
    await page.waitForTimeout(150)
    const runs = await page.evaluate(() => window.audioRuns.splice(0))
    console.log(lesson, 'chunks', runs.length, 'moved', runs.filter((r) => r.to > r.from).length, 'tail', runs.at(-1))
    if (
      runs.length !== (await page.locator('[data-narrate=lesson]').count()) ||
      runs.some((r) => !(r.to > r.from + 0.15) || !(r.until > r.at + 100))
    ) {
      console.log(runs)
      throw Error('Incomplete recorded passage')
    }
    console.log(
      lesson,
      Math.round((Date.now() - start) / 1000),
      await page.evaluate(() => ({
        started: window.events.filter(([t]) => t === 'start').length,
        ended: window.events.filter(([t]) => t === 'end').length,
        errors: window.events.filter(([t]) => t === 'error').length,
        tail: window.events.at(-1),
        pending: speechSynthesis.pending,
        playing: speechSynthesis.speaking,
      })),
    )
  }
} finally {
  await browser.close()
}
