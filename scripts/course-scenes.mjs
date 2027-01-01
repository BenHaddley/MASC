// Rebuild the traces for the offline engineering walkthroughs from the same native
// programs the learner can download. Never use arbitrary drafts for these builds.
import { authored, program, python, solutions } from '../src/core/lessons.ts'
import { read, good } from '../src/core/report.ts'
import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawn } from 'node:child_process'
const work = authored.filter((l) => l.task.kind === 'code')
const scenes = {}
function execute(command, args, cwd, input = '') {
  return new Promise((resolve, reject) => {
    const p = spawn(command, args, { cwd, timeout: 45000 })
    let out = '',
      errors = ''
    p.stdout.on('data', (chunk) => (out += chunk))
    p.stderr.on('data', (chunk) => (errors += chunk))
    p.on('error', reject)
    p.on('close', (code) => (code === 0 ? resolve(out) : reject(Error(errors || 'Exit ' + code))))
    p.stdin.end(input)
  })
}
async function record({ task: t, id }) {
  const dir = await mkdtemp(join(tmpdir(), 'nautilus-trial-'))
  try {
    for (const [name, text] of Object.entries(program(t, solutions(t)))) await writeFile(join(dir, name), text)
    if (!python(t)) await execute('c++', ['-std=c++17', 'main.cpp', ...(t.link || []), '-o', 'sim'], dir)
    const trial = async (mode) =>
      read(await execute(python(t) ? 'python3' : './sim', python(t) ? ['main.py'] : [], dir, mode + '\n'))
    const a = await trial('run')
    const b = await trial('submit')
    if (!good(b)) throw Error(id + ' failed its embedded checks')
    const n = Math.min(72, a.series.length)
    const samples = Array.from({ length: n }, (_, i) =>
      a.series[Math.round((i * (a.series.length - 1)) / Math.max(1, n - 1))].map((v) => +v.toPrecision(5)),
    )
    const output = a.text
      .split('\n')
      .filter((s) => s.trim())
      .slice(0, 8)
      .map((s) => s.slice(0, 128))
    const proof = b.checks
      .filter((c) => c.detail)
      .slice(0, 3)
      .map((c) => c.name + ' · ' + c.detail)
    scenes[id] = { output, proof, ...(n && { samples, axes: a.axes, say: a.say }) }
    console.log(id, n, output[0]?.slice(0, 42))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}
await Promise.all(
  Array.from({ length: 3 }, async () => {
    while (work.length) await record(work.shift())
  }),
)
const ordered = Object.fromEntries(authored.filter((l) => scenes[l.id]).map((l) => [l.id, scenes[l.id]]))
await writeFile(
  'src/core/scenes.json',
  JSON.stringify(ordered, null, 1).replace(
    /\[\s+(-?[\d.+e-]+(?:,\s*(?:-?[\d.+e-]+|null))*)\s+\]/g,
    (_, xs) => '[' + xs.replace(/\s/g, '') + ']',
  ) + '\n',
)
