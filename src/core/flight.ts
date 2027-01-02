import { smallExperiment } from './repairs.ts'
// Local analytical fixtures for the short instrument trials. Simulation seconds only.
import { adapter } from './controller.ts'
import type { Files } from './lessons.ts'

export type Event = [label: string, from: number, to: number]
export type Trial = {
  query: string
  answer: string | number
  unit?: string
  alternative?: string
  why: string
  events?: Event[]
  shape?: 'range' | 'compass' | 'score' | 'timeline' | 'feedback'
  values?: number[]
}
export const signedTurn = (target: number, measured: number) => {
  // Same half-turn choice as std::remainder for compass headings in [0,360).
  const raw = target - measured
  return raw > 180 ? raw - 360 : raw < -180 ? raw + 360 : raw
}
export function exchange(rate = 400, metres = 1500, request = 800, reply = 200, process = 0.25) {
  const leg = metres / 1500,
    sent = request / rate,
    received = sent + leg,
    ready = received + process,
    first = ready + leg,
    last = first + reply / rate
  const events: Event[] = [
    ['Send request', 0, sent],
    ['Last bit travels', sent, received],
    ['Process', received, ready],
    ['First bit travels', ready, first],
    ['Receive reply', first, last],
  ]
  return { received, first, last, events }
}
export function windows(start = 1, guard = 0, distance = 750) {
  const from = start + distance / 1500
  const events: Event[] = [
    ['A received', 1, 2],
    ['B received', from, from + 1],
  ]
  if (guard) events.push(['Keep clear', 2, 2 + guard])
  return {
    events,
    overlap: Math.max(0, Math.min(2, from + 1) - Math.max(1, from)),
    earliest: 2 + guard - distance / 1500,
  }
}
export const ranking = (target: number, options = [358, 0, 12]) =>
  options
    .map((heading) => ({ heading, score: 180 - Math.abs(signedTurn(target, heading)) }))
    .sort((a, b) => b.score - a.score)
