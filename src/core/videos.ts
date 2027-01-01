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
export const intros: Record<string, LessonVideo> = {}
export const originals: Record<string, { id: string; reason: string }> = {}
for (const [i, r] of rows.entries()) {
  const c = clips[i],
    l = authored[i]
  const log = (records as Record<string, Observation>)[r.id]
  const observation = log?.video === c.v && log?.start === c.start && log?.end === c.end ? log : undefined
  const reviewed = usable(c) && c.review === 'captions' && !!c.note && !c.note.startsWith('Opens')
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
    captionsAvailable: c.review === 'captions' ? true : null,
    embeddingVerified: !!observation?.ok,
    contentVerified: reviewed,
    reviewEvidence: c.note,
    lastVerified: observation?.ok ? observation.date : null,
    observation,
    status: c.embed === false ? 'blocked' : !reviewed || specialist[r.id] ? 'candidate' : gap ? 'reviewed' : 'playback-verified',
  }
}
