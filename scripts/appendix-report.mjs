// Generate the course supplement and keep discovery counts independent of promotion.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { rows, strands, clips } from '../src/core/catalogue.ts'
import { originals, intros } from '../src/core/videos.ts'
import { original, authored } from '../src/core/lessons.ts'
import { studies, studyKeys, forLesson, supplements } from '../src/core/fieldStudies.ts'
import { lead, readingFor, reviewClips } from '../src/core/research.ts'
import { sourceUrl, stamp, passed } from '../src/core/segment.ts'
const parse = (f) => JSON.parse(readFileSync(f, 'utf8'))
const published = parse('docs/checks/production.json')
const alternatives = parse('research/alternate-cuts.json')
const testsFile = 'docs/checks/appendix-plays.json'
const attempts = existsSync(testsFile) ? parse(testsFile) : []
const tests = attempts.filter((a) => a.ok)
for (const a of tests) {
  const trial = alternatives[a.id]
  const c =
    trial?.video === a.video ? { v: trial.video, start: trial.start, end: trial.end } : reviewClips.find((c) => c.id === a.id)
  assert.equal(c.v, a.video)
  assert.equal(c.start, a.start)
  assert.equal(c.end, a.end)
  assert(passed(c, { ...a, stop: 'end' }))
  assert(
    a.replayed > a.replay &&
      a.held > 0 &&
      Math.abs(a.held - a.paused) <= 0.26 &&
      a.advanced - a.first >= 3 &&
      a.media > 0 &&
      a.replayRate === 1.5 &&
      Math.abs(a.replaySeek - c.end + 5) < 2,
  )
}
const app = 'https://benhaddley.github.io/MASC/#/'
const table = (head, rows) =>
  [head, head.map(() => '---'), ...rows]
    .map((cells) => '| ' + cells.map((s) => String(s).replaceAll('|', '&#124;')).join(' | ') + ' |')
    .join('\n')