export function flight(n: number, change = false, seed = 0): Trial | undefined {
  const d = change ? seed : 0
  switch (n) {
    case 24:
    case 116: {
      const [e, north] =
        n === 24 ? (change ? (d ? [5 + 2 * d, -24] : [-6, 8]) : [30, 40]) : change ? [3 + d, 4 + 2 * d] : [-6, 8]
      const range = Math.hypot(e, north)
      return {
        query:
          (n === 24
            ? 'From Nautilus to the target'
            : change
              ? 'An unmodelled current has shifted the surfacing fix from the predicted point'
              : 'Surfacing fix minus predicted position') +
          ' · east ' +
          e +
          ' m, north +'.replace(' +', north < 0 ? ' ' : ' +') +
          north +
          ' m. ' +
          (n === 24
            ? 'How long is the direct route? Which path would adding both legs measure?'
            : 'How large is the error? What if the east sign flips?'),
        answer: range,
        unit: 'm',
        shape: 'range',
        values: [e, north],
        why:
          'The two legs total ' +
          (Math.abs(e) + Math.abs(north)) +
          ' m. Their squares sum to ' +
          (e * e + north * north) +
          ' m². Take the square root to get metres. Reflecting the endpoint changes bearing but preserves both squares.',
      }
    }
    case 52:
    case 98: {
      const [h, target] =
        n === 52
          ? change
            ? [5 + (d % 85), 355 - (d % 85)]
            : [359, 1]
          : change
            ? [d % 2 ? 200 : 20, d % 2 ? 20 : 200]
            : [358, 3]
      return {
        shape: 'compass',
        values: [h, target],
        query:
          'Compass ' +
          h +
          '° → target ' +
          target +
          '°. Give the shortest signed turn. Clockwise is positive. At exactly half a turn keep the sign of target minus reading.',
        answer: signedTurn(target, h),
        unit: '°',
        why:
          'Raw subtraction gives ' +
          (target - h) +
          '°. Where does the number on the compass reset? Remove a full turn only outside [−180°, +180°]. Swap the arguments to reverse direction.',
      }
    }
    case 97: {
      const h = change ? 92 + d * 2 : 84
      return {
        shape: 'feedback',
        values: [70, h, 90, 0.6],
        query:
          'Hold 90°. First reading 70°, then ' +
          (change ? 'a gust pushes the compass to ' : '') +
          h +
          '°. What signed error should drive the second command?',
        answer: signedTurn(90, h),
        unit: '°',
        why: 'The previous 20° error belongs to the first sample. Subtract the latest compass reading from 90°. With gain 0.6, a frozen 12° rudder pulse ignores that change.',
      }
    }
    case 99: {
      const t = change ? 345 - d : 5
      return {
        shape: 'feedback',
        values: [5, 355, t, 0.5],
        query:
          'The compass now reads 355°. ' +
          (change ? 'The target jumps to ' : 'Target ') +
          t +
          '°. Gain 0.5 degrees of rudder per degree of error, limit ±30°. What rudder angle follows?',
        answer: signedTurn(t, 355) * 0.5,
        unit: '°',
        why: 'Wrap the signed error first, then multiply by 0.5. Reversing the error reverses the demand. With zero gain both commands are zero. The course editor also uses normalised demand, in fractions of full rudder.',
      }
    }
    case 124: {
      const t = change ? 359 - d : 1
      return {
        query:
          'Choose between 358°, 0° and 12° for a target of ' +
          t +
          '°. Score = 180 minus absolute shortest turn in degrees. Which heading wins?',
        answer: ranking(t)[0].heading,
        unit: '°',
        shape: 'score',
        values: [t],
        why: 'Distance wraps at north. Compare the two gaps to explain why 358° beats 12°.',
      }
    }
    case 115: {
      const distance = 1500 + 300 * d
      return change
        ? {
            query:
              'Synchronised clocks show a one-way travel time of ' +
              distance / 1500 +
              ' s. At 1,500 m/s, what is the range?',
            answer: distance,
            unit: 'm',
            why: 'This is one leg. Only a round trip needs halving after removing any turnaround.',
          }
        : {
            query:
              'Range 1,500 m. Sound speed 1,500 m/s. Instant reply and zero packet duration. Can a reply arrive in one second? Give its arrival time from launch.',
            shape: 'timeline',
            answer: 2,
            unit: 's',
            events: [
              ['Outbound', 0, 1],
              ['Return', 1, 2],
            ],
            why: 'One second gets the pulse to the other modem. A reply must cross the water again.',
          }
    }
    case 147: {
      const rate = change ? 800 + 200 * d : 400
      const { last, events } = exchange(rate)
      return {
        shape: 'timeline',
        values: [rate],
        query:
          'Fixed 1,500 m at 1,500 m/s. Send 800 bits at ' +
          rate +
          ' bit/s. Wait 0.25 s after full receipt. Return 200 bits at the same rate. No losses, contention or overhead. When does the last reply bit arrive?',
        answer: last,
        unit: 's',
        events,
        why:
          'Two seconds accounts only for propagation. The first bit starts the reply window. Its last bit arrives another 200 ÷ ' +
          rate +
          ' seconds later. Change rate and compare the widths.',
      }
    }
    case 152: {
      const guard = change ? +(0.2 + 0.05 * d).toFixed(2) : 0
      const { earliest, events } = windows(1, guard)
      return {
        shape: 'timeline',
        values: [guard],
        query:
          'Sound travels at 1,500 m/s. One receiver, one-second packets. A at 1,500 m sends at 0 s. B at 750 m sends at 1 s. How early can B start to arrive after A with a ' +
          guard +
          ' s guard? Touching endpoints are safe.',
        answer: earliest,
        unit: 's',
        events,
        why: 'Compare arrivals, not sends. A occupies [1, 2) s. B initially occupies [1.5, 2.5) s, overlapping by 0.5 s. Subtract B’s half-second travel from the end of the protected interval.',
      }
    }
  }
}
export function assess(trial: Trial, response: string) {
  const raw = response.trim().replaceAll('−', '-')
  if (typeof trial.answer === 'string') return { ok: response === trial.answer, clue: trial.why }
  const match = raw.match(/^([+-]?(?:\d+\.?\d*|\.\d+))\s*(.*)$/)
  const value = Number(match?.[1])
  const unit = match?.[2]
  const ok = Number.isFinite(value) && Math.abs(trial.answer - value) <= 0.005000001
  if (!match || (unit && unit !== trial.unit))
    return {
      ok: false,
      clue:
        'Check the unit. Enter a number in ' +
        trial.unit +
        '. ' +
        (unit?.includes('²') ? 'A squared distance needs a square root.' : ''),
    }
  if (trial.shape === 'range' && value === Math.round(trial.answer ** 2) && !ok)
    return { ok, clue: 'That matches the sum of the squares. Is it measured in metres or square metres?' }
  if (trial.shape === 'compass' && Math.abs(value) > 180)
    return { ok, clue: 'That follows the long arc through south. Where does the number on the compass reset?' }
  if (trial.shape === 'feedback' && value === 20 && !ok)
    return { ok, clue: '20° matches the old measurement. Read the second sample and recompute the error.' }
  if (trial.shape === 'timeline' && trial.events?.length === 5 && !ok) {
    if (value === 2)
      return { ok, clue: 'That covers only the two propagation legs. Include transmission and processing.' }
    if (value === trial.events[4][1])
      return { ok, clue: 'You have the first reply bit. How long until all 200 bits arrive?' }
  }
  return { ok, clue: trial.why }
}
// Run saved student code, in the same sandbox as the assessed workspace. No writes to the project.
export function flightFiles(n: number, trial: Trial, source: Files): Files {
  const [x, y] = trial.values!
  const body = n === 116 ? '#include "range.cpp"\n' : adapter(source['steer.cpp'])
  const expression =
    n === 116
      ? 'distanceTo(' + x + ',' + y + '),distanceTo(' + -x + ',' + y + ')'
      : '30*rudder(5,355),30*rudder(355,5),30*rudder(90,70),30*rudder(90,84),30*rudder(' + trial.values![2] + ',355)'
  return {
    ...source,
    'main.cpp':
      '#include <cstdio>\n' +
      body +
      '\nint main(){double results[]={' +
      expression +
      '}; for(double value: results) std::printf("@row|%.8f\\n",value); }',
  }
}

