import list from './clips.json' with { type: 'json' }
import type { Clip } from './segment.ts'
export { row, rows, strands, type Row, type Strand } from './rows.ts'
export const clips = list as unknown as Clip[]
export const clip = (id: string) => clips.find((c) => c.id === id)
