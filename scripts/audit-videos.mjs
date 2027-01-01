// node --experimental-strip-types scripts/audit-videos.mjs [--write] [--require-audio]
// Source, timestamp and local route evidence are joined by lesson ID. Never carry a
// player result across a change of URL, clip boundary or lesson.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync, statSync, readdirSync } from 'node:fs'
import { record } from '../src/core/manifest.ts'
import { lead as discoveryLead, reviewClips,readingFor } from '../src/core/research.ts'
import queue from '../research/appendix-c.json' with {type:'json'}
import alternatives from '../research/alternate-cuts.json' with {type:'json'}
import {reviewedPair} from './clip-approval.mjs'
import { references } from '../src/core/sources.ts'
import { authored, original, python } from '../src/core/lessons.ts'
import { clips, rows, strands } from '../src/core/catalogue.ts'
import { intros, originals } from '../src/core/videos.ts'
import { faults, sourceUrl, overlaps, stamp, usable } from '../src/core/segment.ts'
import { material, track } from '../src/core/speechPlan.ts'
import explainers from '../src/core/explainers.json' with { type: 'json' }
import scenes from '../src/core/scenes.json' with { type: 'json' }
import records from '../src/core/verification.json' with { type: 'json' }

const load = (file) => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {})
const route = load('docs/checks/routes.json')
const publicTests = load('docs/checks/production.json')
const appendixTests = load('docs/checks/appendix-plays.json')
const secondary = load('docs/checks/research.json')
const base = 'https://benhaddley.github.io/MASC/'
import {assignments,validateList} from '../src/core/assignments.ts'
assert.deepEqual(validateList(assignments),[])
assert.equal(new Set(assignments.map(c=>c.v)).size,150)
const online = rows.filter((r) => !originals[r.id])
const ids = rows.map((l) => l.id)
const range = (c) => stamp(c.start) + '–' + stamp(c.end)
const key = (c) => c.v + '@' + c.start + '-' + c.end
const unique = (a) => new Set(a).size
const idPattern = /^[\w-]{11}$/
const timeline = {}
const checked = new Set(),
  recorded = new Set()
const pending = (r) => !!originals[r.id]
const failed = (r) => records[r.id]?.error && !records[r.id]?.ok
const cmd = (r) =>
  r.id === 'masc-086'
    ? 'Timed dive'
    : scenes[r.id]?.samples
      ? 'Run trace'
      : scenes[r.id]
        ? 'Code & output'
        : authored[r.n - 1].task.kind === 'shell'
          ? 'Shell'
          : 'Simulation'
const exact = (c, a) => a && a.video === c.v && a.start === c.start && a.end === c.end
const live = (r) => (exact(clips[r.n - 1], publicTests[r.id]) ? publicTests[r.id] : undefined)

