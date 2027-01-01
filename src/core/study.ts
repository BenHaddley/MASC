import type { Core } from './progress'
import { rows, strands } from './rows.ts'
export const day = (d = new Date()) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-')
export function streak(c: Core) {
  const dates = new Set(Object.values(c.passed).map((p) => day(new Date(p.at))))
  for (const key of Object.keys(c.activity || {})) dates.add(key)
  const d = new Date()
  if (!dates.has(day(d))) d.setDate(d.getDate() - 1)
  let n = 0
  while (dates.has(day(d))) {
    n++
    d.setDate(d.getDate() - 1)
  }
  return n
}
export function resume(core: Core) {
  const recent = rows.find((r) => r.id === core.current)
  const open = (r: (typeof rows)[number]) => !core.passed[r.id] && !core.credited.includes(r.id)
  if (recent && open(recent)) return recent
  return rows.slice(recent?.n || 0).find(open) ?? rows.find(open) ?? recent ?? rows[0]
}
export function badges(c: Core) {
  return strands.flatMap((m) => (rows.filter((r) => r.mod === m.i).every((r) => c.passed[r.id]) ? [m.title] : []))
}
export function study(c: Core, id: string, count: number, total: number) {
  const high = c.scores?.[id]
  const d = day()
  return {
    ...c,
    activity: { ...c.activity, [d]: (c.activity?.[d] || 0) + 1 },
    scores: {
      ...c.scores,
      [id]: { best: Math.max(count, high?.best || 0), total, latest: count, attempts: 1 + (high?.attempts || 0) },
    },
  }
}
