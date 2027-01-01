import type { StudyId } from './fieldStudies.ts'

export type Settings = Record<string, string>
type Field = {
  key: string
  label: string
  options?: string[]
  initial: string
  range?: [number, number, number]
  text?: boolean
}
const select = (key: string, label: string, ...options: string[]): Field => ({ key, label, options, initial: options[0] })
const slider = (key: string, label: string, value: number, min: number, max: number, step = 1): Field => ({
  key,
  label,
  range: [min, max, step],
  initial: String(value),
})
const switcher = (key: string, label: string) => select(key, label, 'No', 'Yes')
const csvExample = 'time_s,temp_C\n0,12.4\n5,\n10,13.6\n15,fault\n20,0'
export const fields: Record<StudyId, Field[]> = {
  trim: [
    slider('arm', 'Battery position from centre, positive forward (cm)', 6, -10, 10),
    select('seal', 'Simulated seal', 'Holds vacuum', 'Leak'),
    select('sensor', 'Depth check', 'Healthy', 'No reading'),
  ],
  bridge: [
    select('fault', 'Transfer', 'Copy unchanged', 'Skip conversion', 'Reset timestamp', 'Lose source name'),
    select('owners', 'Rudder command sources', 'Helm and pilot', 'Helm', 'Pilot', 'None'),
  ],
  csv: [
    select('layout', 'Field export', 'Original', 'Reordered columns'),
    { key: 'raw', label: 'Field log · CSV', initial: csvExample, text: true },
  ],
  turn: [slider('rudder', 'Rudder angle (°)', 12, -25, 25), slider('speed', 'Comparison speed (m/s)', 2, 0, 3, 0.25)],
  mail: [
    select('key', 'Helm registration', 'NAV_DEPT', 'NAV_DEPTH', 'No registration'),
    select('post', 'Sensor process', 'Running', 'Stopped'),
  ],
  loop: [
    select('command', 'Command', 'Choose the reference', '90° target', 'Compass reading', 'Current pulse'),
    select('measurement', 'Measurement', 'Choose the sensor', '90° target', 'Compass reading', 'Current pulse'),
    select('disturbance', 'Disturbance', 'Choose the external input', '90° target', 'Compass reading', 'Current pulse'),
    slider('gain', 'Feedback gain (per second)', 0.45, 0, 1, 0.05),
  ],
  pulse: [
    select('trigger', 'Trigger', 'Index changed', 'Index equals 2'),
    slider('duration', 'zig_duration (s)', 10, 2, 14),
    slider('angle', 'zig_angle (°)', 45, 10, 60, 5),
  ],
  rays: [
    slider('depth', 'Shared transmitter and receiver depth (m)', 40, 5, 100, 5),
    slider('width', 'Pulse duration (ms)', 3, 1, 10),
  ],
  shore: [
    select('route', 'Bridge from vehicle to shore', 'Missing', 'Present'),
    select('listen', 'Receiver', 'Registered', 'No registration'),
  ],
  notebook: [slider('seed', 'Run seed', 17, 1, 999), select('bias', 'Sensor bias (°C)', '0.2', '0.6')],
  check: [slider('lag', 'Candidate time constant (s)', 5, 1, 8), slider('scale', 'Candidate gain ratio', 0.8, 0.5, 1.5, 0.1)],
  validity: [
    select('claim', 'What should the simulation support?', 'Heading command sign', 'Error in a mapped front'),
    switcher('water', 'Current model included'),
    switcher('clock', 'Sensor timing included'),
    switcher('truth', 'Independent comparison data included'),
  ],
  nested: [select('link', 'Shore radio', 'Connected', 'Lost'), select('nav', 'On-board navigation', 'Fresh', 'Stale')],
  qos: [
    select('name', 'Subscriber topic', '/depth_m', '/depth'),
    select('offer', 'Writer offers', 'Best effort', 'Reliable'),
    select('request', 'Reader requests', 'Reliable', 'Best effort'),
  ],
  drift: [
    slider('gap', 'Seconds without bottom lock', 12, 0, 20, 2),
    select('fix', 'Correction after 20 s', 'Surface GPS', 'Depth only', 'Range to a beacon', 'None'),
  ],
  band: [slider('km', 'Transmission range (km)', 4, 1, 12)],
  queue: [select('priority', 'Order', 'First in, first out', 'Science first'), slider('slot', 'Slot spacing (s)', 5, 2, 10)],
  fleet: [
    slider('flow', 'New east current (m/s)', 0.4, -0.8, 0.8, 0.1),
    select('allocation', 'Remaining allocation', 'One each', 'Both to West', 'Both to East'),
    switcher('detour', 'Add a 10 s obstacle detour per active vehicle'),
  ],
  crossing: [
    slider('candidate', 'Mark the first sample across the boundary (m)', 30, 10, 100, 10),
    switcher('repeat', 'Show the return pass'),
  ],
  map: [
    slider('speed', 'Front drift east (m/min)', 2, -5, 5),
    switcher('correct', 'Translate observations to the first time'),
  ],
  bloom: [slider('age', 'Age of initial map (h)', 0, 0, 9), select('adjust', 'Use a local measurement', 'Yes', 'No')],
}
export const defaults = (key: StudyId): Settings => Object.fromEntries(fields[key].map((f) => [f.key, f.initial]))
export const loopReady = (v: Settings) =>
  v.command === '90° target' && v.measurement === 'Compass reading' && v.disturbance === 'Current pulse'
