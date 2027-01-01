import { runClang } from '@yowasp/clang'
import { compile } from '../src/laboratory/program.ts'
import { Simulation } from '../src/laboratory/engine.ts'
import { defaults } from '../src/laboratory/model.ts'
import { profile } from '../src/laboratory/missions.ts'
import { sources } from '../src/laboratory/curriculum.ts'
const t0 = performance.now()
const { mod } = await compile(runClang, sources(true))
console.log('Clang first build ms', Math.round(performance.now() - t0))
for (const id of ['expedition', 'collaboration']) {
  const s = new Simulation({ id, c: profile(id, defaults) }, mod)
  const t = performance.now()
  for (let i = 0; i < 1800; i++) s.step(20)
  const elapsed = performance.now() - t
  console.log({
    id,
    boats: s.boats.length,
    seconds: 1800,
    elapsedMs: Math.round(elapsed),
    warp: Math.round(1800000 / elapsed),
    rows: s.boats[0].history.length,
    heapMiB: Math.round(process.memoryUsage().heapUsed / 1048576),
    rssMiB: Math.round(process.memoryUsage().rss / 1048576),
  })
}
