// Resume only the timed queue, in priority order, using one visible Play action
// at a time in the official frame. A sample never substitutes for a full trial.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { reviewOrder, validateList } from '../src/core/assignments.ts'
import { passed } from '../src/core/segment.ts'
assert.deepEqual(validateList(reviewOrder), [])
const { BASE = 'https://benhaddley.github.io/MASC/', OUT = 'test-results/timed', BATCH = '5' } = process.env
const origin = new URL(BASE)
assert(
  origin.href === 'https://benhaddley.github.io/MASC/' ||
    (origin.protocol === 'http:' &&
      ['localhost', '127.0.0.1'].includes(origin.hostname) &&
      origin.pathname === '/MASC/' &&
      !origin.hash &&
      !origin.search),
)
assert(Number.isInteger(+BATCH) && +BATCH > 0)
const history = JSON.parse(readFileSync('docs/checks/assignment-trials.json', 'utf8'))
const path = OUT + '/results.jsonl'
function readCurrent() {
  return existsSync(path)
    ? readFileSync(path, 'utf8')
        .split('\n')
        .filter(Boolean)
        .map((s) => JSON.parse(s))
    : []
}
const stop = (a) =>
  a.signInReported || a.outcome === 'sign-in' || a.initialPlay?.signInReported || a.replayPlay?.signInReported
const attempts = [...history, ...readCurrent()]
const trials = (c) =>
  attempts.filter(
    (a) =>
      a.id === c.id &&
      c.v === a.video &&
      a.start === c.start &&
      a.end === c.end &&
      a.url === BASE + '#/review/' + c.id &&
      !a.sampled,
  )
const done = (c, a) =>
  a.initialPlay &&
  a.replayPlay &&
  [a.initialPlay, a.replayPlay].every((p) => p.origin === origin.origin && passed(c, p) && !p.rateChanged) &&
  a.replayPlay.replayOf === a.initialPlay.at
const asked = process.argv.slice(2).filter((id) => !id.startsWith('--'))
for (const id of asked)
  assert(
    reviewOrder.some((c) => c.id === id),
    'Unknown ID ' + id,
  )
const queue = reviewOrder.filter((c) => (asked.length ? asked.includes(c.id) : !trials(c).length)).slice(0, +BATCH)
if (attempts.some(stop)) throw Error('Sign-in request on record. No automatic retry.')
if (process.env.CANDIDATES) throw Error('Alternate cuts must use a separate review log.')
console.log(
  'Origin',
  origin.origin,
  '· full trials outstanding',
  reviewOrder.filter((c) => !trials(c).some((a) => done(c, a))).length,
)
console.log(
  'Queue',
  queue.map((c) => c.id),
)
if (process.argv.includes('--list') || !queue.length) process.exit(0)
const node = (...args) => {
  const result = spawnSync(process.execPath, ['--experimental-strip-types', ...args], {
    stdio: 'inherit',
    env: { ...process.env, BASE, OUT, ROUTE: 'review', FULL: '1', NORMAL_SPEED: '1', FULL_REPLAY: '1' },
  })
  if (result.error) throw result.error
  assert.equal(result.status, 0)
}
for (const c of queue) {
  if (existsSync(OUT + '/pause')) break
  const before = readCurrent().length
  node('scripts/check-video.mjs', c.id)
  const all = readCurrent()
  assert.equal(all.length, before + 1)
  const last = all.at(-1)
  assert(last.id === c.id && last.video === c.v && last.start === c.start && last.end === c.end)
  node('scripts/assigned-report.mjs', path)
  if (stop(last)) break
}
