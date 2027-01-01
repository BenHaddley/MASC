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

import { controller, example } from '../src/laboratory/cruise.ts'
test('three Nautilus exports retain every moving pivot and engineering assembly within triangle budgets', () => {
  for (const [suffix, lo, hi] of [
    ['-low', 5000, 15000],
    ['-medium', 20000, 50000],
    ['', 50000, 120000],
  ]) {
    const b = fs.readFileSync('public/models/nautilus/MASC-01' + suffix + '.glb')
    const j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString())
    const tris = j.meshes
      .flatMap((x) => x.primitives)
      .reduce((n, p) => n + j.accessors[p.indices].count / 3, 0)
    assert.ok(tris >= lo && tris <= hi, suffix + ' ' + tris)
    for (const id of [
      'MASC_01_ROOT',
      'Hull',
      'Nose',
      'EquipmentHousing',
      'Propeller',
      'PropellerShroud',
      'RudderUpper',
      'RudderLower',
      'DivePlaneLeft',
      'DivePlaneRight',
      'CameraLens',
      'SensorDome',
      'Antenna',
      'Headlight',
      'NavigationLights',
    ]) {
      assert.ok(
        j.nodes.find((n) => n.name === id),
        id,
      )
    }
  }
})
test('the heading lab executes arbitrary C++ with external headers, saturation, faults and variable waypoint requests', async () => {
  const src = {
    ...sources(),
    [controller]: example,
    'helper.hpp': 'inline double correct(double x) { if (x > 0) return x; return x*2; }',
  }
  async function run(source, changes = {}) {
    const { mod } = await compile(runClang, { ...src, [controller]: source }, true, true)
    const trial = {
      id: 'heading',
      c: { ...profile('heading', { ...defaults, pilot: true }), ...changes },
    }
    const sim = new Simulation(trial, mod)
    sim.step(600)
    return sim.boats[0].history
  }
  const normal = await run(example),
    south = await run(example.replace('90.0', '180.0')),
    weak = await run(example.replace('0.6', '0.25')),
    off = await run(example.replace('setRudder(rudder)', 'setRudder(0)'))
  assert.equal(normal.length, 300)
  assert.ok(Math.abs(normal.at(-1).h - 90) < 0.2 && Math.abs(south.at(-1).h - 180) < 0.2)
  assert.equal(south[0].command, 30)
  assert.ok(south[0].rudderDeg < 30 && south[0].h < 76)
  assert.ok(weak[49].h < normal[49].h - 3)
  assert.equal(off.at(-1).h, 75)
  const biased = await run(
    '#include "helper.hpp"\n' + example.replace('kp * error', 'kp * correct(error)'),
    { fault: 3 },
  )
  assert.ok(Math.abs(biased.at(-1).h - 68) < 2)
  const via = example.replace('target - heading', 'auv.getTargetHeading() - heading')
  const { mod } = await compile(
    runClang,
    {
      ...src,
      [controller]: via,
      'navigation.cpp': 'void navigation(Vehicle& v) {v.setHeading(v.time()<8 ? 120 : 70);}',
      'speed.cpp': 'void speed(Vehicle& v) {v.setPropeller(.36);}',
    },
    true,
    false,
  )
  const sim = new Simulation(
    { id: 'navigation', c: profile('navigation', { ...defaults, pilot: true }) },
    mod,
  )
  sim.step(600)
  assert.equal(sim.boats[0].history[1].DESIRED_HEADING, 120)
  assert.ok(Math.abs(sim.boats[0].a.h - 70) < 1)
})

