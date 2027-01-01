// Real YouTube, no request interception, fake clock, fabricated player events or altered headers.
// Run with BASE=https://benhaddley.github.io/MASC/ node scripts/check-video.mjs l2 f1 l12
import { observePrompt } from './player-prompts.mjs'
import { chromium, firefox, webkit } from 'playwright'
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs'
import { originals } from '../src/core/videos.ts'
import { clips as course } from '../src/core/catalogue.ts'
import { evidenceKey, reviewStore } from '../src/core/research.ts'
import { reviewOrder as reviewClips } from '../src/core/assignments.ts'
import { faults, stamp, usable, passed } from '../src/core/segment.ts'
const { BASE = 'http://127.0.0.1:4199/MASC/', ROUTE = 'review', OUT = 'test-results', FULL } = process.env
const trials = process.env.CANDIDATES ? JSON.parse(readFileSync(process.env.CANDIDATES, 'utf8')) : {}
if (process.env.CANDIDATES && ROUTE !== 'review') throw Error('Alternate sources can only run on the review page.')
const clips =
  ROUTE === 'review'
    ? reviewClips.map((c) => {
        const lead = trials[c.id]
        if (!lead) return c
        return {
          ...c,
          v: lead.video,
          start: lead.start,
          end: lead.end,
          runtime: lead.observedSourceDuration,
          review: 'captions',
          embed: null,
        }
      })
    : course
const selected = process.argv.includes('--assigned')
  ? clips.filter((c) => ROUTE === 'review' || !originals[c.id]).map((c) => c.id)
  : process.argv.slice(2)
const queue = (selected.length ? selected.map((id) => clips.find((c) => c.id === id)) : clips).filter(
  (c) => usable(c) && c.embed !== false,
)
mkdirSync(OUT, { recursive: true })
const browser = await (process.env.ENGINE === 'firefox'
  ? firefox.launch({ firefoxUserPrefs: { 'media.volume_scale': '0.0' } })
  : process.env.ENGINE === 'webkit'
    ? webkit.launch()
    : chromium.launch({ channel: 'chromium', args: ['--disable-audio-output'] }))
