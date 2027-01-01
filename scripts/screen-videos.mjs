// Candidate triage only. This command never writes verification.json or emits passing attempts.
// Inspect the opening on Pages, in series. Run check-video.mjs separately for full review.
import { observePrompt } from './player-prompts.mjs'
import { chromium } from 'playwright'
import { mkdirSync, appendFileSync, existsSync, readFileSync } from 'node:fs'
import { reviewOrder as reviewClips } from '../src/core/assignments.ts'
import { evidenceKey, reviewStore } from '../src/core/research.ts'
import { usable, stamp } from '../src/core/segment.ts'
const target = process.env.OUT || 'test-results/screen'
const root = process.env.BASE || 'https://benhaddley.github.io/MASC/'
if (!/^http:\/\/(?:127\.0\.0\.1|localhost):\d+\/MASC\/$/.test(root) && root !== 'https://benhaddley.github.io/MASC/')
  throw Error('Use MASC on local HTTP or the published Pages origin')
const base = root + '#/review/'
const explicit = process.argv.slice(2)
const full = JSON.parse(readFileSync('docs/checks/assignment-trials.json', 'utf8'))
const windowMs = Number(process.env.OPENING_MS ?? 30000)
if (!Number.isInteger(windowMs) || windowMs < 5000 || windowMs > 90000) throw Error('Invalid observation window')
const file = target + '/openings.jsonl'
mkdirSync(target, { recursive: true })
const seen = existsSync(file)
  ? readFileSync(file, 'utf8')
      .trim()
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line))
  : []
if ([...seen, ...full].some((a) => a.outcome === 'sign-in' || a.signInReported))
  throw Error('Sign-in previously observed. Stop the unattended queue.')
const exact = (a, c) => a.url === base + c.id && a.video === c.v && a.start === c.start && a.end === c.end
const todo = reviewClips.filter(
  (c) =>
    usable(c) &&
    c.embed !== false &&
    (!explicit.length || explicit.includes(c.id)) &&
    ![...full, ...seen].some((a) => exact(a, c)),
)
const browser = await chromium.launch({ channel: 'chromium', args: ['--disable-audio-output'] })
try {
  for (const c of todo) {
    if (existsSync(target + '/pause')) break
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
      origin: new URL(base).origin,
      windowMs,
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
      while (Date.now() - then < windowMs + (a.skipClicked ? 5000 : 0)) {
        const d = await box.evaluate((el) => ({ ...el.dataset }))
        a.observedId = d.videoId ?? null
        a.duration = Number(d.duration) || null
        a.nearStart = Number(d.nearStart) || null
        a.autoplayBlocked = d.blocked === 'true'
        if (d.phase === 'failed') {
          a.outcome = 'player error'
          const record = await p.evaluate(
            ([key, id]) => JSON.parse(localStorage.getItem(key) || '{}')[id]?.plays.at(-1),
            [reviewStore, evidenceKey(c)],
          )
          a.errorCode = record?.errorCode ?? null
          a.interruptedPlay = record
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
        if (frame) await observePrompt(frame, a)
        if (a.signInReported) {
          a.outcome = 'sign-in'
          break
        }
        await p.waitForTimeout(300)
      }
      a.windowSeconds = (Date.now() - then) / 1000
      if (a.outcome === 'unknown') a.outcome = 'inconclusive opening'
      if (!a.signInReported && (a.playing || a.outcome === 'inconclusive opening'))
        await p.screenshot({ path: target + '/' + c.id + '.png' })
    } catch (e) {
      a.error = e.message.split('\n')[0].slice(0, 140)
    } finally {
      if (a.outcome === 'unknown') a.outcome = 'browser error'
      a.stop = a.outcome
      await p.close()
      appendFileSync(file, JSON.stringify(a) + '\n')
      console.log(a.id, a.outcome, a.error ?? '')
    }
    if (a.signInReported) break
  }
} finally {
  await browser.close()
}
