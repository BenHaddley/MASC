// Clip rules. Pure functions, shared by the player, the review page and the tests.
export type Clip = {
  n: number
  id: string
  v: string | null
  start: number
  end: number
  title: string
  channel: string | null
  runtime: number | null
  language: string
  embed: boolean | null
  basis: string
  assigned: number[]
  action: 'kept' | 'recut' | 'replaced' | 'rejected'
  review: 'captions' | 'visual' | 'unheard' | 'gap'
  note: string
  watch: string | null
  checked: string
  played: string | null
}
export const LIMIT = 179
export function parseStamp(text: string) {
  const m = /^(\d{1,2}):([0-5]\d):([0-5]\d)$/.exec(text.trim())
  if (!m) throw Error('Use HH:MM:SS, not ' + text)
  return +m[1] * 3600 + +m[2] * 60 + +m[3]
}
export const stamp = (s: number) =>
  [s / 3600, (s % 3600) / 60, s % 60].map((x) => String(Math.floor(x)).padStart(2, '0')).join(':')
export const usable = (c: Clip) => c.review !== 'gap' && !!c.v
/** Problems with one clip. An empty list means the cut is playable on paper, not that it has been watched. */
export function faults(c: Pick<Clip, 'v' | 'start' | 'end' | 'runtime'>) {
  const out: string[] = []
  if (!c.v || !/^[\w-]{11}$/.test(c.v)) out.push('missing video ID')
  if (!Number.isInteger(c.start) || !Number.isInteger(c.end)) out.push('times must be whole seconds')
  if (c.start < 0) out.push('starts before zero')
  if (c.end <= c.start) out.push('zero or negative length')
  if (c.end - c.start > LIMIT) out.push('Use at most 179 seconds. A cut of 180 seconds is too long.')
  if (c.runtime != null && (!Number.isFinite(c.runtime) || c.end > c.runtime)) out.push('ends after the video does')
  return out
}
export function overlaps(clips: Clip[]) {
  const out: [number, number][] = []
  clips.forEach((a, i) =>
    clips.slice(i + 1).forEach((b) => {
      if (a.v && a.v === b.v && a.start < b.end && b.start < a.end) out.push([a.n, b.n])
    }),
  )
  return out
}
export type Watchdog = 'play' | 'stop' | 'rewind'
/** Decide from the real playback position, so seeking or changing speed cannot escape the cut. */
export function guard(c: Pick<Clip, 'start' | 'end'>, now: number): Watchdog {
  if (now >= c.end - 0.05) return 'stop'
  return now < c.start - 2 ? 'rewind' : 'play'
}
export const playerErrors: Record<number, string> = {
  2: 'YouTube rejected the video address.',
  5: 'This browser could not play the video.',
  100: 'The video was removed or made private.',
  101: 'The creator does not allow this video on other sites.',
  150: 'The creator does not allow this video on other sites.',
  153: 'YouTube could not identify this page. Check the HTTP origin and the referrer sent by your browser.',
}
export type Play = {
  observedId: string | null
  duration: number | null
  playing: boolean
  nearStart: number
  autoplayBlocked: boolean
  signInReported?: boolean
  replayOf?: string
  rateChanged?: boolean
  errorCode?: number
  route: string
  at: string
  origin: string
  first: number | null
  last: number | null
  watched: number
  seeks: number
  stop: 'end' | 'left' | 'error' | 'stalled' | 'sign-in'
  error?: string
}
/** A pass needs real movement from the assigned start to the assigned end without jumping ahead. */
export function passed(c: Pick<Clip, 'v' | 'start' | 'end'>, p: Play) {
  return (
    !faults({ ...c, runtime: p.duration }).length &&
    !p.error &&
    !p.errorCode &&
    !p.autoplayBlocked &&
    !p.signInReported &&
    p.observedId === c.v &&
    p.playing &&
    p.duration !== null &&
    Number.isFinite(p.duration) &&
    p.duration >= c.end &&
    p.nearStart >= 3 &&
    p.last !== null &&
    Math.abs(p.last - c.end) <= 1.2 &&
    p.stop === 'end' &&
    p.first !== null &&
    Math.abs(p.first - c.start) <= 2 &&
    p.seeks === 0 &&
    p.watched >= (c.end - c.start) * 0.95 - 1.5
  )
}
export function sourceUrl(id: string, start = 0) {
  return 'https://www.youtube.com/watch?v=' + id + (start ? '&t=' + start + 's' : '')
}
