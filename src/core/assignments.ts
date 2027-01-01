// The 1 January timed list is independent of both historical leads and the
// released player. A title lookup or a valid time range cannot change a lesson.
import brief from '../../research/brief.json' with { type: 'json' }
import notes from '../../research/assignment-notes.json' with { type: 'json' }
import facts from '../../research/assignment-sources.json' with { type: 'json' }
import measured from '../../research/assignment-durations.json' with { type: 'json' }
import { rows } from './rows.ts'
import { faults, overlaps, passed, parseStamp, sourceUrl, stamp, type Clip, type Play } from './segment.ts'

// The teaching note expires if any part of the interval changes.
export function noteFor(c: Clip) {
  const n = notes[c.id as keyof typeof notes]
  return n && n.video === c.v && n.start === c.start && n.end === c.end ? n : undefined
}
export const priority = ['Draft', 'In', 'Pair', 'Full'] as const
export type Basis = (typeof priority)[number]
export type Assignment = Clip & {
  v: string
  basis: Basis
  runtime: number
  suppliedTitle: string
  englishTrack: boolean | null
}
export type ReviewNote = {
  verdict?: 'fits' | 'wrong'
  reviewer?: string
  first?: string
  last?: string
  question?: string
  notes?: string
  plays: Play[]
}
export function factsFor(id: string) {
  const listed = facts[id as keyof typeof facts] as (typeof facts)[keyof typeof facts] | undefined
  const result = measured[id as keyof typeof measured]
  if (!result || !listed) return listed
  if (listed.runtime !== result.listed || Math.ceil(result.seconds) !== result.listed)
    throw Error('Recheck the measured duration for ' + id)
  return { ...listed, runtime: result.seconds }
}
export const languageChecks = new Set([11, 51, 53, 55, 70, 89, 144, 146, 147, 154, 169, 170, 172, 183])
export const assignmentChecks = (c: Clip) => {
  const flags: string[] = []
  if (c.action === 'recut' && c.runtime != null && c.assigned[1] > c.runtime)
    flags.push(
      'The supplied stop at ' +
        stamp(c.assigned[1]) +
        ' exceeds the measured ' +
        c.runtime.toFixed(3) +
        ' s. Check that the final thought is complete at ' +
        stamp(c.end) +
        '.',
    )
  if (languageChecks.has(c.n) || (c.language !== 'unknown' && !c.language.startsWith('en')))
    flags.push('Check the spoken language and English captions before approving. Prefer an English demonstration.')
  if (c.n === 28)
    flags.push('The Bro Code for-loop chapter starts at 01:42:15. Identify the counter, condition and increment.')
  if (c.n === 67) flags.push('Stop at 02:00. The proposed later chapter at 03:15 falls outside this 02:40 source.')
  if (c.n === 86)
    flags.push(
      'An open-source community is a group of people. In MOOS a running community is a database and its connected processes. Require an example of stale depth mail.',
    )
  if (c.n === 178 || c.n === 188)
    flags.push(
      'Compare lessons 178 and 188 side by side in the log. These uploads have the same title. Check for repeated footage before approving either.',
    )
  if (c.n === 37)
    flags.push(
      'The returned source title uses “in” in place of “with”. Confirm the publisher and debugger demonstration.',
    )
  return flags
}
export function parsePosition(input: string) {
  const s = input.trim()
  if (/^\d+$/.test(s) && Number.isSafeInteger(Number(s))) return Number(s)
  return parseStamp(s)
}
export const assignments: Assignment[] = brief.clips.map((c) => {
  if (c.seconds !== c.end - c.start) throw Error('Check absolute end for ' + c.id)
  const f = factsFor(c.v)
  if (!f) throw Error('Unknown source for ' + c.id)
  // Only correct the listed end of an explicitly measured whole video.
  // An invalid chapter or a new assignment still has to fail validation.
  const result = measured[c.v as keyof typeof measured]
  const repair = result?.id === c.id && c.basis === 'Full' && c.start === 0 && c.end === result.listed
  return {
    n: c.n,
    id: c.id,
    v: c.v,
    start: c.start,
    end: repair ? Math.floor(result.seconds) : c.end,
    title: f.title,
    channel: f.creator,
    runtime: f.runtime,
    language: f.language || 'unknown',
    englishTrack: f.englishTrack,
    embed: f.embed,
    basis: c.basis as Basis,
    assigned: [c.start, c.end],
    action: repair ? 'recut' : 'kept',
    review: 'unheard',
    note: repair ? 'Whole-second stop within the measured runtime' : 'Timing supplied for review',
    watch: c.watch,
    checked: '',
    played: null,
    suppliedTitle: c.source,
  }
})
export function validateList(list: Clip[]) {
  const ids = new Set<string>()
  const errors: string[] = []
  for (const c of list) {
    if (!c.id || ids.has(c.id)) errors.push('Missing or duplicate lesson key ' + c.id)
    ids.add(c.id)
    if (c.runtime == null) errors.push(c.id + ' missing runtime')
    for (const f of faults(c)) errors.push(c.id + ' ' + f)
    if (!priority.includes(c.basis as Basis)) errors.push(c.id + ' unknown evidence category')
    if (rows[c.n - 1]?.id !== c.id) errors.push(c.id + ' incorrect lesson number')
  }
  for (const r of rows) if (!ids.has(r.id)) errors.push('Missing lesson ' + r.id)
  for (const [a, b] of overlaps(list)) errors.push('Overlapping cuts in lessons ' + a + ' and ' + b)
  return errors
}
export function previewErrors(c: Clip) {
  const issues = faults(c)
  const conflict = assignments.find((a) => a.id !== c.id && a.v === c.v && a.start < c.end && c.start < a.end)
  if (conflict) issues.push('Overlaps lesson ' + conflict.n + ' (' + conflict.id + '). Choose a separate interval.')
  return issues
}
export const reviewOrder = [...assignments].sort(
  (a, b) => priority.indexOf(a.basis) - priority.indexOf(b.basis) || a.n - b.n,
)
export const toRecord = (c: Assignment) => ({
  order: c.n,
  lessonId: c.id,
  exerciseId: c.id,
  videoId: c.v,
  watchUrl: sourceUrl(c.v, c.start),
  title: c.title,
  creator: c.channel,
  sourceDuration: c.runtime,
  ...(c.action === 'recut'
    ? { suppliedEndSeconds: c.assigned[1], suppliedEnd: stamp(c.assigned[1]), runtimeCorrection: true }
    : {}),
  sourceLanguage: c.language,
  englishTrackListed: c.englishTrack,
  startSeconds: c.start,
  endSeconds: c.end,
  start: stamp(c.start),
  end: stamp(c.end),
  seconds: c.end - c.start,
  basis: c.basis,
  suppliedPrompt: c.watch,
  question: noteFor(c)?.question ?? null,
  timingReview: noteFor(c)?.basis ?? null,
  check: noteFor(c)?.check ?? null,
  checks: assignmentChecks(c),
})
export function editorial(e?: ReviewNote) {
  return !!(e?.verdict === 'fits' && e.reviewer?.trim() && e.first?.trim() && e.last?.trim() && e.question?.trim())
}
export function completeReview(c: Clip, e: ReviewNote | undefined, origin: string) {
  if (!e || !editorial(e)) return false
  const valid = e.plays.filter((p) => p.origin === origin && passed(c, p) && !p.rateChanged)
  return valid.some((r, i) => r.replayOf && valid.slice(0, i).some((p) => p.at === r.replayOf && p.at !== r.at))
}
