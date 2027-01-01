// Merge real observations by exact source and interval. No preview, opening,
// route fixture, other video or superseded version can approve a student clip.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { strands } from '../src/core/catalogue.ts'
import {
  reviewOrder,
  validateList,
  assignments,
  priority,
  toRecord,
  previewErrors,
  editorial,
  completeReview,
} from '../src/core/assignments.ts'
import { passed, sourceUrl } from '../src/core/segment.ts'
const read = (f) => JSON.parse(readFileSync(f, 'utf8'))
const save = (f, o) => writeFileSync(f, JSON.stringify(o, null, 1) + '\n')
const file = 'docs/checks/assignment-trials.json'
const trials = existsSync(file) ? read(file) : []
const register = read('docs/checks/lesson-manifest.json')
const historical = [...read('docs/checks/appendix-plays.json'), ...read('docs/checks/river-openings.json')]
const pages = 'https://benhaddley.github.io'
const app = pages + '/MASC/#/'
assert.deepEqual(validateList(assignments), [])
const firstTimers = assignments.filter((c) => c.watch)
assert.equal(firstTimers.length, 22)
assert(firstTimers.every((c) => assignments.filter((a) => a.v === c.v).length === 1))
const backup = read('research/english-previews.json')
const otherTests = read('docs/checks/timed-alternatives.json')
for (const d of otherTests) {
  const rec = backup[d.id]
  assert(rec && rec.video === d.video && d.start === rec.start && d.end === rec.end)
  assert.equal(d.url, app + 'review/' + d.id)
}
for (const [id, rec] of Object.entries(backup)) {
  const c = assignments.find((c) => c.id === id)
  assert(c)
  assert.deepEqual(
    previewErrors({ ...c, v: rec.video, start: rec.start, end: rec.end, runtime: rec.observedSourceDuration }),
    [],
  )
  assert(rec.opening && rec.ending && rec.limit && rec.question)
}
const same = (a, c) => a.id === c.id && a.video === c.v && a.start === c.start && a.end === c.end
const key = (c) => [c.id, c.v, c.start, c.end].join('@')
for (const filename of process.argv.slice(2)) {
  for (const line of readFileSync(filename, 'utf8').split('\n').filter(Boolean)) {
    const a = JSON.parse(line)
    const c = assignments.find((c) => same(a, c))
    assert(c, 'Not an assigned cut ' + a.id)
    const old = trials.find((b) => same(b, c) && b.url === a.url && b.date === a.date)
    if (old) assert.deepEqual(a, old)
    else trials.push(a)
  }
}
const local = (u) => /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(u)
// Historical attempts stay in the log when an assignment changes. Always
// check the original viewing surface before matching observations to a cut.
for (const a of trials) {
  const u = new URL(a.url)
  assert(u.origin === pages || local(u.origin))
  assert.equal(a.url, u.origin + '/MASC/#/review/' + a.id)
  if (a.origin) assert.equal(a.origin, u.origin)
  assert(Number.isFinite(Date.parse(a.date)))
  for (const p of [a.initialPlay, a.replayPlay, a.interruptedPlay].filter(Boolean)) {
    assert.equal(p.origin, u.origin)
    assert.equal(p.origin + p.route, a.url)
    assert(Number.isFinite(Date.parse(p.at)))
  }
}
trials.sort((a, b) => a.date.localeCompare(b.date))
// Only a separate, attributed reading of the material can establish editorial fit.
// The optional register uses the exact keys of the export’s log object.
// Playback always comes from the separate measured attempts below.
const reviews = existsSync('research/assignment-reviews.json') ? read('research/assignment-reviews.json') : {}
const reason = (a) =>
  a.signInReported || a.outcome === 'sign-in'
    ? 'sign-in'
    : a.autoplayBlocked
      ? 'blocked start'
      : a.errorCode
        ? 'player ' + a.errorCode
        : a.error?.startsWith('Playback stalled')
          ? 'stalled'
          : a.error || a.outcome || 'incomplete'
const blocked = (a) =>
  a.autoplayBlocked || a.signInReported || a.outcome === 'sign-in' || [100, 101, 150, 153].includes(a.errorCode)
