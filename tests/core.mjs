import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { execFile, spawn } from 'node:child_process'
import { rows, strands, clips } from '../src/core/catalogue.ts'
import { faults, guard, overlaps, parseStamp, passed, stamp, usable } from '../src/core/segment.ts'
import { authored, challenge, fits, legs, program, python, solutions, starters } from '../src/core/lessons.ts'
// MASC_ONLY=<module file name> checks one module while it is being written.
const only = process.env.MASC_ONLY
const lists = fs.readdirSync(new URL('./wrong/', import.meta.url)).filter((f) => !only || f === only + '.mjs')
const wrong = (await Promise.all(lists.map((f) => import('./wrong/' + f)))).flatMap((m) => m.wrong)
const mine = only ? (await import(`../src/core/modules/${only}.ts`))[only] : authored
import { award, BACKUP, decode, finished, KEY, OLD, open } from '../src/core/progress.ts'
import { good, read } from '../src/core/report.ts'
import { depthFrame } from '../src/core/depthTrace.ts'
const sh = promisify(execFile)
const original = fs.readdirSync('src/content').filter((f) => f.endsWith('.md')).sort()
  .flatMap((f) => [...fs.readFileSync('src/content/' + f, 'utf8').matchAll(/^## (\S+)/gm)].map((m) => m[1]))

test('17 modules, 190 lessons and every original lesson', () => {
  assert.equal(strands.length, 17)
  assert.equal(rows.length, 190)
  assert.equal(new Set(rows.map((r) => r.id)).size, 190)
  rows.forEach((r, i) => assert.equal(r.n, i + 1))
  for (const m of strands) assert.equal(rows.filter((r) => r.mod === m.i).length, m.count, m.title)
  assert.equal(original.length, 64)
  for (const id of original) assert(rows.some((r) => r.id === id), id)
  for (const r of rows) assert(r.title && r.evidence, r.id)
})
test('one clip record per lesson, all at most 180 seconds with no shared footage', () => {
  assert.deepEqual(clips.map((c) => c.id), rows.map((r) => r.id))
  for (const c of clips.filter(usable)) assert.deepEqual(faults(c), [], c.n + ' ' + c.id)
  assert.deepEqual(overlaps(clips.filter(usable)), [])
  for (const c of clips.filter((c) => !usable(c))) assert(c.note, c.id)
  for (const c of clips) assert.equal(c.played, null, 'No clip may claim playback before it is tested on the live site')
})
test('clip rules at their edges', () => {
  const c = { v: 'abcdefghijk', start: 10, end: 189, runtime: 189 }
  assert.deepEqual(faults(c), [])
  const exact = { ...c, end: 190, runtime: 400 }
  assert.deepEqual(faults(exact), [])
  assert.equal(guard(exact, 189.9), 'play')
  assert.equal(guard(exact, 190), 'stop')
  assert.equal(faults({ ...exact, end: 191 }).length, 1)
  assert.equal(faults({ ...c, end: 10 }).length, 1)
  assert.equal(faults({ ...c, runtime: 188 }).length, 1)
  assert.equal(faults({ ...c, v: null }).length, 1)
  assert.equal(faults({ ...c, start: 10.5 }).length, 1)
  assert.equal(parseStamp('01:42:15'), 6135)
  assert.equal(stamp(6135), '01:42:15')
  for (const bad of ['1:2', '00:60:00', '00:00:60', '']) assert.throws(() => parseStamp(bad))
  assert.equal(guard(c, 100), 'play')
  assert.equal(guard(c, 189), 'stop')
  assert.equal(guard(c, 5000), 'stop')
  assert.equal(guard(c, 0), 'rewind')
  const full = { first: 10.3, last: 189, watched: 178, seeks: 0, stop: 'end', observedId:c.v, duration:189, playing:true, nearStart:3.1 }
  assert(passed(c, full))
  for(const fault of [{observedId:'different'},{duration:0},{duration:188},{playing:false},{nearStart:2.99},{last:null},{last:186}]){
    assert(!passed(c,{...full,...fault}),JSON.stringify(fault))
  }
  for (const miss of [{ seeks: 1 }, { watched: 20 }, { first: 60 }, { first: null }, { stop: 'error' }, { stop: 'stalled' }])
    assert(!passed(c, { ...full, ...miss }), JSON.stringify(miss))
})
const shelf = (init = {}) => {
  const m = new Map(Object.entries(init))
  return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) }
}
const ids = rows.map((r) => r.id)
const oldSave = (done) => JSON.stringify({ version: 1, current: 'l6', done, notes: { f1: 'keep me' }, bookmarks: ['l2'], seconds: 90 })
test('progress upgrade for new, partial, finished and repeated saves', () => {
  let s = shelf()
  assert.equal(finished(open(s, ids).core).size, 0)
  s = shelf({ [OLD]: oldSave(['f1', 'l12', 'not-a-lesson']) })
  const first = open(s, ids)
  assert.deepEqual(first.core.credited, ['f1', 'l12'])
  assert.equal(s.getItem(OLD), oldSave(['f1', 'l12', 'not-a-lesson']), 'the original save must not change')
  assert.equal(s.getItem(BACKUP), s.getItem(OLD))
  const before = s.getItem(KEY)
  open(s, ids)
  assert.equal(s.getItem(KEY), before, 'a second run changes nothing')
  s = shelf({ [OLD]: oldSave(original) })
  assert.equal(finished(open(s, ids).core).size, 64)
  // Undoing a lesson in the original course later never removes credit already given.
  s.setItem(OLD, oldSave([]))
  assert.equal(finished(open(s, ids).core).size, 64)
})
test('progress upgrade survives damage and interruption', () => {
  let s = shelf({ [OLD]: '{broken' })
  let r = open(s, ids)
  assert.match(r.note, /left exactly as it was/)
  assert.equal(s.getItem(OLD), '{broken')
  assert.equal(s.getItem(BACKUP), null)
  s = shelf({ [OLD]: oldSave(['f1']), [KEY]: '{"version":2' })
  r = open(s, ids)
  assert.deepEqual(r.core.credited, ['f1'])
  assert.equal(s.getItem(KEY + '-unreadable'), '{"version":2')
  for (const stopAt of [BACKUP, KEY]) {
    s = shelf({ [OLD]: oldSave(['f1', 'l2']) })
    const write = s.setItem
    s.setItem = (k, v) => { if (k === stopAt) throw Error('storage full'); write(k, v) }
    try { open(s, ids) } catch { /* interrupted */ }
    assert.equal(s.getItem(OLD), oldSave(['f1', 'l2']))
    s.setItem = write
    assert.deepEqual(open(s, ids).core.credited, ['f1', 'l2'])
  }
  for (const bad of ['{}', '[]', '{"version":1}', 'null']) assert.throws(() => decode(bad))
})
test('a pass is credited once and keeps its source', () => {
  const s = shelf()
  let c = open(s, ids).core
  c = award(c, 'l2', { at: 'a', revision: 'one', evidence: ['x'] }, { 'range.cpp': '1' })
  c = award(c, 'l2', { at: 'b', revision: 'two', evidence: ['y'] }, { 'range.cpp': '2' })
  assert.equal(c.xp, 10)
  assert.equal(c.passed.l2.at, 'a')
  assert.equal(c.checkpoints.l2.files['range.cpp'], '2')
  assert.deepEqual(decode(JSON.stringify(c)), c)
})
test('authored lessons are complete and teach in order', () => {
  for (const l of mine) {
    const n = rows.find((r) => r.id === l.id).n
    assert(l.will.startsWith('You’ll ') && l.matters.startsWith('This matters because '), l.id)
    const words = l.explain.join(' ').split(/\s+/).length
    assert(words >= 100 && words <= 250, `${l.id} explanation is ${words} words`)
    // These paragraphs also play offline, after Skip and when a creator blocks embedding.
    assert.doesNotMatch(
      l.explain.join(' '),
      /\b(?:the|this) (?:video|clip)\b/i,
      `${l.id} needs a standalone explanation. Put clip commentary in the watch prompt or transition.`,
    )
    assert.equal(l.predict.choices.filter((c) => c.right).length, 1)
    for (const c of l.predict.choices) assert(c.why.length > 20)
    assert.equal(l.hints.length, 3)
    if (!usable(clips.find((c) => c.id === l.id))) assert.match(l.after, /no clip/, `${l.id} talks about a clip that is not shown`)
    for (const id of l.task.uses ?? []) assert(authored.find((x) => x.id === id)?.task.kind === 'code', `${l.id} uses ${id}`)
    for (const id of [...l.needs, ...(l.id === 'f1' ? [] : [l.cause.lesson]), ...(l.task.uses ?? [])]) {
      const need = rows.find((r) => r.id === id)
      assert(need && need.n < n, `${l.id} needs ${id}`)
    }
  }
})
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'masc-core-'))
let made = 0
async function attempt(task, code, mode = 'submit') {
  const at = path.join(dir, String(made++))
  fs.mkdirSync(at)
  const files = program(task, { ...solutions(task), ...(typeof code === 'string' ? { [task.file]: code } : code) })
  for (const [name, text] of Object.entries(files)) fs.writeFileSync(path.join(at, name), text)
  const py = python(task)
  if (!py) await sh('c++', ['-std=c++17', '-Wall', ...['main.cpp', ...(task.link ?? [])].map((f) => path.join(at, f)), '-o', path.join(at, 'out')])
  const out = await new Promise((ok, fail) => {
    const p = py ? spawn('python3', ['main.py'], { cwd: at }) : spawn(path.join(at, 'out'))
    let text = ''
    p.stdout.on('data', (b) => (text += b))
    p.on('error', fail).on('close', () => ok(text))
    p.stdin.on('error', () => {})
    p.stdin.end(mode + '\n')
  })
  return read(out)
}
test('narrated sensor replay agrees with both C++ community configurations on every guard tick', async () => {
  const { task } = authored.find((l) => l.id === 'masc-086')
  for (const connected of [true, false]) {
    const code = connected ? task.solution : task.solution.replace(/^ +Run = pDepthRate .*$/m, '')
    const r = await attempt(task, code, 'run')
    assert.equal(r.series.length, 143)
    for (const [seconds, trusted, sensor] of r.series) {
      const f = depthFrame(seconds, connected)
      assert(Math.abs(f.depth - sensor) < 1e-6, 'depth at ' + seconds)
      assert.equal(f.ok, trusted > 0, 'trust at ' + seconds + ' with rate ' + connected)
    }
  }
  assert.equal(depthFrame(14).ok, true)
  assert.equal(depthFrame(14.25).ok, false)
  assert.equal(depthFrame(28).rate, 100.5)
  assert.equal(depthFrame(28.75).rate.toFixed(1), '-101.1')
})
const [l2, f4] = [authored.find((l) => l.id === 'l2').task, authored.find((l) => l.id === 'f4').task]
const cases = [
  ['range solution', l2, l2.solution, []],
  ['range by square root', l2, l2.solution.replace('std::hypot(east, north)', 'std::sqrt(east * east + north * north)'), []],
  ['range starter', l2, l2.starter, ['30 m east', '30 m west', '5 m west', 'Long', '50 m away']],
  ['range fixed answer', l2, l2.solution.replace('std::hypot(east, north)', '50'), ['Already', '5 m west', 'Long']],
  ['range rounded down', l2, l2.solution.replace('double distanceTo', 'int distanceTo'), ['Long']],
  ['range small radius', l2, l2.solution.replace('= 55', '= 45'), ['50 m away']],
  ['steer solution', f4, f4.solution, []],
  ['steer one line', f4, 'double rudder(double c, double m) { return std::clamp(std::remainder(c-m,360.0)*.02,-1.,1.); }', []],
  ['steer starter', f4, f4.starter, ['Cross north', 'Signed', 'A fresh', 'Turns right', 'Turns left', 'Follows']],
  ['steer zero gain', f4, f4.solution.replace('0.6', '0'), ['Cross north', 'Actuator', 'Signed', 'The rudder moves', 'A fresh', 'Turns right', 'Turns left', 'Follows']],
  ['steer backwards', f4, f4.solution.replace('commanded - heading', 'heading - commanded'), ['Cross north', 'Actuator', 'Signed', 'A fresh', 'Turns right', 'Turns left', 'Follows']],
  ['steer fixed target', f4, f4.solution.replace('commanded - heading', '90 - heading'), ['Cross north', 'Turns left', 'Follows']],
]
for (const [name, id, edits, fails] of wrong) {
  const task = authored.find((l) => l.id === id).task
  const files = solutions(task)
  for (const [from, to] of edits) {
    const file = Object.keys(files).find((f) => files[f].includes(from))
    assert(file, `${id} ${name}: nothing to change`)
    files[file] = files[file].replace(from, to)
  }
  cases.push([id + ' ' + name, task, files, fails])
}
for (const l of mine.filter((l) => l.task.kind === 'code')) cases.push([l.id + ' worked solution', l.task, l.task.solution, []])
test('every starter needs work, and its first failure is explained', { concurrency: 5 }, (t) =>
  Promise.all(
    mine.filter((l) => l.task.kind === 'code').map((l) =>
      t.test(l.id, async () => {
        const r = await attempt(l.task, starters(l.task)).catch((e) => ({ build: String(e.stderr ?? e) }))
        if (r.build) return assert(l.id === 'masc-036' && r.build.includes('redefinition'), r.build)
        assert(!good(r) && r.checks.some((c) => !c.ok && c.advice), l.id)
        assert.equal(new Set(r.checks.map((c) => c.name)).size, r.checks.length)
      }),
    ),
  ))
