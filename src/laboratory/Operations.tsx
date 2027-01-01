import { useState } from 'react'
import type { Context } from './types'
import { round } from './engine'
import { coverage, inside } from './missions'
import { environment, defaults, faults, type Point } from './model'
import { Exports } from './Instruments'
import Chart from './Chart'

export function Middleware({ p, c, edit, tank, f, frames }: Context) {
  const [topic, key] = useState('DESIRED_HEADING'),
    [value, val] = useState(45)
  function launch(apps: string[]) {
    edit({ c: { ...c, apps } })
    tank.update({ apps })
  }
  return (
    <div className="dscroll">
      <h3>MOOSDB · educational emulation</h3>
      <p>
        Launch the community before Build &amp; Run. Controls here affect simulated processes. Use the
        native kit to launch real MOOSDB, pAntler and uXMS.
      </p>
      <button onClick={() => launch(defaults.apps)}>Launch all</button>
      <button onClick={() => launch([])}>Stop apps</button>
      <svg
        viewBox="0 0 560 166"
        role="img"
        aria-label="Applications publishing and subscribing to the database"
      >
        {defaults.apps.map((name, i) => {
          const on = c.apps.includes(name),
            x = i < 3 ? 68 : 492,
            y = 28 + (i % 3) * 54
          return (
            <g
              key={name}
              onClick={() => launch(on ? c.apps.filter((a) => a !== name) : [...c.apps, name])}
              style={{ cursor: 'pointer' }}
            >
              <line
                x1={x}
                y1={y}
                x2={280}
                y2={82}
                stroke={on ? '#36e4c3' : '#8a5362'}
                strokeDasharray="5 5"
                strokeDashoffset={-f.t * 18}
              />
              <rect
                x={x - 60}
                y={y - 18}
                rx="6"
                width="120"
                height="36"
                fill={on ? '#15485a' : '#572433'}
              />
              <text x={x} y={y + 5} textAnchor="middle" fill="white" fontSize="14">
                {name}
              </text>
            </g>
          )
        })}
        <rect x="214" y="61" width="132" height="44" rx="8" fill="#3ce5c8" />
        <text x="280" y="88" textAnchor="middle" fill="#03272e">
          MOOSDB
        </text>
      </svg>
      {defaults.apps.map((name) => (
        <label key={name}>
          <input
            type="checkbox"
            checked={c.apps.includes(name)}
            onChange={(e) =>
              launch(e.target.checked ? [...c.apps, name] : c.apps.filter((k) => k !== name))
            }
          />
          {name}
        </label>
      ))}
      <h4>Register inputs · redeploy after changing</h4>
      {defaults.subscriptions.map((k) => (
        <label key={k}>
          <input
            type="checkbox"
            checked={c.subscriptions.includes(k)}
            onChange={(e) =>
              edit({
                c: {
                  ...c,
                  subscriptions: e.target.checked
                    ? [...c.subscriptions, k]
                    : c.subscriptions.filter((x) => x !== k),
                },
              })
            }
          />
          {k}
        </label>
      ))}
      <div className="dbar">
        <select aria-label="Variable to publish" value={topic} onChange={(e) => key(e.target.value)}>
          {[
            'DESIRED_HEADING',
            'DESIRED_SPEED',
            'DESIRED_DEPTH',
            'DEPLOY',
            'RETURN',
            'GUARD_DEPTH',
            'GUARD_WEIGHT',
          ].map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
        <input
          aria-label="Message value"
          type="number"
          value={value}
          onChange={(e) => val(+e.target.value)}
        />
        <button onClick={() => tank.update({ poke: { [topic]: value } })}>Poke</button>
      </div>
      <p>
        DEPLOY 0 suspends student calls. A publisher can overwrite a manual poke on the next tick.
        Missing subscriptions read zero.
      </p>
      <details>
        <summary>Bravo · competing depth requests</summary>
        <p>
          Run Bravo with the survey behaviour enabled. Poke GUARD_DEPTH to 1 m, then GUARD_WEIGHT to 60.
          The helm compares this shallow request with your survey weight. A 50-point survey yields to
          the guard. An 80-point survey wins. Equal weights select the shallower request.
        </p>
        <p>
          At 2 m the 1 m guard costs 60 points of error. At 1 m the 2 m survey costs 50. The lower total
          wins, so GUARD_ACTIVE becomes 1. Compare DESIRED_DEPTH with the slower pressure response. Set
          GUARD_WEIGHT to zero to release the guard. This is a two-choice teaching model.
        </p>
      </details>
      <table>
        <thead>
          <tr>
            <th>Variable</th>
            {frames.map((_, i) => (
              <th key={i}>
                {i ? 'B' : p.name} · {round(f.t)} s
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[
            'NAV_X',
            'NAV_Y',
            'NAV_HEADING',
            'NAV_DEPTH',
            'NAV_SPEED',
            'DESIRED_SPEED',
            'DESIRED_HEADING',
            'DESIRED_DEPTH',
            'PRIORITY',
            'SURVEY_DEPTH',
            'GUARD_DEPTH',
            'GUARD_WEIGHT',
            'GUARD_ACTIVE',
            'DEPLOY',
            'RETURN',
            'WATER_TEMP',
            'REPORT_X',
            'CLASS',
            'MAIL',
            'RX',
          ].map((k) => (
            <tr key={k}>
              <td>{k}</td>
              {frames.map((v, i) => (
                <td key={i}>{Number.isFinite(v[k]) ? round(v[k]) : '—'}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
export function Channel({ tank, f }: Context) {
  const packets = tank.packets
  return (
    <div className="dscroll">
      <h3>Acoustic channel · 1500 m/s</h3>
      <p>
        Transmission lasts 8 × bytes / bit rate. Add propagation distance / 1500 and any waiting time. A
        LoRa comparison helps with airtime, but sound travels much more slowly.
      </p>
      <svg viewBox="0 0 500 82">
        <path d="M35 42H458" stroke="#67b6b1" strokeDasharray="5 4" />
        <text fill="#fff" x="15" y="30">
          A
        </text>
        <text fill="#fff" x="410" y="30">
          B / station
        </text>
        {packets
          .filter((p) => p.emit <= f.t && p.arrive >= f.t)
          .map((p, i) => {
            const q = (f.t - p.emit) / (p.arrive - p.emit)
            return <circle key={i} cx={35 + 423 * (p.from ? 1 - q : q)} cy={42} fill="#ffcc4b" r="7" />
          })}
      </svg>
      <Exports name="acoustic" rows={packets} />
      <table>
        <thead>
          <tr>
            {[
              'Sender → sink',
              'Queued s',
              'CTD °C',
              'Bytes',
              'Air s',
              'Travel s',
              'Arrival s',
              'Result',
            ].map((k) => (
              <th key={k}>{k}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {packets
            .slice(-50)
            .reverse()
            .map((p, i) => (
              <tr key={i}>
                <td>
                  {'AB'[p.from]} → {['A', 'B', 'Shore'][p.to]}
                </td>
                {[p.t, p.value, p.bytes, p.air, p.travel, p.arrive].map((v, j) => (
                  <td key={j}>{round(v)}</td>
                ))}
                <td>
                  {!p.done ? (p.emit > f.t ? 'Queued' : 'Sending') : p.success ? 'Delivered' : 'Lost'}
                </td>
              </tr>
            ))}
        </tbody>
      </table>
      <p>
        The payload is a scalar with a declared encoded size. For bit-level encoding and Goby scheduling
        see <a href="#/lesson/modem">Follow a packet</a>.
      </p>
    </div>
  )
}
export function Planner(props: Context) {
  const { c, edit, samples, f, view } = props
  const [target, set] = useState<'polygon' | 'route'>('polygon')
  const pts = c[target],
    put = (next: Point[]) => {
      edit({ c: { ...c, [target]: next } })
      props.tank.update(target === 'route' ? { route: next } : { control: { polygon: next } })
    }
  const a = coverage(c, samples)
  return (
    <>
      <div className="mapBox">
        <Chart
          {...props}
          route={props.tank.frames.length ? props.route : c.route}
          onPoint={(p) => {
            if (pts.length < 64) put([...pts, p])
          }}
        />
      </div>
      <div className="mapControls">
        <select
          aria-label="Drawing tool"
          value={target}
          onChange={(e) => set(e.target.value as 'route')}
        >
          <option value="polygon">Survey boundary</option>
          <option value="route">Waypoint route</option>
        </select>
        <button onClick={() => put([])}>Clear</button>
        <button onClick={() => put(pts.slice(0, -1))}>Undo point</button>
        <button onClick={() => put(defaults[target])}>Default</button>
        <button onClick={() => view('Science')}>View samples</button>
        <div>
          Click to add vertices in order. The live route updates on the next tick. {pts.length} points ·{' '}
          {round(a.percent)}% covered · {a.cells - a.hits} unsurveyed · {a.repeat} repeated cells ·{' '}
          {round(f.distance)} m · {round(f.energy)} Wh
        </div>
      </div>
    </>
  )
}
export function Science({ samples, c, f }: Context) {
  const [field, select] = useState('temp')
  const a = coverage(c, samples),
    xs = c.polygon.map((p) => p[0]),
    ys = c.polygon.map((p) => p[1])
  const x = Math.min(...xs),
    y = Math.min(...ys),
    size = Math.max(1, Math.max(...xs) - x, Math.max(...ys) - y)
  const extent: Record<string, number[]> = {
    temp: [12, 20],
    salinity: [27, 35],
    oxygen: [6, 10],
    turbidity: [0, 5],
    habitat: [0, 2],
    filter: [12, 20],
  }
  const [lo, hi] = extent[field]
  const color = (v: number) =>
    Number.isFinite(v)
      ? `hsl(${Math.min(220, Math.max(0, 220 * (1 - (v - lo) / (hi - lo))))} 80% 55%)`
      : '#163247'
  return (
    <div className="dscroll">
      <div className="dbar">
        <select aria-label="Scientific field" value={field} onChange={(e) => select(e.target.value)}>
          {Object.keys(extent).map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
        <Exports rows={samples} name="observations" />
      </div>
      <p>
        Blue {lo} → red {hi}{' '}
        {
          (
            {
              temp: '°C',
              filter: '°C',
              salinity: 'PSU',
              oxygen: 'mg/L',
              turbidity: 'NTU',
              habitat: 'bottom class',
            } as Record<string, string>
          )[field]
        }
        . Blank cells lack observations. Truth is evaluated at current time and depth.
      </p>
      <svg viewBox="0 0 480 264" role="img" aria-label="Truth and reconstructed scientific field">
        {[0, 1].map((i) => (
          <g key={i} transform={`translate(${10 + i * 240},28)`}>
            <text y="-8" fill="white" fontSize="12">
              {i ? 'Nearest observation' : 'Simulated truth'}
            </text>
            {Array.from({ length: 24 * 24 }, (_, j) => {
              const x0 = j % 24,
                y0 = Math.floor(j / 24),
                u = x + ((x0 + 0.5) * size) / 24,
                v = y + ((23.5 - y0) * size) / 24
              if (!inside([u, v], c.polygon)) return null
              let val = NaN
              if (i) {
                let best = c.footprint ** 2
                for (const s of samples) {
                  const d = (s.x - u) ** 2 + (s.y - v) ** 2
                  if (d < best) {
                    best = d
                    val = s[field]
                  }
                }
              } else
                val = environment(c, u, v, f.z, f.t)[(field === 'filter' ? 'temp' : field) as 'temp']
              return <rect key={j} x={x0 * 9} y={y0 * 9} width={9} height={9} fill={color(val)} />
            })}
          </g>
        ))}
      </svg>
      <p>
        {samples.length} observations · {a.hits} / {a.cells} cells · {round(a.percent)}% covered ·{' '}
        {a.repeat} repeated · {round(f.energy)} Wh
      </p>
    </div>
  )
}
export const faultsGuide = [
  'Review normal operation first.',
  'A constant ratio suggests a unit conversion.',
  'Check yaw sign against positive commands.',
  'Compare a stationary heading with the compass.',
  'Compare pressure spread while stopped.',
  'Inspect position error over time.',
  'Check message age before changing gains.',
  'Inspect registration and the sentinel value.',
  'Look for a similarly named variable.',
  'Compare the last motor update with the app state.',
  'Inspect remaining charge and bus power.',
  'Compare thrust against commanded fraction.',
  'Look at saturation and overshoot together.',
  'Plot the first mark before launch.',
  'Plot the validity flag between 8 and 22 seconds.',
  'Compare peer progress before and after 22 seconds.',
]
export function Faults({ p, c, tank, edit, view }: Context) {
  const [hint, show] = useState(0)
  const set = (fault: number) => {
    edit({ c: { ...c, fault } })
    tank.update({ fault })
    show(0)
  }
  return (
    <>
      <label>
        Inject fault{' '}
        <select value={c.fault} onChange={(e) => set(+e.target.value)}>
          {faults.map((k, i) => (
            <option value={i} key={k}>
              {k}
            </option>
          ))}
        </select>
      </label>
      <button onClick={() => view('Graphs')}>Compare traces</button>
      <button onClick={() => set(0)}>Clear fault</button>
      <p>
        Observe a symptom, inspect the telemetry, record a hypothesis, then review the relevant file.
        Checkpoint before correcting and rerunning. Launch faults need a restart. Compare the same seed.
      </p>
      {['Symptom', 'Hypothesis', 'Correction', 'Verification'].map((k) => (
        <label key={k}>
          {k}
          <input
            value={p.notes[k] || ''}
            onChange={(e) => edit({ notes: { ...p.notes, [k]: e.target.value } })}
          />
        </label>
      ))}
      <button onClick={() => show(hint + 1)}>Diagnostic hint</button>
      {hint > 0 && <p>{faultsGuide[c.fault]}</p>}
      {hint > 1 && (
        <p>
          Run the same program without the injected fault. If the error remains, isolate the input
          channel and test one command in Manual.
        </p>
      )}
    </>
  )
}
