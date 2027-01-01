// Run from the checkout after collecting screenshots and the two browser audits.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const dir = process.env.MASC_SHOTS || 'docs/VirtualLab/evidence'
const file = (name) => readFileSync(dir + '/' + name)
const json = (name) => JSON.parse(file(name))
const run = json('observations.json')
assert.deepEqual(run.errors, [])
const byName = new Map(run.captures.map((c) => [c.label, c]))
const sizes = [
  '1280x720',
  '1366x768',
  '1440x900',
  '1512x982',
  '1672x941',
  '1920x1080',
  '2560x1440',
  '3840x2160',
]
const cameras = ['orbit', 'inspection', 'above', 'side']
for (const size of sizes) assert.equal(byName.get(size)?.screen.join('x'), size)
for (const label of ['workstation', 'chart', 'sensors', 'diagnostic', ...cameras]) {
  assert.ok(byName.has(label), 'Missing browser capture ' + label)
}
assert.deepEqual(
  run.timings.map((t) => t.q),
  ['Low', 'Medium', 'High', 'Ultra'],
)
for (const t of run.timings) assert.ok(t.fps.length === 3 && t.fps.every((n) => n > 0))
const layout = byName.get('1672x941').panels
assert.deepEqual(layout.dview, [602, 106, 1070, 480])
assert.deepEqual(layout.meters, [602, 586, 1070, 49])
assert.deepEqual(layout.graphBox, [602, 635, 1070, 255])
assert.deepEqual(layout.footer, [0, 890, 1672, 51])
for (const c of run.captures) {
  const png = file(c.label + '.png')
  assert.equal(png.toString('ascii', 1, 4), 'PNG')
  const size = [png.readUInt32BE(16), png.readUInt32BE(20)]
  const camera = cameras.includes(c.label)
  assert.deepEqual(size, camera ? c.panels.dview.slice(2) : c.screen, c.label)
  assert.deepEqual(c.page, c.screen, c.label)
  if (camera || /^\d+x\d+$/.test(c.label)) {
    assert.equal(c.model.t, '30')
    assert.equal(c.model.ready, '15')
    assert.equal(c.graph.samples, '300')
    assert.equal(c.graph.value, byName.get('1672x941').graph.value)
  }
}
for (const name of ['baseline', 'south', 'lower-gain', 'zero']) {
  const c = byName.get(name === 'baseline' ? '1672x941' : name)
  const lines = file(name + '.csv')
    .toString()
    .trim()
    .split(/\r?\n/)
  const header = lines.shift().split(',')
  const values = lines.map((line) => line.split(',').map(Number))
  const series = (k) => values.map((row) => row[header.indexOf(k)])
  assert.equal(values.length, 300)
  assert.ok(series('t').every((t, i) => Math.abs(t - (i + 1) / 10) < 1e-7))
  assert.ok(series('DESIRED_HEADING').every((h) => h === Number(c.graph.target)))
  const compass = series('NAV_HEADING')
  assert.equal(compass.at(-1), Number(c.graph.value))
  if (name === 'zero') assert.ok(series('h').every((h) => h === 75))
  const outside = series('error').findLastIndex((e) => Math.abs(e) > 1)
  console.log(name, {
    at5: compass[49],
    peak: Math.max(...compass),
    lastOutside: series('t')[outside],
    end: compass.at(-1),
  })
}
const narration = json('narration.json')
assert.ok(narration.paused && narration.starts > 0 && narration.starts === narration.ends)
assert.deepEqual(narration.errors, [])
for (const [name, count] of [
  ['stability.json', 16],
  ['stability-long.json', 64],
]) {
  const log = json(name)
  assert.equal(log.samples.length, count)
  assert.deepEqual(log.errors, [])
  assert.equal(log.afterStop, 0)
  assert.ok(log.samples.every((s) => s.workers === 1 && s.canvases === 1))
  console.log(log.samples.length, 'restarts, one canvas and worker per sample, none running after Stop')
}
console.log(run.captures.length, 'screenshots checked against layout and recording data')
