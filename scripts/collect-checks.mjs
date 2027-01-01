// Collect *unmodified* results.jsonl from scripts/check-video.mjs. Keep failed
// attempts alongside successes, including slow or interrupted runs.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { clips, rows } from '../src/core/catalogue.ts'
const parse = (file) => JSON.parse(readFileSync(file, 'utf8'))
const base = 'https://benhaddley.github.io/MASC/'
const save = (name, data) => writeFileSync('docs/checks/' + name + '.json', JSON.stringify(data, null, 1) + '\n')
mkdirSync('docs/checks', { recursive: true })
if (process.env.DESKTOP && process.env.MOBILE) {
  const out = { base, matchedPassages: {}, maxOverflow: {} }
  for (const name of ['desktop', 'mobile']) {
    const check = parse(process.env[name.toUpperCase()])
    assert(check.base === base && check.reloadOffline && check.mobile === (name === 'mobile'))
    const ids = check.checks
      .filter(
        (c) =>
          c.ok && c.overflow <= 1 && !c.frame && c.intro && c.voice && !c.errors.length && c.passages > 0 && !c.missing.length,
      )
      .map((c) => c.id)
    assert.deepEqual(
      ids,
      rows.map((r) => r.id),
    )
    out[name] = ids
    out.matchedPassages[name] = check.checks.reduce((n, c) => n + c.passages, 0)
    out.maxOverflow[name] = Math.max(...check.checks.map((c) => c.overflow))
  }
  assert.equal(out.matchedPassages.desktop, out.matchedPassages.mobile)
  save('routes', out)
}
const files = process.argv.slice(2)
if (!files.length) process.exit()
const entries = files.flatMap((f) =>
  f.endsWith('.json')
    ? parse(f)
    : readFileSync(f, 'utf8')
        .split('\n')
        .filter(Boolean)
        .map((line) => JSON.parse(line)),
)
// Identify the same observation when a saved log and a new export overlap.
const sorted = Array.from(new Map(entries.map((r) => [[r.date, r.url, r.video, r.start, r.end].join('|'), r])).values()).sort(
  (a, b) => a.date.localeCompare(b.date),
)
const publish = {}
for (const c of clips) {
  const runs = sorted.filter(
    (a) => a.id === c.id && a.start === c.start && a.end === c.end && a.video === c.v && a.url === base + '#/learn/' + c.id,
  )
  if (!runs.length) continue
  for (const r of runs) {
    const passed =
      !!r.ok &&
      !r.sampled &&
      r.watched >= (r.end - r.start) * 0.95 - 1.5 &&
      r.seeks === 0 &&
      r.continue &&
      r.skip &&
      r.media > 0 &&
      Math.abs(r.paused - r.held) <= 0.26 &&
      r.replayed > r.replay &&
      Math.abs(r.last - c.end) <= 1.2
    if (!passed) {
      r.ok = false
      r.error ||= r.seeks ? 'Unexpected seek during playback' : 'Incomplete playback test'
    }
  }
  const complete = runs.filter((r) => r.ok)
  const normal = runs.filter((r) => r.requestedRate === 1)
  const normalComplete = normal.filter((r) => r.ok && r.rate === 1)
  const chosen = normalComplete.at(-1) || complete.at(-1) || runs.at(-1)
  publish[c.id] = {
    ...chosen,
    attempts: runs.length,
    passes: complete.length,
    normalAttempts: normal.length,
    normalPasses: normalComplete.length,
  }
}
save('production', publish)
save('attempts', sorted)
console.log(Object.values(publish).filter((r) => r.ok).length, 'passed of', Object.keys(publish).length, 'tested')
console.log(Object.values(publish).filter((r) => r.normalPasses).length, 'passed at measured normal speed')
console.log(
  'Retry',
  Object.entries(publish)
    .filter(([, r]) => !r.ok)
    .map(([id]) => id)
    .join(' '),
)