// An injected fault always starts on a separate set of inputs. The two
// controllers run from the same initial conditions with only the rule changed.
export function faultTrace(n: number, corrected: boolean) {
  const simulate = (fix: boolean) => {
    switch (n) {
      case 24:
        return fix ? Math.hypot(-3, 4) : Math.abs(-3) + 4
      case 52:
        return fix ? signedTurn(1, 359) : 1 - 359
      case 97:
        return 90 - (fix ? 84 : 70)
      case 98:
        return fix ? signedTurn(3, 358) : signedTurn(358, 3)
      case 99:
        return fix ? 0 * signedTurn(5, 355) : 5
      case 115:
        return ((1.2 - (fix ? 0.2 : 0.1)) * 1500) / 2
      case 116:
        return Math.hypot(6 - (fix ? 6 : 0), 8)
      case 124:
        return Math.abs(fix ? signedTurn(1, 358) : 1 - 358)
      case 147:
        return fix ? exchange().last : exchange().first
      case 152:
        return fix ? windows().overlap : Math.max(0, 1 - 1)
    }
  }
  const known: Record<number, [string, number]> = {
    24: ['Direct distance', 5],
    52: ['Shortest turn', 2],
    97: ['Current heading error', 6],
    98: ['Signed error', 5],
    99: ['Rudder at zero gain', 0],
    115: ['One-way range', 750],
    116: ['Residual distance', 8],
    124: ['Heading gap', 3],
    147: ['Last reply bit', 4.75],
    152: ['Reception overlap', 0.5],
  }
  const before = simulate(false),
    after = simulate(corrected),
    reference = known[n]
  if (before === undefined || after === undefined || !reference) return smallExperiment(n, corrected)
  const [measure, goal] = reference
  const unit = n >= 147 ? 's' : [24, 115, 116].includes(n) ? 'm' : '°'
  return { before: +before.toFixed(4), after: +after.toFixed(4), goal, measure, unit }
}
