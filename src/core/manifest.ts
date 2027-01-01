// The production player consumes only the allow-listed subset. The audit
// includes candidates, rejected links, evidence and explicit unknowns as well.
import { rows, clips } from './catalogue.ts'
import { authored } from './lessons.ts'
import { intros, originals, type Observation } from './videos.ts'
import { sourceUrl, stamp, usable } from './segment.ts'
import { reading } from './sources.ts'
import { forLesson, studies, supplements } from './fieldStudies.ts'
import { lead, readingFor } from './research.ts'
import { assignments, toRecord } from './assignments.ts'
import alternatives from '../../research/alternate-cuts.json' with { type: 'json' }

type Test = Observation & { attempts?: number; passes?: number; normalPasses?: number }
function test(a?: Test) {
  return a
    ? { origin: new URL(a.url).origin, outcome: a.ok ? 'pass' : 'failed', error: a.error ?? null, date: a.date, evidence: a }
    : null
}
export function record(index: number, production?: Test, other?: unknown) {
  const c = clips[index],
    r = rows[index],
    l = authored[index]
  const v = intros[r.id],
    reason = originals[r.id]?.reason
  const alternate = alternatives[r.id as keyof typeof alternatives]
  const selected = alternate?.video === c.v ? alternate : readingFor(r.id)
  const source =
    usable(c) && c.v
      ? {
          videoId: c.v,
          segmentId: c.v + '@' + c.start + '-' + c.end,
          creator: c.channel || null,
          title: c.title,
          watchUrl: sourceUrl(c.v, c.start),
          url: sourceUrl(c.v),
          sourceSeconds: c.runtime ?? null,
          startSeconds: c.start,
          endSeconds: c.end,
          durationSeconds: c.end - c.start,
          start: stamp(c.start),
          end: stamp(c.end),
          duration: stamp(c.end - c.start),
          embedAllowed: c.embed,
          captions: v?.captionsAvailable ?? null,
          language: c.language || null,
          review: c.review,
          reviewed: v?.contentVerified ?? false,
          notes: c.note,
          checked: c.checked || null,
        }
      : null
  return {
    lessonId: r.id,
    moduleId: r.mod,
    order: r.n,
    title: r.title,
    exerciseId: l.id,
    objective: r.evidence,
    task: l.success,
    prerequisites: l.needs,
    watchFor: l.watch,
    transition: l.after,
    appendixC: toRecord(assignments[r.n-1]),
    discovery: lead(r.id),
    transcriptSelection: readingFor(r.id) ?? null,
    alternateSelection: alternate ?? null,
    editorial: {
      reviewer: selected?.reviewer ?? null,
      firstTeachingPoint: selected?.first ?? null,
      lastTeachingPoint: selected?.last ?? null,
      source: selected?.video ?? null,
      start: selected?.start ?? null,
      end: selected?.end ?? null,
      fallbackId: r.id,
    },
    primary: reason ? null : source,
    candidate: reason ? source : null,
    openReason: reason ?? null,
    fallbackId: l.id,
    alternateSources: v?.alternatives ?? [],
    otherResearch: other ?? null,
    http: test(v?.observation),
    pages: test(production),
    lastVerified: production?.ok ? production.date : (v?.lastVerified ?? null),
    sources: reading(r).map(([document, url, adaptation]) => ({ document, url, adaptation })),
    investigations: forLesson(r.id).map((key) => {
      const { ids, ...reading } = studies[key]
      return { key, ...reading, extra: supplements[key] ?? null }
    }),
  }
}
export type LessonRecord = ReturnType<typeof record>
