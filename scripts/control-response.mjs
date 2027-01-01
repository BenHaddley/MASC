import { runClang } from '@yowasp/clang'
import { compile } from '../src/laboratory/program.ts'
import { example, controller } from '../src/laboratory/cruise.ts'
import { sources } from '../src/laboratory/curriculum.ts'
import { profile } from '../src/laboratory/missions.ts'
import { defaults } from '../src/laboratory/model.ts'
import { Simulation } from '../src/laboratory/engine.ts'
import { assess } from '../src/laboratory/assess.ts'
const trial = { id: 'heading', c: profile('heading', { ...defaults, pilot: true }) }
for (const [name, src] of Object.entries({
  reference: example,
  south: example.replace('90.0', '180.0'),
  low: example.replace('0.6', '0.25'),
  zero: example.replace('setRudder(rudder)', 'setRudder(0)'),
})) {
  const { mod } = await compile(runClang, { ...sources(), [controller]: src }, true, true)
  const sim = new Simulation(trial, mod)
  sim.step(600)
  const h = sim.boats[0].history,
    peak = Math.max(...h.map((x) => x.NAV_HEADING)),
    last = h.findLast((x) => Math.abs(x.error) > 1)
  console.log(
    name,
    'target',
    h[0].DESIRED_HEADING,
    '2,5,10,30s',
    ...[19, 49, 99, 299].map((i) => h[i].NAV_HEADING.toFixed(2)),
    'peak',
    peak.toFixed(2),
    'last outside 1°',
    last?.t,
    'assess',
    ...[0, 1].map((i) => assess(trial, mod, i).passed),
  )
}
