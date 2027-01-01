import discovery from '../../research/appendix-c.json' with { type: 'json' }
import transcript from '../../research/transcript-cuts.json' with { type: 'json' }
import { clips } from './catalogue.ts'
import type { Clip } from './segment.ts'

export const lead = (id: string) => discovery[id as keyof typeof discovery]
export const readingFor = (id: string) =>
  transcript[id as keyof typeof transcript] as (typeof transcript)[keyof typeof transcript] | undefined
// Only the review route consumes these auditions. Production always reads the allow-listed catalogue.
export const reviewClips = clips.map((c): Clip => {
  const rec = readingFor(c.id)
  if (!rec || rec.video !== c.v) return c
  return {
    ...c,
    start: rec.start,
    end: rec.end,
    action: 'recut',
    review: 'captions',
    checked: rec.checked,
    note: [rec.first, rec.last, rec.limit].join(' '),
  }
})
export const evidenceKey = (c: Clip) => [c.id, c.v, c.start, c.end].join('@')
export const reviewStore = 'masc-clip-review-2'