test('C++ answers', { concurrency: 5 }, (t) => Promise.all(cases.map(([name, task, code, wrong]) =>
  t.test(name, async () => {
    const r = await attempt(task, code)
    const failed = r.checks.filter((c) => !c.ok).map((c) => c.name)
    assert.equal(failed.length, wrong.length, failed.join(' | ') || 'all passed')
    wrong.forEach((w) => assert(failed.some((f) => f.startsWith(w)), `${w} should fail. Failed: ${failed}`))
    assert.equal(good(r), wrong.length === 0)
    r.checks.forEach((c) => assert(c.advice && c.detail))
  }))))
test('a run without submit gives no result to score, and repeats exactly', async () => {
  const a = await attempt(f4, f4.solution, 'run')
  assert.equal(good(a), false)
  assert.equal(good(undefined), false)
  assert.equal(a.series.length, 201)
  assert.deepEqual(a, await attempt(f4, f4.solution, 'run'))
})
test('acoustic reply times and the changing test links', () => {
  assert.equal(legs({ metres: 3000, speed: 1500, bytes: 0, bps: 1000, processing: 0 }).reply, 4)
  const k = { metres: 3000, speed: 1500, bytes: 125, bps: 1000, processing: 0.5 }
  assert.equal(legs(k).reply, 6.5)
  assert(fits(k, 6.5) && fits(k, 8) && !fits(k, 6.4) && !fits(k, 9) && !fits(k, NaN))
  const seen = [0, 1, 2, 3, 4].map((n) => challenge(n).map((k) => legs(k).reply).join())
  assert.equal(new Set(seen).size, 5)
})
test.after(() => fs.rmSync(dir, { recursive: true, force: true }))