import { compare } from '../src/laboratory/validate.ts'
import { Hydrodynamics, nautilus } from '../src/laboratory/engineering.ts'
const fixture = JSON.parse(fs.readFileSync('public/reference/remus.json', 'utf8'))
test('PythonVehicleSimulator oracle covers both models, all motions, feedback and coast thresholds', () => {
  assert.equal(fixture.rev, '85a47da8d861f715e217d1803539b8eb7fcfe5b6')
  const checks = compare(fixture)
  for (const model of ['Nautilus', 'REMUS']) {
    assert.deepEqual(
      checks.filter((c) => c.model === model).map((c) => c.scenario),
      ['coast', 'circle', 'current', 'feedback'],
    )
  }
  for (const result of checks) assert.ok(result.pass, JSON.stringify(result))
  assert.ok(checks.every((c) => Object.keys(c.errors).length >= 11))
  assert.ok(fixture.runs.every((run) => run.rows.length === Math.floor(run.steps / 100)))
  const changed = structuredClone(fixture)
  changed.runs[2].rows[4][3] += 0.0001
  assert.equal(compare(changed)[2].pass, false)
})
test('engineering limits, hydrostatics and tied controller / physics clocks', async () => {
  const h = new Hydrodynamics(nautilus(defaults))
  h.step([0, 0, 0])
  assert.ok(h.nu[2] < 0)
  assert.ok(h.added.every((x) => x > 0))
  assert.throws(() => new Hydrodynamics(nautilus({ ...defaults, finArea: 0 })), /fin/)
  const { mod: controller } = await compile(runClang, {
    ...ref,
    'heading.cpp': `
#include "sensors.hpp"
#include "actuators.hpp"
void heading(Vehicle& v){
 static int calls=0;
 v.publish("CALLS",++calls);
 v.publish("INTERVAL",v.dt());
 v.setPropeller(.9);
 v.setDivePlanes(.2);
 v.setRudder(2);
 Nautilus::illuminate(v,.2,87);
}
`,
  })
  const exports = WebAssembly.Module.exports(controller).map((x) => x.name)
  for (const name of ['controller_init', 'controller_update', 'tick', 'memory'])
    assert.ok(exports.includes(name))
  for (const controlHz of [5, 10, 20]) {
    const c = { ...defaults, engineering: true, controlHz, hooks: ['heading'] }
    const sim = new Simulation({ id: 'heading', c }, controller)
    sim.step(80)
    const f = sim.boats[0].frame()
    assert.equal(f.CALLS, 4 * controlHz)
    assert.equal(f.INTERVAL, 1 / controlHz)
    assert.equal(f.scan, 65)
    assert.ok(f.rudderDeg > 29.99 && f.rudderDeg <= 30)
    // Acceleration below the centre of buoyancy initially pitches the body down.
    assert.ok(f.speed > 1 && f.lights < 0.21 && f.pitch < 0)
    assert.ok(Math.abs(f.planes - 0.2) < 1e-6)
    sim.step(80)
    assert.ok(sim.boats[0].a.pitch > 3)
    assert.equal(f.MOTOR, 0.9)
    sim.update({ poke: { DEPLOY: 0 } })
    sim.step(20)
    assert.equal(sim.boats[0].frame().CALLS, 8 * controlHz)
    assert.ok(sim.boats[0].a.motor < 0.1)
  }
})
test('Bravo resolves competing survey and shallow objectives before depth control', () => {
  const c = { ...defaults, hooks: ['behavior', 'depth'] }
  const sim = new Simulation({ id: 'behavior', c }, mod)
  sim.update({ poke: { GUARD_DEPTH: 1, GUARD_WEIGHT: 60 } })
  sim.step(1)
  const boat = sim.boats[0]
  assert.equal(boat.db.DESIRED_DEPTH, 1)
  assert.equal(boat.db.GUARD_ACTIVE, 1)
  boat.at = 1
  sim.step(2)
  assert.equal(boat.db.SURVEY_DEPTH, 4)
  assert.equal(boat.db.DESIRED_DEPTH, 4)
  assert.equal(boat.db.GUARD_ACTIVE, 0)
  sim.update({ poke: { GUARD_WEIGHT: 80 } })
  sim.step(1)
  assert.equal(boat.db.DESIRED_DEPTH, 1)
})
