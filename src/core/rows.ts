import course from './curriculum.json' with { type: 'json' }
export type Row = { n: number; id: string; mod: number; title: string; evidence: string }
export type Strand = { i: number; title: string; count: number; first: number; last: number; source?: string }
export const strands = course.modules as Strand[]
export const rows = course.lessons as Row[]
export const row = (id: string) => rows.find((r) => r.id === id)
