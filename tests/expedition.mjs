// The final expedition runs on code the student wrote much earlier. These tests prove that it still does.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFile } from 'node:child_process'
import { lesson, program, python, revision, solutions } from '../src/core/lessons.ts'
import { actions, asks, better, causes, defend, limits, project, results, surprise } from '../src/core/findings.ts'
import { good, read } from '../src/core/report.ts'
import logs from '../src/core/modules/expedition.logs.json' with { type: 'json' }
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'masc-expedition-'))
let made = 0
const sh = (cmd, args, cwd, input = '') => new Promise((ok) => {
  const p = execFile(cmd, args, { cwd }, (e, out, err) => ok({ code: e?.code ?? 0, out, err }))
  p.stdin.on('error', () => {})
  p.stdin.end(input)
})
async function fly(id, kept = {}, direct = false) {
  const t = lesson(id).task
  const at = path.join(dir, String(made++))
  fs.mkdirSync(at)
  const files = solutions(t)
  if (direct) {
    const name = Object.keys(files).find(f=>files[f].includes('heading + turnTo(wanted, heading)'))
    files[name] = files[name].replace('heading + turnTo(wanted, heading)', 'wanted')
  }
  for (const [name, text] of Object.entries(program(t, files, kept))) fs.writeFileSync(path.join(at, name), text)
  if (python(t)) return read((await sh('python3', ['main.py'], at, 'submit\n')).out)
  const built = await sh('c++', ['-std=c++17', 'main.cpp', '-o', 'run'], at)
  assert.equal(built.code, 0, built.err)
  return read((await sh(path.join(at, 'run'), [], at, 'submit\n')).out)
}
const steer = solutions(lesson('f4').task)['steer.cpp']
const mine = (text) => ({ f4: { 'steer.cpp': text } })
test('the expedition', { concurrency: 4 }, (t) =>
  Promise.all([
    t.test('an early student controller still steers the final expedition', async () => {
      const [worked, slow, dead] = await Promise.all([fly('masc-188'), fly('masc-188', mine(steer.replace('0.6', '0.3'))), fly('masc-187', mine(steer.replace('0.6', '0')))])
      assert(good(worked) && good(slow))
      assert.notEqual(slow.files['adaptive.csv'], worked.files['adaptive.csv'], 'a different controller must fly a different track')
      assert.match(slow.files['adaptive.csv'], new RegExp('revision=' + revision(lesson('masc-188').task.freeze, mine(steer.replace('0.6', '0.3')))))
      assert(!good(dead) && dead.checks.find((c) => c.name === 'Every waypoint is reached').ok === false, 'a controller that does nothing must fail the survey')
    }),
    t.test('north crossings need compensation with a legacy controller that subtracts angles directly', async () => {
      const old = mine('double rudder(double command, double heading){return (command-heading)*0.02;}')
      assert(good(await fly('masc-187', old)))
      const unchecked = await fly('masc-187', old, true)
      assert(!good(unchecked), 'unwrapped north crossing must still fail with a legacy controller')
    }),
    t.test('a plan made before the code changed is refused', async () => {
      const old = solutions(lesson('l26').task)['mission.cpp'].replace('m.revision = now', 'm.revision = "00000000"')
      const r = await fly('masc-187', { l26: { 'mission.cpp': old } })
      assert.deepEqual(r.checks.filter((c) => !c.ok).map((c) => c.name), ['The plan matches your code'])
    }),
    t.test('names used twice in different lessons do not clash', async () => {
      const pi = 'const double pi = 3.14159;\ndouble limit(double x) { return x > 1 ? 1 : x < -1 ? -1 : x; }\n'
      assert(good(await fly('masc-187', { ...mine(pi + steer), l2: { 'range.cpp': pi + solutions(lesson('l2').task)['range.cpp'] } })))
    }),
    t.test('the kept logs are what the worked solutions make', async () => {
      const [a, b, c] = await Promise.all([fly('masc-187'), fly('masc-188'), fly('masc-189')])
      const close = (x, y) => {
        const [p, q] = [x, y].map((s) => s.split(/[,\n ]/))
        assert.equal(p.length, q.length)
        // The last digit may differ between compilers.
        p.forEach((v, i) => assert(v === q[i] || Math.abs(v - q[i]) < 0.021, `${v} and ${q[i]}`))
      }
      close(a.files['baseline.csv'], logs.baseline['baseline.csv'])
      close(a.files['truth.csv'], logs.baseline['truth.csv'])
      close(b.files['adaptive.csv'], logs.adaptive['adaptive.csv'])
      assert.deepEqual(JSON.parse(c.files['results.json']), JSON.parse(logs.results['results.json']))
    }),
    t.test('logs from different code cannot be compared', async () => {
      const other = logs.adaptive['adaptive.csv'].replace(/revision=\w+/, 'revision=ffffffff')
      const r = await fly('masc-189', { 'masc-188': { ...solutions(lesson('masc-188').task), 'adaptive.csv': other } })
      assert.deepEqual(r.checks.filter((c) => !c.ok).map((c) => c.name), ['Your two surveys can be compared'])
    }),
    t.test('the downloaded project builds and runs by itself', async () => {
      const at = path.join(dir, 'project')
      for (const [name, text] of Object.entries(project(answers(0), mine(steer.replace('0.6', '0.9'))))) {
        fs.mkdirSync(path.dirname(path.join(at, name)), { recursive: true })
        fs.writeFileSync(path.join(at, name), text)
      }
      const r = await sh('sh', ['run.sh'], at)
      assert.equal(r.code, 0, r.out + r.err)
      assert.match(r.out, /All checks passed/)
      assert.match(fs.readFileSync(path.join(at, '4-analysis/adaptive.csv'), 'utf8'), /revision=\w{8} seed=190/)
      assert.match(fs.readFileSync(path.join(at, 'REPORT.md'), 'utf8'), /\| Adaptive \|/)
    }),
  ]))
