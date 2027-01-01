// Local east, north in metres. Reverse visits are physically possible and
// acceptable. Straight legs and instantaneous collection idealise a surface run.
export const docks = [
  [0, 0],
  [160, 0],
]
export const packages = [
  [25, 27],
  [30, 80],
  [84, 65],
  [110, 30],
  [137, 75],
  [152, 31],
]
export const packageName = (n: number) => String.fromCharCode(65 + n)
export type RecoveryPlan = { routes: number[][]; fault: boolean }
export function validPlan(p: RecoveryPlan) {
  return (
    typeof p?.fault === 'boolean' &&
    Array.isArray(p.routes) &&
    p.routes.length === 2 &&
    p.routes.every(
      (a) => Array.isArray(a) && a.length <= 6 && a.every((i) => Number.isInteger(i) && i >= 0 && i < packages.length),
    ) &&
    new Set(p.routes.flat()).size === p.routes.flat().length
  )
}
export function scorePlan(plan: RecoveryPlan) {
  if (!validPlan(plan)) throw Error('Allocate each instrument to one boat.')
  const limits = plan.fault ? [200, 300] : [260, 260]
  const craft = docks.map((dock, i) => {
    const track = [dock, ...plan.routes[i].map((n) => packages[n]), dock]
    const length = track.slice(1).reduce((m, p, j) => m + Math.hypot(p[0] - track[j][0], p[1] - track[j][1]), 0)
    return { track, length, margin: limits[i] - length, limit: limits[i] }
  })
  const left = packages.map((_, n) => n).filter((n) => !plan.routes.flat().includes(n))
  return { craft, left, ok: !left.length && craft.every((c) => c.margin >= 0) }
}
