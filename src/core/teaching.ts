import cases from '../../research/teaching-cases.json' with { type: 'json' }
import { flight, type Trial } from './flight.ts'
import { plan, type Plan, type Draft, type Ticket, type Practice, type Attempt, keyOf, dateNumber } from './calendar.ts'
import type { Core } from './progress.ts'

export const example = (card: Plan) => cases[card.lessonId as keyof typeof cases]
export function practiceTrial(t: Ticket, seed = 0): Trial {
  const p = plan(t.id),
    data = example(p)
  if (t.stage === 'memory') return { query: p.watch, answer: data.answer, why: p.hints[2] }
  if (t.stage === 'repair')
    return { query: data.symptom, answer: data.repair, alternative: data.wrong, why: p.fault + ' ' + p.hints[2] }
  const primary = t.stage === 'mission'
  const to = t.target ? plan(t.target).number : 0
  if (to && [24, 52, 97, 98, 115, 147].includes(p.number)) return flight(to)!
  const direct = flight(p.number, !primary, seed)
  if (direct) return direct
  if (primary) return { query: p.challenge, answer: p.evidence, why: p.hints[2] }
  const [query, right, other] = data.variants[seed % 2]
  return other.startsWith('#')
    ? {
        query,
        answer: Number(right.replaceAll('−', '-')),
        unit: other.slice(1),
        why: 'Compare with the original case. ' + data.answer,
      }
    : { query, answer: right, alternative: other, why: 'Compare with the original case. ' + data.answer }
}
export function begin(p: Practice, t: Ticket, fresh = false): Draft {
  const previous = p.drafts?.[keyOf(t)]
  if (previous && !fresh) return previous
  const runs = p.runs?.filter((r) => r.id === t.id && ['change', 'transfer'].includes(r.stage)) || []
  const seed =
    t.stage === 'change' || t.stage === 'transfer'
      ? Math.max(t.stage === 'transfer' ? 1 : 0, previous ? previous.seed + 1 : 0, ...runs.map((r) => r.seed + 1))
      : 0
  return { ...t, seed, hints: 0, answer: '', why: '' }
}
export function remember(p: Practice, d: Draft, active = true): Practice {
  const key = keyOf(d)
  return { ...p, ...(active && { active: key }), drafts: { ...p.drafts, [key]: d } }
}
export function record(core: Core, d: Draft, ok: boolean, clue: string, replay?: string, now = new Date()): Practice {
  const p = core.practice || {},
    trial = practiceTrial(d, d.seed)
  const saved = core.passed[d.target || d.id]
  const self = typeof trial.answer === 'string' && !trial.alternative
  const repeat = (p.runs || []).some((r) => r.id === d.id && r.problem === trial.query)
  const result: Attempt = {
    uid: crypto.randomUUID(),
    id: d.id,
    stage: d.stage,
    scheduled: d.scheduled,
    target: d.target,
    seed: d.seed,
    day: dateNumber(now),
    at: now.toISOString(),
    first: d.first,
    answer: d.answer,
    why: d.why,
    expected: expected(trial),
    problem: trial.query,
    ok,
    clue,
    self,
    replay,
    revision: saved?.revision,
    assisted: !!(d.hints || d.revealed || d.usedSaved || repeat || (d.stage === 'mission' && p.assisted?.[d.id])),
  }
  return { ...remember(p, { ...d, run: result.uid, checked: true }), runs: [...(p.runs || []), result] }
}
export const expected = (trial: Trial) =>
  typeof trial.answer === 'string' ? trial.answer : String(+trial.answer.toFixed(4)) + ' ' + trial.unit
export const labels = (p: Plan) =>
  p.number === 24 ? ['Find offsets', 'Combine perpendicular distances', 'Return metres'] : p.hints
export function change(core: Core, f: (p: Practice) => Practice): Core {
  return { ...core, practice: f(core.practice || {}) }
}
export function observe(c: Core, id: string, last: string) {
  return change(c, (p) => ({ ...p, last: { ...p.last, [id]: last.slice(0, 480) } }))
}
export function help(c: Core, id: string) {
  return change(c, (p) => ({ ...p, assisted: { ...p.assisted, [id]: true } }))
}
export function guess(c: Core, id: string, answer: number, correct: boolean) {
  return change(c, (p) => {
    const earlier = p.predictions?.[id] || []
    return {
      ...p,
      predictions: {
        ...p.predictions,
        [id]: [...earlier, { answer, correct, assisted: !!p.assisted?.[id] || earlier.length > 0 }],
      },
    }
  })
}