function verify(c, a, remote = false) {
  assert(exact(c, a), c.id + ' outdated observation')
  const page = new URL(a.url)
  assert(
    ['http://127.0.0.1', 'http://localhost', 'https://benhaddley.github.io'].includes(page.protocol + '//' + page.hostname),
  )
  assert(['#/learn/' + c.id, '#/review/' + c.id].includes(page.hash))
  if (remote) assert.equal(a.url, base + '#/learn/' + c.id)
  assert(Number.isFinite(Date.parse(a.date)))
  if (!a.ok) return
  assert(!a.sampled && !a.seeks && !a.error, c.id + ' incomplete test')
  assert(a.first >= c.start - 0.2 && a.first < c.start + 2.1 && a.advanced > a.first + 1 && a.media > 0, c.id + ' movement')
  assert(Math.abs(a.paused - a.held) <= 0.26, c.id + ' pause')
  assert(Math.abs(a.last - c.end) <= 1.2 && a.replayed > a.replay && Math.abs(a.replay - c.start) <= 2.1, c.id + ' boundary')
  if (page.hash.startsWith('#/learn/')) assert.equal(a.continue, true)
  if (remote) {
    assert(a.skip && a.seeks === 0 && a.watched > 0, c.id + ' missing public playback evidence')
    assert(a.passes > 0 && a.attempts >= a.passes, c.id + ' missing public attempt count')
    if (a.normalPasses)
      assert(
        a.rate === 1 && a.requestedRate === 1 && a.normalAttempts >= a.normalPasses && a.passes >= a.normalPasses,
        c.id + ' mismatched rate',
      )
  }
  if (a.watched != null) assert(a.watched >= 0.95 * (c.end - c.start) - 1.5)
}
assert.equal(ids.length, unique(ids))
assert.deepEqual(Object.keys(queue),ids)
assert.deepEqual(overlaps(reviewClips.filter(usable)),[])
for(const [category,count] of Object.entries({'Start only':37,'Boundaries':90,'Whole':4,'Source only':37,Gap:22})){
  assert.equal(Object.values(queue).filter(q=>q.category===category).length,count,category)
}
for (const r of rows) {
  const q=discoveryLead(r.id), rec=readingFor(r.id)
  assert.equal(q.order,r.n)
  assert.equal(q.confirmedEnd,null)
  assert.equal(q.marker===null,['Gap','Source only'].includes(q.category))
  assert.equal(q.boundary!==null,['Whole','Boundaries'].includes(q.category))
  if(q.category==='Start only')assert.equal(q.ceiling,q.marker+179)
  else assert.equal(q.ceiling,null)
  if(q.category==='Gap')assert(!q.possibleId && !q.possibleSource)
  if(rec){
    assert.equal(rec.video, q.possibleId)
    assert.ok(rec.first&&rec.last&&rec.reviewer&&rec.checked&&rec.observedSourceDuration>=rec.end)
    assert.deepEqual(faults(reviewClips[r.n-1]),[])
  }
}
assert.deepEqual(
  authored.map((l) => l.id),
  ids,
)
assert.deepEqual(
  clips.map((l) => l.id),
  ids,
)
assert.deepEqual(overlaps(clips.filter(usable)), [])
for (const id of [...Object.keys(explainers), ...Object.keys(records), ...Object.keys(originals)]) assert(ids.includes(id), id)
for (const [i, l] of authored.entries()) {
  const { id } = l,
    r = rows[i],
    c = clips[i],
    v = intros[id],
    a = records[id]
  assert.equal(r.n, i + 1)
  assert(strands[r.mod] && l.will && l.matters && l.success && l.gained && l.steps.length && l.hints.length && l.task, id)
  assert(
    l.explain.length > 1 &&
      l.predict.choices.length >= 2 &&
      l.predict.choices.filter((x) => x.right).length === 1 &&
      l.predict.choices.every((x) => x.why),
    id,
  )
  assert(track(l).length === 3 && material(l).every((t) => t.trim()), id)
  if (l.task.kind === 'code') assert(scenes[id]?.proof.length && scenes[id].output.length, id)
  if (a) verify(c, a)
  if(c.basis==='Reviewed alternative'||alternatives[id]?.video===c.v){
    const selected=alternatives[id]
    const approval=reviewedPair(c,selected,appendixTests)
    assert(approval && selected.screen && selected.transition,id+' needs editorial, local and Pages checks')
    const historical=reviewedPair(c,selected,[a,a.pagesReview])
    assert(historical && appendixTests.some(t=>t.date===a.date&&t.id===id) && appendixTests.some(t=>t.date===a.pagesReview.date&&t.id===id),id+' evidence missing from review ledger')
  }
  if (live(r)) verify(c, live(r), true)
  if (!v) assert(originals[id] && !usable(c))
  else {
    assert.equal(v.exerciseId, id)
    assert.equal(v.moduleId, r.mod)
    assert.deepEqual(faults(c), [], id)
    assert(
      v.sourceUrl === sourceUrl(c.v) && v.creator && v.title && v.runtime >= v.endSeconds && v.watchFor && v.reviewEvidence,
      id,
    )
    assert.equal(v.embeddingVerified, !!a?.ok)
    if (v.followUp) {
      assert(!originals[id] && v.followUp.question.includes('?'), id + ' invalid follow-up')
      assert(Number.isInteger(v.followUp.start) && v.followUp.start >= c.end && v.followUp.start < v.runtime, id + ' chapter outside source')
    }
    for (const alt of v.alternatives) assert(alt.id !== v.youtubeId && idPattern.test(alt.id) && alt.reason.length > 24, id)
    if (!originals[id])
      assert(
        v.status === 'playback-verified' && c.embed && v.contentVerified && v.embeddingVerified && c.end > c.start,
        id,
      )
  }
  if (route.desktop?.includes(id) && route.mobile?.includes(id)) checked.add(id)
  const path = 'public/narration/course/' + id
  if (existsSync(path + '.json') && existsSync(path + '.mp3')) {
    const cue = load(path + '.json')
    if (cue.length === material(l).length + 1 && statSync(path + '.mp3').size > 10000) {
      assert(cue[0] === 0 && cue.every((t, j) => !j || t > cue[j - 1]), id)
      const file = readFileSync(path + '.mp3')
      // CBR at 32 kbit/s. Check the media length as well as the cue count.
      assert(Math.abs(file.length / 4000 - cue.at(-1)) < 0.3, id + ' length')
      const end = material(l).length - (explainers[id]?.steps.length || 0)
      const demo = cue
        .slice(end - 3, end)
        .map((from, index) => Math.max(10, Math.round(10 * (cue[end - 2 + index] - from)) / 10))
      assert(demo.reduce((a, b) => a + b, 0) < 180, id + ' demo duration')
      timeline[id] = {
        demo,
        revision: createHash('sha256')
          .update(JSON.stringify(material(l)))
          .update(file)
          .update(JSON.stringify(cue))
          .digest('hex')
          .slice(0, 16),
      }
      recorded.add(id)
    }
  }
}
if (process.argv.includes('--require-audio') || process.argv.includes('--index-audio')) {
  const formulas = authored.flatMap(l=>l.equation?[l.equation[1]]:[])
  const cues = load('public/narration/course/equations.json')
  assert.equal(cues.length,formulas.length+1)
  assert(cues[0]===0 && cues.every((t,i)=>!i||t>cues[i-1]))
  const mp3=readFileSync('public/narration/course/equations.mp3')
  assert(Math.abs(mp3.length/4000-cues.at(-1))<0.3)
  timeline.equations={revision:createHash('sha256').update(JSON.stringify([formulas,cues])).update(mp3).digest('hex').slice(0,16)}
}
if (process.argv.includes('--require-audio'))
  assert.equal(recorded.size, rows.length, 'Incomplete recording or mismatched cue count')
