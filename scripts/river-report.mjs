// Reconcile the 80 open slots at d86532d with exact review intervals and learner evidence.
// Screening can explain an open issue, never qualify a release.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { rows, clips, strands } from '../src/core/catalogue.ts'
import { original, authored } from '../src/core/lessons.ts'
import { originals } from '../src/core/videos.ts'
import { lead, reviewClips } from '../src/core/research.ts'
import { stamp } from '../src/core/segment.ts'
import { approvedAttempt, reviewedPair } from './clip-approval.mjs'
const read = (name) => JSON.parse(readFileSync(name + '.json', 'utf8'))
const base = 'https://benhaddley.github.io/MASC/#/'
const checks = 'docs/checks/'
const playback = read(checks + 'production'),
  reviews = read(checks + 'appendix-plays'),
  prior = read(checks + 'research')
const notes = read('research/river-review'),
  sources = read('research/alternate-cuts')
const early = read(checks + 'river-openings')
const match = (c, a) => c.v === a.video && c.start === a.start && c.end === a.end && c.id === a.id
const normal = (c) =>
  !originals[c.id] &&
  playback[c.id]?.ok &&
  match(c, playback[c.id]) &&
  playback[c.id].url === base + 'learn/' + c.id &&
  playback[c.id].normalPasses > 0
const strict = (c) => !originals[c.id] && ['http', 'pages'].every((o) => reviews.some((a) => approvedAttempt(c, a, o)))
const clean = (v) => String(v).replaceAll('|', '&#124;').replaceAll('\n', ' ')
const table = (h, a) => [h, h.map(() => '---'), ...a].map((t) => '| ' + t.map(clean).join(' | ') + ' |').join('\n')
assert.equal(Object.keys(notes).length, 80)
assert.equal(early.length, 40)
assert.equal(new Set(early.map((t) => t.id)).size, early.length)
for (const a of early) {
  assert(notes[a.id] && reviewClips.some((c) => match(c, a)))
  assert(a.sampled === true && !a.ok && a.url === base + 'review/' + a.id && Number.isFinite(Date.parse(a.date)))
  if (a.outcome === 'opening only')
    assert(a.playing && a.duration >= a.end && a.observedId === a.video && a.nearStart >= 3)
}
const selected = rows.filter((r) => notes[r.id])
assert.equal(selected.length, 80)
assert(rows.every((r) => !originals[r.id] || notes[r.id]))
const states = selected.map((r) => {
  const id = r.id,
    c = reviewClips[r.n - 1],
    lesson = clips[r.n - 1]
  const a = reviews.filter((t) => match(c, t) && t.url === base + 'review/' + id).at(-1)
  const b = early.find((t) => match(c, t))
  const learner = normal(lesson)
  const reason = originals[id]?.reason
  const publicRun = playback[id] && match(lesson, playback[id]) && !reason ? playback[id] : undefined
  let status, publicCheck
  if (!reason) {
    assert(reviewedPair(lesson, sources[id], reviews))
    status = learner ? 'New primary' : 'Learner check outstanding'
    publicCheck = learner
      ? 'Local and Pages review plus public lesson at 1×'
      : publicRun?.autoplayBlocked
        ? 'Both reviews passed. Browser blocked the public lesson start.'
        : 'Both reviews passed. Public lesson ' + (publicRun?.error || 'not tested yet')
  } else if (a) {
    status = reason
    publicCheck = a.ok
      ? 'Inspect the complete review'
      : a.errorCode === 5
        ? 'HTML5 error 5'
        : a.error?.startsWith('Playback stalled')
          ? 'Player stalled'
          : a.error
  } else if (b) {
    status = reason
    publicCheck =
      {
        'opening only': 'Opening advanced · endpoint untested',
        'inconclusive opening': 'No confirmed start in 30 s',
        'sign-in': 'Sign-in requested',
        'player error': b.error,
        'autoplay blocked': 'Autoplay blocked',
      }[b.outcome] || b.error
  } else {
    status = reason
    publicCheck = {
      'Embedding disabled': 'Embedding disabled for this candidate',
      'No matching excerpt': 'No matching interval',
      'No verified command demonstration': 'Command missing · no player trial',
    }[reason]
  }
  assert(publicCheck, 'No disposition for ' + id)
  assert(prior[id]?.query)
  const trial = a ?? b
  const latest = publicRun?.date || trial?.date
  const interval = trial ? stamp(trial.start) + '–' + stamp(trial.end) : '—'
  return [
    r.mod,
    '[' + id + '](' + base + 'learn/' + id + ')',
    lead(id).category,
    status,
    trial ? '[' + interval + '](' + base + 'review/' + id + ')' : '—',
    publicCheck,
    latest ? latest.slice(0, 16).replace('T', ' ') : '—',
    notes[id],
  ]
})
const work = (subset) => {
  const kinds = subset.map((c) => authored[c.n - 1].task.kind)
  return [...new Set(kinds)].map((k) => kinds.filter((v) => v === k).length + ' ' + k).join(', ')
}
const counts = (subset) => {
  const old = subset.filter((c) => original(c.id)).length
  return [
    subset.length,
    old + ' + ' + (subset.length - old),
    work(subset),
    subset.filter(normal).length,
    subset.filter(strict).length,
  ]
}
const modules = strands.map((m) => {
  const subset = rows.filter((r) => r.mod === m.i).map((r) => clips[r.n - 1])
  return [
    m.i + ' · ' + m.title,
    ...counts(subset),
    subset
      .filter((c) => originals[c.id])
      .map((c) => c.id)
      .join(', ') || '—',
  ]
})
const screens = Array.from(new Set(early.map((t) => t.outcome)))
  .sort()
  .map((k) => [k, early.filter((t) => t.outcome === k).length])
