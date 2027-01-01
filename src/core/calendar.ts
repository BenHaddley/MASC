import type { Core } from './progress.ts'
import cards from '../../research/MASC-190-Lesson-Plans.json' with { type: 'json' }

export const plans = cards
export type Plan = (typeof plans)[number]
export const plan = (id: string) => plans.find((p) => p.lessonId === id)!
export const stages = ['mission', 'memory', 'repair', 'change', 'transfer'] as const
export type Stage = (typeof stages)[number]
export const names = {
  mission: 'Mission trial',
  memory: 'From memory',
  repair: 'Fault finding',
  change: 'Changed conditions',
  transfer: 'Later mission',
}
export type Ticket = { id: string; stage: Stage; scheduled?: boolean; target?: string }
type Original = { first?: { answer: string; why: string } }
export type Draft = Ticket &
  Original & {
    copy?: Record<string, string>
    usedSaved?: boolean
    output?: string
    seed: number
    answer: string
    why: string
    hints: number
    revealed?: boolean
    checked?: boolean
    rating?: boolean
    reasoned?: boolean
    run?: string
  }
export type Attempt = Ticket &
  Original & {
    day: number
    at: string
    uid: string
    seed: number
    problem: string
    answer: string
    expected: string
    ok: boolean
    assisted: boolean
    why: string
    clue: string
    revision?: string
    self?: boolean
    replay?: string
  }
export type Practice = {
  disabled?: boolean
  hiddenDay?: number
  previous?: Draft[]
  days?: number[]
  limit?: number
  offers?: { day: number; list: Ticket[] }
  later?: Record<string, number>
  active?: string
  drafts?: Record<string, Draft>
  runs?: Attempt[]
  assisted?: Record<string, boolean>
  last?: Record<string, string>
  predictions?: Record<string, { answer: number; assisted: boolean; correct: boolean }[]>
}
export const standard = [1, 3, 7, 21]
export const keyOf = (t: Ticket) => [t.id, t.stage, t.scheduled ? 'due' : 'extra', t.target || ''].join('/')
export const dateNumber = (date = new Date()) =>
  Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000
export const validDays = (list: number[]) =>
  Array.isArray(list) &&
  list.length === 4 &&
  list.every((v, i) => Number.isSafeInteger(v) && v > (list[i - 1] || 0) && v <= 365)
const ticket = (v: Ticket) =>
  !!v && !!plan(v.id) && stages.includes(v.stage) && (!v.target || v.target === plan(v.id).destination)
const map = (v: object | undefined, test: (v: any, k: string) => boolean) =>
  v === undefined ||
  (!!v && typeof v === 'object' && !Array.isArray(v) && Object.entries(v).every(([k, a]) => test(a, k)))
