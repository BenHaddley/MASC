// Progress for the 190-lesson path. It sits beside the original save and never edits it.
import { dateNumber, validPractice, type Practice } from './calendar.ts'
import { validPlan, type RecoveryPlan } from './recoveryMission.ts'
export type Pass = { day?: number; at: string; revision: string; evidence: string[]; tested?: string; inputs?: Record<string, string> }
export type Revision = Pass & { files: Record<string, string>; name: string }
type RecordedTrial = { at: string; lesson: string; settings: Record<string, string>; result: string; log: string[] }
export type Core = {
  version: 2
  practice?: Practice
  riverCode?: string
  studies?: Record<string, RecordedTrial & { previous?: RecordedTrial }>
  project?: { id: string; edition: 3 }
  history?: Record<string, Revision[]>
  bookmarks?: string[]
  recovery?: RecoveryPlan
  passed: Record<string, Pass>
  credited: string[]
  drafts: Record<string, Record<string, string>>
  checkpoints: Record<string, { revision: string; files: Record<string, string> }>
  guesses: Record<string, { first: number; right: boolean }>
  xp: number
  migrated: string | null
  current?: string
  scores?: Record<string, { best: number; total: number; latest: number; attempts: number }>
  activity?: Record<string, number>
  notes?: Record<string, string>
  reviewed?: Record<string, boolean>
  goal?: number
}
export type Shelf = Pick<Storage, 'getItem' | 'setItem'>
export const OLD = 'masc-progress-1'
export const BACKUP = 'masc-progress-1-before-190'
export const KEY = 'masc-core-2'
export const PREVIOUS = KEY + '-before-project'
export const identity = (): NonNullable<Core['project']> => ({ id: crypto.randomUUID(), edition: 3 })
export const blank = (): Core => ({
  version: 2,
  passed: {},
  credited: [],
  drafts: {},
  checkpoints: {},
  guesses: {},
  xp: 0,
  migrated: null,
})
const isMap = (v: unknown) => !!v && typeof v === 'object' && !Array.isArray(v)
const strings = (items: unknown) => Array.isArray(items) && items.every((v) => typeof v === 'string')
const dict = (v: unknown, valid: (value: any) => boolean) =>
  isMap(v) &&
  Object.entries(v as object).every(([key, val]) => !['__proto__', 'constructor', 'prototype'].includes(key) && valid(val))
const files = (v: unknown) => dict(v, (s) => typeof s === 'string')
const entry = (v: any) =>
  isMap(v) &&
  typeof v.revision === 'string' &&
  typeof v.at === 'string' &&
  strings(v.evidence) &&
  (v.tested === undefined || typeof v.tested === 'string') &&
  (v.inputs === undefined || files(v.inputs))
export function decode(text: string): Core {
  const trial = (v: RecordedTrial) =>
    typeof v?.at === 'string' &&
    typeof v.lesson === 'string' &&
    files(v.settings) &&
    typeof v.result === 'string' &&
    strings(v.log)
  const o = JSON.parse(text)
  const ok =
    o?.version === 2 &&
    (o.practice === undefined || validPractice(o.practice)) &&
    (o.riverCode === undefined || typeof o.riverCode === 'string') &&
    Array.isArray(o.credited) &&
    o.credited.every((x: unknown) => typeof x === 'string') &&
    dict(o.passed, entry) &&
    dict(o.drafts, files) &&
    dict(o.checkpoints, (v) => typeof v?.revision === 'string' && files(v.files)) &&
    dict(o.guesses, (v) => Number.isInteger(v?.first) && typeof v.right === 'boolean') &&
    Number.isSafeInteger(o.xp) &&
    o.xp >= 0 &&
    (o.project === undefined || (o.project?.edition === 3 && typeof o.project.id === 'string' && o.project.id.length > 0)) &&
    (o.history === undefined ||
      dict(
        o.history,
        (list) => Array.isArray(list) && list.every((v) => entry(v) && files(v.files) && typeof v.name === 'string'),
      )) &&
    (o.notes === undefined || files(o.notes)) &&
    (o.studies === undefined || dict(o.studies, (v) => trial(v) && (v.previous === undefined || trial(v.previous)))) &&
    (o.bookmarks === undefined || strings(o.bookmarks)) &&
    (o.activity === undefined || dict(o.activity, Number.isFinite)) &&
    (o.scores === undefined ||
      dict(o.scores, (v) => ['best', 'total', 'latest', 'attempts'].every((k) => Number.isFinite(v?.[k])))) &&
    (o.reviewed === undefined || dict(o.reviewed, (v) => typeof v === 'boolean')) &&
    (o.current === undefined || typeof o.current === 'string') &&
    (o.recovery === undefined || validPlan(o.recovery)) &&
    (o.goal === undefined || Number.isFinite(o.goal))
  if (!ok) throw Error('This is not a saved 190-lesson record.')
  return { ...blank(), ...o }
}
/**
 * Credit finished original lessons by ID. Safe to repeat. The original save is copied once and never changed,
 * and the new record is written in a single step, so an interruption leaves either the old state or the new one.
 */