export function validSettings(id: StudyId, v: Settings) {
  return (
    !!fields[id] &&
    v &&
    Object.keys(v).length === fields[id].length &&
    fields[id].every((f) => {
      const s = v[f.key]
      if (typeof s !== 'string') return false
      if (f.options) return f.options.includes(s)
      if (f.range) {
        const [min, max, step] = f.range,
          n = Number(s),
          ticks = (n - min) / step
        return s.trim() !== '' && n >= min && n <= max && Math.abs(Math.round(ticks) - ticks) < 1e-6
      }
      return s.length <= 2400
    })
  )
}
export type Trace = { name: string; xy: [number, number][]; dots?: boolean }
export type Plot = { x: string; y: string; traces: Trace[] }
export type Trial = {
  title: string
  formula: string
  log: string[]
  plots: Plot[]
  prompt: string
  answer: string
  alternatives: string[]
  reason: string
  data?: number[][]
}
const sequence = (n: number, fn: (i: number) => number) => Array.from({ length: n }, (_, i) => fn(i))
const trace = (name: string, values: number[], step = 1): Trace => ({ name, xy: values.map((y, i) => [i * step, y]) })
const plot = (x: string, y: string, ...traces: Trace[]): Plot => ({ x, y, traces })
const rnd = (n: number, p = 2) => Number(n.toFixed(p))
const answer = (prompt: string, right: string, wrong: string, reason: string) => ({
  prompt,
  answer: right,
  alternatives: [wrong],
  reason,
})
const sum = (a: number[]) => a.reduce((s, x) => s + x, 0)
const deg = Math.PI / 180
// Both telemetry demonstrations start with this single immutable source record.
export const sample = { id: 17, t: 4, temp: 13.2, from: 'west', to: 'east' } as const
function payload() {
  const bytes = [sample.id, sample.t, Math.round(sample.temp * 10)]
  return bytes.map((x) => x.toString(16).padStart(2, '0')).join(' ')
}
export function parseLog(raw: string) {
  const [header, ...rows] = raw.trim().split(/\r?\n/)
  const names = header.split(',').map((s) => s.trim())
  const t = names.indexOf('time_s'),
    c = names.indexOf('temp_C')
  const values: [number, number][] = []
  const notes: string[] = []
  const decimal = (x: string) => /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(x) && Number.isFinite(Number(x))
  if (names.length !== 2 || t < 0 || c < 0) return { values, notes: ['Header must contain time_s and temp_C.'] }
  rows.forEach((line, i) => {
    const cols = line.split(',').map((s) => s.trim())
    const status =
      cols.length !== 2
        ? 'wrong field count'
        : !decimal(cols[t]) || Number(cols[t]) < 0
          ? 'invalid time'
          : !cols[c]
            ? 'missing temperature'
            : !decimal(cols[c])
              ? 'invalid temperature'
              : Math.abs(+cols[c]) > 100 || +cols[t] > 86400
                ? 'outside lab range'
                : ''
    if (status) notes.push('Line ' + (i + 2) + ' · ' + status)
    else values.push([Number(cols[t]), Number(cols[c])])
  })
  return { values, notes }
}
// A pure replay with a named generator, a fresh state and no hidden workspace inputs.
export function compare(seed: number, bias: number) {
  let state = seed
  return Array.from({ length: 8 }, (_, i) => {
    state = (1664525 * state + 1013904223) >>> 0
    const ref = rnd(12 + i / 10)
    return [i * 10, ref, rnd(ref + bias + state / 4294967296 - 0.5)]
  })
}
export const engine = 'Nautilus comparison 1 · LCG32 · no external numerical packages'
export function notebookFile(v: Settings) {
  return {
    engine,
    seed: +v.seed,
    bias: +v.bias,
    columns: ['distance_m', 'reference_C', 'sensor_C'],
    rows: compare(+v.seed, +v.bias),
  }
}
export function replayNotebook(text: string): Settings {
  const obj = JSON.parse(text)
  const v = { seed: String(obj?.seed), bias: String(obj?.bias) }
  if (
    !validSettings('notebook', v) ||
    obj.engine !== engine ||
    JSON.stringify(obj.columns) !== JSON.stringify(notebookFile(v).columns) ||
    JSON.stringify(obj.rows) !== JSON.stringify(notebookFile(v).rows)
  )
    throw Error('The seed, version or columns cannot reproduce these rows.')
  return v
}
// Both the dockside exercise and the river trial use this same simulated trim fixture.
export function trimCheck(v: Settings) {
  const torque = -2 * 9.81 * (+v.arm / 100)
  const pitch = Math.atan(torque / 12) / deg
  const clear = validSettings('trim', v) && Math.abs(pitch) <= 2 && v.seal === 'Holds vacuum' && v.sensor === 'Healthy'
  return { torque, pitch, clear }
}