const strings = (...v: unknown[]) => v.every((x) => typeof x === 'string')
export function validPractice(p: Practice) {
  return (
    !!p &&
    typeof p === 'object' &&
    !Array.isArray(p) &&
    (!p.days || validDays(p.days)) &&
    (p.active === undefined || (strings(p.active) && p.drafts !== undefined && Object.hasOwn(p.drafts, p.active))) &&
    (p.previous === undefined ||
      (Array.isArray(p.previous) &&
        p.previous.every(
          (d) => ticket(d) && strings(d.answer, d.why) && Number.isInteger(d.seed) && map(d.copy, (v) => strings(v)),
        ))) &&
    (p.limit === undefined || [1, 2, 3].includes(p.limit)) &&
    (!p.offers || (Number.isInteger(p.offers.day) && Array.isArray(p.offers.list) && p.offers.list.every(ticket))) &&
    map(
      p.drafts,
      (d, k) =>
        ticket(d) &&
        map(d.copy, (v) => strings(v)) &&
        (d.output === undefined || strings(d.output)) &&
        (!d.first || strings(d.first.answer, d.first.why)) &&
        keyOf(d) === k &&
        Number.isInteger(d.seed) &&
        Number.isInteger(d.hints) &&
        strings(d.answer, d.why),
    ) &&
    map(p.last, (x) => strings(x)) &&
    map(p.assisted, (x) => typeof x === 'boolean') &&
    map(p.later, Number.isInteger) &&
    map(
      p.predictions,
      (x) =>
        Array.isArray(x) &&
        x.every(
          (v) => Number.isInteger(v?.answer) && typeof v.correct === 'boolean' && typeof v.assisted === 'boolean',
        ),
    ) &&
    (p.runs === undefined ||
      (Array.isArray(p.runs) &&
        p.runs.every(
          (r) =>
            ticket(r) &&
            (!r.first || strings(r.first.answer, r.first.why)) &&
            Number.isInteger(r.day) &&
            Number.isInteger(r.seed) &&
            strings(r.at, r.uid, r.problem, r.answer, r.expected, r.why, r.clue) &&
            typeof r.ok === 'boolean' &&
            typeof r.assisted === 'boolean' &&
            (r.replay === undefined || strings(r.replay)),
        )))
  )
}
// Anchor intervals to the first local pass date. Never turn elapsed hours into calendar days.
export function due(core: Core, today = dateNumber()): Ticket[] {
  const p = core.practice || {}
  if (p.disabled) return []
  const intervals = p.days || standard
  const runs = p.runs?.filter((r) => r.scheduled) || []
  const candidates: Ticket[] = []
  for (const [id, pass] of Object.entries(core.passed)) {
    const card = plan(id)
    if (!card || (p.later?.[id] || 0) > today) continue
    const age = today - (pass.day ?? dateNumber(new Date(pass.at)))
    const step = intervals.filter((d) => d <= age).length
    if (!step) continue
    const past = runs.filter((r) => r.id === id)
    const last = Math.max(0, ...past.map((r) => stages.indexOf(r.stage)))
    if (step <= last || past.some((r) => r.day >= today)) continue
    const dest = card.destination
    const ready = dest && (core.passed[dest] || core.credited.includes(dest))
    candidates.push({ id, stage: stages[step], scheduled: true, ...(step === 4 && ready && { target: dest }) })
  }
  return candidates
}
export function offers(c: Core, today = dateNumber()): Ticket[] {
  const p = c.practice || {},
    limit = p.limit || 3
  const available = due(c, today)
  if (p.offers && p.offers.day >= today)
    return p.offers.list.slice(0, limit).flatMap((t) => available.filter((a) => a.id === t.id && a.stage === t.stage))
  const start = ((today % 17) + 17) % 17
  const ordered = available.sort(
    (a, b) =>
      ((plan(a.id).module + 17 - start) % 17) - ((plan(b.id).module + 17 - start) % 17) ||
      c.passed[a.id].at.localeCompare(c.passed[b.id].at),
  )
  const list: Ticket[] = []
  const used = new Set<number>(),
    targets = new Set<string>()
  for (const sameModule of [false, true])
    for (const t of ordered) {
      const module = plan(t.id).module
      if (
        list.length === limit ||
        list.includes(t) ||
        (!sameModule && used.has(module)) ||
        (t.target && targets.has(t.target))
      )
        continue
      used.add(module)
      if (t.target) targets.add(t.target)
      list.push(t)
    }
  return list
}
export function connection(core: Core, id: string) {
  const p = core.practice
  if (p?.disabled) return
  const past = p?.runs || []
  return past.find(
    (r) =>
      r.scheduled &&
      r.stage === 'transfer' &&
      !r.target &&
      plan(r.id).destination === id &&
      !past.some((t) => t.id === r.id && t.target === id),
  )
}
export function stats(c: Core, group = plans) {
  const ids = new Set(group.map((p) => p.lessonId))
  const runs = (c.practice?.runs || []).filter((r) => ids.has(r.id))
  const passed = Object.keys(c.passed).filter((id) => ids.has(id))
  const changed = runs.filter((r) => ['change', 'transfer'].includes(r.stage) && !r.self)
  const first = changed.filter((a, i) => changed.findIndex((r) => r.id === a.id) === i)
  const delayed = changed.filter((r) => r.scheduled)
  const count = (list: Attempt[]) => new Set(list.map((r) => r.id)).size
  const independent = (r: Attempt) => !r.assisted && r.ok
  return {
    first: first.filter(independent).length,
    changed: first.length,
    delayed: count(delayed.filter(independent)),
    seen: count(delayed),
    helped: runs.filter((r) => r.assisted).length,
    attempts: runs.length,
    missing: passed.filter((id) => !runs.some((r) => r.id === id && r.scheduled)).length,
    passed: passed.length,
  }
}