const firstRow = (k) => studies[k].ids[0]
const practical = rows.filter((r) => forLesson(r.id).length)
const groups = studyKeys.map((k, i) => {
  const s = studies[k],
    extra = supplements[k]
  return [
    '### ' + (i + 1) + ' · ' + s.title,
    '[Open lesson ' +
      rows.find((r) => r.id === firstRow(k)).n +
      '](' +
      app +
      'learn/' +
      firstRow(k) +
      ') · **' +
      s.scope +
      '** · ' +
      s.kind,
    s.author + ' · [' + s.section + '](' + s.url + ')' + (extra ? ' · [' + extra[0] + '](' + extra[1] + ')' : ''),
    '**Why this matters**\n\n' + s.why,
    '**Nautilus investigation**\n\n' + s.tryIt,
    '**Limits**\n\n' + s.limit,
    '**Lesson IDs**\n\n' + s.ids.join(', '),
  ].join('\n\n')
})
const field = [
  '# Marine robotics field studies',
  'Checked on 2 January 2027 NZDT. Nine teaching investigations and twelve reading adaptations are linked to ' +
    practical.length +
    ' different lessons. Each opens under **Investigate further** in the reading pane. The same experiment in two lessons shares its two most recent trials within the current project. Export evidence before replacing older trials.',
  'These optional activities have no effect on marks, XP, assignment records or video approval. All measurements here are simulated. The original calculations and questions use the cited concepts. No claim of field validation or replication of the authors’ numerical results is made. The site links to the source material, with no copies of articles, handouts or video files.',
  '## Courses and laboratory notes',
  ...groups.slice(0, 9),
  '## Research readings',
  ...groups.slice(9),
  '## Lesson mapping',
  table(
    ['Lesson', 'Task', 'Optional investigations'],
    practical.map((r) => [
      r.n + ' · [' + r.id + '](' + app + 'learn/' + r.id + ')',
      r.evidence,
      forLesson(r.id)
        .map((k) => studies[k].title)
        .join(' · '),
    ]),
  ),
].join('\n\n')
writeFileSync('docs/FIELD_STUDIES.md', field + '\n')
const categories = ['Boundaries', 'Whole', 'Start only', 'Source only', 'Gap']
const match = (r) => {
  const a = published[r.id],
    c = clips[r.n - 1]
  return !originals[r.id] && a?.video === c.v && a.start === c.start && a.end === c.end && a.ok && a.normalPasses > 0
}
const label = (r) => r.i + ' · ' + r.title
const inModule = (m) => rows.filter((r) => r.mod === m.i)
const both = (r) => {
  const c = clips[r.n - 1]
  return (
    !originals[r.id] &&
    ['http://127.0.0.1:', 'https://benhaddley.github.io/'].every((origin) =>
      tests.some(
        (a) => a.id === r.id && a.url.startsWith(origin) && a.video === c.v && c.start === a.start && c.end === a.end,
      ),
    )
  )
}
const count = (name, list) => [
  name,
  list.length,
  ...categories.map((cat) => list.filter((r) => lead(r.id).category === cat).length),
  list.filter((r) => intros[r.id]?.contentVerified).length,
  list.filter(match).length,
  list.filter(both).length,
]
const participants = rows.flatMap((r) => [readingFor(r.id), alternatives[r.id]].filter(Boolean).map((v) => ({ r, v })))
const testLabel = (r, base, v) => {
  const runs = attempts.filter(
    (a) =>
      a.id === r.id &&
      a.url.startsWith(base) &&
      a.video === v.video &&
      a.start === v.start &&
      a.end === v.end &&
      a.url.includes('#/review/'),
  )
  const passes = runs.filter((a) => a.ok)
  return !runs.length
    ? 'Untested'
    : passes.length
      ? passes.length + ' of ' + runs.length + ' passed'
      : 'Unverified · ' + runs.length + ' attempts'
}
const queue = [
  '# Historical video research by stable lesson ID',
  'The [timed assignment audit](ASSIGNMENT_AUDIT.md) supersedes this discovery queue. Keep this table for the earlier search history and playback evidence only.',
  'The discovery table records the earlier partial queue. The active catalogue already contained 190 lessons when the update arrived. The table’s review labels lacked hyperlink targets. Possible source IDs come from the earlier source register joined by ID and topic. Each is a search lead. Lesson 28 gives 5,035 seconds here and 6,135 in the earlier file. Five other non-gap rows lack an earlier video ID.',
  '**Boundaries** gives proposed chapter markers. **Whole** uses the earlier listed runtime. **Start only** has a separate preview ceiling. **Source only** leaves both positions unknown. **Gap** has no link or time. No row in the original queue gains a confirmed end by import.',
  'The course review column counts a recorded content review of the course candidate. Pages 1× counts exact public lesson passes including earlier tests. Those tests did not record all the new player fields. The last column requires the additional checks on both local HTTP and GitHub Pages for the same interval. Neither research leads nor merely loading a player earn a pass.',
  table(
    ['Module', 'Rows', ...categories, 'Course content reviewed', 'Pages 1×', 'Both origins, new checks'],
    [...strands.map((m) => count(label(m), inModule(m))), count('Total', rows)],
  ),
  '## Transcript selections',
  'A review uses public English transcript cues, including surrounding text. Each teaching point is an editorial paraphrase. Cut lengths are whole seconds. The source runtime on the watch page and the observed player duration are separate quantities. These selections remain isolated from the course until they pass. Unknown legacy reviewers and endpoints of unreviewed leads remain null in the [lesson manifest](checks/lesson-manifest.json).',
  table(
    ['Lesson', 'Interval', 'First point', 'Final point', 'Limitation', 'HTTP', 'Pages'],
    participants.map(({ r, v }) => {
      return [
        '[' + r.id + '](' + app + 'review/' + r.id + ')' + (v.title ? ' · alternative' : ''),
        '[' + stamp(v.start) + '–' + stamp(v.end) + '](' + sourceUrl(v.video, v.start) + ')',
        v.first,
        v.last,
        v.limit,
        testLabel(r, 'http://', v),
        testLabel(r, 'https://', v),
      ]
    }),
  ),
  '## Editorial and playback records',
  '[Alternate source evidence](../research/alternate-cuts.json) · [Search decisions and remaining gaps](RESEARCH_NOTES.md)',
  '[Discovery file](../research/appendix-c.json) · [Transcript evidence and reviewer](../research/transcript-cuts.json) · [Course evidence by ID](checks/lesson-manifest.json) · [Prior and current public lesson attempts](checks/attempts.json)' +
    (attempts.length ? ' · [New test attempts](checks/appendix-plays.json)' : ''),
  'The review player uses the [YouTube IFrame API](https://developers.google.com/youtube/iframe_api_reference) after a Play action. It records the reported video identity, measured duration, PLAYING event, movement near the start, elapsed content, jumps, stop point and errors. Loading, mismatched identities and implausible jumps cannot supply play time. The automated probe pauses, checks the held position, resumes and waits for the endpoint. It changes speed and seeks on a separate replay. A manual log is keyed by lesson, source and both times within one origin. Its two-play review also needs a named reviewer and both teaching points. Local browser notes never publish a clip.',
  '## Queue',
  table(
    [
      'Lesson',
      'Task',
      'Discovery',
      'Start s',
      'Boundary s',
      'Ceiling s',
      'Possible source',
      'Course introduction',
      'Fallback ID',
    ],
    rows.map((r) => {
      const q = lead(r.id),
        c = clips[r.n - 1]
      return [
        r.n + ' · [' + r.id + '](' + app + 'review/' + r.id + ')',
        r.evidence,
        q.category,
        q.marker ?? '—',
        q.boundary ?? '—',
        q.ceiling ?? '—',
        q.possibleId ? '[' + q.possibleId + '](' + sourceUrl(q.possibleId, q.marker ?? 0) + ')' : (q.possibleSource ?? '—'),
        match(r) ? c.v + ' ' + c.start + '–' + c.end : (originals[r.id]?.reason ?? 'Public check outstanding'),
        r.id,
      ]
    }),
  ),
].join('\n\n')
writeFileSync('docs/CLIP_QUEUE.md', queue + '\n')
const summaries = strands.map((m) => {
  const rr = inModule(m),
    old = rr.filter((r) => original(r.id)).length,
    ok = rr.filter(match),
    gaps = rr.filter((r) => originals[r.id])
  const kinds = rr.map((r) => authored[r.n - 1].task.kind)
  return [
    label(m),
    old + ' + ' + (rr.length - old),
    [...new Set(kinds)].map((t) => kinds.filter((k) => k === t).length + ' ' + t).join(', '),
    rr.filter((r) => forLesson(r.id).length).length,
    ok.length + '/' + rr.length,
    gaps.map((r) => r.id).join(', ') || '—',
  ]
})
console.log(
  table(['Module', 'Original + new', 'Tasks', 'Study links by lesson', 'Pages 1×', 'Local introduction only'], summaries),
)