const isPages = (p) => new URL(p.url).origin === pages
const data = assignments.map((c, i) => {
  const entry = register[i]
  const rec = toRecord(c)
  assert.deepEqual(entry.appendixC, rec)
  assert(rec.question && rec.check)
  const attempts = trials.filter((a) => same(a, c))
  const superseded = trials.filter(
    (a) => a.id === c.id && a.video === c.v && a.start === c.start && a.end === c.assigned[1] && a.end !== c.end,
  )
  if (rec.runtimeCorrection)
    assert(superseded.some((a) => a.observedId === c.v && a.duration === c.runtime && a.duration < a.end))
  const publicAttempts = attempts.filter(isPages)
  const fullAttempts = publicAttempts.filter((a) => !a.sampled)
  const briefChecks = publicAttempts.filter((a) => a.sampled)
  const latest = publicAttempts.at(-1)
  const plays = fullAttempts.flatMap((t) => [t.initialPlay, t.replayPlay]).filter((p) => p && p.origin === pages)
  const localPlays = attempts
    .filter((t) => !isPages(t) && !t.sampled)
    .flatMap((t) => [t.initialPlay, t.replayPlay])
    .filter((p) => p && local(p.origin))
  const valid = (p) => passed(c, p) && !p.rateChanged
  const review = reviews[key(c)]
  const localPaired = localPlays.some((p) => completeReview(c, { ...review, plays: localPlays }, p.origin))
  const pagesPaired = completeReview(c, { ...review, plays }, pages)
  const verified = pagesPaired && localPaired
  const initial = plays.findLast((p) => valid(p) && !p.replayOf)
  const linked = (list) =>
    list.some(
      (p, i) =>
        valid(p) &&
        p.replayOf &&
        list
          .slice(0, i)
          .some((q) => p.origin === q.origin && q.at === p.replayOf && q.at !== p.at && !q.replayOf && valid(q)),
    )
  const replay = linked(plays)
  const localReplay = linked(localPlays)
  const signIn = publicAttempts.some((a) => a.signInReported || a.outcome === 'sign-in')
  const opening = publicAttempts.some(
    (a) =>
      a.observedId === c.v &&
      a.playing &&
      a.first != null &&
      a.duration >= c.end &&
      a.nearStart >= 3 &&
      Math.abs(a.first - c.start) <= 2,
  )
  const state = initial ? (replay ? 'play and replay' : 'one play') : latest ? reason(latest) : 'untested'
  const alt = backup[c.id]
  const live = entry.primary
  const active = live?.videoId === c.v && live.startSeconds === c.start && live.endSeconds === c.end
  const overlapsStudentClip = register.flatMap(({ primary, lessonId }) => {
    if (primary?.videoId !== c.v) return []
    const start = Math.max(c.start, primary.startSeconds)
    const end = Math.min(c.end, primary.endSeconds)
    return end > start ? [{ lessonId, start, end, seconds: end - start }] : []
  })
  const repeatedInAnotherLesson = overlapsStudentClip.some((x) => x.lessonId !== c.id)
  assert(!active || !repeatedInAnotherLesson, 'Repeated student footage at ' + c.id)
  const alternative = live && !active ? live : entry.candidate?.videoId !== c.v ? entry.candidate : null
  const old = historical.filter((a) => same(a, c))
  return {
    ...rec,
    overlapsStudentClip,
    repeatedInAnotherLesson,
    suppliedStopTrials: superseded.map((a) => ({
      date: a.date,
      origin: new URL(a.url).origin,
      result: reason(a),
      duration: a.duration,
    })),
    localOpening: attempts.some(
      (a) =>
        !isPages(a) &&
        a.playing &&
        a.nearStart >= 3 &&
        a.observedId === c.v &&
        a.duration >= c.end &&
        a.first != null &&
        Math.abs(a.first - c.start) <= 2,
    ),
    localReplayed: localReplay,
    bothPlayback: replay && localReplay,
    watchPrompt: rec.question,
    proposal: alt
      ? {
          ...alt,
          watchUrl: sourceUrl(alt.video, alt.start),
          trials: otherTests
            .filter((a) => a.id === c.id)
            .map((a) => ({
              origin: new URL(a.url).origin,
              date: a.date,
              result: reason(a),
              errorCode: a.errorCode ?? null,
            })),
        }
      : null,
    suppliedTitle: c.suppliedTitle,
    intendedFullAttempts: fullAttempts.length,
    openingChecks: briefChecks.length,
    attemptedLocal: attempts.filter((a) => !isPages(a)).length,
    segmentId: c.v + '@' + c.start + '-' + c.end,
    module: entry.moduleId,
    lesson: entry.title,
    task: entry.task,
    priority: reviewOrder.indexOf(c) + 1,
    fallbackId: entry.fallbackId,
    reviewUrl: app + 'review/' + c.id,
    reviewed: editorial(review) || !!(review?.verdict === 'wrong' && review.reviewer?.trim() && review.notes?.trim()),
    editorialPass: editorial(review),
    review: review ?? null,
    embedListed: c.embed ?? null,
    testedOrigin: latest ? new URL(latest.url).origin : null,
    latestCheck: latest?.date ?? null,
    priorChecks: old.map((a) => ({ date: a.date, origin: new URL(a.url).origin, reason: reason(a) })),
    attempts: attempts.map((a) => a.date),
    observations: attempts.map((a) => ({
      date: a.date,
      origin: new URL(a.url).origin,
      kind: a.sampled ? 'opening' : a.replayRate ? 'full trial and replay controls' : 'full trial',
      start: a.first ?? a.interruptedPlay?.first ?? null,
      advanced: a.advanced ?? null,
      observedId: a.observedId ?? null,
      observedDuration: a.duration ?? null,
      last: a.initialPlay?.last ?? a.interruptedPlay?.last ?? a.last ?? (a.first != null ? (a.state?.t ?? null) : null),
      secondsNearStart: a.nearStart ?? null,
      stop: a.stop ?? a.interruptedPlay?.stop ?? (a.errorCode ? 'error' : reason(a)),
      error: a.error ?? null,
      errorCode: a.errorCode ?? null,
      replayStarted: a.replay ?? null,
      replayLast: a.replayPlay?.last ?? null,
    })),
    publicAttempts: publicAttempts.length,
    opening,
    playedThrough: !!initial,
    replayed: replay,
    signIn,
    blocked: publicAttempts.some(blocked),
    outcome: state,
    error: latest?.error ?? null,
    errorCode: latest?.errorCode ?? null,
    lastCompletePlay: initial?.at ?? null,
    verified,
    localReviewPassed: localPaired,
    pagesReviewPassed: pagesPaired,
    released: active,
    replacedInThisRelease: active,
    productionVideo: live?.videoId ?? null,
    productionStart: live?.startSeconds ?? null,
    productionEnd: live?.endSeconds ?? null,
    productionPass: entry.pages?.outcome === 'pass' && entry.pages?.evidence?.rate === 1,
    otherSource: alternative
      ? { videoId: alternative.videoId, title: alternative.title, watchUrl: alternative.watchUrl, active: !!live }
      : null,
    fallbackReason: entry.openReason,
  }
})
const count = (a, name) => a.filter((x) => x[name]).length
const total = (name) => count(data, name)
const nAttempt = total('publicAttempts')
const introOnly = data.filter((x) => !x.productionVideo)
const quant = (list, k) => list.filter((x) => x.basis === k).length
const order = [...data].sort((a, b) => a.priority - b.priority)
const missing = order.find((d) => !d.publicAttempts)
const needFull = order.find((d) => !d.intendedFullAttempts)
const releases = new Set(data.filter((d) => d.productionVideo).map((d) => d.productionVideo))
const unresolved = order.find((d) => !d.verified)
const ident = (d) => (d ? d.order + ' · [' + d.lessonId + '](' + d.reviewUrl + ')' : 'none')
const table = (head, lines) =>
  [head, head.map(() => '---'), ...lines]
    .map((l) => '| ' + l.map((s) => String(s).replaceAll('|', '&#124;').replaceAll('\n', ' ')).join(' | ') + ' |')
    .join('\n')
