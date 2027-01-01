import { walkthrough } from '../src/laboratory/practicum.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { runClang } from '@yowasp/clang'
import { tasks, task, sources, starter } from '../src/laboratory/curriculum.ts'
import {
  wrap,
  hull,
  balance,
  move,
  defaults,
  Instruments,
  dist,
  bearing,
} from '../src/laboratory/model.ts'
import { Simulation } from '../src/laboratory/engine.ts'
import { profile, coverage, lines, inside } from '../src/laboratory/missions.ts'
import { compile } from '../src/laboratory/program.ts'
import { create, migrate } from '../src/laboratory/storage.ts'
import { practicum } from '../src/laboratory/map.ts'
import { assess } from '../src/laboratory/assess.ts'
const ref = sources(true)
const { mod } = await compile(runClang, ref)
test('each lesson has a task, working file, graded objective and hints', () => {
  const ids = fs
    .readdirSync('src/content')
    .filter((f) => f.endsWith('.md'))
    .flatMap((f) =>
      fs
        .readFileSync('src/content/' + f, 'utf8')
        .split(/^## /m)
        .slice(1)
        .map((row) => row.split(' ')[0]),
    )
  assert.equal(ids.length, 64)
  assert.deepEqual(Object.keys(practicum).sort(), ids.sort())
  for (const id of ids) assert.equal(task(practicum[id]).id, practicum[id])
  for (const t of tasks) {
    assert(t.hints.length >= 2 && t.steps.length >= 3)
    assert(ids.includes(t.lesson))
  }
  for (const t of tasks.slice(1)) assert.equal(walkthrough(t).length, 12)
})
test('trim, dissipation, battery, rotation and compass conventions', () => {
  const c = structuredClone(defaults),
    a = hull()
  assert(balance(c).fraction < 1)
  assert.throws(() => balance({ ...c, payload: 25 }))
  assert.equal(wrap(1 - 359), 2)
  assert.equal(bearing([0, 0], [3, 0]), 90)
  assert.equal(dist([0, 0], [3, 4]), 5)
  for (let i = 0; i < 200; i++) move(a, c, { MOTOR: 0.4 }, i / 20, 25)
  assert(a.y > 9 && Math.abs(a.x) < 0.001 && a.speed > 1.5 && a.battery < 100)
  const high = a.speed
  for (let i = 0; i < 100; i++) move(a, c, { RUDDER: 0.5 }, i / 20, 25)
  assert(a.speed < high && a.h > 3)
  a.z = 4
  c.spatial = true
  for (let i = 0; i < 60; i++) move(a, c, {}, i / 20, 0)
  assert(a.z < 4)
})
test('sensor latency, surface conditions, cadence, drift, noise and failure', () => {
  const c = structuredClone(defaults),
    a = hull(),
    s = new Instruments(29)
  const records = []
  for (let i = 0; i < 35; i++) records.push({ ...s.sense(a, c, i) })
  assert.equal(records[0].TEMP, undefined)
  assert.equal(records[4].TEMP, records[13].TEMP)
  assert.notEqual(records[4].TEMP, records[14].TEMP)
  assert(Number.isFinite(records[10].GPS_X))
  a.z = 3
  assert.equal(s.sense(a, c, 35).GPS_X, undefined)
  c.hardware.CTD.failed = true
  assert.equal(s.sense(a, c, 36).CTD_OK, 0)
  c.hardware.Compass.drift = 2
  for (let n = 37; n < 62; n++) s.sense(a, c, n)
  assert(s.values.NAV_HEADING > 5)
})
test('worker batch size does not change a seeded trajectory', () => {
  const trial = { id: 'heading', c: profile('heading', defaults) }
  const a = new Simulation(trial, mod),
    b = new Simulation(trial, mod)
  a.step(400)
  for (let n = 0; n < 40; n++) b.step(10)
  assert.deepEqual(a.boats[0].history, b.boats[0].history)
  assert(Math.abs(a.boats[0].frame().error) < 4)
})
test('scan-line intersections and footprint union', () => {
  assert.equal(lines(defaults.polygon, 5).length, 8)
  assert(inside([6, 12], defaults.polygon))
  const a = coverage(defaults, [
    { x: 5, y: 7 },
    { x: 5, y: 7 },
  ])
  assert(a.hits === a.repeat && a.hits > 0 && a.percent < 100)
  assert.throws(() => lines(defaults.polygon, 0))
})
test('old saves migrate without replacing work', () => {
  const x = create()
  x.schema = 1
  x.projects[0].files = { 'startup.cpp': '// student work' }
  const y = migrate(x).projects[0]
  assert.equal(y.files['startup.cpp'], '// student work')
  assert(y.files['expedition.cpp'])
  assert.throws(() => migrate({ schema: 2, projects: [{}], index: 0 }))
})
test('compiler diagnostics and all 25 positive and negative assessment pairs', async () => {
  await assert.rejects(
    compile(runClang, { ...ref, 'startup.cpp': 'not a valid program' }),
    /startup.cpp:/,
  )
  for (const t of tasks.slice(1)) {
    const trial = { id: t.id, c: profile(t.id, defaults) }
    const reports = [0, 1].map((i) => assess(trial, mod, i))
    assert(
      reports.every((r) => r.passed),
      t.id + ' ' + JSON.stringify(reports),
    )
    const broken = await compile(runClang, {
      ...ref,
      [t.id + '.cpp']: 'void ' + t.id + '(Vehicle& v) {}',
    })
    assert(![0, 1].every((i) => assess(trial, broken.mod, i).passed), 'empty ' + t.id)
  }
})
test('earlier steering and sensing failures are visible during the expedition', async () => {
  for (const name of ['heading', 'depth', 'navigation', 'sampling', 'acoustic', 'adaptive']) {
    const broken = await compile(runClang, { ...ref, [name + '.cpp']: starter(task(name)) })
    const r = assess({ id: 'expedition', c: profile('expedition', defaults) }, broken.mod, 1)
    assert(!r.passed, name + ' absent')
  }
})
test('busy channel queues or drops packets, peer programs have independent state', () => {
  const c = profile('collaboration', defaults)
  c.loss = 1
  c.bitrate = 24
  const s = new Simulation({ id: 'collaboration', c }, mod)
  s.step(1400)
  assert(s.boats.every((b) => b.received === 0 && b.packets.length > 0))
  assert.notDeepEqual(s.boats[0].route, s.boats[1].route)
})
test('sandbox assignments deploy different compiled images to the two boats', async () => {
  const c = { ...profile('fleet', defaults), hooks: ['propulsion'] }
  const other = await compile(runClang, {
    ...ref,
    'propulsion.cpp': 'void propulsion(Vehicle& v) { v.setPropeller(0.1); }',
  })
  const s = new Simulation({ id: 'fleet', c }, mod, undefined, other.mod)
  s.step(200)
  assert(s.boats[0].a.speed > s.boats[1].a.speed + 0.5)
  assert(s.boats[1].a.speed > 0)
})
test('process stops and a missing input change actual reports', () => {
  const c = { ...profile('reporter', defaults), east: 4 }
  const s = new Simulation({ id: 'reporter', c }, mod)
  s.step(30)
  assert(Math.abs(s.boats[0].frame().REPORT_X - 4) < 0.5)
  s.update({ fault: 7 })
  s.step(2)
  assert.equal(s.boats[0].frame().REPORT_X, 0)
  s.update({ apps: [] })
  s.step(20)
  assert.equal(s.boats[0].a.force < 10, true)
  s.update({ apps: c.apps, fault: 0 })
  s.step(20)
  assert(s.boats[0].a.force > 40)
})
test('live mission completes at the same tick and with the same measurements at every display speed', () => {
  const trial = { id: 'expedition', c: profile('expedition', defaults) }
  const runs = [1, 17, 50].map((count) => {
    const s = new Simulation(trial, mod)
    while (!s.step(count, true)) assert(s.boats[0].n < 5000)
    return s.boats[0]
  })
  assert.equal(runs[0].reached, 10)
  assert(runs[0].wantsReturn)
  for (const b of runs) {
    assert.deepEqual(b.samples, runs[0].samples)
    assert.equal(b.n, runs[0].n)
    assert.equal(b.history.at(-1).t, b.frame().t)
  }
  console.log('Expedition', runs[0].n, 'ticks', runs[0].samples.length, 'samples')
})
