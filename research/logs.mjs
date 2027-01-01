// Runs the worked expedition and keeps its logs, for students who open a later lesson first.
// Use: node --experimental-strip-types research/logs.mjs
import { fileURLToPath } from 'node:url'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { lesson, program, python, solutions } from '../src/core/lessons.ts'
import { read } from '../src/core/report.ts'
export function fly(id) {
  const t = lesson(id).task
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'masc-log-'))
  for (const [name, text] of Object.entries(program(t, solutions(t)))) fs.writeFileSync(path.join(dir, name), text)
  if (!python(t)) execFileSync('c++', ['-std=c++17', '-Wall', 'main.cpp', '-o', 'out'], { cwd: dir, stdio: 'inherit' })
  const r = read(execFileSync(python(t) ? 'python3' : path.join(dir, 'out'), python(t) ? ['main.py'] : [], { cwd: dir, input: 'submit\n' }).toString())
  fs.rmSync(dir, { recursive: true })
  return r
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const save = (v) => fs.writeFileSync(new URL('../src/core/modules/expedition.logs.json', import.meta.url), JSON.stringify(v, null, 1) + '\n')
  const [a, b] = [fly('masc-187'), fly('masc-188')]
  Object.assign(lesson('masc-187').task, { made: a.files })
  Object.assign(lesson('masc-188').task, { made: b.files })
  const c = fly('masc-189')
  for (const r of [a, b, c]) console.log(r.text + '\n' + r.checks.filter((c) => !c.ok).map((c) => 'FAILED ' + c.name + ': ' + c.detail).join('\n') + '\n')
  save({ baseline: a.files, adaptive: b.files, results: c.files })
}
