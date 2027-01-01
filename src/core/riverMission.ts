import { trimCheck, validSettings, type Settings } from './studyModels.ts'

// This is a parallel comparison of two controllers in the same synthetic river.
// Ground truth lives in the environment and scorer. Only observed data reaches the pilot.
export const riverVersion = 'MASC River 1'
export const stages = ['Dockside', 'Steering', 'Telemetry', 'Survey', 'Debrief'] as const
export const stageLinks = [
  ['f1', 'masc-002', 'masc-003', 'masc-004', 'masc-009', 'masc-186'],
  ['masc-057', 'masc-060', 'masc-070', 'masc-072', 'f4', 'masc-099', 'masc-100', 'masc-108'],
  [
    'masc-007',
    'l3',
    'masc-096',
    'masc-115',
    'masc-120',
    'masc-122',
    'l6',
    'masc-135',
    'l5',
    'l12',
    'modem',
    'goby',
    'l7',
    'l9',
  ],
  ['masc-165', 'field', 'adapt', 'l22', 'region', 'l23', 'l24', 'l26', 'masc-187', 'masc-188'],
  ['masc-039', 'masc-045', 'masc-047', 'masc-048', 'l25', 'logs', 'masc-189', 'defence'],
]
export const linkedToRiver = (id: string) => stageLinks.some((ids) => ids.includes(id))
export const presets = {
  power: ['Sensor bus online', 'Fuse open'],
  seal: ['Holds vacuum', 'Leak'],
  sensor: ['Healthy', 'No reading'],
  gain: ['0.2', '0.5', '1', '1.5'],
  dt: ['0.25', '0.5', '1', '2'],
  gap: ['No outage', 'Lose bottom lock', 'Lose depth', 'Lose radio relay'],
  fix: ['Acoustic fix', 'No fix'],
  offer: ['Reliable', 'Best effort'],
  request: ['Reliable', 'Best effort'],
  path: ['On board', 'Via shore'],
  wait: ['0', '0.25', '1', '4', '8'],
  range: ['150', '750', '1500', '3000', '6000'],
  bps: ['128', '256', '512', '1024'],
  seed: ['1', '2', '3', '4', '5', '6'],
  current: ['0', '0.1', '0.2', '-0.1', '-0.2'],
  age: ['0', '2', '4', '8'],
  budget: ['2', '3', '4'],
}
export type Choice = keyof typeof presets
export type Setup = Record<Choice | 'arm', string>
export const standard: Setup = {
  power: presets.power[0],
  arm: '0',
  seal: presets.seal[0],
  sensor: presets.sensor[0],
  gain: '0.5',
  dt: '0.5',
  gap: 'Lose bottom lock',
  fix: 'Acoustic fix',
  offer: 'Reliable',
  request: 'Reliable',
  path: 'On board',
  wait: '4',
  range: '3000',
  bps: '512',
  seed: '2',
  current: '0.1',
  age: '2',
  budget: '3',
}
export const hull = ({ arm, seal, sensor }: Setup) => ({ arm, seal, sensor })
export function isSetup(o?: Settings): o is Setup {
  return (
    !!o &&
    Object.keys(o).length === Object.keys(standard).length &&
    Object.entries(presets).every(([key, set]) => set.includes(o[key])) &&
    validSettings('trim', hull(o as Setup))
  )
}
export function steering(s: Setup) {
  // The step response to the same 30 degree error, with and without numerical integration.
  const k = +s.gain,
    h = +s.dt,
    factor = 1 - k * h
  const series = Array.from({ length: 8 / h + 1 }, (_, i) => {
    const t = i * h,
      exact = 30 * Math.exp(-k * t),
      estimate = 30 * factor ** i
    return { t, exact, estimate, residual: estimate - exact }
  })
  const peak = Math.max(...series.map((p) => Math.abs(p.residual)))
  return { series, factor, peak, stable: Math.abs(factor) < 1, pass: Math.abs(factor) < 1 && peak <= 3 }
}
export function network(s: Setup) {
  const flight = +s.range / 1500,
    data = (64 * 8) / +s.bps,
    reply = (12 * 8) / +s.bps,
    processing = 0.4
  const arrival = data + flight
  const complete = arrival + processing + reply + flight
  // Each craft reserves the channel for one transaction including the return path.
  // Intervals are half open, so two slots may share a boundary.
  const overlap = +s.wait < complete
  const finishes = +s.wait + complete <= 10
  const match = s.offer === 'Reliable' || s.request === 'Best effort'
  const route = s.gap !== 'Lose radio relay'
  const fresh = match && route && !overlap && complete <= 10
  return {
    flight,
    data,
    reply,
    processing,
    arrival,
    complete,
    overlap,
    finishes,
    match,
    route,
    fresh,
    peer: fresh && finishes,
  }
}
export function inspect(s: Setup) {
  if (!isSetup(s)) throw Error('Unrecognised river settings')
  const trim = trimCheck(hull(s)),
    yaw = steering(s),
    link = network(s)
  const dock: string[] = [],
    control: string[] = []
  if (s.power !== 'Sensor bus online') dock.push('The sensor bus is unpowered. Restore its simulated fuse.')
  if (s.seal !== 'Holds vacuum') dock.push('The seal test failed. Choose a hull that holds vacuum.')
  if (s.sensor !== 'Healthy') dock.push('No depth reading at the dock. Restore that channel first.')
  if (Math.abs(trim.pitch) > 2) dock.push('Pitch exceeds the ±2° dock limit. Move the battery towards the centre.')
  if (!yaw.stable)
    control.push('The error multiplier must be strictly between −1 and 1. Reduce gain or shorten the step.')
  else if (!yaw.pass) control.push('Peak disagreement exceeds 3°. Halve the integration step and compare again.')
  return { trim, yaw, link, dock, control, holds: [...dock, ...control] }
}
export type Sample = {
  t: number
  east: number
  north: number
  estimate: number
  sigma: number
  heading: number
  front: number
  chlorophyll: number
  received: boolean
  lock: boolean
  correction: number
  fixGain: number
  used: number
  target: number
  missed: number
  inBand: boolean
}
export type Run = {
  mode: 'Fixed' | 'Adaptive'
  samples: Sample[]
  count: number
  rms: number
  sent: number
  home: number
  remaining: number
  returns: boolean
  aborted: boolean
  outcome: string
  uncertainty: number
  cells: number
}
const rad = Math.PI / 180
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
export const frontAt = (east: number, seed: number) =>
  6 + 4 * Math.sin(east / 35 + seed * 0.68) + 2 * Math.cos(east / 24 - seed)
