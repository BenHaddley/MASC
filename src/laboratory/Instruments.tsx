import { useState } from 'react'
import type { Context } from './types'
import { round, type Frame } from './engine'
import { type Config, spec, sites, defaults, balance } from './model'
import { tasks } from './curriculum'
import { sequence } from './missions'
import { download } from '../store'
export function csv(rows: Frame[]) {
  const keys = [...new Set(rows.flatMap((v) => Object.keys(v)))]
  return [
    keys.join(','),
    ...rows.map((r) => keys.map((k) => (Number.isFinite(r[k]) ? r[k] : '')).join(',')),
  ].join('\n')
}
export function Exports({ rows, name }: { rows: Frame[]; name: string }) {
  return (
    <>
      <button disabled={!rows.length} onClick={() => download(name + '.csv', csv(rows))}>
        CSV
      </button>
      <button disabled={!rows.length} onClick={() => download(name + '.json', rows)}>
        JSON
      </button>
    </>
  )
}
const sets: Record<string, string[]> = {
  Heading: ['DESIRED_HEADING', 'NAV_HEADING', 'error', 'RUDDER', 'GYRO'],
  Depth: ['DESIRED_DEPTH', 'NAV_DEPTH', 'de', 'THRUST', 'VZ'],
  Speed: ['DESIRED_SPEED', 'NAV_SPEED', 'MOTOR', 'speed'],
  Position: ['x', 'NAV_X', 'y', 'NAV_Y', 'uncertainty', 'cross'],
  Science: ['TEMP', 'FILTER', 'field', 'SALINITY', 'GRADIENT'],
  PID: ['error', 'RUDDER', 'INTEGRAL', 'GYRO'],
  Energy: ['battery', 'energy', 'watts', 'rpm'],
}
const units: Record<string, string> = {
  t: 's',
  GYRO: '°/s',
  yaw: '°/s',
  TEMP: '°C',
  FILTER: '°C',
  field: '°C',
  GRADIENT: '°C/m',
  NAV_HEADING: '°',
  h: '°',
  DESIRED_HEADING: '°',
  pitch: '°',
  roll: '°',
  error: '°',
  de: 'm',
  VZ: 'm/s',
  NAV_SPEED: 'm/s',
  DESIRED_SPEED: 'm/s',
  speed: 'm/s',
  INTEGRAL: '°·s',
  battery: '%',
  energy: 'Wh',
  watts: 'W',
  rpm: 'rpm',
  OXYGEN: 'mg/L',
  TURBIDITY: 'NTU',
  SALINITY: 'PSU',
  PRESSURE: 'kPa',
  CONDUCTIVITY: 'S/m',
  ACCEL: 'm/s²',
  ax: 'm/s²',
  force: 'N',
  drag: 'N',
  SONAR: 'm',
  ALTITUDE: 'm',
  cross: 'm',
  distance: 'm',
  SPACING: 'm',
  SEPARATION: 'm',
  RANGE: 'm',
  HOME: 'm',
  uncertainty: 'm',
  NAV_X: 'm',
  NAV_Y: 'm',
  NAV_DEPTH: 'm',
  DESIRED_DEPTH: 'm',
  x: 'm',
  y: 'm',
  z: 'm',
}
const colors = ['#46f2d3', '#ffd457', '#fc9a74', '#99baff', '#e1a0fa', '#84ea94']
export function Graph({
  history,
  comparison = [],
  preset = 'Heading',
  small = false,
}: {
  history: Frame[]
  comparison?: Frame[]
  preset?: string
  small?: boolean
}) {
  const [keys, plot] = useState(sets[preset] || sets.Heading),
    [scale, zoom] = useState(1),
    [pause, hold] = useState<Frame[]>(),
    [idx, cursor] = useState(-1),
    [axis, setAxis] = useState('t')
  const all = pause ?? history,
    rows = all.slice(-Math.max(4, Math.ceil(all.length / scale))),
    point = rows[idx] || rows.at(-1)
  const from = rows[0]?.t ?? 0,
    to = rows.at(-1)?.t ?? 0
  const ref = comparison.filter((r) => r.t >= from && r.t <= to)
  const xs = rows.map((r) => r[axis]),
    xmin = Math.min(...xs),
    xmax = Math.max(...xs)
  const lastOutside = all.reduce((a, v, i) => (Math.abs(v.error) > 4 ? i : a), -1)
  const peak = Math.max(0, ...all.map((v) => -Math.sign(all[0]?.error) * v.error))
  const options = [...new Set([...Object.values(sets).flat(), ...Object.keys(point || {})])]
  const stride = small ? 32 : 44
  return (
    <div className="plot">
      {!small && (
        <div className="dbar">
          <select
            aria-label="Graph group"
            onChange={(e) => plot(sets[e.target.value])}
            defaultValue={preset}
          >
            {Object.keys(sets).map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
          <select value={axis} aria-label="Horizontal axis" onChange={(e) => setAxis(e.target.value)}>
            {['t', 'z', 'x', 'y'].map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
          <select
            aria-label="Add trace"
            value=""
            onChange={(e) => plot([...new Set([...keys.slice(-5), e.target.value])])}
          >
            <option value="">+ Trace</option>
            {options.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
          <button onClick={() => zoom(Math.min(scale * 2, 64))}>＋</button>
          <button onClick={() => zoom(Math.max(scale / 2, 1))}>−</button>
          <button onClick={() => hold(pause ? undefined : history)}>
            {pause ? 'Resume plot' : 'Freeze'}
          </button>
          <Exports name="telemetry" rows={all} />
        </div>
      )}
      {!rows.length ? (
        <p>Run the program to record a trace at 4 Hz.</p>
      ) : (
        <>
          <svg
            viewBox={`0 0 640 ${stride * keys.length + 24}`}
            role="img"
            aria-label="Recorded telemetry traces"
            onPointerMove={(e) => {
              const v = e.currentTarget.getBoundingClientRect()
              cursor(
                Math.max(
                  0,
                  Math.min(
                    rows.length - 1,
                    Math.round(
                      ((((e.clientX - v.left) / v.width) * 640 - 152) / 476) * (rows.length - 1),
                    ),
                  ),
                ),
              )
            }}
            onPointerLeave={() => cursor(-1)}
          >
            {keys.map((k, i) => {
              const goal = (
                {
                  NAV_HEADING: 'DESIRED_HEADING',
                  NAV_DEPTH: 'DESIRED_DEPTH',
                  NAV_SPEED: 'DESIRED_SPEED',
                } as Record<string, string>
              )[k]
              const data = rows
                .concat(ref)
                .flatMap((r) => (goal ? [r[k], r[goal]] : [r[k]]))
                .filter(Number.isFinite)
              const low = data.length ? Math.min(...data) : 0,
                high = data.length ? Math.max(...data) : 0
              function path(r: Frame[], channel = k) {
                let started = false,
                  s = ''
                for (const a of r) {
                  if (!Number.isFinite(a[channel])) {
                    started = false
                    continue
                  }
                  s +=
                    (started ? 'L' : 'M') +
                    round(152 + (476 * (a[axis] - xmin)) / (xmax - xmin || 1)) +
                    ' ' +
                    round(stride - 5 - ((stride - 12) * (a[channel] - low)) / (high - low || 1))
                  started = true
                }
                return s
              }
              return (
                <g key={k} transform={`translate(0 ${i * stride})`} fill={colors[i]} fontSize="11">
                  <path d={`M150 2H630V${stride}H150Z`} fill="#102438" stroke="#294359" />
                  <text x={5} y={13}>
                    {k}
                  </text>
                  <text x={5} y={28}>
                    {point && Number.isFinite(point[k]) ? round(point[k]) : '—'} {units[k]}
                  </text>
                  {goal && (
                    <path stroke="#ffd95c" strokeDasharray="6 4" fill="none" d={path(rows, goal)} />
                  )}
                  <text x="148" textAnchor="end" fontSize="9" y="11">
                    {round(high)}
                  </text>
                  <text x="148" textAnchor="end" fontSize="9" y={stride - 3}>
                    {round(low)}
                  </text>
                  <path
                    stroke={goal ? '#3df6df' : colors[i]}
                    strokeWidth={1.65}
                    fill="none"
                    d={path(rows)}
                  />
                  <path stroke="#fff" opacity=".68" strokeDasharray="3 4" fill="none" d={path(ref)} />
                </g>
              )
            })}
            <path
              stroke="#adcad7"
              opacity=".6"
              d={`M${152 + (476 * ((point?.[axis] || 0) - xmin)) / (xmax - xmin || 1)} 0v${keys.length * stride}`}
            />
            <text fill="white" x="154" y={stride * keys.length + 16} fontSize="12">
              {axis}　{round(xmin)} → {round(xmax)} {units[axis]}　·　t = {point && round(point.t)} s
            </text>
          </svg>
          {!small && (
            <>
              <input
                type="range"
                aria-label="Inspect timestamp"
                min="0"
                max={rows.length - 1}
                value={idx < 0 ? rows.length - 1 : idx}
                onChange={(e) => cursor(+e.target.value)}
              />
              <p>
                Turquoise is measured. Gold dashes show its target on the same scale. Other rows use
                their own ranges. Select a trace to remove it.{' '}
                {ref.length > 0 && 'White dashes show the saved run.'}
              </p>
              {keys.map((k) => (
                <button key={k} onClick={() => plot(keys.filter((v) => k !== v))}>
                  {k} ×
                </button>
              ))}
              <p>
                Heading step · overshoot {round(peak)}° · settled inside ±4°{' '}
                {lastOutside < all.length - 1 ? round(all[lastOutside + 1].t) + ' s' : 'pending'} ·
                rudder limited{' '}
                {round((all.filter((v) => Math.abs(v.RUDDER) >= 0.999).length / all.length) * 100)}%.
                Use only for a fixed target.
              </p>
            </>
          )}
        </>
      )}
    </div>
  )
}
export function Compass({ f }: { f: Frame }) {
  return (
    <svg viewBox="-57 -57 114 114" width="124" height="124" aria-label="Compass" role="img">
      <circle r="54" fill="#092235" stroke="#8db2c5" />
      {Array.from({ length: 36 }, (_, i) => (
        <path key={i} transform={`rotate(${i * 10})`} d="M0 -53v4" stroke="#94bece" />
      ))}
      {['N', 'E', 'S', 'W'].map((s, i) => (
        <text
          key={i}
          fill="white"
          fontSize="11"
          textAnchor="middle"
          x={[0, 40, 0, -40][i]}
          y={[-36, 4, 45, 4][i]}
        >
          {s}
        </text>
      ))}
      <path
        transform={`rotate(${f.DESIRED_HEADING || 0})`}
        d="M0 1V-38"
        stroke="#ffce46"
        strokeWidth={3}
      />
      <path transform={`rotate(${f.NAV_HEADING || 0})`} d="M0 -29L9 12 0 6 -9 12Z" fill="#4bfadd" />
    </svg>
  )
}
export function Instruments({ frames, c, p, edit, tank }: Context) {
  return (
    <div className="dscroll">
      <div className="dbar">
        <b>Flight instruments</b>
        <label>
          Target{' '}
          <input
            type="range"
            min="0"
            max="359"
            value={c.target}
            onChange={(e) => {
              const target = +e.target.value
              edit({ c: { ...c, target } })
              tank.update({ poke: { DESIRED_HEADING: target } })
            }}
          />
          {c.target}°
        </label>
      </div>
      {frames.map((f, i) => (
        <div key={i}>
          <h3>{i ? 'B · Research partner' : p.name}</h3>
          <div className="dbar">
            <Compass f={{ ...f, DESIRED_HEADING: f.t ? f.DESIRED_HEADING : c.target }} />
            <svg
              viewBox="-56 -56 112 112"
              width="112"
              height="112"
              role="img"
              aria-label="Artificial horizon"
            >
              <clipPath id={'horizon' + i}>
                <circle r="53" />
              </clipPath>
              <g clipPath={`url(#horizon${i})`}>
                <rect x="-55" y="-55" width="110" height="110" fill="#3180a7" />
                <g transform={`rotate(${-f.roll}) translate(0 ${f.pitch * 2})`}>
                  <rect x="-80" width="160" height="110" fill="#8e5f45" />
                  <path d="M-60 0H60" stroke="white" />
                </g>
                <path d="M-39 0H-10L0 7L10 0H39" stroke="#ffd344" fill="none" strokeWidth="3" />
              </g>
            </svg>
            <div>
              Compass {round(f.NAV_HEADING)}° · target {round(f.DESIRED_HEADING)}°<br />
              Pitch {round(f.pitch)}° · roll {round(f.roll)}°<br />
              Blue above the horizon · yellow wings show level
            </div>
          </div>
          <div className="dgrid">
            {[
              [
                'Estimated E / N',
                round(f.NAV_X) + ' / ' + round(f.NAV_Y) + ' m',
                'Position from velocity and fixes',
              ],
              ['Truth E / N', round(f.x) + ' / ' + round(f.y) + ' m', 'Simulator reference only'],
              [
                'Position error',
                round(f.uncertainty) + ' m',
                'Separation of estimated and actual tracks',
              ],
              [
                'Measured depth',
                round(f.NAV_DEPTH) + ' / ' + round(f.DESIRED_DEPTH) + ' m',
                'Pressure depth and requested depth',
              ],
              [
                'Measured speed',
                round(f.NAV_SPEED) + ' / ' + round(f.DESIRED_SPEED) + ' m/s',
                'Measured forward and requested speed',
              ],
              [
                'Battery',
                round(f.battery) +
                  '% · ' +
                  (f.watts ? round((c.capacity * f.battery) / 100 / f.watts) + ' h' : 'idle'),
                'Remaining energy at current load',
              ],
              [
                'Motor',
                round(f.rpm) + ' rpm · ' + round(f.motor * 100) + '%',
                'Shaft rate and motor fraction',
              ],
              [
                'Rudder / thrust',
                round(f.rudder * 100) + ' / ' + round(f.thrust * 100) + '%',
                'Positive turns right and dives',
              ],
              ['Waypoint', f.wp + ' passed · ' + round(f.RANGE) + ' m', 'Range to the next arrival'],
              [
                'Mission',
                f.RETURN ? 'Return' : f.COMPLETE ? 'Complete' : f.DEPLOY ? 'Deployed' : 'Waiting',
                'Current program state',
              ],
              ['Acoustic', f.RX + ' received', 'Delivered to this community'],
              [
                'Sensors',
                Object.keys(f)
                  .filter((k) => k.endsWith('_OK') && !f[k])
                  .join(', ') || 'Available',
                'GPS requires surfacing and DVL needs bottom lock',
              ],
            ].map(([k, v, h]) => (
              <div key={k} title={h}>
                <small>{k}</small>
                <b>{v}</b>
                <small>{h}</small>
              </div>
            ))}
          </div>
        </div>
      ))}
      <p>Running functions · {[...sequence(p.id)].join(' → ') || 'Hardware only'}</p>
    </div>
  )
}
const fields: Record<string, string[]> = {
  'Vehicle and battery': [
    'length',
    'diameter',
    'mass',
    'payload',
    'trim',
    'capacity',
    'charge',
    'peerCharge',
    'efficiency',
  ],
  'Launch and goals': ['east', 'north', 'depth', 'heading', 'target', 'speed', 'demand', 'timeout'],
  'Control and current': ['kp', 'ki', 'kd', 'current', 'tide'],
  'Water and visibility': [
    'seed',
    'visibility',
    'temp',
    'slope',
    'front',
    'movement',
    'contrast',
    'thermocline',
    'fresh',
  ],
  'Sampling and channel': ['spacing', 'interval', 'footprint', 'bitrate', 'station', 'loss'],
}
const labels: Record<string, string> = {
  length: 'Length m',
  diameter: 'Diameter m',
  mass: 'Dry kg',
  payload: 'Payload kg',
  trim: 'Buoyant margin kg',
  charge: 'Charge %',
  peerCharge: 'B charge %',
  capacity: 'Capacity Wh',
  efficiency: 'Efficiency ratio',
  east: 'East m',
  north: 'North m',
  heading: 'Heading °',
  depth: 'Depth m',
  target: 'Target °',
  speed: 'Speed m/s',
  demand: 'Depth goal m',
  timeout: 'End time s',
  kp: 'P /°',
  ki: 'I /°s',
  kd: 'D s/°',
  current: 'East flow m/s',
  tide: 'Tidal flow m/s',
  visibility: 'Visibility m',
  temp: 'Base °C',
  slope: 'Gradient °C/m',
  front: 'Front E m',
  movement: 'Front drift m/s',
  contrast: 'Step °C',
  thermocline: 'Thermocline m',
  fresh: 'Freshening PSU',
  spacing: 'Leg gap m',
  interval: 'Sample period s',
  footprint: 'Footprint m',
  bitrate: 'Rate bit/s',
  station: 'Station range m',
  loss: 'Loss fraction',
}
export function Settings({ p, c, desk, edit, tank }: Context) {
  const [sensor, select] = useState('Compass')
  function patch(d: Partial<Config>) {
    edit({ c: { ...c, ...d } })
  }
  let summary = ''
  try {
    const b = balance(c)
    summary =
      round(b.volume * 1000) +
      ' L envelope · ' +
      round(100 * b.fraction) +
      '% closed · ' +
      round(b.lift) +
      ' N lift'
  } catch (e) {
    summary = String(e)
  }
  const s = c.hardware[sensor]
  return (
    <>
      <label>
        Name <input value={p.name} onChange={(e) => edit({ name: e.target.value })} />
      </label>
      <label>
        Site{' '}
        <select value={c.site} onChange={(e) => patch({ site: +e.target.value })}>
          {sites.map((x, i) => (
            <option key={x} value={i}>
              {x}
            </option>
          ))}
        </select>
      </label>
      <label>
        <input
          type="checkbox"
          checked={c.engineering || c.spatial}
          disabled={c.engineering}
          onChange={(e) => patch({ spatial: e.target.checked })}
        />
        {c.engineering ? 'Six degrees of freedom · Engineering' : 'Six degrees of freedom'}
      </label>
      <label>
        <input type="checkbox" checked={c.pair} onChange={(e) => patch({ pair: e.target.checked })} />
        Second vehicle
      </label>
      {c.pair && (
        <label>
          Vehicle B software{' '}
          <select
            aria-label="Vehicle B software"
            value={p.peer?.name || ''}
            onChange={(e) => {
              const v = p.versions.find((v) => v.title + ' · ' + v.date === e.target.value)
              edit({ peer: v ? { name: e.target.value, files: v.files } : undefined })
            }}
          >
            <option value="">Same build, independent memory</option>
            {p.versions.map((v, i) => (
              <option key={i}>
                {v.title} · {v.date}
              </option>
            ))}
          </select>
        </label>
      )}
      {desk.mode === 'Sandbox' && (
        <details>
          <summary>Custom scheduler · {c.hooks.length || 'exercise defaults'}</summary>
          <p>
            Select files for the next launch. The source order in main.cpp determines which command
            wins. Assessment uses the standard exercise sequence and the current program on both
            vehicles.
          </p>
          {tasks.slice(1).map((t) => (
            <label key={t.id}>
              <input
                type="checkbox"
                checked={c.hooks.includes(t.id)}
                onChange={(e) =>
                  patch({
                    hooks: e.target.checked ? [...c.hooks, t.id] : c.hooks.filter((k) => k !== t.id),
                  })
                }
              />
              {t.id}
            </label>
          ))}
          <button onClick={() => patch({ hooks: [] })}>Use exercise defaults</button>
        </details>
      )}
      <p>
        {summary}. All locations are fictional. Restart for geometry and launch changes. Gains,
        setpoints and flow update live.
      </p>
      {Object.entries(fields).map(([g, keys]) => (
        <details key={g} open={g === 'Control and current'}>
          <summary>{g}</summary>
          {keys.map((k) => (
            <label key={k}>
              {labels[k] || k}
              <input
                type="number"
                step="any"
                value={c[k as keyof typeof spec]}
                onChange={(e) => {
                  const v = +e.target.value
                  patch({ [k]: v })
                  if (['kp', 'ki', 'kd', 'current', 'tide'].includes(k))
                    tank.update({ control: { [k]: v } })
                  const topic = (
                    {
                      target: 'DESIRED_HEADING',
                      speed: 'DESIRED_SPEED',
                      demand: 'DESIRED_DEPTH',
                    } as Record<string, string>
                  )[k]
                  if (topic) tank.update({ poke: { [topic]: v } })
                }}
              />
            </label>
          ))}
        </details>
      ))}
      <details>
        <summary>Sensor calibration and failure</summary>
        <select aria-label="Instrument" value={sensor} onChange={(e) => select(e.target.value)}>
          {Object.keys(c.hardware).map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
        {Object.entries(s).map(([k, v]) => (
          <label key={k}>
            {k}
            <input
              type={typeof v === 'boolean' ? 'checkbox' : 'number'}
              checked={!!v}
              step="any"
              value={Number(v)}
              onChange={(e) =>
                patch({
                  hardware: {
                    ...c.hardware,
                    [sensor]: {
                      ...s,
                      [k]: typeof v === 'boolean' ? e.target.checked : +e.target.value,
                    },
                  },
                })
              }
            />
          </label>
        ))}
        <button
          onClick={() => patch({ hardware: { ...c.hardware, [sensor]: defaults.hardware[sensor] } })}
        >
          Restore calibration
        </button>
        <p>
          Hz sets cadence up to 20. Accuracy sets a fixed half-tolerance offset. Noise is the maximum
          random offset. Bias is constant and drift accrues each second. Latency is in seconds. Limit is
          the operating depth, range or motion threshold in sensor units.
        </p>
      </details>
    </>
  )
}
