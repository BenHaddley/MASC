// Progress for the 190-lesson path. It sits beside the original save and never edits it.
export type Pass = { at: string; revision: string; evidence: string[] }
export type Core = {
  version: 2
  passed: Record<string, Pass>
  credited: string[]
  drafts: Record<string, Record<string, string>>
  checkpoints: Record<string, { revision: string; files: Record<string, string> }>
  guesses: Record<string, { first: number; right: boolean }>
  xp: number
  migrated: string | null
  current?: string
  scores?:Record<string,{best:number;total:number;latest:number;attempts:number}>
  activity?:Record<string,number>
  notes?:Record<string,string>
  reviewed?:Record<string,boolean>
  goal?:number
}
export type Shelf = Pick<Storage, 'getItem' | 'setItem'>
export const OLD = 'masc-progress-1'
export const BACKUP = 'masc-progress-1-before-190'
export const KEY = 'masc-core-2'
export const blank = (): Core => ({ version: 2, passed: {}, credited: [], drafts: {}, checkpoints: {}, guesses: {}, xp: 0, migrated: null })
const isMap = (v: unknown) => !!v && typeof v === 'object' && !Array.isArray(v)
export function decode(text: string): Core {
  const o = JSON.parse(text)
  const ok =
    o?.version === 2 && Array.isArray(o.credited) && o.credited.every((x: unknown) => typeof x === 'string') &&
    ['passed', 'drafts', 'checkpoints', 'guesses'].every((k) => isMap(o[k])) && Number.isFinite(o.xp)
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
      core = decode(saved)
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
  if (credited.length !== core.credited.length || !core.migrated || !saved) {
    core = { ...core, credited, migrated: core.migrated ?? now }
    shelf.setItem(KEY, JSON.stringify(core))
  }
  return { core, note }
}
/** Record a pass. Credit is given once however often the lesson is repeated. */
export function award(core: Core, id: string, pass: Pass, files: Record<string, string>): Core {
  const first = !core.passed[id]
  return {
    ...core,
    passed: { ...core.passed, [id]: first ? pass : { ...core.passed[id], revision: pass.revision, evidence: pass.evidence } },
    checkpoints: Object.keys(files).length ? { ...core.checkpoints, [id]: { revision: pass.revision, files } } : core.checkpoints,
    xp: core.xp + (first ? 10 : 0),
  }
}
export const finished = (core: Core) => new Set([...core.credited, ...Object.keys(core.passed)])
