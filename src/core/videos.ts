import { rows, clips } from './catalogue.ts'
import { authored } from './lessons.ts'
import { sourceUrl, usable } from './segment.ts'
import records from './verification.json' with { type: 'json' }

export type Observation = {
  video: string
  start: number
  end: number
  url: string
  date: string
  first?: number
  advanced?: number
  paused?: number
  held?: number
  replayed?: number
  last?: number
  ok?: boolean
  sampled?: boolean
  error?: string
}
export type LessonVideo = {
  lessonId: string
  moduleId: number
  exerciseId: string
  whatYouWillDo: string
  whyItMatters: string
  prediction: string
  learningObjective: string
  title: string
  creator: string
  youtubeId: string
  startSeconds: number
  endSeconds: number
  runtime: number
  watchFor: string
  summary: string
  sourceUrl: string
  fallbackExplainerId: string
  alternatives: { id: string; reason: string }[]
  followUp?: { start: number; question: string }
  captionsAvailable: boolean | null
  embeddingVerified: boolean
  contentVerified: boolean
  reviewEvidence: string
  lastVerified: string | null
  status: 'candidate' | 'reviewed' | 'playback-verified' | 'blocked'
  observation?: Observation
}
// Excerpts about analogous technologies stay in Further learning. A ROS topic is
// useful background, but cannot establish that uXMS displayed the requested key.
export const specialist: Record<string, string> = {
  b1: 'Select the correct database and community',
  b2: 'Read the named variable in uXMS',
  b3: 'Inject a known value with uPokeDB',
  b4: 'Launch the community with pAntler',
  b5: 'Read timed MOOS mail',
  b6: 'Find the broken relay',
  'masc-080': 'Register for the correct key',
  l4: 'Trace a MOOS application',
  'masc-082': 'Separate OnNewMail from Iterate',
  tester: 'Test the timing of a publication',
  'masc-084': 'Read the correct mission block',
  'masc-085': 'Check the age of community mail',
  'masc-086': 'Test a stale depth message',
  alpha: 'Follow the Alpha waypoints',
  bravo: 'Switch between loiter and surfacing',
  zig: 'Time the ZigLeg offset',
  l18: 'Count waypoint events',
  l6: 'Separate the IvP decision from steering',
  modem: 'Trace a Goby payload',
  goby: 'Check the acoustic schedule',
  bridge: 'Check bridge names and direction',
  l7: 'Connect the communities',
  l9: 'Check the receiving community',
}
const alternatives: Record<string, { id: string; reason: string }[]> = {
  f1: [{ id: 'eiaqoAuq3S4', reason: 'MIT Lincoln Laboratory · How does the robot report a find to a diver? See 1:04–1:56.' }],
  f4: [
    { id: 'wkfEZmsQqiA', reason: 'MATLAB · Compare approaching a line on foot with steering to a heading (1:24–3:36).' },
    { id: 'tFVAaUcOm4I', reason: 'DigiKey · Compare the speed sensor in a car with the compass aboard Nautilus (2:53–5:07).' },
  ],
  l2: [{ id: 'vLnPwxZdW4Y', reason: 'freeCodeCamp · Review maths functions in C++ from 49:00.' }],
  'masc-020': [{ id: 'vLnPwxZdW4Y', reason: 'freeCodeCamp · Review variables at 19:55.' }],
  'masc-031': [{ id: 'vLnPwxZdW4Y', reason: 'freeCodeCamp · Review function returns at 1:29:47.' }],
}
// Optional reading companions open the creator's site. They have no player
// state, playback credit or effect on the end of the assigned interval.
const chapters: Record<string, NonNullable<LessonVideo['followUp']>> = {
  bAXveeBTZ3A: {
    start: 71,
    question: 'Watch the two vessels on the Charles River. Which part of the experiment is simulated? Name two quantities that the team tries to estimate.',
  },
  nCorGsj0lDw: {
    start: 100,
    question: 'Find add_executable. Which argument names the program and which arguments name the source files?',
  },
  Jn0j4ZriZIk: {
    start: 52,
    question: 'Compare the two position curves with the combined estimate. Why would a second copy of one report give you less information than a new observation?',
  },
  PXxveGoNRUw: {
    start: 64,
    question: 'Compare the first two traces with the one that keeps oscillating. Which have a final value?',
  },
  v4BMwZOeVmY: {
    start: 53,
    question: 'Compare the speed of sound in air with its speed in seawater. For a fixed range, what happens to the time between pulse and echo?',
  },
  CqnmYmTZDxA: {
    start: 60,
    question: 'Identify the numerator and denominator of the pressure ratio. What level do you get when the pressures are equal?',
  },
  gNLNhT8c9O4: {
    start: 52,
    question: 'If a timer expires, can the sender tell a lost packet from a slow acknowledgement?',
  },
}
export const intros: Record<string, LessonVideo> = {}
export const originals: Record<string, { id: string; reason: string }> = {}
for (const [i, r] of rows.entries()) {
  const c = clips[i],
    l = authored[i]
  const log = (records as Record<string, Observation>)[r.id]
  const observation = log?.video === c.v && log?.start === c.start && log?.end === c.end ? log : undefined
  const reviewed = usable(c) && ['captions','visual'].includes(c.review) && !!c.note && !c.note.startsWith('Opens')
  const gap = !usable(c)
    ? 'No matching excerpt'
    : c.embed === false
      ? 'Embedding disabled'
      : specialist[r.id]
        ? 'No verified command demonstration'
        : !reviewed
          ? 'Visual review pending'
          : c.embed !== true
            ? 'Embedding uncertain'
            : !observation?.ok
              ? 'Playback unverified'
              : ''
  if (gap) originals[r.id] = { id: r.id, reason: gap }
  if (!usable(c)) continue
  intros[r.id] = {
    lessonId: r.id,
    moduleId: r.mod,
    exerciseId: r.id,
    whatYouWillDo: l.will,
    whyItMatters: l.matters,
    prediction: l.predict.ask,
    learningObjective: l.success,
    title: c.title,
    creator: c.channel!,
    youtubeId: c.v!,
    startSeconds: c.start,
    endSeconds: c.end,
    runtime: c.runtime!,
    watchFor: l.watch,
    summary: l.after,
    sourceUrl: sourceUrl(c.v!),
    fallbackExplainerId: r.id,
    alternatives: alternatives[r.id] || [],
    followUp: gap ? undefined : chapters[c.v!],
    captionsAvailable: c.review === 'captions' ? true : null,
    embeddingVerified: !!observation?.ok,
    contentVerified: reviewed,
    reviewEvidence: c.note,
    lastVerified: observation?.ok ? observation.date : null,
    observation,
    status: c.embed === false ? 'blocked' : !reviewed || specialist[r.id] ? 'candidate' : gap ? 'reviewed' : 'playback-verified',
  }
}
