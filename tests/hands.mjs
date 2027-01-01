// The lessons without a code editor: tank experiments, the pilot and the practice terminal.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFile } from 'node:child_process'
import { authored } from '../src/core/lessons.ts'
import { flown, passed, pilot, replay } from '../src/core/modules/tank.ts'
import { begin, changes, enter, HOME, pack, play, repoAt, state } from '../src/core/shell.ts'
const fails = (list) => list.filter((c) => !c.ok).map((c) => c.name)
const rigs = authored.filter((l) => l.task.kind === 'rig')
test('tank experiments pass when worked through and fail when left alone', () => {
  assert.equal(rigs.length, 8)
  for (const { id, task: t } of rigs) {
    const start = Object.fromEntries(t.controls.map((c) => [c.id, c.value]))
    const first = t.run(start)
    assert(first.say, id)
    for (const r of first.rows ?? []) assert(r.length === t.plot.lines.length + 1 && r.every(Number.isFinite), id)
    const seen = new Set()
    for (let n = 0; n < 5; n++) {
      const { runs, answers } = t.worked(n)
      for (const s of runs) assert(t.run(s).say, id)
      assert.deepEqual(fails(t.judge(runs, answers, n)), [], `${id} attempt ${n}`)
      assert(t.judge([], answers, n).some((c) => !c.ok), id + ' needs its runs')
      const blank = Object.fromEntries(t.ask(n).items.map((c) => [c.id, c.value ?? '']))
      const open = fails(t.judge(runs, blank, n))
      assert.equal(open.length, t.ask(n).items.length + (id === 'masc-008' ? 1 : 0), `${id}: ${open}`)
      for (const c of t.judge(runs, blank, n)) assert(c.detail && c.advice, id)
      seen.add(JSON.stringify(t.ask(n).text + t.ask(n).items.map((c) => c.label)) + JSON.stringify(answers))
    }
    assert(seen.size > 1, id + ' repeats its questions')
  }
})
test('common wrong answers in the tank', () => {
  const rig = (id) => rigs.find((l) => l.id === id).task
  const edit = (id, n, change) => { const w = rig(id).worked(n); return fails(rig(id).judge(w.runs, { ...w.answers, ...change(w.answers) }, n)) }
  assert.deepEqual(edit('masc-004', 0, (a) => ({ fast: a.fast * 2 })), ['Steady speed at four times the thrust'])
  assert.deepEqual(edit('masc-005', 0, () => ({ times: 2 })), ['How the turn grows with speed'])
  assert.deepEqual(edit('f2', 0, () => ({ error: -20 })), ['The error'])
  assert.deepEqual(edit('f2', 4, () => ({ rudder: 2 })), ['The rudder command'])
  assert.deepEqual(edit('masc-008', 0, (a) => ({ hours: a.hours * 1.1 })), ['It keeps the reserve'])
  assert.deepEqual(edit('masc-008', 0, () => ({ hours: 0.5 })), ['It uses the time available'])
})
const go = (orders) => orders.flatMap(([n, rudder, planes]) => Array.from({ length: n }, () => ({ rudder, planes })))
export const course = go([[5, 0, -1], [1, 0, 0], [1, 1, 0], [7, 0, 0], [6, 0, 1]])
test('the pilot passes both gates, and a replay must match its run', () => {
  const path = pilot(course)
  assert.equal(passed(path).length, 2, JSON.stringify(path.filter((_, i) => i % 10 === 0).map((p) => [p.east, p.north, p.depth, p.heading].map((v) => +v.toFixed(1)))))
  assert.deepEqual(fails(flown(course, replay(course))), [])
  assert.equal(replay(course).vehicle, 'MASC-01')
  assert.deepEqual(fails(flown(course, undefined)), ['Replay saved'])
  assert.deepEqual(fails(flown(course, replay(course.slice(1)))), ['Replay saved'])
  assert.deepEqual(fails(flown(course.slice(0, -4), replay(course.slice(0, -4)))), ['Back at the surface'])
  assert.deepEqual(fails(flown([], undefined)), ['Gate 1', 'Gate 2', 'Back at the surface', 'Replay saved'])
  const flat = go([[14, 0, 0]])
  assert(fails(flown(flat, replay(flat))).includes('Gate 1'), 'the gate has a depth')
})
// The computer's own compiler stands in for the one in the page.
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'masc-shell-'))
let made = 0
const spawn = (cmd, args, cwd, input = '') => new Promise((ok) => {
  const p = execFile(cmd, args, { cwd }, (e, out, err) => ok({ code: e ? (e.code ?? 1) : 0, out, err }))
  // A program may finish before it reads its input. Linux reports that as an error, and it is not one.
  p.stdin.on('error', () => {})
  p.stdin.end(input)
})
const tool = {
  async cc(args, files) {
    const at = path.join(dir, String(made++))
    fs.mkdirSync(at)
    for (const [p, v] of Object.entries(files).sort(([a], [b]) => a.length - b.length)) {
      fs.mkdirSync(path.join(at, v === null ? p : path.dirname(p)), { recursive: true })
      if (v !== null) fs.writeFileSync(path.join(at, p), v)
    }
    const r = await spawn('c++', args, at)
    const out = {}
    for (const f of fs.readdirSync(at, { recursive: true })) {
      const full = path.join(at, f)
      if (typeof files[f] !== 'string' && fs.statSync(full).isFile()) out[f] = new Uint8Array(fs.readFileSync(full))
    }
    return { log: r.err + r.out, out: r.code ? undefined : out }
  },
  async exec(program) {
    const at = path.join(dir, 'run' + made++)
    fs.writeFileSync(at, program, { mode: 0o755 })
    const r = await spawn(at, [], dir)
    return { out: r.out, code: r.code }
  },
}
async function work(task, steps) {
  const s = begin(task)
  await play(s, task.before ?? [], tool)
  s.log = []
  await play(s, steps, tool)
  return s
}
const judge = (task, s) => { const copy = structuredClone(s); return task.judge(copy, (line) => enter(copy, line, tool)) }
const shells = authored.filter((l) => l.task.kind === 'shell')
const without = (id, ...drop) => shells.find((l) => l.id === id).task.worked.filter((x) => !drop.some((d) => (typeof x === 'string' ? x : x.text).includes(d)))
const swap = (id, from, to) => shells.find((l) => l.id === id).task.worked.map((x) => (typeof x === 'string' ? x.replace(from, to) : { ...x, text: x.text.replace(from, to) }))
const tries = [
  ['l1', 'a wrong record', swap('l1', 'gdb no', 'gdb yes'), ['Record for gdb']],
  ['l1', 'nothing built', without('l1', 'hello'), ['Your program runs']],
  ['f5', 'repository too high', ['cd missions/harbour', 'pwd', 'cd ..', 'git init', 'git add harbour/mission.cfg', 'git commit -m "x"'], ['The repository is in the right folder', 'The mission is in the first commit']],
  ['f5', 'the other vehicle', swap('f5', 'cd harbour', 'cd archive'), ['You printed', 'The repository', 'The mission is in']],
  ['masc-013', 'every warning', ['grep WARN dive.log | wc -l'], ['The number of depth warnings', 'The same line on a second log']],
  ['masc-013', 'a typed number', ['cat dive.log > /dev/null', 'echo 9 | grep 9 # dive.log'], ['A line that prints one number', 'The number', 'The same line']],
  ['masc-013', 'the other order', ['cat dive.log | grep depth | grep -c WARN'], []],
  ['masc-014', 'an absolute path', swap('masc-014', '../data', HOME + '/course/data'), ['It works after the project moves']],
  ['masc-014', 'not checked again', without('masc-014', 'resolve-config').concat(), ['You checked the result yourself']],
  ['masc-015', 'two lines changed', swap('masc-015', 'double gain', '// faster\n  double gain'), ['Only the gain line changed']],
  ['masc-015', 'not committed', without('masc-015', 'git commit'), ['A second commit', 'The committed gain', 'Only the gain', 'Nothing left']],
  ['masc-015', 'committed in one step', ['edit controller.cpp', { file: 'controller.cpp', text: shells.find((l) => l.id === 'masc-015').task.worked[2].text.replace('0.03', '3e-2') }, 'git commit -am "Faster"', 'git show'], []],
  ['bench', 'straight to the answer', without('bench', 'c++ -c', 'c++ main.cpp -o'), ['You saw the compiler', 'You saw the linker']],
  ['masc-017', 'one source file', swap('masc-017', ' src/range.cpp', ''), ['It builds from an empty folder', 'The program is called', 'You found it']],
  ['masc-018', 'stopped at the last commit', shells.find((l) => l.id === 'masc-018').task.worked.slice(0, 3), ['You saw it pass', 'The original test', 'It is the version', 'The return is committed']],
  ['masc-018', 'an easier test', [{ file: 'test.cpp', text: '#include <cstdio>\nint main(){std::puts("PASS");}' }, ...without('masc-018', 'restore')], ['You saw the test fail', 'You saw it pass', 'The original test', 'It is the version', 'The return is committed']],
]
test('practice terminal lessons', { concurrency: 4 }, (t) =>
  Promise.all([
    ...shells.map((l) => t.test(l.id + ' worked, and untouched', async () => {
      const s = await work(l.task, l.task.worked)
      const r = await judge(l.task, s)
      assert.deepEqual(fails(r), [], s.log.map((e) => `$ ${e.line}\n${e.out}`).join('\n'))
      r.forEach((c) => assert(c.detail && c.advice, c.name))
      assert.equal(new Set(r.map((c) => c.name)).size, r.length)
      assert((await judge(l.task, await work(l.task, []))).some((c) => !c.ok), 'nothing typed')
      assert((await judge(l.task, await work(l.task, [l.task.worked[0]]))).some((c) => !c.ok), 'one command typed')
    })),
    ...tries.map(([id, name, steps, want]) => t.test(`${id} ${name}`, async () => {
      const task = shells.find((l) => l.id === id).task
      const s = await work(task, steps)
      const got = fails(await judge(task, s))
      assert.equal(got.length, want.length, JSON.stringify(got) + '\n' + s.log.map((e) => `$ ${e.line}\n${e.out}`).join('\n'))
      want.forEach((w) => assert(got.some((g) => g.startsWith(w)), w))
    })),
  ]))
