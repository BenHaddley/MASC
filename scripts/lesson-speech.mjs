import { rows } from '../src/core/catalogue.ts'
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
        const run = {
          id: location.hash.split('/').at(-1),
          from: this.currentTime,
          at: Date.now(),
          text: document.querySelector('.speaking')?.textContent?.slice(0, 45),
        }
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
  const moduleId = process.env.THROUGH ? Number(process.env.MODULE ?? 0) : 0
  const ids = rows.filter((r) => r.mod === moduleId).map((r) => r.id)
  if (!ids.length) throw Error('Unknown course module ' + moduleId)
  await page.goto(base + '#/learn/' + ids[0])
  await page.locator('.listen').waitFor()
  await page.locator('.listen summary').click()
  await page.getByLabel('Skip sentences containing code').uncheck()
  await page.locator('.listen summary').click()
  const start = Date.now()
  if (process.env.THROUGH) {
    // Only this fresh profile gets synthetic credits for preceding activities.
    // No student save or player events are modified.
    await page.evaluate((ids) => {
      const key = 'masc-core-2'
      const core = JSON.parse(localStorage.getItem(key))
      for (const id of ids.slice(0, -1)) {
        core.passed[id] = { at: new Date().toISOString(), revision: 'listening fixture', evidence: [] }
      }
      localStorage.setItem(key, JSON.stringify(core))
    }, ids)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.locator('.listen summary').click()
    await page.getByLabel('Listen through course').check()
    const rate = process.env.RATE || '1.25'
    await page.getByLabel('Reading speed').selectOption(rate)
    console.log(base, 'module', moduleId, 'rate', rate, 'prior credits in test profile', ids.length - 1)
    await page.locator('.listen summary').click()
    await page.locator('.listen').getByRole('button', { name: 'Listen', exact: true }).click()
    let total = 0
    for (const [i, id] of ids.entries()) {
      await page.waitForFunction((id) => location.hash === '#/learn/' + id, id, { timeout: 160000 })
      const passages = page.locator('[data-narrate=lesson]')
      await passages.first().waitFor({ state: 'attached' })
      const count = await passages.count()
      if (i === ids.length - 1)
        await page.waitForFunction(() => document.querySelector('.listen')?.textContent.includes('Your turn'), null, {
          timeout: 160000,
        })
      else await page.waitForFunction((id) => location.hash !== '#/learn/' + id, id, { timeout: 160000 })
      const runs = await page.evaluate((id) => window.audioRuns.filter((r) => r.id === id), id)
      const complete = runs.filter((r) => r.to > r.from + 0.15 && r.until > r.at + 100).length
      total += complete
      console.log(id, count, 'expected', complete, 'moved', Math.round((Date.now() - start) / 1000), 's')
      if (count !== complete || runs.length !== count || complete < 5) throw Error('Narration gap at ' + id)
      if (runs.some((r) => !r.text?.trim())) throw Error('Missing highlight at ' + id)
    }
    await page.waitForTimeout(1500)
    const end = await page.evaluate(() => [
      location.hash,
      window.events.length,
      document.querySelectorAll('.speaking').length,
    ])
    console.log(total, 'passages, one Play gesture, stopped for activity', end)
    if (end[0] !== '#/learn/' + ids.at(-1) || end[1] || end[2]) throw Error('Audio fallback or incorrect stop')
  } else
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
