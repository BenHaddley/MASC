import type { Signals } from './program.ts'
export const dt = 0.05,
  rad = Math.PI / 180
export const clip = (x: number, a = -1, b = 1) => Math.max(a, Math.min(b, x))
export const wrap = (x: number) => (((x % 360) + 540) % 360) - 180
export type Point = [number, number]
export const dist = (p: Point, q: Point) => Math.hypot(p[0] - q[0], p[1] - q[1])
export const bearing = (p: Point, q: Point) => (360 + Math.atan2(q[0] - p[0], q[1] - p[1]) / rad) % 360
export const sites = [
  'Test tank',
  'Research pool',
  'Charles River',
  'Wellington Harbour',
  'Woy Woy estuary',
  'Open ocean',
]
export const faults = [
  'None',
  'Depth in feet',
  'Rudder reversed',
  'Compass offset',
  'Depth noise',
  'DVL drift',
  'Delayed mail',
  'Missing NAV_X',
  'Misspelled topic',
  'Control crash',
  'Flat battery',
  'Weak motor',
  'Excess gain',
  'Bad waypoint',
  'CTD dropout',
  'Peer failure',
]
export const spec = {
  length: 2,
  diameter: 0.3,
  mass: 120,
  payload: 0,
  trim: 0.18,
  cgZ: 0.025,
  finArea: 0.022,
  cd: 0.46,
  controlHz: 20,
  efficiency: 1,
  capacity: 600,
  charge: 100,
  heading: 0,
  depth: 2,
  east: 0,
  north: 0,
  target: 90,
  demand: 4,
  speed: 1.6,
  kp: 0.035,
  ki: 0,
  kd: 0.02,
  current: 0,
  tide: 0,
  visibility: 22,
  temp: 16,
  slope: 0.015,
  front: 10,
  movement: 0.01,
  contrast: 4,
  thermocline: 8,
  fresh: 2,
  seed: 23,
  loss: 0.07,
  bitrate: 500,
  station: 500,
  spacing: 5,
  interval: 1,
  footprint: 3,
  timeout: 240,
  peerCharge: 70,
}
export const defaults = {
  ...spec,
  engineering: false,
  pilot: false,
  cruise: false,
  site: 0,
  hooks: [] as string[],
  spatial: false,
  pair: false,
  fault: 0,
  polygon: [
    [1, 1],
    [21, 1],
    [21, 21],
    [1, 21],
  ] as Point[],
  route: [
    [0, 5],
    [0, 10],
    [0, 15],
  ] as Point[],
  hardware: instruments(),
  apps: ['Sensors', 'Navigation', 'Control', 'Mission', 'Telemetry', 'Logger'],
  subscriptions: ['NAV_X', 'NAV_Y', 'NAV_HEADING', 'NAV_DEPTH', 'NAV_SPEED', 'TEMP'],
}
export type Config = typeof defaults
export function balance(c: Config) {
  const r = c.diameter / 2
  const volume = Math.PI * r * r * (c.length - (2 * r) / 3)
  const mass = c.mass + c.payload
  const fraction = (mass + c.trim) / (1025 * volume)
  if (
    fraction > 1 ||
    fraction <= 0 ||
    c.length < c.diameter ||
    mass < 20 ||
    c.payload < 0 ||
    c.capacity < 1 ||
    c.diameter <= 0
  )
    throw Error(
      'Impossible trim. Increase the hull volume or reduce the payload. Check the battery capacity and mass.',
    )
  return { volume, mass, fraction, lift: c.trim * 9.81 }
}
export function environment(c: Config, x: number, y: number, z: number, t: number) {
  const wave = Math.sin((y + x * 0.5) / 8 + t / 24)
  const shelf = Math.sin((y + x * 0.5) / 8 + 0.6 * Math.cos(x / 4)) * Math.cos(x / 15 - y / 18)
  const seabed = c.cruise
    ? 6.98 + 0.045 * shelf
    : [8, 10, 9 + shelf, 16 + 4 * shelf, 7 + 2 * shelf, 180 + 15 * shelf][c.site]
  const front = c.front + c.movement * t + 1.5 * Math.sin(y / 10 + t / 40)
  const temp =
    c.temp +
    c.slope * x +
    c.contrast * 0.5 * Math.tanh((x - front) / 1.8) -
    3 * (1 + Math.tanh((z - c.thermocline) / 2))
  const salinity = 34 - c.fresh * (1 + Math.tanh(y / 15)) * 0.5 + 0.3 * wave
  const u = c.current + c.tide * Math.sin(t / 11 + y / 13),
    v = 0.4 * c.tide * Math.cos(x / 12 + t / 15)
  return {
    seabed,
    front,
    temp,
    salinity,
    u,
    v,
    oxygen: 9 - 0.12 * (temp - 12) - 0.04 * z,
    turbidity: 1 + 0.6 * (1 + wave) + 0.18 * c.fresh,
    habitat: wave > 0.35 ? 2 : wave < -0.3 ? 0 : 1,
  }
}
export const hull = () => ({
  x: 0,
  y: 0,
  z: 0,
  h: 0,
  speed: 0,
  sway: 0,
  w: 0,
  yaw: 0,
  shaft: 0,
  pitch: 0,
  roll: 0,
  q: 0,
  p: 0,
  motor: 0,
  rudder: 0,
  lights: 0.65,
  scan: 0,
  planes: 0,
  thrust: 0,
  ax: 0,
  east: 0,
  north: 0,
  watts: 0,
  energy: 0,
  battery: 100,
  distance: 0,
  force: 0,
  lift: 0,
  drag: 0,
})
export type Hull = ReturnType<typeof hull>
export function move(a: Hull, c: Config, u: Signals, t: number, power: number) {
  const { mass, lift } = balance(c)
  const e = environment(c, a.x, a.y, a.z, t)
  const drive = +!!a.battery
  a.motor += ((clip(u.MOTOR || 0, 0, 1) * drive - a.motor) * dt) / 0.4
  a.rudder +=
    ((clip((u.RUDDER || 0) * (c.fault === 2 ? -1 : 1) * (c.fault === 12 ? 5 : 1)) * drive - a.rudder) *
      dt) /
    0.18
  a.planes += ((clip(u.PLANES || 0) * drive - a.planes) * dt) / 0.22
  a.thrust += ((clip(u.THRUST || 0) * drive - a.thrust) * dt) / 0.32
  a.shaft = (a.shaft + (dt * 1900 * a.motor * Math.PI) / 30) % (2 * Math.PI)
  a.force = 150 * a.motor * clip(c.efficiency, 0, 1.5) * (c.fault === 11 ? 0.35 : 1)
  a.drag = 24 * a.speed * Math.abs(a.speed)
  a.ax = (a.force - a.drag) / (1.1 * mass)
  a.speed += dt * a.ax
  const authority = Math.min(1, (a.speed * a.speed) / 1.6)
  const maxRate = c.cruise ? 16 : 42
  a.yaw +=
    (dt * (maxRate * a.rudder * authority + 5 * e.u * Math.cos(a.h * rad) - a.yaw)) /
    (c.cruise ? 2.55 : 0.78)
  a.h = (a.h + dt * a.yaw + 360) % 360
  if (c.spatial) {
    a.sway += dt * (0.035 * a.rudder * a.speed - 0.9 * a.sway)
    a.q += dt * (14 * a.planes * authority - a.pitch - 1.6 * a.q)
    a.pitch += dt * a.q
    a.p += dt * (-0.3 * a.yaw - a.roll - 1.8 * a.p)
    a.roll += dt * a.p
    a.lift = 85 * a.thrust - lift - 88 * a.w - 20 * a.w * Math.abs(a.w)
    a.w += (dt * a.lift) / (mass * 1.35)
    a.z = clip(a.z + dt * (a.w - a.speed * Math.sin(a.pitch * rad)), 0, e.seabed - 0.4)
    if ((a.z <= 0 && a.w < 0) || (a.z >= e.seabed - 0.4 && a.w > 0)) a.w = 0
  }
  const f = a.speed * Math.cos(a.pitch * rad)
  a.east = f * Math.sin(a.h * rad) + a.sway * Math.cos(a.h * rad) + e.u
  a.north = f * Math.cos(a.h * rad) - a.sway * Math.sin(a.h * rad) + e.v
  a.x += dt * a.east
  a.y += dt * a.north
  a.distance += dt * Math.hypot(a.east, a.north)
  account(a, c, power, drive)
}
export function optics(a: Hull, u: Signals) {
  const demand = a.battery ? clip(u.LIGHTS ?? 0.65, 0, 1) : 0
  a.lights += ((demand - a.lights) * dt) / 0.12
  a.scan += clip(clip(u.SCAN ?? 0, -65, 65) - a.scan, -90 * dt, 90 * dt)
  return 14 * a.lights + Math.abs(a.scan - clip(u.SCAN ?? 0, -65, 65)) * 0.005
}
export function account(a: Hull, c: Config, power: number, drive: number) {
  a.watts =
    drive *
    (16 +
      power +
      450 * a.motor ** 1.5 +
      170 * Math.abs(a.thrust) ** 1.5 +
      4 * (Math.abs(a.rudder) + Math.abs(a.planes)))
  a.energy += (a.watts * dt) / 3600
  a.battery = clip(c.charge - (100 * a.energy) / c.capacity, 0, 100)
}
export function random(seed: number) {
  let n = seed >>> 0
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
}
function instruments() {
  const rows: Record<string, number[]> = {
    GPS: [1, 0.3, 0.3, 1, 0.15],
    'Acoustic fix': [0.5, 0.15, 0.4, 3, 200],
    Compass: [10, 0.15, 0.1, 0.5, 180],
    Gyro: [20, 0.05, 0, 0.6, 180],
    Accelerometer: [20, 0.01, 0, 0.2, 10],
    IMU: [10, 0.1, 0.05, 1, 90],
    Pressure: [10, 0.01, 0.1, 0.4, 200],
    DVL: [5, 0.005, 0.1, 5, 40],
    'Speed log': [5, 0.015, 0.1, 0.8, 3],
    Altimeter: [2, 0.08, 0.2, 2, 60],
    CTD: [2, 0.025, 0.2, 3, 200],
    'Water quality': [1, 0.05, 0.3, 2, 100],
    Sonar: [2, 0.1, 0.25, 7, 25],
  }
  return Object.fromEntries(
    Object.entries(rows).map(([k, [hz, noise, latency, watts, limit]]) => [
      k,
      { hz, noise, latency, watts, limit, bias: 0, drift: 0, accuracy: noise / 2, failed: false },
    ]),
  )
}
export class Instruments {
  values: Signals = {}
  queue: { at: number; key: string; value: number }[] = []
  ages: Signals = {}
  power = 0
  rng: () => number
  constructor(seed: number) {
    this.rng = random(seed)
  }
  sense(a: Hull, c: Config, n: number) {
    const t = n * dt,
      e = environment(c, a.x, a.y, a.z, t),
      m = this.values
    this.power = 0
    const sample = (device: string, values: Signals, condition: number) => {
      const s = c.hardware[device]
      const ok =
        s.hz > 0 &&
        !s.failed &&
        condition <= s.limit &&
        !(device === 'CTD' && c.fault === 14 && t >= 8 && t < 22)
      m[device + '_OK'] = +ok
      if (!s.failed) this.power += s.watts
      if (!ok) {
        for (const k in values) delete m[k]
        this.queue = this.queue.filter((x) => !(x.key in values))
        return
      }
      if (n % Math.max(1, Math.round(20 / s.hz))) return
      for (const [key, x] of Object.entries(values)) {
        const offset =
          s.bias +
          s.accuracy * 0.5 +
          s.drift * t +
          (device === 'Compass' && c.fault === 3 ? 22 : 0) +
          (device === 'DVL' && c.fault === 5 ? 0.01 * t : 0)
        const jitter =
          (this.rng() * 2 - 1) * (s.noise + (device === 'Pressure' && c.fault === 4 ? 0.8 : 0))
        const value = (x + offset + jitter) * (key === 'NAV_DEPTH' && c.fault === 1 ? 3.28084 : 1)
        this.queue.push({ at: n + Math.round(20 * clip(s.latency, 0, 30)), key, value })
      }
    }
    const bottom = e.seabed - a.z
    sample('GPS', { GPS_X: a.x, GPS_Y: a.y }, a.z)
    sample('Acoustic fix', { AC_X: a.x, AC_Y: a.y }, a.z)
    sample('Compass', { NAV_HEADING: a.h }, Math.abs(a.roll))
    sample('Gyro', { GYRO: a.yaw }, Math.abs(a.yaw))
    sample('Accelerometer', { ACCEL: a.ax }, Math.abs(a.ax))
    sample('IMU', { PITCH: a.pitch, ROLL: a.roll }, Math.abs(a.pitch))
    sample('Pressure', { NAV_DEPTH: a.z, VZ: a.w, PRESSURE: 101.325 + 10.05525 * a.z }, a.z)
    sample('Speed log', { WATER_SPEED: a.speed }, a.speed)
    sample('DVL', { NAV_SPEED: a.speed, DVL_X: a.east, DVL_Y: a.north }, bottom)
    sample('Altimeter', { ALTITUDE: bottom }, bottom)
    sample(
      'CTD',
      {
        TEMP: e.temp,
        SALINITY: e.salinity,
        CONDUCTIVITY: 4.1 + 0.1 * (e.salinity - 33) + 0.08 * (e.temp - 16),
      },
      a.z,
    )
    sample('Water quality', { OXYGEN: e.oxygen, TURBIDITY: e.turbidity }, a.z)
    sample(
      'Sonar',
      { SONAR: Math.min(c.hardware.Sonar.limit, Math.hypot(12 - a.x, 16 - a.y)), HABITAT: e.habitat },
      bottom,
    )
    const pending = []
    for (const p of this.queue) {
      if (p.at > n) {
        pending.push(p)
        continue
      }
      m[p.key] = p.key === 'NAV_HEADING' ? (p.value + 360) % 360 : p.value
      this.ages[p.key] = t
    }
    this.queue = pending
    if (m.TEMP == null || !m.CTD_OK) {
      m.CTD_OK = 0
      delete m.TEMP
      delete m.SALINITY
      delete m.CONDUCTIVITY
    }
    if (!m.GPS_OK) {
      delete m.GPS_X
      delete m.GPS_Y
    }
    if (!m.DVL_OK) {
      delete m.DVL_X
      delete m.DVL_Y
      m.NAV_SPEED = m.WATER_SPEED || 0
    }
    return m
  }
}
