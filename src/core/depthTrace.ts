// Independent readout for the 36 s teaching::Community replay in modules/moos.ts.
// Guard ticks occur every quarter second. At coincident timestamps the sensor
// publishes first, then the rate application (5 Hz), then the guard (4 Hz).
export const trueDepth = (t: number) => (t < 20 ? 0.6 * t : 12 - 0.3 * (t - 20))
const depthAt = (t: number) => (t === 28 ? 60 : trueDepth(t))
const lastSample = (t: number) => (t > 12 && t < 18 ? 12 : Math.floor(t * 2) / 2)

export function depthFrame(seconds: number, connected = true) {
  const tick = Math.floor(Math.max(0, Math.min(36, seconds)) * 4) / 4
  const sample = lastSample(tick)
  const depth = sample ? depthAt(sample) : null
  const age = sample ? tick - sample : null
  const recent = lastSample(Math.floor(tick * 5) / 5)
  const previous = lastSample(recent - 0.5)
  const rate = connected && previous > 0 ? (depthAt(recent) - depthAt(previous)) / (recent - previous) : null
  // The lesson's guard initializes rate to zero. That default masks a missing publisher.
  const stale = age === null || age > 2
  const jump = Math.abs(rate ?? 0) > 3
  return { tick, sample, depth, rate, age, stale, jump, ok: !stale && !jump }
}

export const narration = [
  [0, 'Watch the yellow submarine.'],
  [2.9, 'Every half second, a new depth reaches the database.'],
  [7.9, 'Two readings tell us how fast the vehicle is diving.'],
  [12, 'The sensor goes quiet.'],
  [14, 'After two seconds, the last reading goes stale.'],
  [18, 'Fresh readings arrive.'],
  [19.7, 'The guard trusts the depth again.'],
  [22.9, 'Now watch what happens as the submarine rises.'],
  [27.2, 'Sixty metres?'],
  [28.65, 'That jump is impossible.'],
  [30.8, 'Check the age of each reading, and the speed it implies.'],
] as const