export const priorAt = (east: number, s: Setup) => frontAt(east, +s.seed) - 2 * +s.age
export const proxy = (y: number, front: number) => 5 + 4 * Math.tanh((y - front) / 4)
export const homeCost = (east: number, north: number) => (Math.hypot(east, north) * 24) / 3600
export const reserve = 0.5
export function updateFix(estimate: number, variance: number, fix: number) {
  const gain = variance / (variance + 1) // one square metre of measurement noise
  return { gain, mean: estimate + gain * (fix - estimate), variance: (1 - gain) * variance }
}
function fly(s: Setup, mode: Run['mode'], link: ReturnType<typeof network>): Run {
  let north = 0,
    estimate = 0,
    angleFromEast = 0,
    used = 0,
    variance = 0,
    missed = 0,
    aborted = false
  const samples: Sample[] = []
  for (let j = 0; j <= 12; j++) {
    // Depth timeout at t = 60 s is detected before dispatching the next leg.
    if (j === 6 && s.gap === 'Lose depth') {
      aborted = true
      break
    }
    const east = 10 * j,
      front = frontAt(east, +s.seed)
    const lock = !(s.gap === 'Lose bottom lock' && j >= 4 && j <= 7)
    let correction = 0,
      fixGain = 0
    if (j > 0) {
      const target = samples[j - 1].target
      const desired = Math.atan2(clamp(target - estimate, -5, 5), 10) / rad
      for (let tick = 0; tick < 10 / +s.dt; tick++) {
        angleFromEast += +s.gain * (desired - angleFromEast) * +s.dt
        const vy = Math.tan(angleFromEast * rad) // east progress fixed at 1 m/s
        north += (vy + +s.current) * +s.dt
        estimate += (vy + (lock ? +s.current : 0)) * +s.dt
        used += ((24 + 16 * vy * vy) * +s.dt) / 3600
      }
      variance += lock ? 0.04 : 1
      if (j === 8 && s.fix === 'Acoustic fix' && link.fresh) {
        const a = updateFix(estimate, variance, north + 0.5 * Math.cos(+s.seed))
        correction = a.mean - estimate
        estimate = a.mean
        variance = a.variance
        fixGain = a.gain
      }
    }
    const chlorophyll = proxy(north, front)
    // A compatible local reader can react even if the radio or acoustic return fails.
    const previous = samples[j - 1]
    const local = s.path === 'On board'
    const available = link.match && (local || (j > 0 && link.fresh))
    const prior = priorAt(east + 10, s)
    // A shore order can use only the previous cycle's packet. The initial prior is stored aboard.
    const edge =
      local || !previous
        ? estimate + clamp(5 - chlorophyll, -3, 3)
        : previous.estimate + clamp(5 - previous.chlorophyll, -3, 3)
    const target = mode === 'Fixed' ? 0 : available ? 0.25 * prior + 0.75 * edge : prior
    if (j > 0 && !link.fresh) missed++
    samples.push({
      t: j * 10,
      east,
      north,
      estimate,
      heading: 90 - angleFromEast, // compass degrees clockwise from north
      front,
      chlorophyll,
      lock,
      fixGain,
      correction,
      sigma: Math.sqrt(variance),
      received: j > 0 && link.fresh,
      used,
      target,
      missed,
      inBand: Math.abs(north - front) <= 2,
    })
  }
  const last = samples[samples.length - 1],
    n = samples.length - 1
  const home = homeCost(last.east, last.north),
    remaining = +s.budget - last.used - home
  const returns = remaining >= reserve
  const count = samples.slice(1).filter((a) => a.inBand).length
  return {
    mode,
    samples,
    count,
    sent: n - last.missed,
    aborted,
    returns,
    home,
    remaining,
    cells: new Set(samples.slice(1).map((p) => Math.floor((p.east - 1) / 20) + ',' + Math.floor(p.north / 5))).size,
    rms: Math.sqrt(samples.slice(1).reduce((r, p) => r + (p.north - p.front) ** 2, 0) / n),
    uncertainty: last.sigma,
    outcome: aborted ? 'Depth lost · survey stopped' : !returns ? 'Below return reserve' : 'Survey complete',
  }
}
export function runPair(s: Setup) {
  const { link, holds } = inspect(s)
  if (holds.length) throw Error(holds.join(' '))
  return { fixed: fly(s, 'Fixed', link), adaptive: fly(s, 'Adaptive', link) }
}
export type Pair = ReturnType<typeof runPair>
export function decision(p: Pair) {
  if (p.adaptive.aborted) return 'Repeat after repairing depth'
  if (!p.adaptive.returns && !p.fixed.returns) return 'Shorten both routes'
  if (!p.adaptive.returns) return 'Keep the fixed line'
  if (!p.fixed.returns) return 'Use adaptive steering'
  if (p.adaptive.count === p.fixed.count) return 'No winner on sample count'
  return p.adaptive.count > p.fixed.count ? 'Use adaptive steering' : 'Keep the fixed line'
}
export const verdicts = [
  'Keep the fixed line',
  'Use adaptive steering',
  'No winner on sample count',
  'Repeat after repairing depth',
  'Shorten both routes',
]
export function riverCsv(p: Pair) {
  const rows = [
    'policy,time_s,east_m,north_m,estimate_m,sigma_m,command_north_m,front_m,chlorophyll_ug_L,received,used_Wh,in_band',
  ]
  for (const r of [p.fixed, p.adaptive])
    for (const v of r.samples.slice(1)) {
      rows.push(
        [
          r.mode,
          v.t,
          v.east,
          v.north,
          v.estimate,
          v.sigma,
          v.target,
          v.front,
          v.chlorophyll,
          +v.received,
          v.used,
          +v.inBand,
        ].join(','),
      )
    }
  return rows.join('\n') + '\n'
}