if (process.argv.includes('--index-audio') && recorded.size === rows.length)
  writeFileSync('src/core/audioIndex.json', JSON.stringify(timeline, null, 1) + '\n')
if (process.argv.includes('--require-audio'))
  assert.deepEqual(
    timeline,
    load('src/core/audioIndex.json'),
    'Changed narration, text or cue points. Regenerate the affected audio and index.',
  )
const normalize = (s) => String(s).replaceAll('|', '&#124;').replaceAll('\n', ' ').replaceAll('<', '&lt;')
const table = (headers, body) =>
  [headers, headers.map(() => '---'), ...body].map((line) => '| ' + line.map(normalize).join(' | ') + ' |').join('\n')
const link = (r) => '[' + r.id + '](' + base + '#/learn/' + r.id + ')'
const source = (c) => (usable(c) ? '[' + c.channel + '](' + sourceUrl(c.v, c.start) + ') · ' + c.v : 'None')
const fields = [
  'Module',
  'Lessons',
  'Assigned YouTube',
  'Unique sources',
  'Distinct verified cuts',
  'MASC first / unresolved',
  'Failed HTTP candidates',
  'Pages passed',
  'Pages passed at 1×',
  'Pages unresolved among assigned',
]
const group = (name, rr) => {
  const yes = rr.filter((r) => !pending(r)),
    cs = yes.map((r) => clips[r.n - 1])
  return [
    name,
    rr.length,
    yes.length,
    unique(cs.map((c) => c.v)),
    unique(cs.map(key)),
    rr.filter(pending).length,
    rr.filter(failed).length,
    yes.filter((r) => live(r)?.ok).length,
    yes.filter((r) => live(r)?.normalPasses).length,
    yes.filter((r) => !live(r)?.ok).length,
  ]
}
const overall = group('All', rows)
console.log(
  fields.map((f, i) => f + ' ' + overall[i]).join(' · '),
  '· recorded',
  recorded.size,
  '· offline exercise checks',
  checked.size,
)
const manifest=rows.map((r,i)=>({
  ...record(i,live(r),secondary[r.id]),
  reviewAttempts:appendixTests.filter(a=>a.id===r.id).map(a=>({
    origin:new URL(a.url).origin,route:a.url,date:a.date,video:a.video,start:a.start,end:a.end,
    fallbackId:r.id,observedId:a.observedId??null,duration:a.duration??null,advancingNearStart:a.nearStart??null,
    watched:a.watched??null,endedAt:a.last??null,playing:a.playing??null,autoplayBlocked:a.autoplayBlocked??null,
    result:a.ok?'pass':'unverified',reason:a.error??null,errorCode:a.errorCode??null
  }))
}))
const reader=readdirSync('src/content').filter(f=>f.endsWith('.md')).sort().flatMap(file=>
  Array.from(readFileSync('src/content/'+file,'utf8').matchAll(/^## (\S+) .*? \| (.*)$/gm),m=>({id:m[1],title:m[2],file})))
assert.equal(reader.length,64)
assert.equal(new Set(reader.map(v=>v.id)).size,64)
for(const [i,r] of manifest.entries()){
  assert.equal(r.exerciseId,rows[i].id)
  assert.equal(reader.some(old=>old.id===r.lessonId),original(r.lessonId))
  assert(r.primary? !r.openReason && r.primary.reviewed && r.http?.outcome==='pass':r.openReason)
  assert(r.prerequisites.every(id=>ids.slice(0,i).includes(id)))
}
const sessions=reader.filter(v=>/^l\d+$/.test(v.id)).sort((a,b)=>Number(a.id.slice(1))-Number(b.id.slice(1)))
assert.deepEqual(sessions.map(v=>v.id),Array.from({length:26},(_,n)=>'l'+(n+1)))
if (!process.argv.includes('--write')) process.exit(0)
writeFileSync('docs/checks/lesson-manifest.json',JSON.stringify(manifest,null,1)+'\n')
const aggregate = table(fields, [
  overall,
  ...strands.map((m) =>
    group(
      m.i + ' · ' + m.title,
      rows.filter((r) => r.mod === m.i),
    ),
  ),
])
const emit = (name, parts) => writeFileSync('docs/' + name + '.md', parts.join('\n\n') + '\n')
function mapping(old){
  const r=rows.find(r=>r.id===old.id)
  return ['['+old.id+' · '+old.title+']('+base+'#/lesson/'+old.id+')',r.mod+' / '+r.n,link(r)+' '+r.title,r.evidence]
}
emit('RECONCILIATION',[
  '# Course reconciliation',
  'The incoming 190-row brief matches the order, IDs, titles and evidence in aece666 exactly. All 126 additions were present. The build reads the original Markdown headers and checks all 64 distinct IDs against the path. No displacement, duplicate or unmatched unit was found. Short exercises have different scopes from the reader. Open the first column for all original tasks, resources and tests. The third column opens the interactive exercise.',
  'The public reader and the interactive course share credit by stable ID. Ordering a module never reassigns a student record. The 16 components based on the separate lesson-explainers branch remain in the path. See [storage and recovery](../SAVE_FORMAT.md).',
  '## MIT 2.S998 · Spring 2012',
  'Preserve the 26 calendar numbers. [Session outcomes and document page ranges](../COURSE_COVERAGE.md) cover the grouped handouts, updates and the absence of a Lab 1 handout. The original collaboration, front estimation and river activities remain linked. The 2026 version introduces a different rescue problem. MASC applies it to recovery of scientific packages in paths, masc-165 and competition alongside the 2012 search objectives.',
  table(['Session and full reader','Module / order','Path','Practical evidence'],sessions.map(mapping)),
  '## All 64 reader IDs',table(['Reader','Module / order','Path','Practical evidence'],reader.map(mapping)),
  '## Teaching sources and scope',
  'These are public notes, lecture indexes or software references. A link grants no access to an enrolled class or complete commercial textbook. MASC supplies its own exercises and explanations. MIT OpenCourseWare adaptations follow [CC BY-NC-SA](https://ocw.mit.edu/pages/privacy-and-terms-of-use/). See [software licences](THIRD_PARTY_LICENSES.md), [reference solver validation](PHYSICS_VALIDATION.md) and [media rights](VIDEO_LIBRARY.md).',
  table(['Material','Use in MASC'],Object.values(references).map(([title,url,role])=>['['+title+']('+url+')',role])),
  'The [machine-readable manifest](checks/lesson-manifest.json) pairs each objective with readings and a primary excerpt or explicit gap. Candidate URLs have no playback credit.',
])
const lead =
  'Generated from the current curriculum with `npm run audit:videos -- --write`. Numbers cover the interactive path. The original reader overlaps this catalogue.'
const evidence =
  'A primary clip needs content review, a matching public source with embedding allowed, a full HTTP playback test with pause and replay, and no conflicting use of the excerpt. Pages results are recorded separately. A failed test counts a current excerpt that failed here. A creator block or a missing demonstration can leave a gap without a playback attempt.'
const all = (name, condition) =>
  '**' +
  name +
  '**  ' +
  (rows
    .filter(condition)
    .map((r) => r.id)
    .join(', ') || 'None')
emit('LESSON_COVERAGE', [
  '# Lesson coverage',
  lead,
  aggregate,
  evidence,
  rows.length +
    ' lessons have written instruction, a three-step animated alternative or timed dive, sentence reading, a prediction with explained options, a practical task, hints, assessment and a stated capability. ' +
    recorded.size +
    ' have a matching recorded track. ' +
    checked.size +
    ' passed the desktop and mobile offline route and quiz checks' +
    (route.base === base ? ' on GitHub Pages' : ' locally') +
    '. The practical task earns progress. A row with an open video gap is still usable.',
  'The ' +
    rows.filter((r) => original(r.id)).length +
    ' original reading IDs include all 26 MIT sessions. [Original session and source mapping](../COURSE_COVERAGE.md) · [Assignments and first actions](INTERACTIVE_ASSIGNMENTS.md) · [Playback evidence](VIDEO_VERIFICATION.md).',
  ...strands.flatMap((m) => {
    const rr = rows.filter((r) => r.mod === m.i)
    return [
      '## ' + m.i + ' · ' + m.title,
      'Open video gaps · ' +
        (rr
          .filter(pending)
          .map((r) => r.id)
          .join(', ') || 'None') +
        '. Failed tests · ' +
        (rr
          .filter(failed)
          .map((r) => r.id)
          .join(', ') || 'None') +
        '.',
      table(
        [
          'Lesson',
          'Learning objective',
          'Primary introduction',
          'Text (words)',
          'Animated alternative',
          'Listen',
          'Check / task',
          'Test evidence target',
          'Capability',
          'State',
        ],
        rr.map((r) => {
          const i = r.n - 1,
            l = authored[i],
            c = clips[i]
          return [
            link(r) + ' ' + r.title,
            l.will,
            pending(r) ? 'MASC' : source(c) + ' ' + range(c) + ' · ' + (c.end - c.start) + 's',
            l.explain.join(' ').split(/\s+/).length,
            cmd(r),
            recorded.has(l.id) ? 'Recorded + device' : 'Device',
            l.predict.choices.length + ' choices · ' + l.task.kind,
            l.success,
            l.gained,
            (checked.has(l.id) ? 'Offline checked' : 'Offline pending') +
              ' · ' +
              (pending(r) ? originals[r.id].reason : live(r)?.ok ? 'Pages verified' : 'HTTP verified'),
          ]
        }),
      ),
    ]
  }),
])
const play = (a) =>
  a?.ok
    ? 'Pass · ' + [a.first, a.advanced, a.held, a.last, a.replayed].map((x) => Number(x.toFixed(2))).join(' / ')
    : a?.error || 'Untested'
const gapReasons = [...new Set(rows.filter(pending).map((r) => originals[r.id].reason))]
const details = table(
  ['Why the MASC demo opens first', 'Lessons', 'Lesson IDs'],
  gapReasons.map((reason) => {
    const cohort = rows.filter((r) => originals[r.id]?.reason === reason)
    return [reason, cohort.length, cohort.map((r) => r.id).join(', ')]
  }),
)
const lengths = online.map((r) => clips[r.n - 1].end - clips[r.n - 1].start)
emit('VIDEO_VERIFICATION', [
  '# Video verification',
  '[One record per lesson](checks/lesson-manifest.json) · [Additional caption and playback trials](checks/nautilus-review.json) · [Original lesson mapping](RECONCILIATION.md)',
  lead,
  evidence,
  aggregate,
  '## Unresolved video coverage',
  'Each lesson below has a single primary reason. Some unreviewed clips also failed playback. Do not add the HTTP failure count to these groups. A working MASC demonstration earns no YouTube credit.',
  details,
  online.length
    ? 'Assigned excerpts run from ' +
      Math.min(...lengths) +
      ' to ' +
      Math.max(...lengths) +
      ' seconds at normal speed. ' +
      lengths.filter((s) => s >= 60 && s <= 150).length +
      ' meet the preferred 60–150 second range.'
    : 'No verified YouTube excerpts yet.',
  '## Reading the evidence',
  'A Pages pass requires an entire source interval, including tests using the supported 2× control. The separate 1× count requires an explicit normal-speed run and the native media rate measured after resuming. Older logs without this measurement cannot count as 1×. Mixed results include failures before a successful retry.',
  'Numbers after a pass are source seconds at first movement, later playback, the pause hold, the endpoint and replay. The offline column requires a fresh installation, offline reload and wrong then correct quiz choices in both viewports. A sampled seek or a simulated player cannot earn a pass.',
  '[HTTP observations](../src/core/verification.json) · [Published observations](checks/production.json) · [Route evidence](checks/routes.json). Run `FULL=1 ROUTE=learn BASE=https://benhaddley.github.io/MASC/ node scripts/check-video.mjs --assigned`. The test uses a fresh context and records results in test-results/results.jsonl.',
  all('HTTP verified introductions', (r) => !pending(r)),
  all('Assigned lessons sharing a source for review', (r) =>
    !pending(r) && online.some((other) => r.id !== other.id && clips[r.n - 1].v === clips[other.n - 1].v)),
  all('Pages verified introductions', (r) => !pending(r) && live(r)?.ok),
  all('Assigned with no complete Pages pass', (r) => !pending(r) && !live(r)?.ok),
  all('Assigned without a measured normal-speed Pages pass', (r) => !pending(r) && !live(r)?.normalPasses),
  all('Mixed results on Pages', (r) => live(r)?.ok && live(r).attempts > live(r).passes),
  all('Unresolved YouTube introductions', pending),
  all('Failed HTTP candidate checks', failed),
  table(
    [
      'Lesson',
      'Source or research candidate',
      'Start',
      'End',
      'Seconds',
      'Content review',
      'HTTP playback',
      'Pages playback',
      'Measured 1× on Pages',
      'Last pass or attempt (UTC)',
      'Open issue',
      'Fallback',
      'Assigned',
    ],
    rows.map((r, i) => {
      const v = intros[r.id],
        c = clips[i]
      return [
        link(r),
        source(c),
        v ? stamp(c.start) : '—',
        v ? stamp(c.end) : '—',
        v ? c.end - c.start : '—',
        v?.contentVerified ? c.review==='visual'?'Visual review':'Caption review' : 'Pending',
        play(records[r.id]),
        play(live(r)) + (live(r) ? ' (' + live(r).passes + '/' + live(r).attempts + ' passed)' : ''),
        live(r)?.normalAttempts ? live(r).normalPasses + '/' + live(r).normalAttempts + ' passed' : 'Unverified',
        live(r)?.date ?? records[r.id]?.date ?? 'Untested',
        originals[r.id]?.reason ?? (live(r)?.ok?'—':'Pages unverified'),
        checked.has(r.id) ? 'Pass' : 'Pending',
        pending(r) ? 'MASC' : 'YouTube',
      ]
    }),
  ),
])
emit('VIDEO_LIBRARY', [
  '# Video library',
  lead,
  aggregate,
  evidence,
  'The [typed manifest](../src/core/videos.ts) joins sources to stable course IDs. The queue below includes rejected and contextual material. Only rows labelled YouTube open the player by default. All times use the original source clock. No two registered cuts overlap. The local clips use no third-party video assets.',
  '## Optional chapters',
  'These links open the original source in Further learning. The questions use reviewed captions. The optional chapters carry no credit and do not count as playback checks.',
  table(
    ['Lesson', 'Original source', 'Question'],
    rows.filter((r) => intros[r.id]?.followUp).map((r) => {
      const { creator, youtubeId, followUp: part } = intros[r.id]
      return [link(r), '[' + creator + ' · ' + stamp(part.start) + '](' + sourceUrl(youtubeId, part.start) + ')', part.question]
    }),
  ),
  '## Earlier MASC explainers',
  Object.entries(explainers)
    .map(([id, e]) => '- ' + id + ' · ' + e.title)
    .join('\n'),
  'The original ' +
    Object.keys(explainers).length +
    ' explainers are revision activities. They contribute zero to the count of YouTube videos. See [research decisions](EDUCATIONAL_DESIGN.md) for the source shortlist and chapter review.',
  '## Primary assignments and working queue',
  table(
    ['Lesson', 'Creator / source', 'Title', 'Interval', 'Opening', 'Review note', 'Additional search or comparison'],
    rows.map((r, i) => {
      const id = r.id,
        c = clips[i],
        extra = secondary[id]
      return [
        link(r),
        source(c),
        c.title,
        usable(c) ? range(c) : '—',
        pending(r) ? 'MASC · ' + originals[id].reason : 'YouTube',
        c.note.startsWith('Opens') ? 'Opening caption located. Full explanation still needs review.' : c.note,
        extra
          ? (extra.id ? '[' + extra.channel + ' · ' + extra.title + '](' + sourceUrl(extra.id) + ') · ' : '') + extra.outcome
          : (intros[id]?.alternatives || []).map((a) => a.reason).join(' ') || 'See primary review',
      ]
    }),
  ),
])
const kind = (t) =>
  ({
    rig: 'Experiment',
    pilot: 'Pilot',
    parts: 'Identify components',
    shell: 'Practice terminal',
    link: 'Link simulator',
    defence: 'Defence',
    code: t.kind === 'code' && python(t) ? 'Python' : 'C++',
  })[t.kind]
emit('INTERACTIVE_ASSIGNMENTS', [
  '# Interactive assignments',
  lead,
  'Run previews an experiment. Submit evaluates the current attempt and explains failed checks. The last successful files remain available after editing. A passing assessment records the capability and recommends the next lesson. Browser models and shell exercises are educational emulations.',
  table(
    ['Mode', 'Count'],
    [...new Set(authored.map((l) => kind(l.task)))].map((k) => [k, authored.filter((l) => kind(l.task) === k).length]),
  ),
  table(
    [
      'Module',
      'Lesson',
      'First action',
      'Why Nautilus needs it',
      'Prediction',
      'Workspace',
      'Acceptance criteria',
      'Review after an error',
    ],
    authored.map((l, i) => [
      rows[i].mod,
      link(rows[i]),
      l.steps[0],
      l.matters,
      l.predict.ask,
      kind(l.task),
      l.success,
      l.hints[0],
    ]),
  ),
])