test('the terminal behaves like the real one', async () => {
  const s = begin({ kind: 'shell', cwd: HOME, files: { [HOME + '/a/one.txt']: 'x\ny\nx z\n', [HOME + '/a/two.txt']: 'x\n' } })
  const say = async (line) => (await enter(s, line, tool)).out
  assert.equal(await say('pwd'), HOME)
  assert.equal(await say('cd a && pwd'), HOME + '/a')
  assert.equal(await say('ls'), 'one.txt\ntwo.txt')
  assert.equal(await say('wc -l one.txt'), '3 one.txt')
  assert.equal(await say('grep x *.txt'), 'one.txt:x\none.txt:x z\ntwo.txt:x')
  assert.equal(await say('grep -c x one.txt'), '2')
  assert.equal(await say('grep q one.txt && echo no'), '')
  assert.equal(await say('grep q one.txt ; echo "a | b"'), 'a | b')
  assert.equal(await say('cat one.txt | sort | tail -1'), 'y')
  await say('echo first > f; echo second >> f')
  assert.equal(await say('cat f'), 'first\nsecond')
  assert.match(await say('cat nothing'), /no such file/)
  assert.match(await say('echo "open'), /quote/)
  assert.match(await say('rm ../a'), /directory/)
  assert.match(await say('rm -r ../a'), /inside it/)
  assert.match(await say('git status'), /not a git repository/)
  assert.match(await say('python3'), /command not found/)
  assert.equal(await say('cd ../../..; pwd'), '/')
  assert.equal(await say('cd; pwd'), HOME)
  assert.match(await say('cd a; git init; git add .; git commit -m one; git log --oneline'), / one$/)
  assert.match(await say('git status'), /clean/)
  await say('echo more >> one.txt; rm two.txt')
  assert.match(await say('git status'), /modified: {3}one.txt[\s\S]*deleted: {4}two.txt/)
  assert.match(await say('git diff'), /\+more/)
  await say('git restore .')
  assert.equal(await say('cat two.txt; git status | tail -1'), 'x\nnothing to commit, working tree clean')
  await say('echo new > three.txt; git add three.txt')
  assert.match(await say('git diff --staged'), /--- \/dev\/null[\s\S]*\+new/)
  await say('git restore --staged three.txt')
  assert.match(await say('git status'), /Untracked files:\n {8}f\n|Untracked files:\n {8}three.txt/)
  assert.match(await say('git push'), /no network/)
  assert.deepEqual(state(s, repoAt(s, s.cwd)).staged, [])
  assert.deepEqual(changes('a\nb\nc\n', 'a\nB\nc\nd\n'), [[' ', 'a'], ['-', 'b'], ['+', 'B'], [' ', 'c'], ['+', 'd']])
  const again = JSON.parse(pack(s))
  assert.deepEqual(again.repos[0].commits.map((c) => c.id), s.repos[0].commits.map((c) => c.id))
  await say('mkdir -p p/src p/build; echo "int main(){return 0;}" > p/src/m.cpp; cd p/build')
  assert.equal(await say('c++ ../src/m.cpp -o m && ls'), 'm*')
  assert.match(await say('m'), /type \.\/m/)
  assert.match(await say('cmake ..'), /CMakeLists.txt/)
  await say('echo "project(p CXX)" > ../CMakeLists.txt; echo "add_executable(app src/m.cpp)" >> ../CMakeLists.txt')
  assert.match(await say('cmake .. && make && ls'), /Built target app\n[\s\S]*app\*/)
  await say('echo "add_execuable(app x)" >> ../CMakeLists.txt')
  assert.match(await say('cmake ..'), /CMakeLists.txt:3[\s\S]*Unknown CMake command "add_execuable"/)
})
test.after(() => fs.rmSync(dir, { recursive: true, force: true }))