function answers(n, kept = {}) {
  const s = surprise(n)
  const { r } = results(kept)
  return {
    at: String(s.at), cause: causes[s.kind], action: actions[s.kind], next: better(r), limit: limits[0], numbers: asks.map(([, f]) => String(f(r))),
    claim: 'We should fly the adaptive survey on the next expedition.',
    evidence: `The mean error fell from ${r.baseline.error} m to ${r.adaptive.error} m in the same water with the same code.`,
    reasoning: 'Both surveys had the same seed and revision, so the plan is the only thing that changed. It spent less energy as well. The front was a model that stood still, so this does not show what a real sea would do.',
  }
}
test('the defence checks numbers and diagnosis, and says what it cannot judge', () => {
  const fails = (a, n, made = true) => defend(a, n, {}, made).filter((c) => !c.ok).map((c) => c.name)
  for (let n = 0; n < 6; n++) assert.deepEqual(fails(answers(n), n), [], 'run ' + n)
  const a = answers(0)
  assert.deepEqual(fails(a, 1), ['When it went wrong', 'What failed', 'What to do'], 'the next run needs its own answer')
  assert.deepEqual(fails(a, 0, false), ['The project file'])
  assert.deepEqual(fails({ ...a, numbers: ['5.4', '9', '', '32.8'] }, 0), ['Adaptive mean error', 'Baseline energy'])
  assert.deepEqual(fails({ ...a, evidence: 'The adaptive survey was clearly much better than the other one in every way.' }, 0), ['Your evidence'])
  assert.equal(fails({ ...a, at: '', cause: '', action: '', next: '', limit: '', numbers: [], claim: '', evidence: '', reasoning: '' }, 0, false).length, 13)
  for (const c of defend(a, 0, {}, true)) assert(c.detail && c.advice)
  for (let n = 0; n < 6; n++) {
    const { rows, at, kind } = surprise(n)
    const last = rows.findLast((r) => r[0] < at)
    if (kind === 0) assert(new Set(rows.filter((r) => r[0] >= at).map((r) => r[2])).size === 1 && new Set(rows.filter((r) => r[0] < at).map((r) => r[2])).size > 30)
    if (kind === 1) assert(Math.max(...rows.filter((r) => r[0] > at + 1).map((r) => Math.abs(r[3] - r[4]))) > 0.2, 'the jam must show')
    if (kind === 2) assert(rows.at(-1)[6] < last[6] / 2)
  }
})
test.after(() => fs.rmSync(dir, { recursive: true, force: true }))

import {provenance} from '../src/core/findings.ts'
test('defence requires a matching software revision, accepts negative evidence and rejects numbers without units',()=>{
  const kept = Object.fromEntries(['f4','l26','masc-187','masc-188','masc-189'].map(id=>{
    const t=lesson(id).task
    return [id,{...solutions(t),...t.made}]
  }))
  assert(!provenance({}).ok)
  assert(provenance(kept).ok)
  const copy=structuredClone(kept)
  copy.f4['steer.cpp']+='// changed'
  assert(!provenance(copy).ok)
  const {r}=results(kept)
  r.adaptive.error=r.baseline.error+1
  kept['masc-189']['results.json']=JSON.stringify(r)
  const a=answers(0,kept)
  a.claim='I would fly the baseline survey on the next expedition.'
  a.evidence='The adaptive survey gave '+r.adaptive.error+' m of error while the baseline gave '+r.baseline.error+' m.'
  a.reasoning='We used identical model parameters and conditions and the fixed route estimated the front more accurately. We cannot infer the same advantage at sea because the model omits currents.'
  assert.equal(a.next,'The baseline survey')
  assert(defend(a,0,kept,true).every(c=>c.ok))
  a.evidence=a.evidence.replaceAll(' m','')
  assert(!defend(a,0,kept,true).find(c=>c.name==='Your evidence').ok)
  const pack=project(a,kept,2)
  assert.equal(pack['replay.csv'].trim().split('\n').length,122)
  assert(pack['REPORT.md'].includes('Recovery reserve'))
})

import { plan, surveys, surveyFrame } from '../src/core/surveyTrace.ts'
test('the replay keeps independent vehicle tracks and explicitly missing samples', () => {
  assert.equal(plan.length, 11)
  assert.deepEqual(plan.at(-1),{east:20,north:20})
  assert.equal(surveys['masc-187'].paths[0].length,247)
  assert.deepEqual(surveys['masc-188'].paths.map(x=>x.length),[100,99])
  for(const id of ['masc-187','masc-188']){
    const {end,paths}=surveys[id]
    const atEnd=surveyFrame(id,end+5)
    assert.equal(atEnd.missing,id==='masc-187'?12:8)
    assert.equal(atEnd.time,end)
    for(const track of atEnd.tracks) {
      assert.equal(new Set(track.trail.map(p=>p.vehicle)).size,1)
      assert(track.trail.every((p,i)=>p.time===i*5))
    }
    const gap=surveyFrame(id,54.99)
    assert.equal(gap.time,50)
    assert.equal(gap.missing,paths.length)
    assert(gap.tracks.every(r=>r.fix.temperature===null))
    assert(surveyFrame(id,60).tracks.every(r=>r.fix.temperature>0))
    assert.equal(surveyFrame(id,-1).time,0)
  }
  const pair=surveyFrame('masc-188',495)
  assert.deepEqual(pair.tracks.map(t=>t.ended),[false,true])
  assert.deepEqual(pair.tracks.map(t=>t.fix.time),[495,490])
})
