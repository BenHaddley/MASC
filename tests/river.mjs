import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  stageLinks,
  standard,
  presets,
  linkedToRiver,
  runPair,
  network,
  steering,
  inspect,
  updateFix,
  isSetup,
  decision,
  riverCsv,
} from '../src/core/riverMission.ts'
import { stations, pythonCheck } from '../src/core/riverGuide.ts'
import { row } from '../src/core/rows.ts'
import { studies } from '../src/core/fieldStudies.ts'
import { blank, decode } from '../src/core/progress.ts'
const cfg = (over) => ({ ...standard, ...over })
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' vs ' + b)

test('River route is linked to real lesson IDs and all twelve new readings or courses', () => {
  for (const id of stageLinks.flat()) assert.ok(row(id) && linkedToRiver(id), id)
  assert.ok(!linkedToRiver('missing'))
  for (const k of [
    'trim',
    'turn',
    'csv',
    'loop',
    'rays',
    'check',
    'validity',
    'nested',
    'qos',
    'drift',
    'fleet',
    'bloom',
  ])
    assert.ok(stations.some((s) => s.sources.includes(k)) && studies[k], k)
})
test('No result can bypass a fault in one subsystem or a malformed import', () => {
  assert.ok(isSetup(standard))
  for (const invalid of [{ dt: '0' }, { arm: '-11' }, { added: true }, { seed: 'orange' }, { range: '' }])
    assert.throws(() => runPair(cfg(invalid)), /Unrecognised/)
  for (const change of [
    { power: 'Fuse open' },
    { arm: '6' },
    { seal: 'Leak' },
    { sensor: 'No reading' },
    { dt: '2', gain: '1' },
    { gain: '0.5', dt: '1' },
  ])
    assert.throws(() => runPair(cfg(change)))
  close(inspect(cfg({ arm: '6' })).trim.torque, -1.1772)
  assert.ok(inspect(cfg({ arm: '2' })).trim.clear)
  assert.ok(!inspect(cfg({ arm: '3' })).trim.clear)
})
test('Euler solution converges under refinement. Stability and accuracy remain separate tests', () => {
  const coarse = steering(cfg({ dt: '1' })),
    fine = steering(standard)
  assert.ok(coarse.stable && !coarse.pass && fine.pass && fine.peak < coarse.peak)
  close(coarse.series[1].exact, 30 * Math.exp(-0.5))
  close(coarse.series[1].estimate, 15)
  assert.equal(steering(cfg({ dt: '2', gain: '1' })).factor, -1)
  assert.equal(steering(cfg({ dt: '2', gain: '1' })).stable, false)
  assert.ok(steering(cfg({ dt: '0.25' })).peak < fine.peak)
})
test('Packet airtime, propagation and delayed peer competition are distinct', () => {
  const a = network(standard)
  close(a.flight, 2)
  close(a.data, 1)
  close(a.arrival, 3)
  close(a.complete, 5.5875)
  assert.ok(a.overlap && !a.fresh)
  const ok = network(cfg({ range: '1500' }))
  assert.ok(!ok.overlap && ok.fresh && ok.peer)
  assert.ok(network(cfg({ wait: '8' })).fresh && !network(cfg({ wait: '8' })).peer)
  assert.equal(network(cfg({ range: '1500', offer: 'Best effort' })).fresh, false)
  assert.ok(network(cfg({ range: '1500', request: 'Best effort' })).fresh)
  assert.ok(!network(cfg({ range: '1500', gap: 'Lose radio relay' })).fresh)
})
test('Ground truth stays out of steering and a position fix uses uncertainty', () => {
  const p = runPair(standard),
    link = runPair(cfg({ range: '1500' }))
  const before = p.adaptive.samples[7],
    after = link.adaptive.samples[8]
  close(before.north - before.estimate, 4)
  close(before.north, link.adaptive.samples[7].north)
  const a = updateFix(2, 4, 7)
  close(a.mean, 6)
  close(a.variance, 0.8)
  close(a.gain, 0.8)
  assert.ok(after.fixGain > 0 && after.sigma < 1)
  assert.ok(p.adaptive.samples[8].fixGain === 0)
  assert.ok(link.adaptive.samples.slice(1).every((r) => r.received))
  const plain = runPair(cfg({ gap: 'No outage', fix: 'No fix' }))
  for (const x of plain.fixed.samples) close(x.north, x.estimate)
  const shore = runPair(cfg({ path: 'Via shore', age: '8' }))
  assert.equal(decision(shore), 'Keep the fixed line')
  assert.notEqual(shore.adaptive.samples[0].target, p.adaptive.samples[0].target)
  const shoreOk = runPair(cfg({ path: 'Via shore', range: '1500', age: '8' }))
  close(shoreOk.adaptive.samples[0].target, shore.adaptive.samples[0].target)
  assert.notEqual(shoreOk.adaptive.samples[1].target, shore.adaptive.samples[1].target)
})
test('Depth loss stops both policies. Reserve and evidence determine the decision', () => {
  const p = runPair(standard)
  assert.equal(decision(p), 'Use adaptive steering')
  const early = runPair(cfg({ gap: 'Lose depth' }))
  assert.equal(decision(early), 'Repeat after repairing depth')
  assert.ok(early.adaptive.aborted && early.fixed.samples.at(-1).t === 50)
  assert.equal(decision(runPair(cfg({ budget: '2' }))), 'Shorten both routes')
  assert.equal(decision({ ...p, adaptive: p.fixed }), 'No winner on sample count')
  assert.equal(early.fixed.samples.length, early.adaptive.samples.length)
  assert.equal(riverCsv(p).trim().split('\n').length, 25)
  for (const seed of presets.seed)
    for (const current of presets.current)
      for (const age of presets.age) {
        const pair = runPair(cfg({ current, seed, age }))
        for (const r of [pair.fixed, pair.adaptive]) {
          assert.ok(
            r.samples.every(
              (x, i) => x.t === i * 10 && Math.abs(x.north) <= 30 && Number.isFinite(x.sigma) && x.sigma >= 0,
            ),
          )
          assert.equal(r.samples[0].north, 0)
          assert.ok(r.samples.at(-1).used >= 0.799)
          assert.ok(r.count <= 12)
        }
        assert.deepEqual(
          pair.fixed.samples.map((p) => p.front),
          pair.adaptive.samples.map((p) => p.front),
        )
      }
})
test('Replaying a stored comparison is deterministic and does not award course progress', () => {
  const core = {
    ...blank(),
    studies: { river: { settings: standard, lesson: 'l26', at: new Date().toISOString(), result: 'check', log: [] } },
  }
  const copy = decode(JSON.stringify(core))
  assert.equal(copy.xp, 0)
  assert.throws(() => decode(JSON.stringify({ ...copy, riverCode: 3 })), /saved 190-lesson/)
  assert.deepEqual(copy.passed, {})
  assert.deepEqual(runPair(copy.studies.river.settings), runPair(standard))
})
test('The downloadable Python program independently scores the rows and catches a broken rule', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'river-course-'))
  const run = runPair(standard)
  writeFileSync(join(cwd, 'river.csv'), riverCsv(run))
  writeFileSync(join(cwd, 'check_river.py'), pythonCheck)
  const out = execFileSync('python3', ['check_river.py'], { cwd, encoding: 'utf8' })
  for (const r of [run.fixed, run.adaptive])
    assert.ok(out.includes(r.mode + '  ' + r.count + '/12 in band  RMS ' + r.rms.toFixed(2)))
  writeFileSync(join(cwd, 'check_river.py'), pythonCheck.replace('<= 2', '< 2'))
  const failed = spawnSync('python3', ['check_river.py'], { cwd, encoding: 'utf8' })
  assert.equal(failed.status, 1)
  assert.match(failed.stderr, /FAIL: test_boundary/)
})
