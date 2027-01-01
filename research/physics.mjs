// Writes NAUTILUS_PATH_PHYSICS.md. It runs the real models and compares them with answers worked out another way.
// Run: node --experimental-strip-types research/physics.mjs
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { drive, float, turn } from '../src/core/modules/tank.ts'
import { vehicle } from '../src/core/modules/expedition.sim.ts'

const rows = []
const faults = []
const test = (what, how, got, want, by, unit) => {
  const ok = Math.abs(got - want) <= by
  if (!ok) faults.push(what)
  rows.push(`| ${what} | ${how} | ${got.toFixed(3)} ${unit} | ${want.toFixed(3)} ${unit} | ${by} ${unit} | ${ok ? 'Yes' : '**No**'} |`)
}
const at = (list, t) => list.find((r) => Math.abs(r[0] - t) < 1e-6)[1]

// Speed from rest with drag that grows with speed squared has an exact answer, a tanh curve.
for (const thrust of [0.25, 0.5, 1]) {
  const top = Math.sqrt((150 * thrust) / 24)
  test(`Speed after 10 s at ${thrust * 100}% thrust`, 'Exact solution, tanh', at(drive(thrust), 10), top * Math.tanh((10 * 24 * top) / 132), 0.02, 'm/s')
  test(`Top speed at ${thrust * 100}% thrust`, 'Thrust equals drag', at(drive(thrust), 60), top, 0.005, 'm/s')
}
// Sinking settles where weight in water equals drag.
for (const net of [-1, -2]) {
  const list = float(net)
  const pull = 9.81 * -net
  const settled = (-88 + Math.sqrt(88 ** 2 + 4 * 20 * pull)) / 40
  const i = list.findIndex((r) => Math.abs(r[0] - 15) < 1e-6)
  test(`Sinking speed when ${-net} kg heavy`, 'Weight equals drag, quadratic formula', (list[i][1] - list[i - 2][1]) / (list[i][0] - list[i - 2][0]), settled, 0.002, 'm/s')
}
// A rudder lag followed by a yaw lag has an exact answer too.
const exact = (rate, t) => rate * (t - 0.96 - (0.18 ** 2 * Math.exp(-t / 0.18) - 0.78 ** 2 * Math.exp(-t / 0.78)) / (0.78 - 0.18))
// The model moves in steps of 0.05 s and uses each new value at once, so a turn runs two steps, 0.1 s, ahead of the exact answer.
const early = (rate) => +(Math.abs(rate) * 0.1 + 0.05).toFixed(2)
for (const [speed, rudder] of [[1.5, 0.5], [0.8, 0.5], [1.5, -0.25]]) {
  const rate = 42 * rudder * Math.min(1, speed ** 2 / 1.6)
  const list = turn(speed, rudder)
  const end = list.at(-1)
  test(`Heading after ${end[0].toFixed(0)} s at ${speed} m/s, rudder ${rudder}`, 'Exact solution of the two lags', end[1], exact(rate, end[0]), early(rate), '°')
}
// The expedition vehicle, compiled and run.
const dir = mkdtempSync(join(tmpdir(), 'masc-physics-'))
try {
  const write = (name, text) => writeFileSync(join(dir, name), text)
  write('expedition.hpp', vehicle)
  write('revision.hpp', '')
  write('steer.cpp', 'double rudder(double, double) { return 0; }\n')
  write('range.cpp', 'double distanceTo(double, double) { return 0; }\n')
  write('bearing.cpp', 'double bearingTo(double, double) { return 0; }\n')
  write('turn.cpp', 'double turnTo(double, double) { return 0; }\n')
  write('main.cpp', `#include "expedition.hpp"
int main() {
  auto flat = [](double, double) { return 12.0; };
  Vehicle line("a", {0, 0}, 30, flat, 1);
  for (int i = 0; i < 2000; i++) line.step(0);
  std::printf("%.6f %.6f %.6f\\n", line.east(), line.north(), line.energy());
  Vehicle arc("b", {0, 0}, 0, flat, 1);
  double total = 0, last = 0, west = 0, east = 0;
  for (int i = 0; i < 4000; i++) {
    arc.step(0.25);
    double d = arc.heading() - last;
    if (d < -180) d += 360;
    total += d;
    last = arc.heading();
    if (i > 2000) { west = std::min(west, arc.east()); east = std::max(east, arc.east()); }
  }
  double low = 1e9, high = -1e9;
  for (int i = 0; i < 2000; i++) { arc.step(0.25); low = std::min(low, arc.east()); high = std::max(high, arc.east()); }
  std::printf("%.6f %.6f\\n", total, (high - low) / 2);
  Vehicle sensor("c", {0, 0}, 0, flat, 7);
  int lost = 0; double sum = 0, worst = 0;
  for (int i = 0; i < 4700; i++) { Reading r = sensor.temperature(); if (!r.valid) { lost++; continue; } sum += r.value; worst = std::max(worst, std::fabs(r.value - 12)); }
  std::printf("%d %.6f %.6f\\n", lost, sum / (4700 - lost), worst);
}
`)
  execFileSync('c++', ['-std=c++17', '-O1', '-o', join(dir, 'run'), join(dir, 'main.cpp')])
  const [line, arc, sensor] = execFileSync(join(dir, 'run'), { encoding: 'utf8' }).trim().split('\n').map((l) => l.split(' ').map(Number))
  test('East after 100 s at 30°', '1.5 m/s × 100 s × sin 30°', line[0], 75, 0.01, 'm')
  test('North after 100 s at 30°', '1.5 m/s × 100 s × cos 30°', line[1], 150 * Math.cos(Math.PI / 6), 0.01, 'm')
  test('Energy after 100 s', '120 W × 100 s ÷ 3,600', line[2], 120 * 100 / 3600, 0.001, 'Wh')
  test('Heading change in 200 s, rudder 0.25', 'Exact solution of the two lags', arc[0], exact(10.5, 200), early(10.5), '°')
  test('Radius of that circle', 'Speed ÷ turn rate', arc[1], 1.5 / (10.5 * Math.PI / 180), 0.05, 'm')
  test('Mean of 4,700 readings in 12 °C water', 'The true value', sensor[1], 12, 0.01, '°C')
  test('Largest sensor error', 'Half of the 0.3 °C range', sensor[2], 0.15, 0.002, '°C')
  test('Lost readings out of 4,700', '2 in every 47', sensor[0], 200, 0, 'readings')
} finally {
  rmSync(dir, { recursive: true })
}
writeFileSync('NAUTILUS_PATH_PHYSICS.md', `# Nautilus path physics checks

Generated by research/physics.mjs. Do not edit by hand. The laboratory’s own models have a separate page, [SIMULATION_VALIDATION.md](SIMULATION_VALIDATION.md).

**These checks show that the code solves its own equations correctly. They do not show that a real vehicle behaves this way.** The mass, drag, lags and power are teaching values. Nothing here was compared with a tank test or a sea trial.

## Models against answers worked out another way

| Quantity | Compared with | Model | Expected | Allowed difference | Agrees |
|---|---|---|---|---|---|
${rows.join('\n')}

The turning model runs 0.1 s ahead of the exact answer, which is two of its 0.05 s steps. At 21° a second that is 2.1°. The gap stays the same size during a steady turn and does not grow. The allowed difference for a heading is that gap plus 0.05°.

## What is left out

- The expedition holds speed at 1.5 m/s and treats position as known. There is no current, roll, pitch or wave motion in it.
- The depth and propulsion models in Module 0 each move in one direction only.
- Sound travels in straight lines at one speed, except in the lessons about ray bending.
- The thermal front is an invented shape, chosen so a survey can miss part of it.

## Formulas with published check values

The salinity and depth code in Module 14 reproduces the check values in UNESCO Technical Papers in Marine Science 44. The sound speed and absorption formulas were checked against other formulas, not their original papers. [NAUTILUS_PATH_SOURCES.md](NAUTILUS_PATH_SOURCES.md) lists them.

## Directions used everywhere

Heading is clockwise from north. East uses sine and north uses cosine. Depth is positive downwards. A positive rudder turns to starboard. Positive planes raise the nose. A positive vertical thruster command pushes down.
`)
console.log(rows.length - faults.length, 'of', rows.length, 'agree', faults)
if (faults.length) process.exitCode = 1