const summary = (label, a) => [
  label,
  a.length,
  a.filter((d) => !d.lessonId.startsWith('masc-')).length,
  ...[
    'publicAttempts',
    'opening',
    'playedThrough',
    'replayed',
    'reviewed',
    'editorialPass',
    'verified',
    'blocked',
    'released',
    'productionVideo',
    'productionPass',
  ].map((k) => count(a, k)),
  a.filter((x) => !x.productionVideo).length,
]
assert.equal(summary('all', data)[2], 64)
const doc = [
  '# Appendix C · 190 timed selections',
  '[Review in order](' +
    app +
    'review) · [Machine-readable cuts and outcomes](../research/MASC-190-Clips.json) · [Unedited attempt records](checks/assignment-trials.json) · [Student lesson manifest](checks/lesson-manifest.json) · [Practical tasks](INTERACTIVE_ASSIGNMENTS.md)',
  '[Review the 28 Draft repairs, language checks and four alternative trials](CLIP_REPAIRS.md) · [Current release and screenshots](TIMED_RELEASE.md)',
  'The timed list supersedes the [partial discovery list](CLIP_QUEUE.md). Each selection can be tried on the review page. The learner still gets the released short introduction or an original MASC explanation, followed by a prediction and a practical task. A reviewer can listen, read and open that task without starting YouTube.',
  '## Results',
  data.length +
    ' assignments from ' +
    new Set(data.map((d) => d.videoId)).size +
    ' sources, ' +
    new Set(data.map((d) => d.segmentId)).size +
    ' different intervals and no overlaps. The 22 new source selections each have a unique video ID. ' +
    priority.map((k) => quant(data, k) + ' ' + k).join(' · ') +
    '. All times are absolute. Longest cut ' +
    Math.max(...data.map((d) => d.seconds)) +
    ' seconds.',
  nAttempt +
    ' different selections tried in this Pages campaign. ' +
    total('opening') +
    ' advanced at the intended start, ' +
    total('playedThrough') +
    ' played through at normal speed and ' +
    total('replayed') +
    ' completed a linked replay. ' +
    total('blocked') +
    ' blocked including ' +
    total('signIn') +
    ' sign-in prompts. ' +
    data.filter((d) => d.publicAttempts && !d.playedThrough && !d.blocked).length +
    ' other incomplete trials. ' +
    (190 - nAttempt) +
    ' await a public attempt. ' +
    total('reviewed') +
    ' editorial decisions on suitability for the primary introduction, ' +
    total('editorialPass') +
    ' editorial passes, ' +
    total('verified') +
    ' verified on both origins and ' +
    total('released') +
    ' timed selections promoted.',
  'Start the next review with ' +
    ident(unresolved) +
    (missing ? '. The first selection without a new public attempt is ' + ident(missing) : '') +
    '. The table below counts different lessons, including retries just once. A browser error 5 is distinct from a publisher restriction (101 or 150), an identity or referrer error (153), a blocked start or a sign-in prompt. A stopped or sampled trial cannot be a pass.',
  '## Playback checks',
  'The ten measured corrections below retain the originally supplied positions in the register. The initial public run tried all 190 supplied cuts. Nine of the ten returned a duration error on Pages. One browser closed during the check for policy. The local player then reported a shorter fractional duration for each of the ten. The review player uses the greatest whole second that fits. All new totals use the corrected intervals and exclude the superseded attempts.',
  table(
    ['Lesson', 'Supplied end', 'Measured duration (s)', 'New end', 'Local start', 'Pages start'],
    data
      .filter((d) => d.runtimeCorrection)
      .map((d) => [
        ident(d),
        d.suppliedEnd,
        d.sourceDuration.toFixed(3),
        d.end,
        d.localOpening ? 'Advanced' : 'Pending',
        d.opening ? 'Advanced' : d.outcome,
      ]),
  ),
  total('bothPlayback') +
    ' selections completed a normal-speed play and linked replay on both origins. The [individual editorial decisions](../research/assignment-reviews.json) and [visual observations](CLIP_REPAIRS.md#what-was-visible-at-the-opening) describe what these films can teach. Playback alone carries no primary lesson approval.',
  data.reduce((sum, d) => sum + d.intendedFullAttempts, 0) +
    ' full trials were requested for ' +
    total('intendedFullAttempts') +
    ' selections in the official player on Pages. Some ran in the manual preview form while the new review app was building. They used the same source ID and absolute endpoints as the new queue. A trial can end before PLAYING. The first opening checks allowed nine seconds to observe the assigned media clock. The repaired stops had twelve seconds on Pages. Using a visible YouTube Skip button when offered allowed five extra seconds. Introductory adverts can occupy this entire interval. When that happens the opening is inconclusive. A clip may have both an opening check and a full attempt. The outcome and error columns use the latest observation unless a complete play is on file. A full review still needs both endpoints.',
  table(
    [
      'Basis',
      'Assigned',
      'Full trial requested',
      'Opening check',
      'Advanced',
      'Error 5',
      'Stall',
      'Inconclusive opening',
      'Blocked',
      'Through',
      'Replayed',
      'Reviewed',
      'Editorial pass',
      'Replaced',
    ],
    [...priority, 'All'].map((k) => {
      const a = data.filter((d) => k === 'All' || d.basis === k)
      return [
        k,
        a.length,
        count(a, 'intendedFullAttempts'),
        count(a, 'openingChecks'),
        count(a, 'opening'),
        a.filter((d) => d.errorCode === 5).length,
        a.filter((d) => d.outcome === 'stalled').length,
        a.filter((d) => d.outcome === 'inconclusive opening').length,
        count(a, 'blocked'),
        count(a, 'playedThrough'),
        count(a, 'replayed'),
        count(a, 'reviewed'),
        count(a, 'editorialPass'),
        count(a, 'replacedInThisRelease'),
      ]
    }),
  ),
  'Next full trial in review order · ' +
    ident(needFull) +
    '. The retained course has ' +
    releases.size +
    ' separate public sources. Its existing outcomes cannot certify the newly assigned intervals. The [player and engineering release notes](TIMED_RELEASE.md) describe the controls, review findings and verification steps.',
  'A confirmed opening needs at least three seconds of motion near the specified start with the correct ID and a plausible duration. The machine-readable register separately counts ' +
    total('attemptedLocal') +
    ' local trial rows. The [four English alternative trials](checks/timed-alternatives.json) are excluded from Appendix C counts.',
  '## Results by module',
  'Columns from Tried to Live cut cover the new assignments. The last three columns describe the independent learner catalogue. Student 1× counts cumulative normal-speed student-page results, including earlier releases. The [student report](VIDEO_VERIFICATION.md) links the learner-side evidence. The original count is by stable ID.',
  table(
    [
      'Module',
      'Rows',
      'Original',
      'Tried',
      'Advanced',
      'Through',
      'Replay',
      'Reviewed',
      'Editorial pass',
      'Verified',
      'Blocked',
      'Live cut',
      'Student YouTube',
      'Student 1×',
      'Local only',
    ],
    [
      ...strands.map((s) =>
        summary(
          s.i + ' · ' + s.title,
          data.filter((d) => d.module === s.i),
        ),
      ),
      summary('Total', data),
    ],
  ),
  '## Local introductions',
  introOnly.map((d) => '[' + d.lessonId + '](' + app + 'learn/' + d.lessonId + ')').join(', '),
  '## Editorial evidence and repairs',
  'The proposed intervals have no overlaps with each other. ' +
    data.filter((d) => d.overlapsStudentClip.some((o) => o.lessonId === d.lessonId)).length +
    ' overlap part of the existing introduction for the same lesson. Keep those as alternatives. ' +
    total('repeatedInAnotherLesson') +
    ' overlap a different lesson already in the student path. Do not introduce that footage twice. Use a separate example or offer a recap.',
  table(
    ['Proposed lesson', 'Current lesson', 'Shared part of source (seconds)', 'Duration (s)'],
    data.flatMap((d) =>
      d.overlapsStudentClip
        .filter((o) => o.lessonId !== d.lessonId)
        .map((o) => [
          ident(d),
          '[' + o.lessonId + '](' + app + 'learn/' + o.lessonId + ')',
          o.start + '–' + o.end,
          o.seconds,
        ]),
    ),
  ),
  'Every selection has a question and an individual check. ' +
    ['cue samples', 'illustrated transcript', 'visual samples', 'opening frame', 'music cues only', 'task only']
      .map((s) => data.filter((d) => d.timingReview === s).length + ' ' + s)
      .join(' · ') +
    '. Caption samples around the cuts and inside the interval can expose an unfinished thought. They cannot certify the pictures, spoken language or final frame. Task-only questions stay provisional. The illustrated reference for lesson 150 is the [CSIRO CTD explanation](https://www.csiro.au/en/about/facilities-collections/mnf/research-vessel-equipment-data/deployable-equipment/ctd).',
  'The pasted table contained source titles without usable link targets. It matched the project source register by stable ID and title for 185 rows. The five restored IDs for 55, 132, 142, 151 and 179 were located by title and checked against public channel and runtime information. [Source metadata](../research/assignment-sources.json) is separate from test outcomes. The reported source title differs slightly for lesson 37. English captions and speech remain a review item on 11, 51, 53, 55, 70, 89, 144, 146, 147, 154, 169, 170, 172 and 183. The 178 and 188 title sequences repeat. Check the rest for repeated footage. For 86 require a running MOOS database and connected clients before accepting an open-source community interview.',
  'The review queue uses the for-loop start at 01:42:15 in lesson 28. Lesson 67 stops at 00:02:00 inside a 00:02:40 source. The proposed 00:03:15 marker is invalid. The original learner clips are separate possible alternatives and stay in place while these and the other cuts are evaluated. A different cut, shared source update or changed ID requires fresh review. No third-party media is included in the repository.',
  ...priority.flatMap((basis) => [
    '## ' + basis,
    table(
      [
        'No. · review',
        'Source · start and exclusive end',
        'Seconds',
        'Question and check',
        'Pages trial · UTC',
        'Student introduction',
      ],
      order
        .filter((d) => d.basis === basis)
        .map((d) => [
          ident(d) + ' · ' + d.lesson,
          '[' + d.creator + ' · ' + d.title + '](' + d.watchUrl + ') ' + d.start + '–' + d.end,
          d.seconds,
          d.question + ' ' + d.check + ' (' + d.timingReview + ')',
          (d.openingChecks && !d.intendedFullAttempts ? 'Sample · ' : '') +
            d.outcome +
            (d.latestCheck ? ' · ' + d.latestCheck.slice(0, 19).replace('T', ' ') : ''),
          d.productionVideo
            ? '[' +
              d.productionVideo +
              '](' +
              app +
              'learn/' +
              d.lessonId +
              ') ' +
              d.productionStart +
              '–' +
              d.productionEnd
            : '[Local](' + app + 'learn/' + d.lessonId + ') · ' + d.fallbackReason,
        ]),
    ),
  ]),
  '## Reproduce the audit',
  'Use the ordinary Play and Replay segment controls. Record both teaching points, the reviewer and the watch question. Each exported log is scoped to the exact ID, cut and origin. A linked replay must run all the way through again with no seeks or rate changes. Publication additionally requires evidence from both a local HTTP server and the Pages host. Signed-in sessions, intercepted media, local demonstrations, openings and test fixtures are excluded.',
  'Run `node --experimental-strip-types scripts/verify-assigned.mjs --list` to see the next untested full intervals. Omit `--list` to check the next batch with one player at a time. Supply stable IDs explicitly for a repair. A recorded sign-in request stops the queue.',
  'Run `node --experimental-strip-types scripts/assigned-report.mjs` to rebuild this register. Pass real JSONL observation files as additional arguments to merge them. Each row retains all attempts by their UTC start times. Earlier [full trials](checks/appendix-plays.json) and [opening samples](checks/river-openings.json) remain separate. Only exact ID, source and interval matches appear as prior checks in the machine-readable file.',
].join('\n\n')
save(file, trials)
save('research/MASC-190-Clips.json', data)
writeFileSync('docs/ASSIGNMENT_AUDIT.md', doc + '\n')
console.log(summary('all', data), missing?.lessonId)