export function open(shelf: Shelf, known: string[], now = new Date().toISOString()): { core: Core; note: string } {
  let core = blank()
  let note = ''
  const saved = shelf.getItem(KEY)
  if (saved)
    try {
      try {
        core = decode(saved)
      } catch {
        // Practice is optional. A damaged review record must never invalidate
        // the vehicle, its code, credit or its earlier passing revisions.
        const {practice,...rest}=JSON.parse(saved)
        core=decode(JSON.stringify(rest))
        try {
          shelf.setItem(KEY+'-practice-unreadable',JSON.stringify(practice))
          note='The practice record could not be opened. A copy was kept and your course work is intact.'
        } catch {
          return {core,note:'Practice could not be recovered. Storage is full. Export your project before leaving.'}
        }
      }
      if (!core.project && !shelf.getItem(PREVIOUS)) {
        // Do not let a full storage quota turn valid progress into a fresh record.
        try {
          shelf.setItem(PREVIOUS, saved)
        } catch {
          return { core, note: 'Storage full. Project upgrade deferred. Export your work before leaving.' }
        }
      }
    } catch {
      shelf.setItem(KEY + '-unreadable', saved)
      note = 'Your 190-lesson record could not be read. A copy is kept and finished original lessons are credited again.'
    }
  const old = shelf.getItem(OLD)
  let done: string[] = []
  if (old)
    try {
      const v = JSON.parse(old)
      if (!Array.isArray(v?.done)) throw Error()
      done = v.done.filter((id: unknown) => typeof id === 'string' && known.includes(id))
      if (!shelf.getItem(BACKUP)) shelf.setItem(BACKUP, old)
    } catch {
      note ||= 'Your original progress could not be read. It has been left exactly as it was.'
    }
  const credited = [...new Set([...core.credited, ...done])]
  if (credited.length !== core.credited.length || !core.migrated || !saved || !core.project) {
    core = { ...core, project: core.project ?? identity(), credited, migrated: core.migrated ?? now }
    shelf.setItem(KEY, JSON.stringify(core))
  }
  return { core, note }
}
/** Record a pass. Credit is given once however often the lesson is repeated. */
export function award(core: Core, id: string, pass: Pass, files: Record<string, string>): Core {
  const prev = core.passed[id],
    checkpoint = core.checkpoints[id]
  const day = prev?.day ?? dateNumber(new Date(prev?.at ?? pass.at))
  const changed =
    prev &&
    checkpoint &&
    (prev.revision !== pass.revision ||
      JSON.stringify(prev.inputs) !== JSON.stringify(pass.inputs) ||
      JSON.stringify(checkpoint.files) !== JSON.stringify(files))
  const saved: Revision[] = core.history?.[id] ?? []
  return {
    ...core,
    ...(changed && {
      history: {
        ...core.history,
        [id]: [{ ...prev, files: checkpoint.files, name: 'Pass ' + (saved.length + 1) }, ...saved],
      },
    }),
    passed: { ...core.passed, [id]: { ...pass, ...(Number.isFinite(day) && { day }), at: prev?.at ?? pass.at, tested: pass.at } },
    checkpoints: Object.keys(files).length
      ? { ...core.checkpoints, [id]: { revision: pass.revision, files } }
      : core.checkpoints,
    xp: core.xp + (prev ? 0 : 10),
  }
}
export const finished = (core: Core) => new Set([...core.credited, ...Object.keys(core.passed)])