async function probe(c) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 }, serviceWorkers: 'block' })
  const url = BASE + '#/' + ROUTE + '/' + c.id
  page.setDefaultTimeout(10000)
  const log = {
    id: c.id,
    video: c.v,
    start: c.start,
    end: c.end,
    url,
    date: new Date().toISOString(),
    origin: new URL(url).origin,
    planned: FULL ? 'full' : 'sample',
    replayPlanned: !!(FULL && process.env.FULL_REPLAY && process.env.NORMAL_SPEED),
    engine: browser.browserType().name(),
  }
  const box = page.locator('.clip')
  // Replay creates another official frame. Its visible player prompts and
  // consent state are independent of the first frame.
  let replayPrompt
  const button = (name) => box.getByRole('button', { name })
  const state = async () =>
    box.evaluate((el) => ({
      phase: el.dataset.phase,
      t: +el.dataset.time,
      ready: el.dataset.ready === 'true',
      blocked: el.dataset.blocked === 'true',
    }))
  async function wait(condition, timeout = 15000) {
    const before = Date.now()
    do {
      const d = await state()
      if (d.phase === 'failed') throw Error(await box.getByRole('status').innerText())
      if (condition(d)) return d.t
      const embedded = page.frames().find((f) => f.url().startsWith('https://www.youtube.com/embed/'))
      if (embedded && d.phase !== 'playing') {
        await observePrompt(embedded, replayPrompt ?? log)
        if (replayPrompt?.skipClicked) log.replaySkipClicked = true
        if (replayPrompt?.signInReported) log.signInReported = true
        if (log.signInReported) throw Error('The player requires sign-in. Review stopped.')
      }
      await page.waitForTimeout(170)
    } while (Date.now() - before < timeout)
    throw Error('Timeout ' + JSON.stringify(await state()))
  }
  // A fresh WebKit profile can require a separate click in the official frame.
  // Act only on the explicit blocked-start state. Never select a consent,
  // account or challenge control, or advance the media clock.
  async function startPlayback(action, condition) {
    if (!process.env.NATIVE_PLAY) return wait(condition, 85000)
    const first = await wait((d) => condition(d) || (d.ready && d.blocked && d.phase === 'paused'), 85000)
    const current = await state()
    if (current.phase !== 'paused' || (await box.getAttribute('data-blocked')) !== 'true') return first
    const frame = page.frames().find((f) => f.url().startsWith('https://www.youtube.com/embed/' + c.v + '?'))
    if (!frame) throw Error('Missing official frame at blocked start')
    await box.locator('iframe').hover()
    const play = frame
      .getByRole('button', { name: /^Play(?: video)?(?: \(k\))?$/i })
      .filter({ visible: true })
      .first()
    try {
      await play.waitFor({ timeout: 8000 })
    } catch {
      if (process.env.SHOTS?.split(',').includes(c.id))
        await page.screenshot({ path: OUT + '/' + c.id + '-blocked.png' })
      throw Error('Blocked start. No visible Play button in the official frame.')
    }
    if ((await state()).phase === 'paused') {
      await play.click({ timeout: 5000 })
      log.nativePlayClicks ??= []
      log.nativePlayClicks.push(action)
    }
    return wait(condition, 85000)
  }
  try {
    if (faults(c).length) throw Error(faults(c).join())
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 })
    if (trials[c.id]) {
      const form = page.locator('.leadCard')
      await form.locator('summary').click()
      await form.getByLabel('Video ID').fill(c.v)
      await form.getByLabel('Start (s)').fill(String(c.start))
      await form.getByLabel('End (s)').fill(String(c.end))
      await form.getByRole('button', { name: 'Load interval' }).click()
      await form.getByRole('button', { name: 'Return to selected cut' }).waitFor()
      await form.locator('summary').click()
      log.manualPreview = true
    }
    await button('Play clip').waitFor()
    const boundary = (s) => stamp(s).replace(/^00:/, '')
    const label = await box.locator('.clipFacts span').innerText()
    if (!label.endsWith(boundary(c.start) + ' to ' + boundary(c.end))) throw Error('Stale segment boundaries')
    await button('Play clip').click()
    await box.scrollIntoViewIfNeeded()
    if ((await box.getAttribute('data-source')) !== c.v) throw Error('Stale version')
    log.first = await startPlayback(
      'initial',
      (d) => d.ready && d.phase === 'playing' && d.t >= c.start - 0.15 && d.t > 0,
    )
    log.advanced = await wait((d) => d.phase === 'playing' && d.t > log.first + 3.2)
    const identity = await box.evaluate((el) => ({
      observedId: el.dataset.videoId ?? null,
      duration: Number(el.dataset.duration) || null,
      playing: el.dataset.playing === 'true',
      nearStart: Number(el.dataset.nearStart) || 0,
      autoplayBlocked: el.dataset.blocked === 'true',
    }))
    Object.assign(log, identity)
    if (log.observedId !== c.v || !(log.duration >= c.end) || !log.playing)
      throw Error('Unconfirmed playing identity or duration')
    const frame = page.frames().find((f) => f.url().startsWith('https://www.youtube.com/embed/' + c.v + '?'))
    if (!frame) throw Error('Missing official frame')
    log.referrer = await frame.evaluate(() => document.referrer)
    log.media = await frame.evaluate(() => document.querySelector('video')?.currentTime)
    if (process.env.SHOTS?.split(',').includes(c.id)) await page.screenshot({ path: OUT + '/' + c.id + '.png' })
    await button('Pause video').click()
    await wait((d) => d.phase === 'paused')
    await page.waitForTimeout(400)
    log.paused = (await state()).t
    await page.waitForTimeout(650)
    log.held = (await state()).t
    if (Math.abs(log.paused - log.held) > 0.26) throw Error('Clock moved while paused')
    await button('Resume video').click()
    await wait((d) => d.phase === 'playing' && d.t > log.held + 0.35)
    const speeds = box.locator('select')
    log.requestedRate = !process.env.NORMAL_SPEED && (await speeds.locator('option[value="2"]').count()) ? 2 : 1
    if (log.requestedRate === 2) await speeds.selectOption('2')
    await page.waitForTimeout(500)
    log.rate = await frame.evaluate(() => document.querySelector('video')?.playbackRate)
    if (FULL && process.env.SHOTS?.split(',').includes(c.id) && c.end - c.start > 12) {
      await page.mouse.move(20, 100)
      // Inspect the labelled player in context, including the final teaching
      // point. Leave the media clock alone. Keep review stills outside the app.
      const points = process.env.CHECK_BOUNDARIES
        ? [
            ['middle', c.start + 0.5 * (c.end - c.start)],
            ['closing', c.end - 1.2],
          ]
        : [['example', c.start + 0.77 * (c.end - c.start)]]
      for (const [label, moment] of points) {
        const time = await wait((d) => d.phase === 'playing' && d.t >= moment, (c.end - c.start + 12) * 1000)
        log[label + 'ObservedAt'] = time
        await page.screenshot({ path: OUT + '/' + c.id + '-' + label + '.png' })
      }
    }
    if (!FULL && c.end - c.start > 16) {
      // Use the supported IFrame API. A sampled endpoint is NOT a full viewing.
      log.sampled = await box.locator('iframe').evaluate((frame, to) => {
        const p = window.YT.get?.(frame.id)
        if (!p?.seekTo) return false
        p.seekTo(to, true)
        return true
      }, c.end - 4)
    }
    log.last = await wait((d) => d.phase === 'ended', (c.end - c.start + 16) * 1000)
    log.nearStart = Number(await box.getAttribute('data-near-start'))
    const observed = await box.getAttribute('data-observed')
    if (observed != null) log.last = Number(observed)
    if ((await box.getAttribute('data-watched')) != null) {
      log.watched = Number(await box.getAttribute('data-watched'))
      log.seeks = Number(await box.getAttribute('data-seeks'))
    }
    if (ROUTE === 'learn') {
      await page.getByRole('button', { name: 'Continue to lesson' }).click()
      log.continue = await page
        .getByRole('heading', { name: 'How it works' })
        .evaluate((h) => document.activeElement === h)
      if (!log.continue) {
        await page.waitForFunction(() => document.activeElement?.textContent === 'How it works', undefined, {
          timeout: 4000,
        })
        log.continue = true
      }
    }
    if (ROUTE === 'review') {
      const history = await page.evaluate(
        ([key, id]) => JSON.parse(localStorage.getItem(key))[id]?.plays.at(-1),
        [reviewStore, evidenceKey(c)],
      )
      log.initialPlay = history
      log.last = history?.last
      log.watched = history?.watched
      log.seeks = history?.seeks
    }
    replayPrompt = {}
    await button('Replay segment').click()
    log.replay = await startPlayback('replay', (d) => d.phase === 'playing' && d.t >= c.start && d.t <= c.start + 2)
    log.replayed = await wait((d) => d.phase === 'playing' && d.t > log.replay + 0.5)
    if (FULL && ROUTE === 'review' && process.env.NORMAL_SPEED && process.env.FULL_REPLAY) {
      await wait((d) => d.phase === 'ended', (c.end - c.start + 20) * 1000)
      const record = await page.evaluate(
        ([key, id]) => JSON.parse(localStorage.getItem(key))[id]?.plays.at(-1),
        [reviewStore, evidenceKey(c)],
      )
      log.replayPlay = record
      if (
        !record ||
        !passed(c, record) ||
        record.rateChanged ||
        !record.replayOf ||
        record.replayOf !== log.initialPlay?.at
      )
        throw Error('Full replay was not linked to the original interval')
    } else if (process.env.CONTROLS) {
      const other = box.locator('select')
      await other.selectOption('1.5')
      await page.waitForFunction(
        () => window.YT.get?.(document.querySelector('.clip iframe').id)?.getPlaybackRate() === 1.5,
        undefined,
        { timeout: 5000 },
      )
      log.replayRate = 1.5
      const target = c.end - 5
      await box.locator('iframe').evaluate((iframe, to) => window.YT.get(iframe.id).seekTo(to, true), target)
      log.replaySeek = await wait((d) => d.phase === 'playing' && Math.abs(d.t - target) < 2)
    }
    if (ROUTE === 'learn') {
      await button('Pause video').click()
      await page.getByRole('button', { name: 'Skip video' }).click()
      log.skip = await page.getByRole('heading', { name: 'How it works' }).isVisible()
    }
    log.ok =
      passed(c, { ...log, stop: 'end' }) &&
      Math.abs(log.first - c.start) <= 2 &&
      Math.abs(log.last - c.end) <= 1.2 &&
      Number.isFinite(log.media) &&
      log.media > 0 &&
      log.advanced > log.first &&
      log.replayed > log.replay &&
      log.continue !== false &&
      log.skip !== false &&
      !log.sampled &&
      !log.seeks &&
      (log.watched == null || log.watched >= (c.end - c.start) * 0.95 - 1.5)
  } catch (e) {
    log.error = e.message.split('\n')[0].slice(0, 175)
    const record =
      ROUTE === 'review'
        ? await page
            .evaluate(
              ([key, id]) => JSON.parse(localStorage.getItem(key) ?? '{}')[id]?.plays.at(-1),
              [reviewStore, evidenceKey(c)],
            )
            .catch(() => null)
        : null
    log.autoplayBlocked =
      record?.autoplayBlocked ?? (await box.getAttribute('data-blocked', { timeout: 500 }).catch(() => null)) === 'true'
    log.interruptedPlay = record
    log.errorCode = record?.errorCode ?? null
    log.observedId ??= record?.observedId ?? null
    log.duration ??= record?.duration ?? null
    log.nearStart ??= record?.nearStart ?? null
    log.watched ??= record?.watched ?? null
    log.state = await state().catch(() => null)
    log.detail = await box
      .locator('[role=status]')
      .innerText({ timeout: 300 })
      .catch(() => null)
  } finally {
    log.stop = log.signInReported
      ? 'sign-in'
      : (log.interruptedPlay?.stop ?? log.initialPlay?.stop ?? (log.ok ? 'end' : 'unverified'))
    await page.close()
    if (log.signInReported) queue.length = 0
    appendFileSync(OUT + '/results.jsonl', JSON.stringify(log) + '\n')
    console.log(
      c.id,
      log.ok ? 'PASS' : 'UNVERIFIED',
      log.first,
      log.last,
      log.sampled ? 'sampled' : '',
      log.error || '',
      queue.length,
    )
  }
}
try {
  while (queue.length) await probe(queue.shift())
} finally {
  await browser.close()
}
