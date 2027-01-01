// Earth-fixed local axes in metres. Heading is clockwise from true north.
export type Point = { x: number; y: number }
export const range = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y)
const rad = Math.PI / 180
export const wrap = (a: number) => ((((a + 540) % 360) + 360) % 360) - 180
export const clamp = (a: number, l: number, h: number) => Math.min(h, Math.max(l, a))
export const bearing = (a: Point, b: Point) => (Math.atan2(b.x - a.x, b.y - a.y) / rad + 360) % 360
export const modes = ['Waypoints', 'Formation', 'Loiter', 'Area search', 'Front survey'] as const
export type Mode = (typeof modes)[number]
export type Config = typeof initial
export const initial = {
  speed: 3,
  depth: 12,
  radius: 8,
  current: 0.2,
  noise: 0.15,
  contrast: 8,
  salt: 1.5,
  slope: 0.13,
  drift: 0.04,
  mode: 'Waypoints' as Mode,
  pair: false,
  link: true,
  sensor: true,
  failAt: 0,
  timeout: 480,
  adaptive: true,
}
export const course: Point[] = [
  { x: 110, y: 170 },
  { x: 200, y: 100 },
  { x: 290, y: 174 },
  { x: 364, y: 45 },
]
export function program(input: string) {
  const lines = input.trim().split('\n')
  if (lines.length > 36) throw Error('Limit the route to 36 waypoints.')
  return lines.map((s, i) => {
    const m = /^\s*(?:go\s+)?(\d{1,3})[,\s]+(\d{1,3})\s*$/i.exec(s)
    if (!m || +m[1] > 400 || +m[2] > 220)
      throw Error(`Line ${i + 1} needs GO east north within 0–400 and 0–220 m.`)
    return { x: +m[1], y: +m[2] }
  })
}
export const toCode = (p: Point[]) => p.map((a) => `GO ${a.x} ${a.y}`).join('\n')
export function plan(p: Point[], n: number, c: Config) {
  const { mode, pair } = c
  if (mode === 'Loiter')
    return Array.from({ length: 12 }, (_, i) => ({
      x: (n ? 280 : 120) + 57 * Math.sin((i * Math.PI) / 6),
      y: 110 - 57 * Math.cos((i * Math.PI) / 6),
    }))
  if (mode === 'Area search' || mode === 'Front survey') {
    const x0 = n ? 360 : 40,
      dx = (n ? -1 : 1) * 40,
      ny = pair ? 5 : 9
    return Array.from({ length: ny }, (_, i) =>
      [25, 195].map((y, j) => ({ x: x0 + i * dx, y: i % 2 ? [195, 25][j] : y })),
    ).flat()
  }
  if (mode === 'Formation') return p.map((a) => ({ ...a, y: clamp(a.y + (n ? 18 : -18), 4, 216) }))
  return pair ? p.filter((_, i) => i % 2 === n) : p.map((a) => ({ ...a }))
}
export function field(x: number, t: number, c: Config) {
  return 105 + c.slope * (x - 200) + 19 * Math.sin(x / 56 - t / 85) + c.drift * t
}
export function sample(p: Point, t: number, c: Config) {
  const q = Math.atan((p.y - field(p.x, t, c)) / 12) / Math.PI
  const eps = c.noise * (Math.sin(t * 17.1 + p.x * 2) + Math.sin(t * 7 + p.y)) * 0.65
  return { temp: 16 + c.contrast * q + eps, salt: 34 - c.salt * q + eps / 5 }
}
export type Reading = Point & { t: number; temp: number; salt: number; source: number }
type Ship = Point & {
  home: Point
  h: number
  z: number
  sog: number
  trail: Point[]
  route: Point[]
  leg: number
  distance: number
  state: 'survey' | 'return' | 'home'
  readings: Reading[]
  cross: (Point & { t: number })[]
  last?: Reading
  failures: number
  received: Reading[]
  sent: number
  changes: number
}
export type World = { ships: Ship[]; time: number; events: string[]; lastLink: boolean; reason: string }
export function launch(c: Config, p: Point[]): World {
  return {
    time: 0,
    lastLink: c.link,
    events: ['0 s · Mission loaded'],
    reason: '',
    ships: Array.from({ length: c.pair ? 2 : 1 }, (_, i) => {
      const home = { x: i && c.mode !== 'Formation' ? 370 : 30, y: i ? 54 : 18 }
      return {
        ...home,
        home,
        h: 0,
        z: 0,
        sog: 0,
        trail: [home],
        route: plan(p, i, c),
        leg: 0,
        distance: 0,
        state: 'survey',
        readings: [],
        cross: [],
        failures: 0,
        received: [],
        sent: 0,
        changes: 0,
      }
    }),
  }
}
export function replan(w: World, c: Config, p: Point[]) {
  w.ships.forEach((a, i) => {
    if (a.state === 'survey') {
      a.route = plan(p, i, c)
      a.leg = 0
      a.changes++
    }
  })
  w.events.unshift(`${w.time.toFixed(0)} s · Route replaced`)
}
export function recall(w: World, why = 'Operator recall') {
  if (!w.ships.some((a) => a.state === 'survey')) return
  for (const a of w.ships) if (a.state === 'survey') a.state = 'return'
  w.reason = why
  w.events.unshift(`${w.time.toFixed(0)} s · ${why} → return`)
}
export function tick(w: World, c: Config, dt = 0.25) {
  if (w.ships.every((a) => a.state === 'home')) return
  w.time += dt
  const t = w.time,
    second = Math.floor(t) > Math.floor(t - dt)
  if (t >= c.timeout) recall(w, 'Time limit')
  if (c.link !== w.lastLink) {
    w.lastLink = c.link
    w.events.unshift(
      `${Math.floor(t)} s · ${c.link ? 'Link restored, queued samples shared' : 'Link lost, buffering locally'}`,
    )
  }
  w.ships.forEach((a, i) => {
    if (a.state === 'home') return
    if (a.leg >= a.route.length && a.state === 'survey') {
      if (c.mode === 'Loiter') a.leg = 0
      else a.state = 'return'
    }
    const goal = a.state === 'return' ? a.home : a.route[a.leg]
    // Aim into the eastward set. Reduce surge near a target so the radius contracts.
    const dist = range(a, goal)
    const v = clamp(dist * 0.65, Math.max(0.65, Math.abs(c.current) * 1.4), c.speed)
    const b = bearing(a, goal)
    const desired = b - Math.asin(clamp((c.current * Math.cos(b * rad)) / v, -1, 1)) / rad
    const turn = (c.speed / c.radius / rad) * dt
    const error = wrap(desired - a.h)
    a.h = (a.h + clamp(error, -turn, turn) + 360) % 360
    const surge = v * (Math.abs(error) > 65 ? 0.18 : 1)
    const dx = (surge * Math.sin(a.h * rad) + c.current) * dt,
      dy = surge * Math.cos(a.h * rad) * dt
    a.x += dx
    a.y += dy
    a.distance += Math.hypot(dx, dy)
    a.sog = Math.hypot(dx, dy) / dt
    a.z += clamp((a.state === 'return' ? 0 : c.depth) - a.z, -dt, dt)
    if (second) a.trail.push({ x: a.x, y: a.y })
    if (range(a, goal) < 4) {
      if (a.state === 'return') {
        if (a.z <= 0) {
          a.state = 'home'
          a.sog = 0
          w.events.unshift(`${Math.ceil(t)} s · ${i ? 'Bravo' : 'Alpha'} recovered`)
        }
      } else {
        a.leg++
        if (a.leg === a.route.length && c.mode !== 'Loiter') a.state = 'return'
      }
    }
    if (second && a.state === 'survey') {
      const failed = !i && (!c.sensor || (c.failAt > 0 && t >= c.failAt && t < c.failAt + 15))
      if (failed) {
        a.last = undefined
        a.failures++
        if (a.failures === 1) w.events.unshift(`${t} s · Alpha CTD gap, continuing stored route`)
      } else {
        const row = { x: a.x, y: a.y, t, source: i, ...sample(a, t, c) }
        a.readings.push(row)
        if (
          a.last &&
          (a.last.temp - 16) * (row.temp - 16) <= 0 &&
          row.temp !== a.last.temp &&
          (!a.cross.length || range(a.cross.at(-1)!, row) > 18)
        ) {
          const k = (16 - a.last.temp) / (row.temp - a.last.temp)
          const cross = {
            t: a.last.t + k * (row.t - a.last.t),
            x: a.last.x + k * (row.x - a.last.x),
            y: a.last.y + k * (row.y - a.last.y),
          }
          a.cross.push(cross)
          if (c.adaptive && c.mode === 'Front survey' && a.route[a.leg]) {
            const north = a.route[a.leg].y > row.y
            const estimate = [...a.received, ...a.readings.slice(-5)].filter(
              (s) => Math.abs(s.temp - 16) < 1 && Math.abs(s.x - row.x) < 45,
            )
            const mid = (cross.y + estimate.reduce((s, r) => s + r.y, 0)) / (1 + estimate.length)
            const bound = clamp(Math.round(mid + (north ? 40 : -40)), 8, 212)
            a.route[a.leg].y = bound
            if (a.route[a.leg + 1]) a.route[a.leg + 1].y = bound
            a.changes++
            w.events.unshift(
              `${t} s · ${i ? 'Bravo' : 'Alpha'} crossing at ${cross.y.toFixed(1)} m N → turn at ${bound} m N`,
            )
          }
        }
        a.last = row
      }
    }
  })
  if (second && c.link && w.ships.length === 2) {
    w.ships.forEach((a, i) => {
      const peer = w.ships[1 - i]
      peer.received.push(...a.readings.slice(a.sent))
      a.sent = a.readings.length
    })
  }
}
export function report(w: World, c: Config) {
  return {
    model: 'MASC 2D teaching model',
    settings: c,
    seconds: w.time,
    events: w.events,
    vehicles: w.ships.map((a) => ({
      state: a.state,
      home: a.home,
      distance: a.distance,
      remaining: range(a.home, a),
      invalid: a.failures,
      sent: a.sent,
      received: a.received.length,
      replans: a.changes,
      crossings: a.cross,
      observations: a.readings,
      track: a.trail,
      route: a.route,
    })),
  }
}

