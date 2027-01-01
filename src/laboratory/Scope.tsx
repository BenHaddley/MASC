import { useRef, useState } from 'react'
import { download } from '../store'
import { wrap, clip } from './model'
import { csv } from './Instruments'
import { round, type Frame } from './engine'
import type { Context } from './types'
export const instruments: Record<string, string[]> = {
  Heading: ['NAV_HEADING', '°', 'DESIRED_HEADING', 'Compass', 'h'],
  Depth: ['NAV_DEPTH', 'm', 'DESIRED_DEPTH', 'Pressure', 'z'],
  Speed: ['NAV_SPEED', 'm/s', 'DESIRED_SPEED', 'DVL', 'speed'],
  Battery: ['battery', '%', '', 'Power budget', 'battery'],
  'Heading error': ['error', '°', '', 'Compass'],
  Rudder: ['rudderDeg', '°', 'command', 'Servo'],
  'Shaft speed': ['rpm', 'rpm', '', 'Motor'],
  'Sway velocity': ['sway', 'm/s', '', 'Hull'],
  'Depth rate': ['w', 'm/s', '', 'Hull'],
  'Pitch rate': ['q', '°/s', '', 'Hull'],
  'Roll rate': ['p', '°/s', '', 'Hull'],
  'Propeller thrust': ['force', 'N', '', 'Motor'],
  'Axial drag': ['drag', 'N', '', 'Hull'],
  'Sensor azimuth': ['scan', '°', 'SCAN', 'Servo'],
  'Science lamps': ['lights', 'fraction', 'LIGHTS', 'Power budget'],
  Motor: ['motor', 'fraction', 'MOTOR', 'Motor'],
  'Controller output': ['command', '°', '', 'Servo'],
  'Sensor noise': ['compassNoise', '°', '', 'Compass'],
  'Position error': ['uncertainty', 'm', '', 'Acoustic fix'],
  Temperature: ['TEMP', '°C', '', 'CTD', 'field'],
  Salinity: ['SALINITY', 'PSU', '', 'CTD'],
  'Communications latency': ['latency', 's', '', 'Acoustic modem'],
  Pressure: ['PRESSURE', 'kPa', '', 'Pressure'],
  Accelerometer: ['ACCEL', 'm/s²', '', 'Accelerometer', 'ax'],
  Gyroscope: ['GYRO', '°/s', '', 'Gyro', 'yaw'],
  GPS: ['GPS_X', 'm east', '', 'GPS', 'x'],
  Altimeter: ['ALTITUDE', 'm', '', 'Altimeter'],
  CTD: ['CONDUCTIVITY', 'S/m', '', 'CTD'],
  Time: ['t', 's', '', 'Mission clock'],
  Sonar: ['SONAR', 'm', '', 'Sonar'],
  'Speed log': ['WATER_SPEED', 'm/s', '', 'Speed log', 'speed'],
  IMU: ['PITCH', '°', '', 'IMU', 'pitch'],
  'Water quality': ['OXYGEN', 'mg/L', '', 'Water quality'],
  'Acoustic fix': ['AC_X', 'm east', '', 'Acoustic fix', 'x'],
}
export function reading(f: Frame, s: string) {
  const [key, u] = instruments[s]
  return Number.isFinite(f[key])
    ? f[key].toFixed(s === 'Battery' ? 0 : s === 'Time' || s === 'Motor' ? 2 : 1) +
        (u === '%' || u === '°' ? '' : ' ') +
        u
    : '—'
}
function png(svg: SVGSVGElement) {
  const img = new Image(),
    url = URL.createObjectURL(
      new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }),
    )
  img.onload = () => {
    const canvas = document.createElement('canvas')
    canvas.width = 2140
    canvas.height = 510
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#081421'
    ctx.fillRect(0, 0, 2140, 510)
    ctx.drawImage(img, 0, 0, 2140, 510)
    const link = document.createElement('a')
    link.download = 'response.png'
    link.href = canvas.toDataURL()
    link.click()
    URL.revokeObjectURL(url)
  }
  img.src = url
}
export function Scope({
  ctx,
  name,
  select,
  previous,
}: {
  ctx: Context
  name: string
  select: (k: string) => void
  previous?: Frame[]
}) {
  const [key, unit, goal] = instruments[name],
    [hide, show] = useState<number[]>([]),
    [compare, overlay] = useState(false),
    [held, freeze] = useState<Frame[]>(),
    [span, zoom] = useState(30),
    [start, pan] = useState<number>(),
    [cursor, point] = useState<number>(),
    [menu, open] = useState(false),
    [pin, lock] = useState(false)
  const drag = useRef<[number, number] | null>(null),
    svg = useRef<SVGSVGElement>(null)
  const data = held || ctx.history,
    last = data.at(-1)?.t || 0
  const a = start ?? Math.max(0, last - span),
    b = a + span
  const visible = (d: Frame[]) => d.filter((v) => v.t >= a - 0.001 && v.t <= b + 0.001)
  const range = visible(data),
    prior = compare && previous ? visible(previous) : []
  const traces = [range, goal ? range : [], prior].map((rows, i) => {
    let base = range[0]?.[key] ?? ctx.f[key]
    return rows.map((row) => {
      const raw = row[i === 1 ? goal : key]
      if (!Number.isFinite(raw)) return [row.t, NaN]
      base = name === 'Heading' && Number.isFinite(base) ? base + wrap(raw - base) : raw
      return [row.t, base]
    })
  })
  const vals = traces.flatMap((r) => r.map((p) => p[1]).filter(Number.isFinite))
  const min = vals.length ? Math.min(...vals) : ctx.f[key] || 0,
    max = vals.length ? Math.max(...vals) : min
  const fixed = name === 'Heading' && min >= 70 && max <= 100
  const step = fixed ? 5 : Math.max(0.001, (max - min || Math.abs(min) * 0.1 || 1) / 5)
  const lo = fixed ? 70 : (min + max) / 2 - 3 * step,
    hi = lo + 6 * step
  const x = (v: number) => 89 + ((v - a) * 953) / span,
    y = (v: number) => 193 - ((v - lo) * 140) / (hi - lo)
  const hover =
    cursor === undefined
      ? undefined
      : range.reduce<Frame | undefined>(
          (r, v) => (!r || Math.abs(v.t - cursor) < Math.abs(r.t - cursor) ? v : r),
          undefined,
        )
  const getX = (e: React.PointerEvent | React.WheelEvent) =>
    clip(
      (((e.clientX - svg.current!.getBoundingClientRect().left) * 1070) / svg.current!.clientWidth -
        89) /
        953,
      0,
      1,
    )
  const changeZoom = (factor: number, at = 0.5) => {
    const n = clip(span * factor, 1, Math.max(30, last))
    zoom(n)
    pan(clip(a + at * (span - n), 0, Math.max(0, last - n)))
  }
  const title = name + (['Heading', 'Depth', 'Speed'].includes(name) ? ' response' : '') + ' over time'
  return (
    <div className="scope">
      <svg
        ref={svg}
        aria-label={title}
        role="img"
        data-target={range.at(-1)?.[goal]}
        data-value={range.at(-1)?.[key]}
        data-samples={range.length}
        viewBox="0 0 1070 255"
        preserveAspectRatio="none"
        fontFamily="Inter,Arial,sans-serif"
        fontSize={16.5}
        fill="#f5f7ff"
        onWheel={(e) => changeZoom(e.deltaY > 0 ? 1.3 : 0.75, getX(e))}
        onPointerDown={(e) => {
          if (e.button === 0) {
            drag.current = [getX(e), a]
            e.currentTarget.setPointerCapture(e.pointerId)
          }
        }}
        onPointerMove={(e) => {
          const d = drag.current
          if (d && Math.abs(d[0] - getX(e)) > 0.003)
            pan(clip(d[1] + (d[0] - getX(e)) * span, 0, Math.max(0, last - span)))
          if (!pin) point(a + getX(e) * span)
        }}
        onPointerUp={(e) => {
          if (drag.current && Math.abs(drag.current[0] - getX(e)) < 0.003) {
            point(a + getX(e) * span)
            lock(!pin)
          }
          drag.current = null
        }}
        onPointerLeave={() => {
          if (!pin) point(undefined)
        }}
        onLostPointerCapture={() => (drag.current = null)}
      >
        <defs>
          <clipPath id="trace-box">
            <rect x="88" y="51" width="956" height="145" />
          </clipPath>
        </defs>
        <text x="16" y="28" fontSize="20" fontWeight="600">
          {title}
          {held ? ' · Frozen' : ''}
          {compare ? ' · Previous in purple' : ''}
        </text>
        {Array.from({ length: 7 }, (_, i) => (
          <g key={i}>
            <path
              d={`M89 ${193 - (140 * i) / 6}H1042 M${89 + (953 * i) / 6} 53V193`}
              fill="none"
              stroke="#42576a"
            />
            <text x="78" y={199 - (140 * i) / 6} textAnchor="end">
              {+(lo + i * step).toFixed(step < 1 ? 3 : step < 5 ? 1 : 0)}
            </text>
            <text x={89 + (953 * i) / 6} y="218" textAnchor="middle">
              {round(a + (span * i) / 6)}
            </text>
          </g>
        ))}
        <path d="M89 53V193H1042" fill="none" stroke="#d6e1e9" />
        <text x="566" y="241" textAnchor="middle">
          Time (s)
        </text>
        <text
          transform="translate(34 124) rotate(-90)"
          textAnchor="middle"
          fontSize={name.length > 14 ? 12 : 16.5}
        >
          {name} ({unit})
        </text>
        <g clipPath="url(#trace-box)">
          {traces.map((points, i) => {
            let pen = false
            return (
              !hide.includes(i) && (
                <path
                  key={i}
                  data-series={['Measured', 'Target', 'Previous'][i]}
                  fill="none"
                  stroke={['#22f5db', '#ffe631', '#d4a7ff'][i]}
                  strokeWidth={i ? 2.7 : 4}
                  strokeDasharray={i === 1 ? '10 6' : undefined}
                  d={points
                    .map(([t, v]) => {
                      if (!Number.isFinite(v)) {
                        pen = false
                        return ''
                      }
                      const op = pen ? 'L' : 'M'
                      pen = true
                      return op + x(t).toFixed(2) + ' ' + y(v).toFixed(2)
                    })
                    .join('')}
                />
              )
            )
          })}
        </g>
        {hover && Number.isFinite(hover[key]) && (
          <g>
            <path
              stroke="#98aebb"
              strokeDasharray="4 4"
              d={`M${x(hover.t)} 53V193M89 ${y(traces[0][range.indexOf(hover)][1])}H1042`}
            />
            <text
              x={clip(x(hover.t), 200, 930)}
              y={48}
              fontSize={14}
              fill="#89fff2"
              textAnchor="middle"
            >
              {round(hover.t)} s · {round(hover[key])} {unit}
              {goal ? ' / ' + round(hover[goal]) : ''}
            </text>
          </g>
        )}
      </svg>
      <button
        className="plotTitle"
        title="Graph controls"
        aria-label="Graph controls"
        aria-expanded={menu}
        onClick={() => open(!menu)}
      />
      <div className="key">
        {['Measured', ...(goal ? ['Target'] : [])].map((label, i) => (
          <button
            key={label}
            aria-pressed={!hide.includes(i)}
            onClick={() => show(hide.includes(i) ? hide.filter((j) => j !== i) : hide.concat(i))}
          >
            <i />
            {label}
          </button>
        ))}
      </div>
      {menu && (
        <div className="scopeTools dbar">
          <select
            aria-label="Graph measurement"
            value={name}
            onChange={(e) => {
              select(e.target.value)
              show([])
            }}
          >
            {Object.keys(instruments).map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
          <button onClick={() => changeZoom(0.5)}>Zoom in</button>
          <button onClick={() => changeZoom(2)}>Zoom out</button>
          <button
            onClick={() => {
              zoom(30)
              pan(undefined)
              lock(false)
              point(undefined)
            }}
          >
            Reset zoom
          </button>
          <button onClick={() => freeze(held ? undefined : data)}>
            {held ? 'Unfreeze' : 'Freeze'}
          </button>
          <button disabled={!previous?.length} aria-pressed={compare} onClick={() => overlay(!compare)}>
            Compare
          </button>
          <button onClick={() => download('scope.csv', csv(range))}>CSV</button>
          <button onClick={() => png(svg.current!)}>PNG</button>
          <button onClick={() => open(false)}>Close</button>
        </div>
      )}
    </div>
  )
}

export function Sensors({
  ctx,
  name,
  select,
  meters,
  set,
}: {
  ctx: Context
  name: string
  select: (s: string) => void
  meters: string[]
  set: (v: string[]) => void
}) {
  const { c, f, open } = ctx,
    [key, u, target, device, actual] = instruments[name],
    sensor = c.hardware[device]
  const drop = key === 'GPS_X' && f.z > c.hardware.GPS.limit
  return (
    <section className="dscroll instruments">
      <div className="dbar">
        <select aria-label="Selected instrument" value={name} onChange={(e) => select(e.target.value)}>
          {Object.entries(instruments).map(([k, row]) => (
            <option value={k} key={k}>
              {k} · {row[3]}
            </option>
          ))}
        </select>
        <button onClick={() => open('Faults')}>Fault experiments</button>
        <button onClick={() => open('Vessel')}>Calibration</button>
        <button onClick={() => ctx.view('Instruments')}>All instruments</button>
      </div>
      <h3>
        {device}　{reading(f, name)}
      </h3>
      <p>
        {key} · {u} {target && ` · Desired ${round(f[target])} ${u}`}{' '}
        {actual && Number.isFinite(f[actual]) && ` · True ${round(f[actual])} ${u}`}
      </p>
      {sensor ? (
        <>
          <p>
            {sensor.hz} Hz · {sensor.latency * 1000} ms latency · accuracy ±{sensor.accuracy} · random
            noise ±{sensor.noise} · bias {sensor.bias} · drift {sensor.drift}/s
          </p>
          <p>
            {drop
              ? 'Surface within 0.15 m for GPS.'
              : sensor.failed || !Number.isFinite(f[key])
                ? 'No current sample. Check range, power and sensor faults.'
                : sensor.bias || sensor.drift
                  ? 'Calibration offset active.'
                  : 'Factory calibration.'}{' '}
            The controller receives sampled values. Delay leaves a reading behind a moving vehicle. Bias
            displaces the average while noise varies across readings. The graph below tracks this
            channel.
          </p>
        </>
      ) : (
        <p>
          {key === 'latency'
            ? 'Packet driven. The latest delay includes queue time, packet transmission and sound travel. Send a packet in the Channel exercise to measure it.'
            : 'This simulated channel is exact at the 20 Hz instrument clock and has no added sensor noise, latency or calibration offset.'}
        </p>
      )}
      <details>
        <summary>Customise telemetry</summary>
        {meters.map((m, i) => (
          <label key={i}>
            Slot {i + 1}
            <select
              value={m}
              onChange={(e) => set(meters.map((s, j) => (i === j ? e.target.value : s)))}
            >
              {Object.keys(instruments).map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
        ))}
      </details>
      <div className="dgrid">
        {Object.keys(instruments).map((k) => (
          <button onClick={() => select(k)} key={k} aria-pressed={k === name}>
            <span>{k}</span> <strong>{reading(f, k)}</strong>
          </button>
        ))}
      </div>
    </section>
  )
}