const assigned = clips.filter((c) => !originals[c.id])
modules.push(['All', ...counts(clips), Object.keys(originals).length + ' lessons'])
const header = [
  '# River release · video evidence',
  '[Start the survey](' +
    base +
    'survey) · [Complete curriculum matrix](LESSON_COVERAGE.md) · [All proposed source markers](CLIP_QUEUE.md) · [Search decisions](RESEARCH_NOTES.md)',
  'The baseline at d86532d had 110 public lesson successes and 80 local introductions. These were the 80 investigated here. Every row records the assessment criterion separately from YouTube availability. A research lead does not change the lesson.',
  '## Current results',
  '**' +
    clips.filter(normal).length +
    ' / ' +
    rows.length +
    '** public normal-speed lesson plays · ' +
    new Set(assigned.map((c) => c.v)).size +
    ' different assigned sources · ' +
    clips.filter(strict).length +
    ' exact intervals checked under the expanded controls on both origins · ' +
    Object.keys(originals).length +
    ' using local introductions.',
  'The normal-speed total counts distinct assigned intervals with a successful public lesson trial on record. It includes earlier results. The two-origin count covers the separate review route on localhost and GitHub Pages. The two columns overlap. A reviewer can finish an interval while a learner encounters an error. All remaining assigned lesson checks appear in the [verification register](VIDEO_VERIFICATION.md).',
  'The expanded checks include measured video identity, source duration, a real PLAYING event, advancement near the start, no jumps, the endpoint, pause, replay, a speed change and a seek during replay. The ' +
    clips.filter((c) => normal(c) && !strict(c)).length +
    ' public passes outside this group lack some of these measurements. The [lesson playback ledger](checks/attempts.json) preserves failures and successful retries.',
  table(
    [
      'Module',
      'Lessons',
      'Original + new',
      'Assignments',
      'Public 1×',
      'Both review origins',
      'Local introduction IDs',
    ],
    modules,
  ),
  '## How to read the 80 decisions',
  'The [full review log](checks/appendix-plays.json) stores the exact interval, URL, date, media time and controls for each attempted full run. The [opening checks](checks/river-openings.json) are separate observations through the visible Pages player. They use a Play click, no seeking and a 30-second observation window. A sampled opening never becomes a playback approval. A timeout is inconclusive. A browser error or a stall is insufficient evidence of a creator restriction or an account requirement.',
  table(['Opening observation only', 'Count'], screens),
  'Where no trial is shown, the proposed material lacks the required command, a matching interval or permission to embed. The [prior search register](checks/research.json) contains per-ID queries and the [manifest](checks/lesson-manifest.json) holds alternatives and the local exercise. See the [first and last points](../research/alternate-cuts.json) for reviewed replacements.',
  'The interval column opens the tested selection, including a reviewed alternative where applicable. The discovery column preserves Appendix C’s original categorisation. Manual sign-in reports in the review interface are stored in that browser. They do not grant or revoke public approval.',
  table(
    [
      'Module',
      'Lesson',
      'Discovery',
      'Current decision',
      'Pages review interval',
      'Playback observation',
      'Observation UTC',
      'Why this matters for the task',
    ],
    states,
  ),
]
writeFileSync('docs/RIVER_VIDEO_AUDIT.md', header.join('\n\n') + '\n')
console.log(
  states.length,
  'decisions',
  screens,
  clips.filter(normal).length,
  'public',
  clips.filter(strict).length,
  'both origins',
)
