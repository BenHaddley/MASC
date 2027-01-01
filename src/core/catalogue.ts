import course from './curriculum.json' with { type: 'json' }
import list from './clips.json' with { type: 'json' }
import type { Clip } from './segment.ts'
export type Row = { n: number; id: string; mod: number; title: string; evidence: string }
export type Strand = { i: number; title: string; count: number; first: number; last: number; source?: string }
export const strands = course.modules as Strand[]
export const rows = course.lessons as Row[]
export const clips = list as unknown as Clip[]
export const row = (id: string) => rows.find((r) => r.id === id)
export const clip = (id: string) => clips.find((c) => c.id === id)
