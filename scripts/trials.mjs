import { runClang } from '@yowasp/clang'
import { compile } from '../src/laboratory/program.ts'
import { assess } from '../src/laboratory/assess.ts'
import { defaults } from '../src/laboratory/model.ts'
import { sources, tasks } from '../src/laboratory/curriculum.ts'
const { mod, log } = await compile(runClang, sources(true))
if (log) console.log(log)
for (const { id } of tasks.slice(1)) {
  if (process.argv[2] && !process.argv[2].split(',').includes(id)) continue
  const reports = [0, 1].map((i) => assess({ id, c: defaults }, mod, i))
  console.log(id, ...reports.map((r) => (r.passed ? '✓' : '✗') + r.detail))
  if (!reports.every((r) => r.passed)) process.exitCode = 1
}
