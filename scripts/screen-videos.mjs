// Candidate triage only. This command never writes verification.json or emits passing attempts.
// Inspect the opening on Pages, in series. Run check-video.mjs separately for full review.
import { chromium } from 'playwright'
import { mkdirSync, appendFileSync, existsSync, readFileSync } from 'node:fs'
import { originals } from '../src/core/videos.ts'
import { reviewClips } from '../src/core/research.ts'
import { usable, stamp } from '../src/core/segment.ts'
const target = process.env.OUT || 'test-results/screen'
const base = 'https://benhaddley.github.io/MASC/#/review/'
const explicit = process.argv.slice(2)
const full = JSON.parse(readFileSync('docs/checks/appendix-plays.json', 'utf8'))
const file = target + '/openings.jsonl'
mkdirSync(target, { recursive: true })
const seen = existsSync(file)
  ? readFileSync(file, 'utf8')
      .trim()
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line))
  : []
const blocked = new Set(seen.filter((a) => a.outcome === 'sign-in').map((a) => a.video))
const exact = (a, c) => a.url === base + c.id && a.video === c.v && a.start === c.start && a.end === c.end
const todo = reviewClips.filter(
  (c) =>
    usable(c) &&
    c.embed !== false &&
    originals[c.id]?.reason === 'Visual review pending' &&
    (!explicit.length || explicit.includes(c.id)) &&
    ![...full, ...seen].some((a) => exact(a, c)),
)
const browser = await chromium.launch({ channel: 'chromium', args: ['--disable-audio-output'] })
try {
  for (const c of todo) {
    if (blocked.has(c.v)) continue
    const p = await browser.newPage({ viewport: { width: 1360, height: 970 }, serviceWorkers: 'block' })
    p.setDefaultTimeout(10000)
    const a = {
      id: c.id,
      video: c.v,
      start: c.start,
      end: c.end,
      url: base + c.id,
      date: new Date().toISOString(),
      sampled: true,
      engine: browser.version(),
      observedId: null,
      duration: null,
      nearStart: null,
      first: null,
      last: null,
      playing: false,
      autoplayBlocked: false,
      outcome: 'unknown',
    }
    try {
      await p.goto(a.url, { waitUntil: 'domcontentloaded', timeout: 30000 })
      const box = p.locator('.clip').first()
      const clock = (x) => stamp(x).replace(/^00:/, '')
      const facts = await box.locator('.clipFacts span').innerText()
      if (!facts.endsWith(clock(c.start) + ' to ' + clock(c.end)) || (await box.getAttribute('data-source')) !== c.v)
        throw Error('Selection changed')
      await box.getByRole('button', { name: 'Play clip', exact: true }).click()
      await box.scrollIntoViewIfNeeded()
      const then = Date.now()
      while (Date.now() - then < 30000) {
        const d = await box.evaluate((el) => ({ ...el.dataset }))
        a.observedId = d.videoId ?? null
        a.duration = Number(d.duration) || null
        a.nearStart = Number(d.nearStart) || null
        a.autoplayBlocked = d.blocked === 'true'
        if (d.phase === 'failed') {
          a.outcome = 'player error'
          a.error = (await box.locator('[role=status]').innerText()).slice(0, 140)
          break
        }
        if (a.autoplayBlocked) {
          a.outcome = 'autoplay blocked'
          break
        }
        if (d.phase === 'playing' && d.playing === 'true' && a.observedId === c.v && a.duration >= c.end) {
          a.playing = true
          a.first ??= Number(d.time)
          a.last = Number(d.time)
          if (a.nearStart >= 3 && a.last - a.first >= 3) {
            a.outcome = 'opening only'
            break
          }
        }
        const frame = p.frames().find((f) => f.url().startsWith('https://www.youtube.com/embed/'))
        if (frame) {
          // Observe visible error text only. Do not interact with any access restriction.
          const msg = await frame
            .locator('.ytp-error-content-wrap:visible, .ytp-error-content:visible')
            .allInnerTexts()
            .catch(() => [])
          if (msg.some((t) => /sign in|confirm you.re not a bot|login required/i.test(t))) {
            a.outcome = 'sign-in'
            blocked.add(c.v)
            break
          }
        }
        await p.waitForTimeout(300)
      }
      a.windowSeconds = (Date.now() - then) / 1000
      if (a.outcome === 'unknown') a.outcome = 'inconclusive opening'
      if (a.playing) await p.screenshot({ path: target + '/' + c.id + '.png' })
    } catch (e) {
      a.error = e.message.split('\n')[0].slice(0, 140)
    } finally {
      await p.close()
      appendFileSync(file, JSON.stringify(a) + '\n')
      console.log(a.id, a.outcome, a.error ?? '')
    }
  }
} finally {
  await browser.close()
}