export function experiment(key: StudyId, v: Settings, raw?: number[][]): Trial {
  if (!validSettings(key, v)) throw Error('Invalid experiment settings')
  switch (key) {
    case 'trim': {
      const { torque, pitch, clear } = trimCheck(v)
      const angle = sequence(17, (i) => pitch * (1 - Math.exp(-i / 3)))
      return {
        title: clear ? 'Virtual preflight passed' : 'Hold the virtual launch',
        formula:
          'Net vertical force = 0 N. The 2 kg battery shifts within the hull. Its moment is −2 × 9.81 × arm in metres. Equilibrium pitch = atan(moment / 12 N·m). Positive pitch lifts the bow.',
        log: [
          'Centred battery · 0°',
          'Shifted battery · ' + rnd(torque) + ' N·m · ' + rnd(pitch) + '° equilibrium',
          'Limit ±2° · ' + v.seal + ' · ' + v.sensor,
        ],
        plots: [
          plot(
            'Time (s)',
            'Pitch (°)',
            trace('Shifted', angle, 0.5),
            trace(
              'Centred',
              angle.map(() => 0),
              0.5,
            ),
          ),
        ],
        ...answer(
          'Can this inspection be signed off?',
          clear ? 'Yes' : 'No',
          clear ? 'No' : 'Yes',
          'All three conditions must pass. A level hull cannot compensate for a simulated leak or a missing depth reading.',
        ),
      }
    }
    case 'bridge': {
      const name = v.fault === 'Lose source name' ? 'unknown' : 'pressure_A',
        t = v.fault === 'Reset timestamp' ? 8 : 5
      const depth = v.fault === 'Skip conversion' ? 640 : 6.4
      const valid = depth === 6.4 && name === 'pressure_A' && t === 5
      const owner = v.owners === 'Helm' || v.owners === 'Pilot'
      const ok = valid && owner
      return {
        title: ok ? 'One writer · command accepted' : 'Rudder command withheld',
        formula: '640 cm ÷ 100 = 6.4 m. At 8 s this observation is 3 s old. Only the receipt time may change in transit.',
        log: [
          'pressure_A → 640 cm at 5 s',
          'Adapter → NAV_DEPTH = ' + depth + ' m · ' + name + ' at ' + t + ' s',
          'Input ' + (valid ? 'intact' : 'changed') + ' · ' + v.owners + ' → ' + (owner ? 'one writer' : 'ownership fault'),
        ],
        plots: [],
        ...answer(
          'Is a new command authorised?',
          ok ? 'Yes' : 'No',
          ok ? 'No' : 'Yes',
          !valid
            ? 'Compare the value, time and sensor identity before granting authority.'
            : owner
              ? 'One identified controller owns the output.'
              : 'Both zero and two writers fail the one-owner check.',
        ),
      }
    }
    case 'csv': {
      const input =
        v.layout === 'Original'
          ? v.raw
          : v.raw
              .split('\n')
              .map((line) => line.split(',').reverse().join(','))
              .join('\n')
      const { values, notes } = parseLog(input)
      const n = values.length,
        mean = n ? rnd(sum(values.map((p) => p[1])) / n, 3) : null
      return {
        title: mean === null ? 'No usable measurements' : mean + ' °C mean · ' + n + ' accepted',
        formula:
          'Add valid temperatures and divide by the number of valid rows. Allow 0 to 86,400 s and −100 to 100 °C in this training file.',
        log: [
          input.split('\n')[0],
          ...notes.slice(0, 6),
          ...(notes.length > 6 ? ['Additional rejected rows · ' + (notes.length - 6)] : []),
        ],
        plots: n ? [plot('Time (s)', 'Temperature (°C)', { name: 'Observed', xy: values, dots: true })] : [],
        ...answer(
          'How many values belong in the denominator?',
          String(n),
          String(n + 1),
          'The parser uses column names. It counts measured zeros and excludes missing or malformed rows. With no valid rows the mean is undefined.',
        ),
      }
    }
    case 'turn': {
      const paths: Trace[] = []
      const rates = [1, +v.speed].map((u, j) => {
        const name = (j ? 'Trial ' : 'Base ') + u + ' m/s'
        const rate = sequence(49, (i) => 0.35 * u * +v.rudder * (1 - Math.exp((-i * 0.25) / 2)))
        let east = 0,
          north = 0,
          psi = 0
        const xy: [number, number][] = [[0, 0]]
        for (let i = 1; i < rate.length; i++) {
          psi += rate[i] * 0.25 * deg
          east += 0.25 * u * Math.sin(psi)
          north += 0.25 * u * Math.cos(psi)
          xy.push([east, north])
        }
        paths.push({ name, xy })
        return trace(name, rate, 0.25)
      })
      const ends = rates.map((x) => x.xy[48][1])
      const faster = Math.abs(ends[1]) > Math.abs(ends[0])
      return {
        title: rnd(ends[0]) + ' vs ' + rnd(ends[1]) + ' °/s',
        formula:
          'Yaw rate = 0.35 × speed × rudder angle × (1 − exp(−t/2)). Here 0.35 is a fitted teaching gain per metre. Integrate in 0.25 s steps. Positive yaw turns clockwise from north.',
        log: paths.map((p) => p.name + ' · east ' + rnd(p.xy[48][0]) + ' m · north ' + rnd(p.xy[48][1]) + ' m'),
        plots: [plot('Time (s)', 'Yaw rate (°/s)', ...rates), plot('East (m)', 'North (m)', ...paths)],
        ...answer(
          'Is the magnitude of the trial rate higher at 12 s?',
          faster ? 'Yes' : 'No',
          faster ? 'No' : 'Yes',
          'Compare magnitudes. A negative rate turns to port. At zero speed this fin produces no yaw. At zero rudder both runs go straight.',
        ),
      }
    }
    case 'mail': {
      const sent = v.post === 'Running',
        arrived = sent && v.key === 'NAV_DEPTH'
      return {
        title: arrived ? 'Helm received 6.4 m' : sent ? 'Scope has data, helm is silent' : 'No depth publication',
        formula:
          'pAntler training.moos starts the configured community. uXMS training.moos NAV_DEPTH observes that key. These lines show a simulated launch with one post.',
        log: [
          '0.0 s · pAntler → MOOSDB, uXMS and helm started',
          '0.2 s · helm → ' + (v.key === 'No registration' ? 'no Register call' : 'Register("' + v.key + '", 0)'),
          '1.0 s · ' + (sent ? 'depth → Notify("NAV_DEPTH", 6.4)' : 'depth process stopped'),
          '1.1 s · uXMS → ' + (sent ? 'NAV_DEPTH = 6.4 · source depth' : 'no value'),
          '1.2 s · OnNewMail → ' + (arrived ? 'NAV_DEPTH = 6.4' : 'no depth message'),
        ],
        plots: [],
        ...answer(
          'What is the first issue to address?',
          !sent ? 'Publisher stopped' : !arrived ? 'Missing or wrong registration' : 'No issue',
          'Reboot the database',
          'The database is reachable. ' +
            (!sent
              ? 'Restore the publisher before debugging delivery.'
              : !arrived
                ? 'The scope proves publication. Register the exact NAV_DEPTH key in the helm.'
                : 'Both clients received the first post.'),
        ),
        alternatives: ['Publisher stopped', 'Missing or wrong registration', 'No issue'].filter(
          (x) => x !== (!sent ? 'Publisher stopped' : !arrived ? 'Missing or wrong registration' : 'No issue'),
        ),
      }
    }
    case 'loop': {
      const gain = loopReady(v) ? +v.gain : 0.45
      let open = 90,
        closed = 90
      const a = [90],
        b = [90]
      for (let i = 0; i < 40; i++) {
        const gust = i >= 6 && i < 12 ? 3 : 0
        open += 0.5 * gust
        closed += 0.5 * (gust + gain * (90 - closed))
        a.push(open)
        b.push(closed)
      }
      const returns = Math.abs(90 - closed) < 1
      return {
        title: 'Final closed-loop error ' + rnd(90 - closed) + '°',
        formula:
          'Every 0.5 s, add (disturbance rate + gain × heading error) × 0.5 to the heading. The open loop holds its original rudder. The disturbance adds 3°/s from 3 to 6 s.',
        log: ['Command · 90°', 'Final open loop · ' + rnd(open) + '°', 'Final compass · ' + rnd(closed) + '°'],
        plots: [
          plot(
            'Time (s)',
            'Heading (°)',
            trace('Open', a, 0.5),
            trace('Closed', b, 0.5),
            trace(
              'Target',
              a.map(() => 90),
              0.5,
            ),
          ),
        ],
        ...answer(
          'Does the closed loop finish within 1°?',
          returns ? 'Yes' : 'No',
          returns ? 'No' : 'Yes',
          'The measured error drives the correction. With zero gain the two traces coincide. A disturbance can leave a lasting offset with no feedback.',
        ),
      }
    }
    case 'pulse': {
      const triggers = sequence(7, (i) => i + 4).filter((t) => (v.trigger === 'Index changed' ? t === 4 : true))
      const starts = triggers.map((t) => t + 5),
        until = starts[starts.length - 1] + Number(v.duration)
      const prefs = sequence(33, (t) =>
        starts.some((s) => t >= s && t < s + Number(v.duration)) ? 90 + Number(v.angle) : 90,
      )
      return {
        title: starts.length + ' activation' + (starts.length === 1 ? '' : 's') + ' for one crossing',
        formula:
          'WPT_INDEX changes from 1 to 2 at 4 s. The test watches through 10 s. Each trigger schedules VIEW_RANGE_PULSE and a ZigLeg preference five seconds later. Overlaps extend the preference.',
        log: [
          ...starts.map((t) => t + ' s · Pulse 4 s · ZigLeg ' + v.duration + ' s'),
          until + ' s · survey preference resumes at 90°',
        ],
        plots: [plot('Time (s)', 'Preference (°)', trace('Heading', prefs))],
        ...answer(
          'How many activations should a single crossing produce?',
          'One',
          'One per clock tick',
          'Remember the previous index. Equality is still true on later ticks, so it creates extra activations and delays the return.',
        ),
      }
    }
    case 'rays': {
      const direct = 500 / 1.5,
        reflection = Math.hypot(500, 2 * Number(v.depth)) / 1.5,
        gap = reflection - direct
      const shape = (t: number) => Math.exp(-4 * Math.log(2) * (t / Number(v.width)) ** 2)
      const values = sequence(321, (i) => shape(i / 8 - 6) + 0.65 * shape(i / 8 - 6 - gap))
      const separate = gap > Number(v.width)
      return {
        title: rnd(gap) + ' ms path delay',
        formula:
          'At 1,500 m/s sound travels 1.5 m per millisecond. The direct path is 500 m. Reflect the receiver across the surface to get the second distance √(500² + (2 × depth)²) m.',
        log: [
          'Direct · ' + rnd(direct) + ' ms',
          'Surface path · ' + rnd(reflection) + ' ms',
          'Width at half height · ' + v.width + ' ms',
        ],
        plots: [
          plot('Time from first peak (ms)', 'Envelope', { name: 'Hydrophone', xy: values.map((y, i) => [i / 8 - 6, y]) }),
        ],
        ...answer(
          'Is the echo more than one pulse width later?',
          separate ? 'Yes' : 'No',
          separate ? 'No' : 'Yes',
          'A delayed copy may form a second peak. Closely spaced arrivals can merge. A pulse-width comparison is a guide, not a detector.',
        ),
      }
    }
    case 'shore': {
      const sent = v.route === 'Present',
        got = sent && v.listen === 'Registered'
      const last = !sent ? 'Sender database' : !got ? 'Receiver database' : 'Receiving application'
      return {
        title: got ? 'Sample 17 delivered' : 'Sample 17 missing at the consumer',
        formula:
          'Follow the same three payload bytes as the queue exercise. A bridge translates the local variable name. Trace each step in order before changing a route.',
        log: [
          '4.0 s · west → NODE_MESSAGE_LOCAL · ' + payload(),
          sent ? '4.1 s · pShare → shore NODE_MESSAGE' : '4.1 s · no outgoing pShare bridge',
          sent ? '4.2 s · uFldNodeComms → east' : 'Shore received nothing',
          sent ? '4.3 s · uFldMessageHandler → SCI_TEMP = 13.2' : 'East database empty',
          got ? '4.4 s · subscriber logged 17' : 'East subscriber has no sample',
        ],
        plots: [],
        ...answer(
          'Which step last succeeded?',
          last,
          '',
          'A local post is visible even with no shore route. A receiver can also miss a delivered value through lack of registration.',
        ),
        alternatives: ['Sender database', 'Receiver database', 'Receiving application'].filter((x) => x !== last),
      }
    }
    case 'notebook': {
      const data = raw ?? compare(Number(v.seed), Number(v.bias))
      const residual = data.map((row) => row[2] - row[1])
      const bias = rnd(sum(residual) / data.length, 3)
      return {
        title: 'Mean signed residual ' + bias + ' °C',
        data,
        formula:
          'For each location take sensor minus reference. Average those differences. The same seed regenerates the same noise sequence in a fresh calculation.',
        log: [engine, 'Seed ' + v.seed + ' · injected bias ' + v.bias + ' °C', data.length + ' raw samples · 10 m spacing'],
        plots: [
          plot(
            'Distance (m)',
            'Temperature (°C)',
            trace(
              'Reference',
              data.map((r) => r[1]),
              10,
            ),
            trace(
              'Sensor',
              data.map((r) => r[2]),
              10,
            ),
          ),
        ],
        ...answer(
          'What must be kept to verify this comparison?',
          'Raw data, generator version and seed',
          'Only the image',
          'A chart loses precision and carries no record of the random inputs. Rebuild from the exported rows and check them against the declared generator.',
        ),
      }
    }
    case 'check': {
      const step = (lag: number, k: number) => sequence(81, (i) => 5 * k * (1 - Math.exp((-i * 0.5) / lag)))
      const ref = step(3, 1),
        model = step(+v.lag, +v.scale),
        delta = model.map((x, i) => x - ref[i])
      const stats = (lag: number, k: number) =>
        rnd((2 * 1.5) / (5 * k * deg)) + ' m diameter · ' + rnd(Math.log(9) * lag) + ' s rise'
      return {
        title: 'Peak absolute residual ' + rnd(Math.max(...delta.map(Math.abs))) + ' °/s',
        formula:
          'Both runs hold 1.5 m/s with a 10° rudder step. Steady rate = 5°/s × gain ratio. Diameter = 2 × speed / rate in radians per second. For a first-order response the 10–90% rise time is ln(9) × the time constant.',
        log: [
          'Reference · ' + stats(3, 1),
          'Candidate · ' + stats(+v.lag, +v.scale),
          'Signed residual at 5 s · ' + rnd(delta[10]) + ' °/s',
        ],
        plots: [
          plot('Time (s)', 'Yaw rate (°/s)', trace('Reference', ref, 0.5), trace('Candidate', model, 0.5)),
          plot('Time (s)', 'Residual (°/s)', trace('Difference', delta, 0.5)),
        ],
        ...answer(
          'What does zero residual establish?',
          'Agreement for this synthetic test',
          'Field validation',
          'Matching two calculations tests agreement under the chosen inputs. Comparison with independent measurements would add evidence about the vehicle.',
        ),
      }
    }
    case 'validity': {
      const ok = v.claim === 'Heading command sign' || [v.water, v.clock, v.truth].every((x) => x === 'Yes')
      return {
        title: ok ? 'Minimum comparison available' : 'Evidence incomplete',
        formula:
          'The baseline contains the rudder sign convention and a yaw response. The survey claim also requires environmental forcing, observation times and an independent reference.',
        log: [
          'Heading response · included',
          'Current · ' + v.water,
          'Observation times · ' + v.clock,
          'Reference · ' + v.truth,
        ],
        plots: [],
        ...answer(
          'Can the chosen comparison begin?',
          ok ? 'Yes' : 'No',
          ok ? 'No' : 'Yes',
          'A sign test only asks whether a positive correction turns the expected way. A map error needs a reference at the same positions and times.',
        ),
      }
    }
    case 'nested': {
      const nav = v.nav === 'Fresh',
        link = v.link === 'Connected'
      return {
        title: nav ? 'Local helm active' : 'Local hold requested',
        formula:
          'Shore sends intent. The local helm retains the last accepted route and checks navigation age at every tick.',
        log: [
          'Shore → ' + (link ? 'new survey plan' : 'radio lost × cached plan'),
          'Navigation → ' + (nav ? 'fresh fix' : 'stale fix') + ' → on-board helm',
          ...[1, 2, 3].map(
            (i) =>
              i +
              ' s · ' +
              (nav ? 'local survey active · avoidance available' : 'position-dependent survey suspended · hold requested'),
          ),
        ],
        plots: [],
        ...answer(
          'Can the survey issue a fresh heading?',
          nav ? 'Yes' : 'No',
          nav ? 'No' : 'Yes',
          'Losing shore freezes new instructions. Losing the local fix removes the position needed to steer along a route.',
        ),
      }
    }
    case 'qos': {
      const name = v.name === '/depth_m',
        match = v.request === 'Best effort' || v.offer === 'Reliable'
      const issue = !name ? 'Topic mismatch' : !match ? 'Reliability mismatch' : 'Delivered'
      return {
        title: issue,
        formula:
          'First match the exact stream name. Then check the writer offers at least the reliability the reader requests.',
        log: [
          'depth_sensor → /depth_m · 6.4 m at 5 s · ' + v.offer,
          'control ← ' + v.name + ' · ' + v.request,
          !name
            ? 'No matching topic'
            : !match
              ? 'Topic found · incompatible endpoints'
              : 'Matched · 6.4 m received in this run',
        ],
        plots: [],
        ...answer(
          'What happened to this observation?',
          issue,
          '',
          'Best effort can match a best-effort reader. Reliable delivery can serve either reader in this simplified model. Matching does not prove delivery on a lossy link.',
        ),
        alternatives: ['Topic mismatch', 'Reliability mismatch', 'Delivered'].filter((x) => x !== issue),
      }
    }
    case 'drift': {
      const truth = sequence(31, (i) => i)
      const dead = truth.map((t) => 1.15 * t)
      let east = 0
      const track = truth.map((t) => {
        if (t > 0) east += t <= +v.gap ? 1.15 : 1
        if (t === 20 && v.fix === 'Surface GPS') east += 0.8 * (20 - east)
        return east
      })
      const recovered = v.fix === 'Surface GPS' && +v.gap > 0
      return {
        title: 'Final east error ' + rnd(track[30] - 30) + ' m',
        formula:
          'True speed is 1 m/s. A biased speed adds 0.15 m/s while bottom lock is missing. On restoration the DVL stops additional drift. A surface fix at 20 s removes 80% of the position error.',
        log: [
          'Unaided final error · ' + rnd(dead[30] - 30) + ' m',
          'At 20 s · ' + v.fix,
          'A single range has no bearing. Depth supplies no east fix.',
        ],
        plots: [plot('Time (s)', 'East (m)', trace('Truth', truth), trace('Dead reckoning', dead), trace('Aided', track))],
        ...answer(
          'Did the selected fix remove existing east error?',
          recovered ? 'Yes' : 'No',
          recovered ? 'No' : 'Yes',
          'Only the surface fix corrects an accumulated east offset here. Without any dropout the offset was zero. A range needs extra geometry or assumptions.',
        ),
      }
    }
    case 'band': {
      const strength = (d: number) => sequence(40, (i) => -20 * Math.log10(d) - 0.002 * (i + 1) ** 2 * d)
      const width = (a: number[]) => a.filter((x) => x >= a[0] - 3).length
      const trial = strength(+v.km),
        base = strength(1)
      const spectrum = (name: string, data: number[]): Trace => ({ name, xy: data.map((y, i) => [i + 1, y]) })
      return {
        title: width(trial) + ' kHz useful width · ' + rnd(+v.km / 1.5) + ' s one way',
        formula:
          'Transmit the same 1 J over forty 1 kHz bins each time. For d in km and f in kHz, relative received level in dB = −20 log₁₀(d) − 0.002 f² d. Count bins within 3 dB of this run’s peak.',
        log: [
          '1 km reference · ' + width(base) + ' kHz',
          'Trial peak · ' + rnd(trial[0]) + ' dB relative to source bin',
          'Travel time · distance ÷ 1.5 km/s',
        ],
        plots: [plot('Frequency (kHz)', 'Relative dB', spectrum('1 km', base), spectrum('Trial', trial))],
        ...answer(
          'Would a shorter packet reduce propagation time?',
          'No',
          'Yes',
          'Shortening a packet can reduce airtime. Range and sound speed determine the time for any one bit to cross.',
        ),
      }
    }
    case 'queue': {
      const period = +v.slot,
        scheduled = period * Math.ceil(5 / period)
      const order = v.priority === 'Science first' ? ['Sample', 'Status'] : ['Status', 'Sample']
      const slot = scheduled + period * order.indexOf('Sample'),
        age = slot + (3 * 8) / 80 + 1 - sample.t
      const ok = age <= 7
      return {
        title: ok ? 'Within age and byte limits' : 'Missed the 7 s age limit',
        formula:
          'Two records are ready at 5 s. Use one slot each, 80 bit/s, 1 s propagation. Each message has a 4-byte budget. Science payload = sample ID, sample second and temperature in tenths of a degree.',
        log: [
          'Sample 17 · 4 s · ' + sample.temp + ' °C → hex ' + payload(),
          ...order.map(
            (name, i) => scheduled + period * i + ' s · ' + name + (name === 'Status' ? ' · 4 bytes' : ' · 3 bytes'),
          ),
          'Total 7 bytes · sample age ' + rnd(age) + ' s = ' + slot + ' + 24/80 + 1 − 4',
        ],
        plots: [],
        ...answer(
          'Does the sample meet both limits?',
          ok ? 'Yes' : 'No',
          ok ? 'No' : 'Yes',
          'Both messages fit. Age includes waiting, sending and propagation, so a compact sample can still arrive late.',
        ),
      }
    }
    case 'fleet': {
      const flow = +v.flow
      const allocation =
        v.allocation === 'One each' ? [[30], [70]] : v.allocation === 'Both to West' ? [[30, 70], []] : [[], [70, 30]]
      const times = allocation.map((jobs, i) => {
        let start = i * 100,
          t = 0
        const list = jobs.length ? [...jobs, start] : []
        for (const x of list) {
          const d = x - start
          t += Math.abs(d) / (1 + Math.sign(d) * flow)
          start = x
        }
        return t + (jobs.length && v.detour === 'Yes' ? 10 : 0)
      })
      const ok = Math.max(...times) <= 100
      return {
        title: (ok ? 'All recovered' : 'Late return') + ' · ' + rnd(Math.max(...times)) + ' s',
        formula:
          'Two earlier visits are complete. From docks at 0 and 100 m, visit targets at 30 and 70 m and return. Water speed is 1 m/s. Eastward ground speed is 1 + current, westward speed magnitude is 1 − current. Allow 100 s.',
        log: allocation
          .map(
            (jobs, i) => (i ? 'East' : 'West') + ' → ' + (jobs.join(' → ') || 'stay') + ' → dock · ' + rnd(times[i]) + ' s',
          )
          .concat('Two remaining visits assigned once · ' + times.filter((t) => t > 100).length + ' late vehicles'),
        plots: [],
        ...answer(
          'Does every boat recover on time?',
          ok ? 'Yes' : 'No',
          ok ? 'No' : 'Yes',
          'Check the slowest round trip, including any detour. A favourable outward current also slows the return.',
        ),
      }
    }
    case 'crossing': {
      const first = [11, 11, 11, 14, 11, 11, 14, 14, 14, 14, 14],
        back = [11, 11, 11, 11, 11, 11, 14, 14, 14, 14, 14]
      const j = +v.candidate / 10,
        repeat = v.repeat === 'Yes'
      const agrees = (a: number[]) => a[j - 1] < 12.5 && a[j] > 12.5 && a[j + 1] > 12.5
      const found = repeat && agrees(first) && agrees(back)
      const tracks = [trace('First', first, 10)]
      if (repeat) tracks.push(trace('Return', back, 10))
      tracks.push({ name: 'Marker', xy: [[j * 10, first[j]]], dots: true })
      return {
        title: found ? 'Repeated transition' : 'Candidate unconfirmed',
        formula:
          'Mark the first sample above 12.5 °C after a colder sample. Require a second warm sample and the same transition on a return line plotted in the original direction.',
        log: [
          'Marker · ' + v.candidate + ' m',
          'First pass · ' + (agrees(first) ? 'persistent' : 'fails persistence'),
          'Return · ' + (!repeat ? 'not run' : agrees(back) ? 'matches' : 'no match'),
        ],
        plots: [plot('Distance (m)', 'Temperature (°C)', ...tracks)],
        ...answer(
          'Is this marker supported by two passes?',
          found ? 'Yes' : 'No',
          found ? 'No' : 'Yes',
          'The 30 m spike vanishes. Only the step at 60 m persists for a second sample and recurs on the return.',
        ),
      }
    }
    case 'map': {
      const times = [0, 5, 10, 15],
        d = +v.speed,
        fix = v.correct === 'Yes'
      const observed = times.map((t) => 50 + d * t)
      const plots: Trace[] = times.map((t, i) => ({
        name: t + ' min',
        xy: [
          [-30, i * 20],
          [130, i * 20],
        ],
      }))
      plots.push({ name: 'Front', xy: observed.map((x, i) => [x - (fix ? times[i] * d : 0), i * 20]) })
      const lean = d !== 0 && !fix
      return {
        title: lean ? 'Time appears as tilt' : 'North–south boundary',
        formula:
          'Each transect is 20 m farther north and 5 min later. Crossing east = 50 m + drift × time. Subtract drift × time to express all positions at launch.',
        log: times.map((t, i) => t + ' min · ' + observed[i] + ' m east · ' + i * 20 + ' m north'),
        plots: [plot('East (m)', 'North (m)', ...plots)],
        ...answer(
          'Does the displayed line lean?',
          lean ? 'Yes' : 'No',
          lean ? 'No' : 'Yes',
          'The true line stays parallel to north. Motion between samples produces the apparent slope. At zero drift there is no distortion.',
        ),
      }
    }
    case 'bloom': {
      const prior = 7 - +v.age
      const value = (x: number, y: number) => Math.exp(-((x - 7) ** 2 + (y - 4) ** 2) / 4)
      const run = (adaptive: boolean) => {
        let x = 0,
          y = 0
        let patrol = 0
        const pts: [number, number][] = [[x, y]]
        for (let i = 0; i < 16; i++) {
          if (i < 4) y++
          else if (!adaptive) {
            if (i >= 12) y--
            else x++
          }
          // A threshold observation starts a short repeat line in the current
          // direction. No optimiser sees the true peak or a future sample.
          else if (v.adjust === 'Yes' && (patrol > 0 || value(x, y) >= 0.5)) {
            x += patrol++ % 2 === 0 ? 1 : -1
          } else x += x < prior ? 1 : x > prior ? -1 : 1
          pts.push([x, y])
        }
        return pts
      }
      const fixed = run(false),
        adaptive = run(true)
      const score = (list: [number, number][]) => list.filter(([x, y]) => value(x, y) >= 0.5).length
      const a = score(adaptive),
        b = score(fixed)
      const result = a > b ? 'Adaptive' : a < b ? 'Fixed' : 'Tie'
      return {
        title: 'Fixed ' + b + ' · adaptive ' + a + ' bloom samples',
        formula:
          'Both surveys start at (0,0) and spend 16 Wh on sixteen one-cell steps. One cell is 10 m. The present peak is at (7,4). The prior moves west by one cell per hour of age. Count readings at or above 0.5.',
        log: [
          'Previous peak · (' + prior + ',4)',
          'Present field · exp(−distance² / 4) in cells',
          'After four steps north, the fixed route goes east then south. The adaptive route seeks the prior. With local correction enabled, a positive detection starts a one-cell repeat line.',
          'Each sample is counted, including revisits. Recovery energy is outside this short comparison.',
        ],
        plots: [
          plot(
            'East (cells)',
            'North (cells)',
            { name: 'Fixed', xy: fixed },
            { name: 'Adaptive', xy: adaptive },
            { name: 'Peak', xy: [[7, 4]], dots: true },
            { name: 'Prior', xy: [[prior, 4]], dots: true },
          ),
        ],
        ...answer(
          'Which survey recorded more bloom samples?',
          result,
          '',
          'Equal energy does not guarantee better science. A stale map may lead to repeated visits to empty water. Counting revisits favours concentration over spatial coverage.',
        ),
        alternatives: ['Fixed', 'Adaptive', 'Tie'].filter((x) => x !== result),
      }
    }
  }
}
