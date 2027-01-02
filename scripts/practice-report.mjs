import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { plans } from '../src/core/calendar.ts'
import { practiceTrial, example } from '../src/core/teaching.ts'
import { faultTrace } from '../src/core/flight.ts'
import { rows, strands } from '../src/core/rows.ts'
import { originals } from '../src/core/videos.ts'
import { assignments } from '../src/core/assignments.ts'
import { lesson, original } from '../src/core/lessons.ts'

const evidence = JSON.parse(readFileSync('docs/checks/teaching-trials.json', 'utf8'))
const checked = new Set(evidence.checks.filter((c) => c.changed && c.repair && c.wrong).map((c) => c.id))
assert.equal(checked.size, 190)
const base = 'https://benhaddley.github.io/MASC/'
assert.equal(evidence.base, base)
const desktop = JSON.parse(readFileSync('docs/checks/teaching-trials-desktop.json', 'utf8'))
assert.equal(evidence.mobile, true)
assert.equal(desktop.mobile, false)
for (const run of [evidence, desktop]) {
  assert.equal(run.checks.length, 190)
  assert.deepEqual(run.errors, [])
  for (const [index, c] of run.checks.entries()) {
    const id = plans[index].lessonId
    assert.equal(c.id, id)
    assert.ok(c.changed && c.repair && c.wrong && c.overflow <= 1)
    assert.deepEqual(
      c.queries,
      [0, 1].map((seed) => practiceTrial({ id, stage: 'change' }, seed).query),
    )
    assert.notEqual(c.queries[0], c.queries[1])
    assert.deepEqual(c.observed, faultTrace(index + 1, true))
  }
}
const lines = [
  '# Mission and practice coverage',
  '',
  '[Release and checks](TEACHING_RELEASE.md) · [Complete author plans](../research/MASC-190-Lesson-Plans.json) · [Answers, worked steps, repairs and changed inputs](../research/teaching-cases.json) · [Per-lesson playback and review status](ASSIGNMENT_AUDIT.md)',
  '',
  'The core assignment is still the source of course credit. The last exercise in each practice sequence revisits a skill using the later mission or a second changed sample. Self-review uses an explicit comparison and two questions about evidence and reasoning. Automated practice cases compare a number with its unit and an absolute tolerance of 0.005, or a selected decision with the specified outcome. Each fault has a small deterministic experiment. A decision selects the rule to run on the same starting data. The table reports the measured result before and after the repair. The training copy runs the core assignment tests independently.',
  '',
  '## Results by module',
  '',
  '| Module | Original | Added | Student YouTube | Local first | Plans | Fault models | Changed cases exercised on Pages |',
  '|---|---:|---:|---:|---:|---:|---:|---:|',
]
const model = (p) => !!faultTrace(p.number, false)
function measurement(p) {
  const probe = evidence.checks.find((c) => c.id === p.lessonId)?.observed
  assert.ok(probe, p.lessonId)
  assert.deepEqual(probe, faultTrace(p.number, true))
  assert.equal(probe.after, probe.goal)
  assert.notEqual(probe.before, probe.goal)
  return (
    safe(probe.measure) +
    ' · ' +
    safe(String(probe.before)) +
    ' → ' +
    safe(String(probe.after)) +
    (probe.unit ? ' ' + safe(probe.unit) : '')
  )
}
for (const m of [...strands, { i: -1, title: 'Total' }]) {
  const list = plans.filter((p) => p.module === m.i || m.i === -1)
  const old = list.filter((p) => original(p.lessonId)).length
  const local = list.filter((p) => originals[p.lessonId]).length
  lines.push(
    '| ' +
      [
        m.i === -1 ? m.title : m.i + ' · ' + m.title,
        old,
        list.length - old,
        list.length - local,
        local,
        list.length,
        list.filter(model).length,
        list.filter((p) => checked.has(p.lessonId)).length * 2,
      ].join(' | ') +
      ' |',
  )
}
lines.push(
  '',
  '## Local-first lessons',
  '',
  plans
    .filter((p) => originals[p.lessonId])
    .map((p) => p.lessonId)
    .join(', '),
  '',
  '## Audit by lesson',
  '',
  'Follow the lesson ID to practise. The linked cut is the proposal under review. The last column records where to return. The named assessment is a short practice exercise. A successful choice does not establish that an implementation works. The core assignment, the proposed mission extension and the practice trial may use different inputs.',
  '',
)
const safe = (text) =>
  text.replaceAll('|', '&#124;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('\n', ' ')
for (const m of strands) {
  lines.push(
    '### ' + m.i + ' · ' + m.title,
    '',
    '| Lesson and proposed clip | Core task and mission extension | Recall | Fault check | Changed samples | Later use |',
    '|---|---|---|---|---|---|',
  )
  for (const r of rows.filter((r) => r.mod === m.i)) {
    const p = plans[r.n - 1],
      l = lesson(r.id),
      clip = assignments.find((a) => a.id === r.id)
    const cases = evidence.checks[r.n - 1].queries
    assert.ok(p.lessonId === r.id && p.number === r.n && l && clip.end - clip.start <= 179 && checked.has(r.id))
    const lab = l.task.kind === 'code' ? l.task.file : l.task.kind
    lines.push(
      '| ' +
        [
          r.n + ' · [' + r.id + '](' + base + '#/learn/' + r.id + ') · [cut](' + base + '#/review/' + r.id + ')',
          lab + ' · ' + safe(l.success) + '<br/>' + safe(p.challenge),
          safe(p.watch) + '<br/>' + safe(example(p).answer),
          safe(example(p).symptom) + '<br/>' + measurement(p),
          cases.map(safe).join('<br/>'),
          p.destination ? '[' + p.destination + '](' + base + '#/learn/' + p.destination + ')' : 'Post-course replay',
        ].join(' | ') +
        ' |',
    )
  }
  lines.push('')
}
writeFileSync('docs/TEACHING_MATRIX.md', lines.join('\n'))
