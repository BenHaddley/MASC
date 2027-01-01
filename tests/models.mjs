import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as m from '../src/models.ts'
import { buildController, advance, initialBoat } from '../src/controller.ts'
import fs from 'node:fs'
import katex from 'katex'
test('all handout sessions have multiple complete, distinct teaching units', () => {
  const files = fs.readdirSync('src/content').filter((x) => x.endsWith('.md'))
  assert.equal(files.length, 10)
  const ids = new Set(),
    labs = new Map()
  for (const file of files) {
    const units = fs
      .readFileSync('src/content/' + file, 'utf8')
      .split(/^## /m)
      .slice(1)
    for (const block of units) {
      const [id, n] = block.split(' ')
      assert(!ids.has(id))
      ids.add(id)
      if (+n) labs.set(+n, (labs.get(+n) || 0) + 1)
      for (const [key, size] of [
        ['~', 5],
        ['?', 5],
        ['!', 3],
        [':', 3],
        ['=', 1],
        ['+', 1],
      ]) {
        const matches = block.split('\n').filter((line) => line.startsWith(key + ' '))
        assert.equal(matches.length, 1, id + ' ' + key)
        assert.equal(matches[0].split(' | ').length, size, id + ' ' + key)
      }
      for (const line of block.split('\n').filter((line) => line.startsWith('$ '))) {
        const [eq, spoken] = line.slice(2).split(' | ')
        assert(spoken)
        katex.renderToString(eq, { throwOnError: true })
      }
    }
  }
  assert.equal(labs.size, 26)
  for (let i = 1; i <= 26; i++) assert(labs.get(i) >= 2)
  assert.equal(ids.size, 64)
})
test('Mackenzie and Thorp numeric checks and link sensitivity', () => {
  const d = m.acousticDefaults,
    r = m.acoustics(d)
  assert(Math.abs(r.speed - 1491.435067861) < 1e-6)
  assert(Math.abs(r.tl - 65.988984) < 1e-5)
  assert.equal(r.tx, 1)
  assert.equal(m.acoustics({ ...d, metres: 3000 }).delay, 2 * r.delay)
  assert(m.acoustics({ ...d, noise: 110 }).ok < r.ok)
  assert.equal(m.acoustics({ ...d, loss: 100 }).ok, 0)
})
test('compass, route syntax and scope failure', () => {
  const zero = { x: 0, y: 0 }
  assert.equal(m.wrap(2 - 358), 4)
  assert.equal(m.bearing(zero, { x: 3, y: 0 }), 90)
  assert.equal(m.range(zero, { x: 3, y: 4 }), 5)
  assert.deepEqual(m.program(m.toCode(m.course)), m.course)
  assert.throws(() => m.program('GO 0 700'))
  const a = m.poke(m.dbStart(), 4)
  assert.equal(a.history.find((h) => h.name === 'FAST').value, 1)
  a.online[2] = false
  assert.equal(m.poke(a, 5).count, 1)
})
for (const mode of m.modes)
  test('recovery · ' + mode, () => {
    const c = { ...m.initial, mode, pair: true, failAt: 30 }
    const w = m.launch(c, m.course)
    for (let i = 0; i < 3500; i++) {
      if (i === 150) c.link = false
      if (i === 400) c.link = true
      m.tick(w, c)
    }
    assert.equal(w.ships[0].failures, 15)
    for (const a of w.ships) {
      assert.equal(a.state, 'home')
      assert(m.range(a, a.home) < 4)
      assert(a.received.length > 0)
      assert(a.sent === a.readings.length)
      if (mode === 'Front survey') assert(a.changes > 1 && a.cross.length > 1)
    }
  })
test('native reference and controller interpreter match at 600 ticks', () => {
  const source = fs.readFileSync('public/kit/heading_controller.cpp', 'utf8')
  const controller = buildController(source),
    b = initialBoat()
  for (let n = 0; n < 600; n++) advance(b, controller)
  assert(Math.abs(b.h - 90.00073) < 0.0001)
  assert.throws(() => buildController('window.alert()'))
  assert.throws(() => buildController(source.replace('kp * error', '5 / 0')))
})

test('every walkthrough has three distinct stages and one applied mission', () => {
  const lessons = fs
    .readdirSync('src/content')
    .filter((f) => f.endsWith('.md'))
    .flatMap((f) =>
      fs
        .readFileSync('src/content/' + f, 'utf8')
        .split(/^## /m)
        .slice(1)
        .map((t) => t.split(' ')[0]),
    )
  const stages = fs
    .readFileSync('src/content/steps.txt', 'utf8')
    .trim()
    .split('\n')
    .map((s) => s.split('|'))
  assert.deepEqual(
    stages.map(([id]) => id),
    lessons,
  )
  assert.equal(new Set(stages.flat()).size, 5 * lessons.length)
  for (const [id, ...parts] of stages) {
    assert.equal(parts.length, 4, id)
    assert(
      parts.every((p) => p.trim().length >= 40),
      id,
    )
  }
})
test('a lapse breaks a front bracket and pending samples drain on reconnection', () => {
  const c = { ...m.initial, pair: true, mode: 'Front survey', link: false, failAt: 25 }
  const w = m.launch(c, m.course)
  for (let i = 0; i < 144; i++) m.tick(w, c)
  assert.equal(w.ships[0].failures, 12)
  assert.equal(w.ships[0].last, undefined)
  assert.equal(w.ships[1].received.length, 0)
  c.link = true
  for (let i = 0; i < 32; i++) m.tick(w, c)
  assert.equal(w.ships[0].failures, 15)
  assert.deepEqual(w.ships[1].received, w.ships[0].readings)
  assert(w.events.some((s) => s.includes('Link restored')))
})
test('independent module calculations and revision targets', async () => {
  const { assessments } = await import('../src/content/assessment.ts')
  const solutions = [
    Math.hypot(90, 120) / 2.5,
    60 / 1.5,
    60 / 12,
    100 / 40,
    Math.hypot(6, 8),
    150 / 15,
    (1 + 1.5 + 0.25) * 3,
    3,
    66 + (30 * 2) / 5,
    100 / (1.6 * 1.25),
  ]
  assert.deepEqual(
    assessments.map((row) => Number(row[2])),
    solutions,
  )
  assessments.forEach(([id], i) => {
    const file = fs.readdirSync('src/content').find((f) => f.startsWith('0' + i + '-'))
    assert(fs.readFileSync('src/content/' + file, 'utf8').includes('## ' + id + ' '))
  })
})
