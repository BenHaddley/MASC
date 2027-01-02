// Reversible, deterministic counterexamples for the instrument checks.
// An action selects a rule. Recreate all state for both runs and compare the
// resulting observable against a separately specified reference measurement.
// These small examples never execute a shell or publish to an external vehicle.
type Reading = string | number
const rounded = (v: Reading) => (typeof v === 'number' ? +v.toFixed(4) : v)
const norm = (e: number, n: number) => Math.hypot(e, n)
const deg = (r: number) => (r * 180) / Math.PI
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length
const rms = (v: number[]) => Math.sqrt(mean(v.map((x) => x * x)))
const unique = (v: unknown[]) => new Set(v).size
const decide = (ok: boolean) => (ok ? 'yes' : 'no')
export function smallExperiment(n: number, repair: boolean) {
  const check = (measure: string, goal: Reading, run: (fixed: boolean) => Reading, unit = '') => ({
    measure,
    unit,
    goal: rounded(goal),
    before: rounded(run(false)),
    after: rounded(run(repair)),
  })
  switch (n) {
    // Tank and commissioning
    case 1:
      return check('Samples returned after a 20 m dive and surfacing', 2, (f) => {
        let stored = 0,
          delivered = 0
        for (const depth of [20, 20, 0])
          if (depth > 0) {
            if (f) stored++
          } else delivered += stored
        return delivered
      })
    case 2:
      return check('Rudder mesh channel', 'yaw', (f) => ['temperature', 'yaw'][Number(f)])
    case 3:
      return check(
        'Net upward force after adding 0.2 kg from neutral',
        -1.962,
        (f) => (50 - (50 + (f ? 0.2 : -0.2))) * 9.81,
        'N',
      )
    case 4:
      return check('Net force at 3 m/s', -10, (f) => 8 + (f ? -1 : 1) * 2 * 3 ** 2, 'N')
    case 5:
      return check('Normalised moment at rest, deflection 5°', 0, (f) => 5 * (f ? 0 ** 2 : 1))
    case 6:
      return check('Second steering error', 6, (f) => 90 - [70, 84][f ? 1 : 0], '°')
    case 7:
      return check('GNSS age five seconds into the dive', 5, (f) => 8 - (f ? 3 : 8), 's')
    case 8:
      return check('Charge after planned run', 20, (f) => 100 - 40 * ((100 - (f ? 20 : 0)) / 40), 'Wh')
    case 9:
      return check('Can sample after recovery without a reset?', 'no', (f) => {
        const blocked = f && ['transit', 'return', 'recovered'].includes('return')
        return decide(!blocked)
      })
    case 10:
      return check('Valid visits in replay B, B', 0, (f) =>
        ['B', 'B'].reduce((i, g) => i + Number(!f || g === ['A', 'B'][i]), 0),
      )
    // A training shell, with virtual files and statuses.
    case 11:
      return check('Ready with a banner but no executable?', 'no', (f) =>
        decide([true, false, false].slice(0, f ? 3 : 1).every(Boolean)),
      )
    case 12:
      return check(
        'Files in index',
        1,
        (f) => ['tank.moos', ...Array(19).fill('run.log')].filter((name) => !f || name === 'tank.moos').length,
      )
    case 13:
      return check(
        'Warning events',
        1,
        (f) =>
          ['INFO DEPTH_WARN', 'DEPTH_WARN 12'].filter((line) =>
            f ? line.split(' ')[0] === 'DEPTH_WARN' : line.includes('DEPTH_WARN'),
          ).length,
      )
    case 14:
      return check(
        'Resolved from a shell in /tmp',
        '/project/configs/base.ini',
        (f) => new URL('../../configs/base.ini', f ? 'file:///project/missions/tank/' : 'file:///tmp/').pathname,
      )
    case 15:
      return check('Committed paths', 'gain.ini', (f) =>
        ['gain.ini', 'run.log'].filter((path) => !f || path.endsWith('.ini')).join(', '),
      )
    case 16:
      return check(
        'Failure phase with main.o built',
        'link',
        (f) => ['compile', 'link'][Number(f && ['main.o'].length > 0)],
      )
    case 17:
      return check('Can the clean build supply both objects?', 'yes', (f) =>
        decide(['tank', 'depth'].every((obj) => (f ? ['tank', 'depth'] : ['tank']).includes(obj))),
      )
    case 18:
      return check('New log samples kept', 3, (f) => {
        const tree = { controller: 2, log: 3 }
        Object.assign(tree, f ? { controller: 1 } : { controller: 1, log: 0 })
        return tree.log
      })
    // C++ value, flow, state and interface examples
    case 19:
      return check('Second vehicle ID', 'M09', (f) => ['M01', 'M09'][f ? 1 : 0])
    case 20:
      return check('Displayed depth', 2.75, (f) => (f ? 2.75 : Math.trunc(2.75)), 'm')
    case 21:
      return check(
        'Tick duration after 4 m sample',
        0.05,
        (f) => {
          const state = { dt: 0.05, depth: 0 }
          state[f ? 'depth' : 'dt'] = 4
          return state.dt
        },
        's',
      )
    case 22:
      return check('Average speed for 7 m over 2 s', 3.5, (f) => (f ? 7 / 2 : Math.trunc(7 / 2)), 'm/s')
    case 23:
      return check('Division attempted for time zero?', 'no', (f) => decide(!f || [0].some((t) => t > 0)))
    case 25:
      return check('Low-energy alarm at the 20% limit', 'yes', (f) => decide(f ? 20 <= 20 : 20 < 20))
    case 26:
      return check('Depth 8 m, age 6 s. Accept?', 'no', (f) =>
        decide([8 >= 0 && 8 <= 50, 6 < 2][f ? 'every' : 'some'](Boolean)),
      )
    case 27:
      return check('State after one arrival', 'Sample', (f) => ['Transit', 'Sample', 'Return'][f ? 1 : 2])
    case 28:
      return check('Iterations with N = 3', 3, (f) => {
        let i = 0
        while (f ? i < 3 : i <= 3) i++
        return i
      })
    case 29:
      return check('Preview of an empty route', 'empty', (f) => {
        const ids: number[] = []
        return f && !ids.length ? 'empty' : (ids[0] ?? 'invalid read')
      })
    case 30:
      return check('First zero-based index above 15°C', 0, (f) => {
        const hits = [16, 17, 10].map((v, i) => (v > 15 ? i : -1)).filter((i) => i >= 0)
        return hits[f ? 0 : hits.length - 1]
      })
    case 31:
      return check(
        'Range received by caller',
        5,
        (f) => {
          const out = { printed: 0, returned: 0 }
          out[f ? 'returned' : 'printed'] = norm(3, 4)
          return out.returned
        },
        'm',
      )
    case 32:
      return check('A counter after resetting B', 4, (f) => {
        const a = { ticks: 4 },
          b = f ? { ticks: 1 } : a
        b.ticks = 0
        return a.ticks
      })
    case 33:
      return check(
        'Fin at caller',
        6,
        (f) => {
          const caller = { fin: 0 }
          const parameter = f ? caller : { ...caller }
          parameter.fin = 6
          return caller.fin
        },
        '°',
      )
    case 34:
      return check('Acquisition time in packet', 7, (f) => [7, 11][f ? 0 : 1], 's')
    case 35:
      return check('Corrected probe A', 9, (f) => 10 - [1, 2][f ? 0 : 1])
    case 36:
      return check('Resolved symbol?', 'yes', (f) =>
        decide(['depth(' + (f ? 'double' : 'int') + ')'].includes('depth(double)')),
      )
    case 37:
      return check('Member on the next tick', 7, (f) => {
        const state = { demand: 0 }
        const slot = f ? state : { demand: 0 }
        slot.demand = 7
        return state.demand
      })
    case 38:
      return check('Retained sample stamp', 9, (f) => [9, 5].reduce((t, s) => (f ? Math.max(s, t) : s)), 's')
    // Python records and plotting
    case 39:
      return check(
        'Unit attached to the second observation',
        '°C',
        (f) =>
          [
            ['2', 'm'],
            ['12', '°C'],
          ][f ? 1 : 0][1],
      )
    case 40:
      return check('Valid values returned', 5, (f) => {
        const log = [1, 2, null, 4, 5, 6]
        return (f ? log.filter((v) => v !== null).slice(-5) : log.slice(-5).filter((v) => v !== null)).length
      })
    case 41:
      return check(
        'Surface values retained',
        1,
        (f) => [0, undefined].filter((v) => (f ? v !== undefined : !!v)).length,
      )
    case 42:
      return check(
        'Temperature reported for −10°C',
        263.15,
        (f) => {
          const t = -10
          return t < (f ? -273.15 : 0) ? 'rejected' : t + 273.15
        },
        'K',
      )
    case 43:
      return check(
        'Sorted times',
        '1, 2, 10',
        (f) => ['1', '10', '2'].sort(f ? (a, b) => +a - +b : undefined).join(', '),
        's',
      )
    case 44:
      return check('Raw rows left after deduplication', 3, (f) => {
        const raw = ['A1', 'B1', 'B1']
        const working = f ? raw.slice() : raw
        working.pop()
        return raw.length
      })
    case 45:
      return check('Ratio of second plot interval to first', 3.5, (f) => {
        const x = f ? [0, 2, 9] : [0, 1, 2]
        return (x[2] - x[1]) / (x[1] - x[0])
      })
    case 46:
      return check('Mean immediately before a 0 to 9 step', 0, (f) => mean([0, 0, 0, 9].slice(f ? 0 : 1, f ? 3 : 4)))
    case 47:
      return check('Saving for a cost drop from 10 to 8', 20, (f) => (100 * (10 - 8)) / (f ? 10 : 8), '%')
    case 48:
      return check('Samples plotted for run C', 8, (f) => ({ B: 20, C: 8 })[f ? 'C' : 'B'])
    // Forces, dimensions, integration
    case 49:
      return check('One knot', 1852 / 3600, (f) => (f ? 1852 : 1000) / 3600, 'm/s')
    case 50:
      return check('Eastward bearing', 90, (f) => deg(f ? Math.atan2(10, 0) : Math.atan2(0, 10)), '°')
    case 51:
      return check('Unit east component at 90°', 1, (f) => Math.sin(90 * (Math.PI / 180) ** (f ? 1 : 2)))
    case 53:
      return check('Ground velocity north', 2, (f) => 2 + [1, 0][f ? 1 : 0], 'm/s')
    case 54:
      return check('East velocity for 2 m/s due north', 0, (f) => 2 * (f ? Math.sin(0) : Math.cos(0)), 'm/s')
    case 55:
      return check('Freshwater depth', 10, (f) => (98.1 * (f ? 1000 : 1)) / (1000 * 9.81), 'm')
    case 56:
      return check('Resultant thrust', 6, (f) => 10 + (f ? -4 : 4), 'N')
    case 57:
      return check('Elapsed time, dt = 0.5 s', 2, (f) => 0.5 * (f ? 4 : 2), 's')
    case 58:
      return check('Battery draw for a minute at 60 W', 1, (f) => (60 * 60) / (f ? 3600 : 1), 'Wh')
    case 59:
      return check('Aft moment at −0.5 m and 10 N', -5, (f) => 10 * (f ? -0.5 : Math.abs(-0.5)), 'N m')
    case 60:
      return check('Start misalignment for a 0.25 s tick', 0, (f) => Math.abs((f ? 0 : 1) * 0.25 - 0), 's')
    // Hydrodynamics and validation
    case 61:
      return check('Yaw channel after a unit pulse', 1, (f) => {
        const v = { sway: 0, yaw: 0 }
        v[f ? 'yaw' : 'sway']++
        return v.yaw
      })
    case 62:
      return check('Displaced freshwater mass', 50, (f) => 0.05 * (f ? 1000 : 1025), 'kg')
    case 63:
      return check('Restoring moment, stiffness 1 N m per degree, +2° tilt', -2, (f) => (f ? -1 : 1) * 2, 'N m')
    case 64:
      return check('Weight of 20 kg with 20 kg added inertia', 196.2, (f) => (20 + (f ? 0 : 20)) * 9.81, 'N')
    case 65:
      return check('Drag at −2 m/s with coefficient 1 kg/m', 4, (f) => -Math.abs(-2) * (f ? -2 : 2), 'N')
    case 66:
      return check(
        '63.2% threshold for 200 to 300 rpm',
        263.2,
        (f) => {
          const initial = f ? 200 : 0
          return initial + 0.632 * (300 - initial)
        },
        'rpm',
      )
    case 67:
      return check('Difference in commanded angle between trials', 0, (f) => Math.abs((f ? 2 : 5) - 2), '°')
    case 68:
      return check('Comparison time offset', 0, (f) => (f ? 2 : 4) - 2, 's')
    case 69:
      return check('East displacement in 100 s', 30, (f) => (0.3 + (f ? 0 : 0.3)) * 100, 'm')
    case 70:
      return check(
        'Diameter from 12 m radius with a 6 m straight entry',
        24,
        (f) => (2 * Math.PI * 12 + (f ? 0 : 6)) / Math.PI,
        'm',
      )
    case 71:
      return check(
        'Usable coefficients at 0, 1 and 2 m/s with a 0.1 m/s cutoff',
        2,
        (f) => [0, 1, 2].filter((v) => !f || v > 0.1).map((v) => 8 / v ** 2).length,
      )
    case 72:
      return check(
        'Validation IDs also in training',
        0,
        (f) => ['B'].filter((id) => (f ? ['A'] : ['A', 'B']).includes(id)).length,
      )
    // A single posting path through the simulated middleware.
    case 73:
      return check('Source recorded at helm', 'sensor', (f) => ['sensor', 'MOOSDB', 'helm'][f ? 0 : 1])
    case 74:
      return check('Connected community', 'Nautilus', (f) => ({ 9000: 'Nautilus', 9001: 'neighbour' })[f ? 9000 : 9001])
    case 75:
      return check(
        'Publisher of the recorded NAV_DEPTH sample',
        'pSim',
        (f) => ({ post: 'pSim', view: 'uXMS' })[f ? 'post' : 'view'],
      )
    case 76:
      return check(
        'Deliveries of NAV_DEPTH',
        1,
        (f) => ['NAV_DEPTH'].filter((key) => key === (f ? 'NAV_DEPTH' : 'NAV_DEPT')).length,
      )
    case 77:
      return check('Monitor on client list?', 'yes', (f) =>
        decide((f ? ['sim', 'monitor'] : ['sim']).includes('monitor')),
      )
    case 78:
      return check(
        'Replayed source times',
        '3, 5, 8',
        (f) => {
          const log = [3, 8, 5]
          return (f ? log.sort((a, b) => a - b) : log).join(', ')
        },
        's',
      )
    case 79:
      return check('Relays before the two-hop stop', 2, (f) => {
        let mail = f ? 'PING' : '',
          count = 0
        while (mail && count < 2) {
          mail = mail === 'PING' ? 'PONG' : 'PING'
          count++
        }
        return count
      })
    case 80:
      return check('Post-reconnect depth deliveries', 1, (f) => {
        const subscriptions = new Set(['DEPTH'])
        subscriptions.clear()
        if (f) subscriptions.add('DEPTH')
        return Number(subscriptions.has('DEPTH'))
      })
    case 81:
      return check(
        'Depth commands from temperature-only mail',
        0,
        (f) => ['TEMP'].filter((key) => !f || key === 'NAV_DEPTH').length,
      )
    case 82:
      return check('Publications at one tick', 1, (f) => {
        const cache = new Map()
        ;[2, 4, 5, 6, 7].forEach((d, i) => cache.set(f ? 'latest' : i, d))
        return cache.size
      })
    case 83:
      return check('60 ms callback, sample age 0.1 s', 'overrun', (f) => {
        const duration = 0.06,
          age = 0.1
        return age > 2 ? 'stale' : duration > 1 / 20 ? (f ? 'overrun' : 'stale') : 'ready'
      })
    case 84:
      return check('Accept 5metres as one number?', 'no', (f) =>
        decide(Number.isFinite((f ? Number : parseFloat)('5metres'))),
      )
    case 85:
      return check(
        'Reported age at 3 s for four identical fresh values',
        0,
        (f) => {
          const log = [3, 3, 3, 3]
          let stamp = 0
          log.forEach((v, t) => {
            if (f || v !== log[t - 1]) stamp = t
          })
          return 3 - stamp
        },
        's',
      )
    case 86:
      return check('Fresh immediately after a 3 s dropout, age limit 2 s?', 'no', (f) => decide(3 - (f ? 0 : 3) <= 2))
    case 87:
      return check(
        'Subscribers reachable from sensor',
        2,
        (f) =>
          ['plotter', 'logger'].map((s) => (f ? ['probe', s] : [s, 'probe'])).filter(([src]) => src === 'probe').length,
      )
    case 88:
      return check(
        'Installed executable count',
        1,
        (f) => ['depth_monitor'].filter((name) => (f ? ['depth_monitor'] : ([] as string[])).includes(name)).length,
      )
    case 89:
      return check('Absolute pressure', 101325, (f) => 101.325 * (f ? 1000 : 1), 'Pa')
    case 90:
      return check('Samples over 2 simulated seconds at 2× with 0.2 s period', 10, (f) =>
        Math.round((f ? 2 : 2 / 2) / 0.2),
      )
    case 91:
      return check('Displayed sample time', 8, (f) => [8, 6].reduce((prev, t) => (f ? Math.max(prev, t) : t)), 's')
    case 92:
      return check(
        'New legs after cancellation',
        0,
        (f) => ['dispatch'].filter(() => !(f && ['cancel'].includes('cancel'))).length,
      )
    case 93:
      return check('Compatible with best-effort writer?', 'yes', (f) => {
        const offered = 0,
          requested = f ? 0 : 1
        return decide(offered >= requested)
      })
    case 94:
      return check('Timer rate after changing 0.1 s to 0.2 s', 5, (f) => 1 / (f ? 0.2 : 0.1), 'Hz')
    case 95:
      return check('Replayed gap from 3 s to 8 s at 2×', 5, (f) => (8 - 3) / (f ? 1 : 2), 's')
    case 96:
      return check(
        'Active actuator writers',
        1,
        (f) => ['helm', 'bridge'].filter((name) => !f || name === 'helm').length,
      )
    // Feedback and estimation
    case 100:
      return check(
        'Overshoot for target 30°',
        2,
        (f) => Math.max(...[0, 22, 32, 30].map((h) => (f ? Math.max(0, h - 30) : Math.abs(h - 30)))),
        '°',
      )
    case 101:
      return check(
        'Mean signed error in the settled pair, trace 60°, 4°, 4°',
        4,
        (f) => mean([60, 4, 4].slice(f ? 1 : 0)),
        '°',
      )
    case 102:
      return check(
        'Constant 2° error over 3 s at 2 Hz',
        6,
        (f) =>
          Array(6)
            .fill(2)
            .reduce((s, e) => s + e * (f ? 0.5 : 1), 0),
        'degree-seconds',
      )
    case 103:
      return check(
        'Integral after a −2° error for 1 s at the upper limit 10',
        8,
        (f) => 10 + (f ? -2 : 0),
        'degree-seconds',
      )
    case 104:
      return check(
        'Rate for a 10° setpoint step, steady compass over 1 s',
        0,
        (f) => {
          const h = [30, 30],
            target = [30, 40]
          const y = f ? h : target
          return y[1] - y[0]
        },
        '°/s',
      )
    case 105:
      return check('Settled within 5% of the target 10 in four samples?', 'no', (f) => {
        const trace = [0, 0, 0, 0]
        return decide(f ? trace.some((y) => Math.abs(y - 10) <= 0.5) : rms(trace) === 0)
      })
    case 106:
      return check('Signed depth correction at unity gain', -1, (f) => (f ? 5 - 6 : 6 - 5), 'm')
    case 107:
      return check(
        'Through-water estimate at 2 m/s over ground and +0.5 m/s current',
        1.5,
        (f) => 2 - (f ? 0.5 : 0),
        'm/s',
      )
    case 108:
      return check('Distinct actuator channels for speed and depth', 2, (f) =>
        unique(['throttle', f ? 'planes' : 'throttle']),
      )
    case 109:
      return check('Age of last surface fix after 10 s without reception', 10, (f) => 10 - (f ? 0 : 10), 's')
    case 110:
      return check(
        'Inferred bias from 358° reference to 2° measured',
        4,
        (f) => {
          const diff = 2 - 358
          return f ? diff - 360 * Math.round(diff / 360) : diff
        },
        '°',
      )
    case 111:
      return check('Corrected stationary drift, bias 0.2°/s over 60 s', 0, (f) => (0.2 + (f ? -0.2 : 0.2)) * 60, '°')
    case 112:
      return check('Velocity drift for 0.1 m/s² over 20 s at 2 Hz', 2, (f) => 40 * 0.1 * (f ? 0.5 : 1), 'm/s')
    case 113:
      return check('Surface gauge pressure', 0, (f) => 101 - (f ? 1 : 2) * 101, 'kPa')
    case 114:
      return check(
        'Valid bottom-track readings in lock, gap, lock',
        2,
        (f) => [1, null, 2].filter((v) => !f || v !== null).length,
      )
    case 117:
      return check(
        'Interpolated position for stamp 1 s delivered at 2 s on a 0–10 m, 2 s track',
        5,
        (f) => (10 * (f ? 1 : 2)) / 2,
        'm',
      )
    case 118:
      return check('Combined independent deviation', 5, (f) => (f ? Math.sqrt(3 ** 2 + 4 ** 2) : 3 + 4), 'm')
    case 119:
      return check(
        'Fused position for 10 m and 20 m, variances 1 and 4',
        12,
        (f) => {
          const w = f ? [1, 1 / 4] : [1, 4]
          return (10 * w[0] + 20 * w[1]) / (w[0] + w[1])
        },
        'm',
      )
    case 120:
      return check(
        'Posterior variance for prior 4 and measurement variance 2',
        4 / 3,
        (f) => (f ? 4 * (1 - 4 / (4 + 2)) : 4 + 2),
        'm²',
      )
    case 121:
      return check('Accept 4 m innovation with combined σ = 5 m at a three-sigma gate?', 'yes', (f) =>
        decide(4 <= 3 * (f ? 5 : 1)),
      )
    case 122:
      return check(
        'Use of hidden truth during an outage',
        0,
        (f) => ['velocity', 'truth', 'compass'].filter((key) => key === 'truth' && !f).length,
        'reads',
      )
    // Behaviours, priorities and mission events
    case 123:
      return check(
        'Winning heading with the 90° behaviour disabled',
        45,
        (f) =>
          [
            { heading: 45, enabled: true, weight: 2 },
            { heading: 90, enabled: false, weight: 3 },
          ]
            .filter((x) => !f || x.enabled)
            .sort((a, b) => b.weight - a.weight)[0].heading,
        '°',
      )
    case 125:
      return check('Score of a candidate with utilities 2 and 4 and weights 3 and 1', 10, (f) => 2 * (f ? 3 : 1) + 4)
    case 126:
      return check(
        'Final easting after a 5 m edit to waypoint 2',
        20,
        (f) => [0, 10, 20].map((x, i) => x + (i === 1 || (!f && i === 2) ? 5 : 0))[2],
        'm',
      )
    case 127:
      return check(
        'Elapsed time on the third loiter tick',
        20,
        (f) => {
          let entry: number | undefined
          for (const t of [5, 15, 25]) if (entry === undefined || !f) entry = t
          return 25 - entry!
        },
        's',
      )
    case 128:
      return check('Arrival messages during ten consecutive inside ticks', 1, (f) => {
        let inside = false,
          count = 0
        for (const r of Array(10).fill(2)) {
          if (r < 5 && (!f || !inside)) count++
          inside = r < 5
        }
        return count
      })
    case 129:
      return check(
        'Expiry for one event at 0 s repeated at 3 s, lifetime 5 s',
        5,
        (f) => {
          const seen = new Set()
          let expires = 0
          for (const t of [0, 3]) {
            if (f && seen.has(42)) continue
            seen.add(42)
            expires = t + 5
          }
          return expires
        },
        's',
      )
    case 130:
      return check(
        'Active peers after stamp 2 arrives at 12 s, lifetime 5 s',
        0,
        (f) => [2].filter((stamp) => 12 - (f ? stamp : 12) < 5).length,
      )
    case 131:
      return check(
        'Residual for a vehicle 6 m east with a half-error correction',
        3,
        (f) => 6 + 0.5 * (f ? -6 : 6),
        'm east',
      )
    case 132:
      return check('Mode at 8% battery after a new request, recovery threshold 10%', 'recover', (f) => {
        let mode = 8 < 10 ? 'recover' : 'transit'
        if (!f || mode !== 'recover') mode = 'sample'
        return mode
      })
    case 133:
      return check('Bottles used on visits to 7, 8 and 7', 2, (f) => {
        const visits = [7, 8, 7]
        return f ? unique(visits) : visits.length
      })
    case 134:
      return check(
        'Active heading commands while loitering',
        1,
        (f) => ['transit', 'loiter'].filter((m) => !f || m === 'loiter').length,
      )
    // Propagation and acoustics
    case 135:
      return check('Travel time over 1500 m', 1, (f) => 1500 / (f ? 1500 : 343), 's')
    case 136:
      return check('Wavelength for 1 kHz at 1500 m/s', 1.5, (f) => 1500 / (1 * (f ? 1000 : 1)), 'm')
    case 137:
      return check('Level change for doubled pressure', 6.0206, (f) => (f ? 20 : 10) * Math.log10(2), 'dB')
    case 138:
      return check('Pressure at 0.2 V for a 0.1 V/Pa sensor', 2, (f) => (f ? 0.2 / 0.1 : 0.2 * 0.1), 'Pa')
    case 139:
      return check('Noise RMS after doubling ±1 V', 2, (f) => rms([1, -1].map((v) => v * (f ? 2 : 1))), 'V')
    case 140:
      return check(
        'Number of finite log-loss readings in the plotted series',
        3,
        (f) => [0, 1, 10].map((r) => 20 * Math.log10(f ? Math.max(1, r) : r)).filter(Number.isFinite).length,
      )
    case 141:
      return check('Absorption at 1 dB/km over 500 m', 0.5, (f) => (1 * 500) / (f ? 1000 : 1), 'dB')
    case 142:
      return check(
        'Variables changed in temperature sweep',
        1,
        (f) => [10, 33].filter((v, i) => v !== [12, f ? 33 : 35][i]).length,
      )
    case 143:
      return check('Angle for a ray normal to a horizontal surface', 0, (f) => deg(Math.acos(f ? 1 : 0)), '°')
    case 144:
      return check(
        'Signed inclination after reversing vertical component',
        -45,
        (f) => deg(Math.atan2(f ? -1 : Math.abs(-1), 1)),
        '°',
      )
    case 145:
      return check('Distinct sends in direct and reflected paths of packet 7', 1, (f) => {
        const arrivals = [7, 7]
        return f ? unique(arrivals) : arrivals.length
      })
    case 146:
      return check(
        'Detected arrival above 0.5 amplitude',
        20,
        (f) => {
          const peaks = [
            { t: 20, a: 0.6 },
            { t: 50, a: 1 },
          ].filter((x) => x.a > 0.5)
          return peaks.sort((a, b) => (f ? a.t - b.t : b.a - a.a))[0].t
        },
        'ms',
      )
    // Packet framing and shared links
    case 148:
      return check('Payload rate for 100 bits in 1 s with 20 header bits', 80, (f) => (100 - (f ? 20 : 0)) / 1, 'bit/s')
    case 149:
      return check('Origin ID after relays 43 and 44', 42, (f) =>
        [43, 44].reduce((origin, relay) => (f ? origin : relay), 42),
      )
    case 150:
      return check('Unique codes for 401 levels', 401, (f) =>
        unique(Array.from({ length: 401 }, (_, i) => i % 2 ** (f ? Math.ceil(Math.log2(401)) : 8))),
      )
    case 151:
      return check('Complete two-bit words only in 00111?', 'no', (f) => decide(!f || '00111'.length % 2 === 0))
    case 153:
      return check(
        'Extra sends before the 4.75 s response with 0.25 s margin',
        0,
        (f) => [f ? 4.75 + 0.25 : 2].filter((t) => t < 4.75).length,
      )
    case 154:
      return check(
        'Retained acquisition after stamps 7 then 4 arrive',
        7,
        (f) => [7, 4].reduce((last, next) => (f ? Math.max(last, next) : next)),
        's',
      )
    case 155:
      return check(
        'Capacity left after 95 bit/s payload and 10 bit/s headers',
        -5,
        (f) => 100 - 95 - (f ? 10 : 0),
        'bit/s',
      )
    case 156:
      return check('Deliveries for report IDs 1, 2, 2 and 3', 3, (f) => {
        const ids = [1, 2, 2, 3]
        return f ? unique(ids) : ids.length
      })
    // Fleet routing and resource accounting
    case 157:
      return check('Retained depth channels at shore', 2, (f) =>
        unique(['A', 'B'].map((id) => (f ? id + '_' : '') + 'DEPTH')),
      )
    case 158:
      return check('Database reached by peer A', 'shore', (f) => {
        const hosts = { localhost: 'A', base: 'shore' }
        return hosts[f ? 'base' : 'localhost']
      })
    case 159:
      return check('Recipients of a unicast to B', 1, (f) => ['B', 'C', 'D'].filter((id) => !f || id === 'B').length)
    case 160:
      return check(
        'Matched consumer subscriptions for NAV_DEPTH',
        1,
        (f) => ['NAV_DEPTH'].filter((key) => key === (f ? 'NAV_DEPTH' : 'NAVDEPTH')).length,
      )
    case 161:
      return check('Owner of station 3 after sorting the route', 'A', (f) => {
        const jobs = [
          { id: 3, owner: 'A' },
          { id: 1, owner: 'B' },
        ]
        const sorted = [...jobs].sort((a, b) => a.id - b.id)
        return (f ? sorted : jobs)[sorted.findIndex((j) => j.id === 3)].owner
      })
    case 162:
      return check(
        'Outstanding after issuing a command and receiving no arrival',
        1,
        (f) => [{ sent: true, visited: false }].filter((x) => !(f ? x.visited : x.sent)).length,
      )
    case 163:
      return check('Separation of 20 m passes with 25% overlap', 15, (f) => 20 * (f ? 1 - 0.25 : 0.25), 'm')
    case 164:
      return check('Reports retained for B7 then A7', 2, (f) =>
        unique(['B7', 'A7'].map((name) => (f ? name : name.slice(1)))),
      )
    case 165:
      return check(
        'Energy on return with 15 Wh, 10 Wh home cost and optional 5 Wh job, reserve 5 Wh',
        5,
        (f) => 15 - 10 - (!f || 15 - 10 - 5 >= 5 ? 5 : 0),
        'Wh',
      )
    case 166:
      return check('Ratio of evaluated areas for two search strategies', 1, (f) => ((f ? 50 : 100) * 40) / (50 * 40))
    // Ocean observations, inference and decisions
    case 167:
      return check('Salinity provenance from conductivity, temperature and pressure', 'derived', (f) => {
        const probes = ['conductivity', 'temperature', 'pressure']
        if (!f) probes.push('salinity')
        return probes.includes('salinity') ? 'direct' : 'derived'
      })
    case 168:
      return check(
        'Steepest section for 3°C over 10 m then 2°C over 1 m',
        2,
        (f) =>
          [
            [3, 10],
            [2, 1],
          ]
            .map(([d, h], i) => ({ i: i + 1, score: d / (f ? h : 1) }))
            .sort((a, b) => b.score - a.score)[0].i,
      )
    case 169:
      return check('Station 6 m east after reversing a 10 m line', 6, (f) => (f ? 10 - 4 : -6), 'm east')
    case 170:
      return check('Held-out residual for observed 12 and predicted 10', 2, (f) => (f ? 12 : 10) - 10)
    case 171:
      return check('Confident decision for a tie at 0.5 with required gap 0.1?', 'no', (f) =>
        decide(Math.abs(0.5 - 0.5) >= (f ? 0.1 : 0)),
      )
    case 172:
      return check(
        'Waiting time for an idle server with 1 s service',
        0,
        (f) => {
          const arrival = 2,
            start = Math.max(0, arrival)
          return (f ? start : start + 1) - arrival
        },
        's',
      )
    case 173:
      return check(
        'False positive rate for one false alarm among two negatives and eight positives',
        50,
        (f) => (100 * 1) / (f ? 2 : 2 + 8),
        '%',
      )
    case 174:
      return check('Cost of one miss at 5 and one false alarm at 1', 6, (f) => 1 * (f ? 5 : 1) + 1)
    case 175:
      return check(
        'Distance in standard deviations for 50 cm error with 0.25 m spread',
        2,
        (f) => 50 / ((f ? 100 : 1) * 0.25),
      )
    case 176:
      return check('Variance after receiving the same unit-variance observation twice', 1, (f) => {
        const ids = [4, 4]
        return 1 / (f ? unique(ids) : ids.length)
      })
    case 177:
      return check('Excess evaluations in a 200-proposal trial with a warm start', 0, (f) => (f ? 200 : 400) - 200)
    case 178:
      return check('Distinct next stations across identical observations with different hidden peaks', 1, (f) =>
        unique([2, 5].map((hidden) => (f ? 3 : hidden))),
      )
    // Safety decisions and the research expedition
    case 179:
      return check(
        'Threshold drift across runs covering 81% and 88%',
        0,
        (f) => {
          const thresholds = [81, 88].map((result) => (f ? 80 : result))
          return thresholds[1] - thresholds[0]
        },
        'percentage points',
      )
    case 180:
      return check('Allow a move from 9 to 11 m inside a 10 m bound?', 'no', (f) => decide((f ? 9 + 2 : 9) <= 10))
    case 181:
      return check(
        'Shift between copies of a sample at 3 s with delays of 1 and 4 s',
        0,
        (f) => {
          const [a, b] = [1, 4].map((d) => 3 + (f ? 0 : d))
          return b - a
        },
        's',
      )
    case 182:
      return check('Changes greater than 2°C across 12°C, dropout, 12°C', 0, (f) => {
        const readings = [12, null, 12].flatMap((v) => (v === null ? (f ? [] : [0]) : [v]))
        return readings.filter((v, i) => i > 0 && Math.abs(v - readings[i - 1]) > 2).length
      })
    case 183:
      return check(
        'Coverage reported for one valid estimate over ten planned observations',
        10,
        (f) => (100 * 1) / (f ? 10 : 1),
        '%',
      )
    case 184:
      return check('First deviation on the timeline', 'heading', (f) => {
        const log = [
          { t: 2, event: 'heading' },
          { t: 9, event: 'energy' },
        ]
        return log.sort((a, b) => (f ? a.t - b.t : b.t - a.t))[0].event
      })
    case 185:
      return check('Gain used by replay after live tuning from 0.4 to 0.8', 0.4, (f) => {
        const live = { gain: 0.4 }
        const snapshot = f ? { ...live } : live
        live.gain = 0.8
        return snapshot.gain
      })
    case 186:
      return check('Ready with failed calibration and passing energy?', 'no', (f) => {
        const results = [false, true]
        return decide(f ? results.every(Boolean) : results.at(-1)!)
      })
    case 187:
      return check(
        'Diversions from a fixed line when one peak exceeds 16°C',
        0,
        (f) => [14, 18, 12].filter((temp) => !f && temp > 16).length,
      )
    case 188:
      return check('Extra vehicles assigned to adaptive policy', 0, (f) => {
        const baseline = ['A', 'B']
        return (f ? baseline : [...baseline, 'C']).length - baseline.length
      })
    case 189:
      return check('Mean gain across paired runs A and B with incomplete C', 3, (f) => {
        const fixed = new Map([
          ['A', 1],
          ['B', 2],
        ])
        const adaptive = new Map([
          ['C', 9],
          ['B', 4],
          ['A', 5],
        ])
        return mean([...fixed].map(([id, v], i) => (f ? adaptive.get(id)! : [...adaptive.values()][i]) - v))
      })
    case 190:
      return check('Missing files after importing an archive on an empty machine', 0, (f) => {
        const files = new Set(['log', 'route', ...(f ? ['controller'] : [])])
        return ['log', 'route', 'controller'].filter((path) => !files.has(path)).length
      })
  }
}
