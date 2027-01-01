import test from 'node:test'
import assert from 'node:assert/strict'
import { rows } from '../src/core/rows.ts'
import { studies, studyKeys, forLesson } from '../src/core/fieldStudies.ts'
import { blank, decode } from '../src/core/progress.ts'
import {
  experiment,
  defaults,
  fields,
  validSettings,
  notebookFile,
  replayNotebook,
  parseLog,
} from '../src/core/studyModels.ts'
const run = (key, v = {}) => experiment(key, { ...defaults(key), ...v })
test('Twenty-one optional sources cover the requested lessons and leave credit alone', () => {
  assert.equal(studyKeys.length, 21)
  assert.equal(rows.filter((r) => forLesson(r.id).length).length, 171)
  const record = { lesson: 'f1', at: '2027-01-02', settings: defaults('trim'), result: 'Hold', log: [] }
  const project = decode(JSON.stringify({ ...blank(), studies: { trim: { ...record, previous: record } } }))
  assert.equal(project.xp, 0)
  assert.deepEqual(project.passed, {})
  assert.deepEqual(project.studies.trim.previous, record)
  project.studies.trim.previous.log = [7]
  assert.throws(() => decode(JSON.stringify(project)))
})
for (const k of studyKeys)
  test('Reproducible field exercise and valid extremes · ' + k, () => {
    const paper = studies[k]
    assert.ok(paper.ids.length > 0 && paper.why.length > 50 && paper.tryIt.length > 40 && paper.limit.length > 30)
    assert.equal(new URL(paper.url).protocol, 'https:')
    assert.deepEqual(run(k), run(k))
    assert.ok(!validSettings(k, {}))
    for (const field of fields[k]) {
      for (const value of field.options ?? (field.range ? field.range.slice(0, 2) : ['', 'a,b', 'time_s,temp_C\n0,0'])) {
        const res = run(k, { [field.key]: String(value) })
        assert.ok(res.title && res.prompt && res.answer && res.reason && res.formula)
        assert.ok(res.alternatives.length > 0 && !res.alternatives.includes(res.answer))
        for (const { traces } of res.plots)
          for (const line of traces) {
            assert.ok(line.xy.length > 0 && line.xy.flat().every(Number.isFinite))
          }
      }
    }
  })
test('Failed preflight and ownership checks cannot be overridden by one working component', () => {
  assert.equal(run('trim', { arm: '0' }).answer, 'Yes')
  assert.equal(run('trim', { arm: '0', seal: 'Leak' }).answer, 'No')
  for (const owners of fields.bridge[1].options)
    for (const fault of fields.bridge[0].options) {
      assert.equal(
        run('bridge', { owners, fault }).answer,
        ['Helm', 'Pilot'].includes(owners) && fault === 'Copy unchanged' ? 'Yes' : 'No',
      )
    }
})
test('Zeros survive reordered exports, damaged notebooks fail closed', () => {
  assert.equal(run('csv').title, run('csv', { layout: 'Reordered columns' }).title)
  assert.deepEqual(parseLog('temp_C,time_s\n0,5\n,8\nNaN,10\n30,-1\n2,3,4').values, [[5, 0]])
  const original = { seed: '799', bias: '0.6' }
  const raw = notebookFile(original)
  assert.deepEqual(replayNotebook(JSON.stringify(raw)), original)
  for (const bad of [{ seed: 998 }, { engine: 'other' }, { columns: [] }, { rows: raw.rows.slice(1) }])
    assert.throws(() => replayNotebook(JSON.stringify({ ...raw, ...bad })))
})
test('Timing, navigation, acoustic scheduling and field comparisons change for the right reasons', () => {
  assert.match(run('pulse', { trigger: 'Index equals 2' }).title, /^7 activations/)
  assert.equal(run('nested', { link: 'Lost' }).answer, 'Yes')
  assert.equal(run('nested', { nav: 'Stale' }).answer, 'No')
  assert.notEqual(run('qos', { name: '/depth' }).title, run('qos').title)
  assert.equal(run('queue').answer, 'No')
  assert.equal(run('queue', { priority: 'Science first' }).answer, 'Yes')
  assert.equal(run('crossing', { repeat: 'Yes' }).answer, 'No')
  assert.equal(run('crossing', { candidate: '60', repeat: 'Yes' }).answer, 'Yes')
  assert.equal(run('map', { correct: 'Yes' }).answer, 'No')
  assert.equal(run('bloom').answer, 'Adaptive')
  assert.equal(run('bloom', { age: '6' }).answer, 'Fixed')
  for (const age of ['0', '6', '9'])
    for (const route of run('bloom', { age }).plots[0].traces.slice(0, 2)) {
      assert.deepEqual(route.xy[0], [0, 0])
      assert.equal(route.xy.length, 17)
      route.xy.slice(1).forEach(([x, y], i) => assert.equal(Math.hypot(x - route.xy[i][0], y - route.xy[i][1]), 1))
    }
})

import { approvedAttempt, reviewedPair } from '../scripts/clip-approval.mjs'
import selections from '../research/alternate-cuts.json' with { type: 'json' }
import attempts from '../docs/checks/appendix-plays.json' with { type: 'json' }
test('The same reviewed interval needs independent, uninterrupted local and Pages evidence', () => {
  const id = 'masc-069',
    source = selections[id]
  const clip = { id, v: source.video, start: source.start, end: source.end }
  const record = reviewedPair(clip, source, attempts)
  assert(record)
  const { local, pages } = record
  assert.equal(reviewedPair(clip, source, [local, local]), undefined)
  assert.equal(reviewedPair(clip, source, [pages, pages]), undefined)
  assert.equal(reviewedPair(clip, { ...source, reviewer: null }, [local, pages]), undefined)
  assert.equal(reviewedPair({ ...clip, start: clip.start + 1 }, source, [local, pages]), undefined)
  for (const change of [
    { observedId: 'another' },
    { duration: 0 },
    { referrer: '' },
    { first: null },
    { nearStart: 2.9 },
    { signInReported: true },
    { playing: false },
    { seeks: 1 },
    { replayRate: 1 },
    { watched: 0 },
    { sampled: true },
    { url: local.url },
    { held: 0 },
    { replaySeek: 0 },
  ]) {
    assert.equal(approvedAttempt(clip, { ...pages, ...change }, 'pages'), false, JSON.stringify(change))
  }
})
