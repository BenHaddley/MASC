import { runClang } from '@yowasp/clang'
import { compile } from '../src/laboratory/program.ts'
import { Simulation, round } from '../src/laboratory/engine.ts'
import { defaults } from '../src/laboratory/model.ts'
import { profile } from '../src/laboratory/missions.ts'
import { sources } from '../src/laboratory/curriculum.ts'
const { mod } = await compile(runClang, sources(true))
const id = process.argv[2],
  i = Number(process.argv[3]) || 0
const c = {
  ...profile(id, defaults),
  heading: i ? 335 : 50,
  target: i ? 10 : 350,
  seed: i ? 65 : 23,
  depth: i ? 5 : 2,
  demand: i ? 2 : 4,
  efficiency: i ? 0.85 : 1,
  current: id === 'expedition' ? (i ? -0.08 : 0.08) : i ? 0.06 : -0.04,
  speed: i ? 1.35 : 1.6,
}
const sim = new Simulation({ id, c }, mod),
  b = sim.boats[0]
sim.step(4400)
console.log(b.route, b.logs)
for (const v of b.history.filter((p, j) => j % (p.t < 18 ? 4 : 60) === 0))
  console.log(
    ...[
      't',
      'x',
      'y',
      'RANGE',
      'speed',
      'DESIRED_SPEED',
      'h',
      'DESIRED_HEADING',
      'GRADIENT',
      'TEMP',
      'FILTER',
      'CTD_OK',
      'wp',
    ].map((k) => round(v[k])),
  )