export const acousticDefaults = {
  metres: 1500,
  temp: 10,
  salt: 35,
  depth: 100,
  khz: 12,
  bps: 800,
  bytes: 100,
  noise: 78,
  loss: 5,
}
export function acoustics({
  metres: r,
  temp: t,
  salt: s,
  depth: d,
  khz: f,
  bps: b,
  bytes: n,
  noise,
  loss,
}: typeof acousticDefaults) {
  // Mackenzie (1981), Thorp attenuation approximation, spherical spreading.
  const speed =
    1448.96 +
    4.591 * t -
    0.05304 * t * t +
    0.0002374 * t ** 3 +
    1.34 * (s - 35) +
    0.0163 * d +
    1.675e-7 * d * d -
    0.01025 * t * (s - 35) -
    7.139e-13 * t * d ** 3
  const g = f * f,
    alpha = (0.11 * g) / (1 + g) + (44 * g) / (4100 + g) + 0.000275 * g + 0.003
  const tl = 20 * Math.log10(r) + (alpha * r) / 1000
  const snr = 165 - tl - noise
  const ber = 0.5 / (1 + Math.exp((snr - 4 - 10 * Math.log10(b / 1000)) / 2))
  return {
    speed,
    alpha,
    tl,
    snr,
    delay: r / speed,
    tx: (8 * n) / b,
    ok: (1 - loss / 100) * Math.pow(1 - ber, 8 * n),
  }
}
export const dbStart = () => ({
  time: 0,
  online: [true, true, true],
  post: 0,
  count: 0,
  history: [] as { time: number; name: string; source: string; value: number }[],
})
export function poke(db: ReturnType<typeof dbStart>, value: number) {
  const t = ++db.time
  function post(name: string, source: string, val: number) {
    db.history.unshift({ time: t, name, source, value: val })
  }
  if (db.online[0]) {
    db.post = value
    post('NAV_SPEED', 'Simulator', value)
    if (db.online[1]) post('FAST', 'SpeedCheck', Number(value > 3))
    if (db.online[2]) post('TALLY', 'pXRelay', ++db.count)
  }
  db.history = db.history.slice(0, 24)
  return { ...db }
}