import { PREVIOUS } from '../src/core/progress.ts'
import { reading } from '../src/core/sources.ts'
import { scorePlan } from '../src/core/recoveryMission.ts'
test('upgrade preserves project files by ID, checkpoints and evidence, even with reversed display order',()=>{
  const before=open(shelf(),ids).core
  delete before.project
  before.notes={l2:'range'}
  before.drafts={l2:{'range.cpp':'testing'}}
  before.scores={l2:{best:3,total:4,latest:2,attempts:6}}
  const first=award(before,'l2',{at:'first',revision:'alpha',evidence:['50 m']},{'range.cpp':'alpha'})
  const raw=JSON.stringify(first)
  const store=shelf({[KEY]:raw})
  const after=open(store,[...ids].reverse()).core
  assert.equal(store.getItem(PREVIOUS),raw)
  assert.deepEqual(after,{...first,project:after.project})
  const second=award(after,'l2',{at:'second',revision:'beta',evidence:['50.0 m']},{'range.cpp':'beta'})
  assert.equal(second.xp,10)
  assert.equal(second.history.l2[0].files['range.cpp'],'alpha')
  assert.deepEqual(second.history.l2[0].evidence,['50 m'])
  assert.equal(second.passed.l2.tested,'second')
  const repeated=award(second,'l2',{at:'again',revision:'beta',evidence:['50.0 m']},{'range.cpp':'beta'})
  assert.equal(repeated.history.l2.length,1)
  assert.deepEqual(decode(JSON.stringify(repeated)),repeated)
  for(const bad of [{history:{l2:[null]}},{notes:{l2:123}},{checkpoints:{l2:{files:{code:false}}}},{passed:{l2:1}},{guesses:{f4:{first:0}}}])
    assert.throws(()=>decode(JSON.stringify({...after,...bad})))
})
test('every lesson has attributable sources, three hints and an earlier prerequisite graph',()=>{
  for(const [i,r] of rows.entries()){
    assert(reading(r).length>=2 && reading(r).every(([title,url,role])=>title && new URL(url).protocol==='https:' && role.length>20))
    assert(authored[i].hints.length>=3,r.id)
    for(const id of authored[i].needs) assert(rows.slice(0,i).some(prev=>prev.id===id),r.id+' prerequisite '+id)
  }
})
test('scientific recovery includes return legs, exclusive allocation and a solvable power fault',()=>{
  const routes=[[0,1,2],[3,4,5]]
  assert(scorePlan({routes,fault:false}).ok)
  assert(!scorePlan({routes,fault:true}).ok)
  const transfer=scorePlan({routes:[[0,1],[2,4,3,5]],fault:true})
  assert(transfer.ok)
  assert.equal(transfer.craft[1].length.toFixed(1),'280.4')
  assert.throws(()=>scorePlan({routes:[[0,1],[1,2]],fault:true}))
  assert.deepEqual(scorePlan({routes:[[0,1],[2,4,3]],fault:true}).left,[5])
})
