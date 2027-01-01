import { task, tasks } from './curriculum.ts'
import { type Point, type Config, dist } from './model.ts'
import type { Frame } from './engine.ts'
export function profile(id: string, old: Config) {
  const m = task(id).module,
    sci = m >= 5
  const c = structuredClone(old)
  Object.assign(c, {
    hooks: [],
    cruise: false,
    speed: old.cruise ? 1.6 : old.speed,
    demand: old.cruise ? 4 : old.demand,
    site: m < 3 ? 0 : m < 5 ? 1 : m === 5 ? 4 : m < 8 ? 3 : m === 8 ? 5 : 2,
    spatial: m >= 3 && id !== 'heading',
    pair: m === 4 || m === 7,
    fault: m === 9 ? 14 : 0,
    current: m === 9 ? 0.06 : 0,
    tide: m === 9 ? 0.08 : 0,
    heading: m < 3 ? 0 : 25,
    charge: 100,
    east: 0,
    north: 0,
    depth: 2,
    timeout: sci ? 240 : 75,
    target: 90,
    ki: id === 'pid' && !c.ki ? 0.001 : c.ki,
    route:
      m < 3
        ? [
            [0, 5],
            [0, 10],
            [0, 15],
          ]
        : [
            [0, 14],
            [17, 14],
            [17, 0],
            [4, 0],
          ],
  })
  if (id === 'heading' && c.pilot)
    Object.assign(c, {
      cruise: true,
      heading: 75,
      depth: 6.4,
      demand: 6.4,
      speed: 1.5,
      charge: 94,
      site: 4,
      route: [[62, 5]],
      timeout: 75,
      hooks: ['heading'],
    })
  return c
}
export const sequence = (id: string) => {
  const idx = tasks.indexOf(task(id)),
    m = task(id).module
  const has = (key: string) => idx >= tasks.indexOf(task(key))
  const on = new Set<string>()
  if (m === 0) return on
  on.add('startup')
  if (has('sensors')) on.add('sensors')
  if (has('propulsion') && !has('speed')) on.add('propulsion')
  if (m === 1) on.add(id)
  if (has('publisher')) on.add('publisher')
  if (has('reporter')) on.add('reporter')
  if (m >= 3) {
    on.add(id === 'pid' ? 'pid' : 'heading')
    if (has('depth')) on.add('depth')
    if (has('speed')) on.add('speed')
    if (has('navigation')) on.add('navigation')
    if (id === 'behavior') on.add('behavior')
    if (m === 4 || m === 7) on.add('fleet')
    if (m === 7) on.add('collaboration')
    for (const key of ['survey', 'sampling', 'acoustic', 'filter', 'front', 'adaptive', 'expedition'])
      if (has(key)) on.add(key)
  }
  return on
}
export function inside([x, y]: Point, poly: Point[]) {
  let odd = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [a, b] = poly[j],
      [c, d] = poly[i]
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) odd = !odd
  }
  return odd
}
export function lines(poly: Point[], spacing: number, team = 1, slot = 0) {
  if (
    poly.length < 3 ||
    poly.length > 64 ||
    spacing < 1 ||
    spacing > 100 ||
    poly.some((p) => p.some((v) => Math.abs(v) > 100))
  )
    throw Error('Survey needs 3–64 vertices within ±100 m and spacing 1–100 m.')
  const ymin = Math.min(...poly.map((p) => p[1])),
    ymax = Math.max(...poly.map((p) => p[1]))
  const legs: Point[][] = []
  for (let y = ymin + spacing / 2; y < ymax; y += spacing) {
    const xs: number[] = []
    for (let i = 0; i < poly.length; i++) {
      const [a, b] = poly[i],
        [c, d] = poly[(i + 1) % poly.length]
      if (b > y !== d > y) xs.push(a + ((y - b) * (c - a)) / (d - b))
    }
    xs.sort((a, b) => a - b)
    const row: Point[] = []
    for (let i = 0; i < xs.length - 1; i += 2) row.push([xs[i], y], [xs[i + 1], y])
    if (row.length) legs.push(legs.length % 2 ? row.reverse() : row)
  }
  return legs
    .slice(Math.floor((slot * legs.length) / team), Math.floor(((slot + 1) * legs.length) / team))
    .flat()
}
export function coverage(c: Config, samples: Frame[]) {
  const xs = c.polygon.map((p) => p[0]),
    ys = c.polygon.map((p) => p[1])
  const step = Math.max(
    1,
    Math.ceil(Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 50),
  )
  let cells = 0,
    hits = 0,
    repeat = 0
  for (let x = Math.min(...xs) + step / 2; x < Math.max(...xs); x += step)
    for (let y = Math.min(...ys) + step / 2; y < Math.max(...ys); y += step) {
      if (!inside([x, y], c.polygon)) continue
      cells++
      let n = 0
      for (const s of samples)
        if ((x - s.x) ** 2 + (y - s.y) ** 2 <= c.footprint ** 2 && ++n === 2) break
      if (n) hits++
      if (n === 2) repeat++
    }
  return { cells, hits, repeat, percent: (100 * hits) / (cells || 1) }
}
export function cross(p: Point, a: Point, b: Point) {
  return ((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) / (dist(a, b) || 1)
}
