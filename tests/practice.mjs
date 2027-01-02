import { test } from 'node:test'
import assert from 'node:assert/strict'
import { plans, plan, standard, dateNumber, due, offers, stats, connection, validDays } from '../src/core/calendar.ts'
import { assess, exchange, flight, ranking, signedTurn, windows } from '../src/core/flight.ts'
import { begin, record, practiceTrial, example, remember } from '../src/core/teaching.ts'
import { award, blank, decode } from '../src/core/progress.ts'
import { rows } from '../src/core/rows.ts'
import { assignments } from '../src/core/assignments.ts'
const day = new Date(2026, 8, 25, 23, 50),
  start = dateNumber(day)
function passed(numbers) {
  return numbers.reduce(
    (c, n) =>
      award(
        c,
        plans[n - 1].lessonId,
        { at: day.toISOString(), evidence: ['trial'], revision: '1' },
        { 'controller.cpp': 'last pass' },
      ),
    blank(),
  )
}
test('pilot sequences • short arc, signed residual, old measurement and delayed packets', () => {
  for (const [a, b, v] of [
    [359, 1, 2],
    [1, 359, -2],
    [2, 2, 0],
    [0, 180, 180],
    [180, 0, -180],
    [350, 10, 20],
  ])
    assert.equal(signedTurn(b, a), v)
  assert.deepEqual(
    ranking(1).map((r) => r.heading),
    [0, 358, 12],
  )
  assert.equal(flight(116).answer, 10)
  assert.match(assess(flight(24), '70 m').clue, /legs/)
  assert.match(assess(flight(24), '2500').clue, /square metres/)
  assert.equal(assess(flight(116), '10 m²').ok, false)
  assert.match(assess(flight(97), '20').clue, /old measurement/)
  assert.equal(exchange().received, 3)
  assert.equal(exchange().first, 4.25)
  assert.equal(exchange().last, 4.75)
  assert.equal(exchange(800).last, 3.5)
  assert.equal(windows().overlap, 0.5)
  assert.equal(windows(1.5).overlap, 0)
  assert.equal(windows(1.5, 0.25).earliest, 1.75)
})
test('local calendar • missing week, timezone, rotation and cap survive reload', () => {
  let c = passed([24, 52, 97, 98, 99, 115, 116, 124, 147, 152])
  assert.deepEqual(due(c, start), [])
  assert.ok(validDays(standard))
  assert.ok(!validDays([1, 3, 3, 5]))
  const list = offers(c, start + 8)
  assert.equal(list.length, 3)
  assert.equal(new Set(list.map((r) => plan(r.id).module)).size, 3)
  assert.ok(list.every((r) => r.stage === 'change'))
  c.practice = { offers: { day: start + 8, list } }
  const before = process.env.TZ
  try {
    process.env.TZ = 'Pacific/Honolulu'
    c = decode(JSON.stringify(c))
    assert.deepEqual(offers(c, start + 8), list)
    assert.equal(due(c, start + 1)[0].stage, 'memory')
    assert.equal(due(c, start + 3)[0].stage, 'repair')
  } finally {
    if (before === undefined) delete process.env.TZ
    else process.env.TZ = before
  }
  c.practice.later = { [list[0].id]: start + 9 }
  assert.equal(offers(c, start + 8).length, 2)
  assert.equal(offers(c, start + 9).length, 3)
  c.practice.disabled = true
  assert.equal(offers(c, start + 8).length, 0)
})
test('independent and assisted attempts, early transfer and late connection are separate from credit', () => {
  let c = passed([24])
  const before = JSON.stringify(c.checkpoints)
  let draft = begin({}, due(c, start + 7)[0])
  c.practice = record(c, { ...draft, answer: '10' }, true, 'metres', undefined, new Date(2026, 9, 2))
  assert.deepEqual(due(c, start + 7), [])
  const transfer = due(c, start + 21)[0]
  assert.equal(transfer.target, undefined)
  draft = begin(c.practice, transfer)
  assert.notEqual(practiceTrial(draft, draft.seed).query, practiceTrial(draft, 0).query)
  c.practice = record(c, { ...draft, answer: '25', hints: 1 }, true, 'metres', undefined, new Date(2026, 9, 16))
  assert.equal(connection(c, 'l21').id, 'l2')
  assert.deepEqual(stats(c), {
    first: 1,
    changed: 1,
    delayed: 1,
    seen: 1,
    helped: 1,
    attempts: 2,
    missing: 0,
    passed: 1,
  })
  assert.equal(JSON.stringify(c.checkpoints), before)
  assert.equal(c.xp, 10)
  const replay = due(passed([24, 116]), start + 21).find((t) => t.id === 'l2')
  assert.equal(replay.target, 'l21')
  assert.equal(practiceTrial(replay, 1).answer, 10)
  assert.deepEqual(decode(JSON.stringify(c)).practice.runs.length, 2)
})
test('190 plans • hints, destinations, exact clip, faults, changed and transfer inputs', () => {
  assert.equal(plans.length, 190)
  assert.deepEqual(
    plans.map((p) => p.lessonId),
    rows.map((r) => r.id),
  )
  assert.equal(new Set(plans.map((p) => example(p).symptom)).size, 190)
  for (const p of plans) {
    const id = p.lessonId,
      x = example(p)
    assert.equal(p.hints.length, 3)
    assert.equal(new Set(p.hints).size, 3, id)
    assert.equal(x.model.length, 3)
    assert.ok(
      [
        x.answer,
        ...x.model,
        x.symptom,
        p.watch,
        p.mission,
        p.evidence,
        p.fault,
        p.variant,
        p.challenge,
        ...p.hints,
      ].every((s) => s.trim().length > 0),
      id,
    )
    assert.deepEqual(p.days, standard)
    if (p.destination) assert.ok(plan(p.destination).number > p.number, id)
    else assert.equal(p.number, 190)
    const clip = assignments.find((c) => c.id === id)
    assert.equal(clip.n, p.number)
    assert.ok(clip.end - clip.start <= 179)
    const fault = practiceTrial({ id, stage: 'repair' })
    assert.ok(!assess(fault, x.wrong).ok, id)
    assert.ok(assess(fault, x.repair).ok, id)
    const changed = (seed) => practiceTrial({ id, stage: 'change' }, seed)
    assert.notEqual(changed(0).query, changed(1).query, id)
    for (const trial of [changed(0), changed(1), practiceTrial({ id, stage: 'transfer', target: p.destination }, 1)]) {
      assert.ok(assess(trial, String(trial.answer)).ok, id)
      assert.ok(!assess(trial, trial.alternative ?? String(Number(trial.answer) + 1)).ok, id)
      if (typeof trial.answer === 'number') {
        assert.ok(Number.isFinite(trial.answer), id)
        assert.ok(!assess(trial, trial.answer + ' wrong unit').ok, id)
      }
    }
    const draft = begin({}, { id, stage: 'change' })
    const book = remember({}, { ...draft, answer: 'still working' })
    assert.equal(begin(book, draft).answer, 'still working')
    assert.equal(begin(book, draft, true).answer, '')
  }
})
test('learner report • first change, late transfer, assisted run and missing opportunity are distinct', () => {
  const c = passed([24, 52, 115, 152])
  for (const [n, dayOffset, stage, answer, hints] of [
    [24, 0, 'change', '10', 0],
    [52, 0, 'change', '-10', 1],
    [115, 0, 'change', '1450', 0],
    [24, 7, 'change', '25', 0],
    [52, 7, 'change', '-12', 0],
    [115, 7, 'change', '1800', 1],
  ]) {
    const d = begin(c.practice || {}, { id: plans[n - 1].lessonId, stage, scheduled: dayOffset > 0 })
    const { ok, clue } = assess(practiceTrial(d, d.seed), answer)
    c.practice = record(c, { ...d, hints, answer }, ok, clue, undefined, new Date(2026, 8, 25 + dayOffset))
  }
  assert.deepEqual(stats(c), {
    first: 1,
    changed: 3,
    delayed: 2,
    seen: 3,
    helped: 2,
    attempts: 6,
    missing: 1,
    passed: 4,
  })
  assert.equal(c.xp, 40)
})
test('all 190 fault models change their own measurement after repair', async () => {
  const { faultTrace } = await import('../src/core/flight.ts')
  for (const { number: n } of plans) {
    const broken = faultTrace(n, false),
      fixed = faultTrace(n, true)
    assert.ok(broken?.measure && fixed?.measure, n + ' missing diagnostic')
    assert.equal(broken.before, broken.after, n + ' spurious change')
    for (const value of [broken.before, fixed.after, fixed.goal]) {
      assert.ok(typeof value === 'string' ? value.length > 0 : Number.isFinite(value), n + ' invalid measurement')
    }
    assert.notEqual(broken.after, broken.goal, n + ' unchanged fault')
    assert.equal(fixed.after, fixed.goal, n + ' repair output')
    assert.equal(fixed.before, broken.before)
  }
})
test('a corrupt practice entry cannot erase the working controller or course passes', async () => {
  const { open, KEY } = await import('../src/core/progress.ts')
  const c = passed([97])
  c.practice = { days: [1, -4, 0, 10] }
  const store = new Map([[KEY, JSON.stringify(c)]])
  const { core, note } = open({ getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }, ['f4'])
  assert.match(note, /practice record/i)
  assert.deepEqual(core.checkpoints, c.checkpoints)
  assert.deepEqual(core.passed, c.passed)
  assert.deepEqual(JSON.parse(store.get(KEY + '-practice-unreadable')), c.practice)
  assert.equal(core.xp, 10)
})
