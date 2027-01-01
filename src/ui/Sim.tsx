import { Trace } from './Trace'
import { useEffect, useRef, useState } from 'react'
import {
  Play,
  Pause,
  RotateCcw,
  House,
  Download,
  Trash2,
  Radio,
  Activity,
  Monitor,
  Database,
  Send,
} from 'lucide-react'
import { sims, type Sim } from '../course'
import {
  acoustics,
  acousticDefaults,
  initial,
  dbStart,
  poke,
  course,
  toCode,
  program,
  modes,
  launch,
  recall,
  replan,
  report,
  range,
  field,
  tick,
  clamp,
  type Config,
  type Point,
  type World,
} from '../models'
import { npl, thorp } from '../content/resources'
import { Slider, Flag, External } from './common'
import { download } from '../store'
const color = ['#ffce45', '#fc98bb']
// Synthetic depth increases towards the south. The contour positions invert this same equation.
function shelf(x: number) {
  return 18 * Math.sin(x / 50) + 10 * Math.sin(x / 24) - 8 * Math.cos(x / 32)
}
function bottom(p: Point) {
  return 88 + (220 - p.y - shelf(p.x)) * 0.2
}
const contours = Array.from({ length: 13 }, (_, i) => {
  const metres = 88 + 4 * i
  return (
    <g key={i}>
      <polyline
        points={Array.from({ length: 81 }, (_, j) => [j * 5, 20 * i + shelf(j * 5)].join(',')).join(' ')}
        fill="none"
        strokeWidth={i % 3 ? 0.52 : 1.1}
        stroke="#65c7d5"
        opacity={i % 3 ? 0.33 : 0.6}
      />
      {i % 3 === 0 && i > 0 && i < 11 && (
        <text x="312" y={20 * i + shelf(312) - 3} fill="#b9edff" fontSize="8">
          {metres} m
        </text>
      )}
    </g>
  )
})
const xy = (p: Point) => p.x + ',' + (220 - p.y)
export function Chart({
  world: w,
  c,
  onAdd,
  front,
}: {
  world: World
  c: Config
  onAdd?: (p: Point) => void
  front?: boolean
}) {
  const line = Array.from({ length: 81 }, (_, i) => ({ x: i * 5, y: field(i * 5, w.time, c) }))
  return (
    <svg
      className="chart"
      viewBox="0 0 400 220"
      aria-label="Local chart, east right, north up, 400 by 220 metres"
      role="img"
      onClick={(e) => {
        const s = e.currentTarget
        const pt = s.createSVGPoint()
        pt.x = e.clientX
        pt.y = e.clientY
        const v = pt.matrixTransform(s.getScreenCTM()!.inverse())
        onAdd?.({ x: clamp(Math.round(v.x), 0, 400), y: clamp(Math.round(220 - v.y), 0, 220) })
      }}
    >
      <defs>
        <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M20 0H0V20" stroke="#a6dbe9" fill="none" opacity=".24" strokeWidth=".55" />
        </pattern>
        <linearGradient id="sea" x2="1" y2="1">
          <stop stopColor="#103a55" />
          <stop offset="1" stopColor="#07617a" />
        </linearGradient>
      </defs>
      <rect width="400" height="220" fill="url(#sea)" />
      {front && (
        <>
          <rect width="400" height="220" fill="#1d639e" />
          <polygon points={'0,0 ' + line.map(xy).join(' ') + ' 400,0'} fill="#c96645" opacity=".92" />
          {Array.from({ length: 26 }, (_, i) => (
            <polyline
              key={i}
              points={line.map((p) => xy({ ...p, y: p.y + (i - 13) * 3 })).join(' ')}
              stroke={i < 13 ? '#2dd9cb' : '#ffc675'}
              opacity={0.66 - Math.abs(i - 13) / 20}
              strokeWidth="3"
              fill="none"
            />
          ))}
        </>
      )}
      {!front && contours}
      <rect width="400" height="220" fill="url(#grid)" />
      <g fill="white" fontSize="7">
        <text x="10" y="15">
          N ↑
        </text>
        <text x="355" y="212">
          E →
        </text>
        <text x="20" y="210">
          50 m
        </text>
        <path d="M8 201v4h50v-4" fill="none" stroke="white" />
      </g>
      {w.ships.map((s, i) => (
        <g key={i}>
          <polyline
            points={[s.home, ...s.route, s.home].map(xy).join(' ')}
            stroke={color[i]}
            fill="none"
            strokeWidth="1"
            strokeDasharray="4 4"
            opacity=".85"
          />
          {s.route.map((p, k) => (
            <g key={k}>
              <circle
                cx={p.x}
                cy={220 - p.y}
                r="3.4"
                stroke={color[i]}
                fill={s.leg > k ? color[i] : '#123047'}
              />
              <text x={p.x + 5} y={216 - p.y} fill="#fff" fontSize="7">
                {k + 1}
              </text>
            </g>
          ))}
          <polyline points={s.trail.map(xy).join(' ')} fill="none" stroke={color[i]} strokeWidth="1.7" />
          {s.cross.map((p, j) => (
            <circle key={j} cx={p.x} cy={220 - p.y} r="3.3" fill="#00fff0" stroke="#002c44" />
          ))}
          <g transform={`translate(${xy(s)}) rotate(${s.h})`}>
            <circle r="11" stroke="white" fill="none" opacity=".5" />
            <path d="M0 -10L5 7L0 5L-5 7Z" stroke="#08213a" strokeWidth="1.25" fill={color[i]} />
          </g>
        </g>
      ))}
    </svg>
  )
}
type Control = [keyof Config, string, number, number, number, string]
const controls: Control[] = [
  ['speed', 'Speed', 1, 6, 0.25, ' m/s'],
  ['depth', 'Target depth', 0, 80, 1, ' m'],
  ['radius', 'Turn radius', 3, 40, 1, ' m'],
  ['current', 'East current', -0.6, 0.6, 0.05, ' m/s'],
  ['timeout', 'Survey limit', 30, 900, 10, ' s'],
]
const env: Control[] = [
  ['contrast', 'Temperature range', 1, 14, 0.5, ' °C'],
  ['salt', 'Salinity range', 0, 4, 0.1, ' ppt'],
  ['noise', 'Sensor noise', 0, 2, 0.05, ' °C'],
  ['slope', 'Boundary slope', -0.3, 0.3, 0.01, ''],
  ['drift', 'Front drift', -0.1, 0.1, 0.01, ' m/s'],
  ['failAt', '15 s dropout at (0 off)', 0, 180, 5, ' s'],
]
function Boats({ sim }: { sim: Sim }) {
  const [config, setConfig] = useState<Config>({
    ...initial,
    pair: sim !== 'nav',
    mode: sim === 'front' ? 'Front survey' : sim === 'fleet' ? 'Formation' : 'Waypoints',
  })
  const [text, setText] = useState(toCode(course)),
    [error, fail] = useState(''),
    [running, run] = useState(false),
    [warp, speed] = useState(5)
  const waypoints = useRef(course),
    world = useRef(launch(config, course)),
    [, draw] = useState(0)
  const w = world.current
  const pair = config.pair,
    front = config.mode === 'Front survey'
  const ended = w.ships.every((a) => a.state === 'home')
  function reset(c = config) {
    fail('')
    setText(toCode(waypoints.current))
    world.current = launch(c, waypoints.current)
    run(false)
    draw((d) => d + 1)
  }
  function change(v: Partial<Config>, again = false) {
    const c = { ...config, ...v }
    setConfig(c)
    if (again) reset(c)
    else if (w.time > 0)
      w.events.unshift(
        w.time.toFixed(2) +
          ' s · Changed ' +
          Object.entries(v)
            .map(([k, val]) => k + '=' + val)
            .join(', '),
      )
  }
  function edit(txt: string) {
    setText(txt)
    try {
      const p = program(txt)
      waypoints.current = p
      if (w.ships.some((a) => a.state === 'survey') && w.time > 0) {
        replan(w, config, p)
        draw((d) => d + 1)
      } else reset()
      fail('')
    } catch (err) {
      fail(String(err))
    }
  }
  useEffect(() => {
    if (!running) return
    let bank = 0,
      then = performance.now()
    const t = setInterval(() => {
      const now = performance.now()
      bank += (Math.min(300, now - then) * warp) / 1000
      then = now
      while (bank >= 0.25) {
        tick(world.current, config)
        bank -= 0.25
      }
      if (world.current.ships.every((s) => s.state === 'home')) run(false)
      draw((d) => d + 1)
    }, 40)
    return () => clearInterval(t)
  }, [running, config, warp])
  return (
    <>
      <div className="row spread">
        <strong>
          {w.time.toFixed(1)} s ·{' '}
          {ended ? 'Recovered' : running ? 'Running' : w.time ? 'Paused' : 'Ready'}
        </strong>
        {sim !== 'nav' && (
          <select
            aria-label="Mission type"
            value={config.mode}
            onChange={(e) => change({ mode: e.target.value as Config['mode'] }, true)}
          >
            {modes.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        )}
        <select aria-label="Simulation speed" value={warp} onChange={(e) => speed(+e.target.value)}>
          {[1, 2, 5, 10, 25, 50].map((v) => (
            <option key={v} value={v}>
              {v}×
            </option>
          ))}
        </select>
      </div>
      <Chart
        world={w}
        c={config}
        front={front}
        onAdd={
          ['Waypoints', 'Formation'].includes(config.mode)
            ? (p) => edit(text.trim() + '\n' + toCode([p]))
            : undefined
        }
      />
      <div className="row buttons">
        <button className="primary" disabled={ended || !!error} onClick={() => run(!running)}>
          {running ? <Pause /> : <Play />}
          {running ? 'Pause' : w.time ? 'Resume' : 'Start mission'}
        </button>
        <button onClick={() => reset()}>
          <RotateCcw />
          Reset
        </button>
        <button
          disabled={ended}
          onClick={() => {
            recall(w)
            run(true)
          }}
        >
          <House />
          Return home
        </button>
        <button onClick={() => download('mission.json', report(w, config))}>
          <Download />
          Report
        </button>
      </div>
      {w.ships.map((a, i) => (
        <div className="tele" key={i}>
          <b style={{ color: color[i] }}>
            {i ? 'Bravo' : 'Alpha'} · {a.state}
          </b>
          <span>Heading {a.h.toFixed(1)}°</span>
          <span>Depth {a.z.toFixed(1)} m</span>
          <span>Ground speed {a.sog.toFixed(2)} m/s</span>
          {!front && <span>Bottom {bottom(a).toFixed(1)} m</span>}
          <span>
            E {a.x.toFixed(1)} · N {a.y.toFixed(1)}
          </span>
          <span>Distance {a.distance.toFixed(0)} m</span>
          <span>Goal {a.state === 'survey' ? Math.min(a.leg + 1, a.route.length) : 'Home'}</span>
          {pair && (
            <span>
              Sent {a.sent} · Received {a.received.length}
            </span>
          )}
          {front && (
            <>
              <span>
                {a.last ? `${a.last.temp.toFixed(2)} °C · ${a.last.salt.toFixed(2)} ppt` : 'No reading'}
              </span>
              <span>
                {a.readings.length} valid · {a.failures} invalid
              </span>
              <span>
                {a.cross.length} crossings · {a.changes} replans
              </span>
            </>
          )}
        </div>
      ))}
      {front && <Trace world={w} key={Number(w.time > 0)} />}
      {pair && (
        <div className="row spread">
          <span>Separation {range(w.ships[0], w.ships[1]).toFixed(1)} m</span>
          <Flag label="Peer link" checked={config.link} on={(v) => change({ link: v })} />
        </div>
      )}
      {front && (
        <div className="row">
          <Flag label="Two vehicles" checked={pair} on={(v) => change({ pair: v }, true)} />
          <Flag label="Alpha CTD online" checked={config.sensor} on={(v) => change({ sensor: v })} />
          <Flag
            label="Adaptive sampling"
            checked={config.adaptive}
            on={(v) => change({ adaptive: v })}
          />
        </div>
      )}
      <div className="sliders">
        {[...controls, ...(front ? env : [])].map(([k, name, min, max, step, unit]) => (
          <Slider
            key={k}
            label={name}
            min={min}
            max={max}
            step={step}
            unit={unit}
            value={Number(config[k])}
            on={(v) => change({ [k]: v })}
          />
        ))}
      </div>
      {['Waypoints', 'Formation'].includes(config.mode) && (
        <details open={sim === 'nav'}>
          <summary>Route editor · local metres</summary>
          <p>
            Click the chart to append a point or type GO east north, one per line. Apply to replace the
            remaining route. Waypoints split alternately between a pair.
          </p>
          <textarea
            aria-label="Route program"
            value={text}
            onChange={(e) => {
              setText(e.target.value)
              fail('')
            }}
            rows={4}
          />
          {error && <p role="alert">{error}</p>}
          <div className="row">
            <button onClick={() => edit(text)}>Apply route</button>
            <button onClick={() => edit(toCode(course))}>Original points</button>
            <button
              onClick={() => {
                setText('')
                fail('')
              }}
            >
              <Trash2 />
              Clear editor
            </button>
          </div>
        </details>
      )}
      <details>
        <summary>Event log</summary>
        {w.events.map((e, i) => (
          <p key={i}>{e}</p>
        ))}
      </details>
      <details>
        <summary>How this model works</summary>
        <p>
          Follow the bow, predict a turn and compare tracks. The chart spans 400 × 220 m. In the
          navigation view, synthetic depth contours are spaced 4 m apart vertically. Bottom depth is
          measured down from the surface. Subtract vehicle depth from it to estimate clearance. The model
          does not check for bottom strikes. Each 0.25 s step adds speed times sine of heading and east
          current to the east velocity, and speed times cosine to the north component. Multiply each
          velocity by the step to update position. Turn rate is limited to cruise speed divided by
          nominal radius, in radians per second. Surge slows for large errors. Depth slews at 1 m/s. A 4
          m circle accepts a goal.
        </p>
        {pair && (
          <p>
            Formation uses displaced routes, without a spacing controller. Loiter repeats a polygon.
            Search divides lanes. A disconnected vehicle buffers samples locally and sends its entire
            backlog on reconnection. This ideal channel omits contention, range, collisions and modem
            latency. Use the acoustic simulator for timing.
          </p>
        )}
        {front && (
          <p>
            Northing of the boundary in metres is 105 plus slope times (east minus 200), plus 19 times
            sine of (east divided by 56 minus seconds divided by 85), plus drift times seconds.
            Temperature is 16°C plus contrast times arctangent of the north offset divided by 12 m, all
            scaled by one over pi. Salinity around 34 parts per thousand varies inversely. Two sine waves
            add repeatable noise. Cyan dots mark interpolated 16°C crossings separated by at least 18 m.
            A crossing shortens the leg to about 40 m beyond the estimate. Neighbouring peer readings can
            contribute. The wave colours indicate the two sides only.
          </p>
        )}
        <p>
          These are teaching models with perfect localisation. There is no hull dynamics, bottom
          interaction, automatic collision protection or operational geofence.
        </p>
      </details>
    </>
  )
}
function DatabaseSim() {
  const [db, set] = useState(dbStart),
    [value, valueSet] = useState(2),
    [auto, clock] = useState(false)
  useEffect(() => {
    if (auto) {
      const t = setInterval(() => set((d) => poke(d, value)), 1000)
      return () => clearInterval(t)
    }
  }, [auto, value])
  return (
    <>
      <div className="nodes">
        <div>
          <Radio />
          Simulator
          <br />
          NAV_SPEED
        </div>
        <span className={db.online[0] ? 'pulse' : ''}>→</span>
        <div>
          <Database />
          MOOSDB
          <br />
          {db.time} s
        </div>
        <span>→</span>
        <section>
          <div>
            <Monitor />
            SpeedCheck
            <br />
            FAST
          </div>
          <div>
            <Activity />
            pXRelay
            <br />
            TALLY
          </div>
        </section>
      </div>
      <div className="row">
        {['Simulator', 'SpeedCheck', 'pXRelay'].map((label, i) => (
          <Flag
            key={label}
            label={label}
            checked={db.online[i]}
            on={(v) => set({ ...db, online: db.online.map((b, k) => (k === i ? v : b)) })}
          />
        ))}
      </div>
      <Slider label="NAV_SPEED" value={value} on={valueSet} min={0} max={10} step={0.1} unit=" m/s" />
      <div className="row buttons">
        <button className="primary" onClick={() => set(poke(db, value))}>
          <Send />
          Publish
        </button>
        <button onClick={() => clock(!auto)}>{auto ? 'Pause' : 'Run at 1 Hz'}</button>
        <button
          onClick={() => {
            clock(false)
            set(dbStart())
            valueSet(2)
          }}
        >
          Reset
        </button>
      </div>
      <div className="scrollTable">
        <table>
          <thead>
            <tr>
              <th>Time</th>
              <th>Variable</th>
              <th>Source</th>
              <th>Value</th>
            </tr>
          </thead>
          <tbody>
            {db.history.map((h, i) => (
              <tr key={i}>
                <td>{h.time} s</td>
                <td>{h.name}</td>
                <td>{h.source}</td>
                <td>{h.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!db.history.length && <p>Publish a speed to start the message trace.</p>}
      </div>
      <details>
        <summary>How this model works</summary>
        <p>
          Identify a broken subscription by disabling a process. Each step represents one second. Both
          subscribers listen to NAV_SPEED. SpeedCheck publishes 1 above 3 m/s and 0 otherwise. The relay
          counts delivered posts. The table retains the latest 24 events. Delivery is immediate and
          ordered here. Native clients buffer mail and have independent clocks.
        </p>
      </details>
    </>
  )
}
const water: [keyof typeof acousticDefaults, string, number, number, number, string][] = [
  ['metres', 'Distance', 100, 10000, 50, ' m'],
  ['temp', 'Temperature', 2, 30, 0.5, ' °C'],
  ['salt', 'Salinity', 30, 40, 0.5, ' ppt'],
  ['depth', 'Depth', 0, 6000, 10, ' m'],
  ['khz', 'Frequency', 1, 60, 1, ' kHz'],
  ['bps', 'Data rate', 50, 5000, 10, ' bit/s'],
  ['bytes', 'Packet size', 1, 512, 1, ' B'],
  ['noise', 'Background noise', 40, 115, 1, ' dB'],
  ['loss', 'Extra packet loss', 0, 100, 1, '%'],
]
function Acoustic() {
  const [params, set] = useState(acousticDefaults),
    result = acoustics(params)
  const [trial, test] = useState<{ sent: number; ok: number }>({ sent: 0, ok: 0 })
  const { speed, alpha, delay, tx, tl, snr, ok } = result
  return (
    <>
      <div className="water">
        <svg viewBox="0 0 400 94" role="img" aria-label="One way acoustic path">
          <path d="M0 12 Q50 -4 100 12 T200 12 T300 12 T400 12" fill="none" stroke="#52f9e4" />
          <path d="M29 58H370" stroke="#a5ecff" strokeDasharray="3 3" />
          {[0, 1, 2, 3].map((i) => (
            <path key={i} d={`M${65 + i * 12} 34 q20 24 0 48`} stroke="#6effe0" fill="none" />
          ))}
          <circle cx="30" cy="58" r="10" fill="#ffd558" />
          <circle cx="370" cy="58" r="10" fill="#9aeeff" />
          <circle fill="#fff" r="4" cy="58">
            <animate
              attributeName="cx"
              from="30"
              to="370"
              dur={Math.max(0.4, delay) + 's'}
              repeatCount="indefinite"
            />
          </circle>
          <text x="210" y="44" fill="white" textAnchor="middle" fontSize="12">
            {params.metres} m · {speed.toFixed(1)} m/s
          </text>
        </svg>
        <div className="tele">
          <span>Travel {delay.toFixed(3)} s</span>
          <span>Transmit {tx.toFixed(3)} s</span>
          <b>Arrival {(delay + tx).toFixed(3)} s</b>
          <span>Absorption {alpha.toFixed(2)} dB/km</span>
          <span>Loss {tl.toFixed(2)} dB</span>
          <span>SNR {snr.toFixed(1)} dB</span>
          <b>Delivery {(ok * 100).toFixed(1)}%</b>
        </div>
      </div>
      <div className="sliders">
        {water.map(([k, label, min, max, step, unit]) => (
          <Slider
            key={k}
            {...{ label, min, max, step, unit }}
            value={params[k]}
            on={(v) => {
              set({ ...params, [k]: v })
              test({ sent: 0, ok: 0 })
            }}
          />
        ))}
      </div>
      <div className="row">
        <button
          className="primary"
          onClick={() =>
            test({
              sent: trial.sent + 100,
              ok: trial.ok + Array.from({ length: 100 }).filter(() => Math.random() < ok).length,
            })
          }
        >
          Send 100 packets
        </button>
        <button
          onClick={() => {
            set(acousticDefaults)
            test({ sent: 0, ok: 0 })
          }}
        >
          Reset
        </button>
        <span>
          {trial.ok} of {trial.sent} received
        </span>
      </div>
      <details>
        <summary>How this model works</summary>
        <p>
          Separate travel from airtime. The dot shows propagation, slowed for trips below 0.4 s. Use the{' '}
          <External url={npl}>Mackenzie equation</External> for uniform seawater sound speed c in m/s.
          Travel takes distance d in metres divided by c. Transmission takes 8 times bytes B divided by
          bit rate R.
        </p>
        <p>
          For example 100 B at 800 bit/s takes 1 s. At 1,500 m add about another second. Spherical
          spreading contributes 20 log₁₀(d) dB relative to 1 m. Add absorption in dB/km times d/1000.
          With squared frequency q in kHz², <External url={thorp}>Thorp absorption</External> is
          0.11q/(1+q) + 44q/(4100+q) + 0.000275q + 0.003.
        </p>
        <p>
          Assume a source level of 165 dB re 1 µPa at 1 m. Subtract path loss and in-band noise in dB re
          1 µPa for the signal-to-noise ratio S. The illustrative bit error chance is 0.5 divided by [1 +
          exp((S − 4 − 10 log₁₀(R/1000))/2)]. Success is (1 − bit error) raised to 8B times the surviving
          packet fraction. Independent trials exclude fading, coding, echoes and retries. This invented
          reliability curve is for sensitivity tests only.
        </p>
      </details>
    </>
  )
}
export function Simulator({ sim }: { sim: Sim }) {
  return (
    <div className="sim panel" key={sim}>
      <div className="row spread">
        <h3>{sims[sim]}</h3>
        <small className="tag">Browser model</small>
      </div>
      {sim === 'db' ? <DatabaseSim /> : sim === 'acoustic' ? <Acoustic /> : <Boats sim={sim} />}
    </div>
  )
}
