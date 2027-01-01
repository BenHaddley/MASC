import { useState } from 'react'
import type { World } from '../models'

/** One sample per simulated second. Never draw a line across a failed sensor interval. */
export function Trace({ world }: { world: World }) {
  const [sensor, setSensor] = useState<'temp' | 'salt'>('temp')
  const [pinned, select] = useState<number>()
  const unit = sensor === 'temp' ? '°C' : 'ppt'
  const upper = Math.max(30, Math.floor(world.time))
  const lower = Math.max(0, upper - 150)
  const rows = world.ships.map((s) => s.readings.filter((r) => r.t >= lower))
  const values = rows.flatMap((a) => a.map((r) => r[sensor]))
  const mid = sensor === 'temp' ? 16 : 34
  const span = Math.max(sensor === 'temp' ? 4 : 1, ...values.map((v) => Math.ceil(Math.abs(v - mid))))
  const bottom = mid - span,
    top = mid + span
  const t = Math.max(lower, Math.min(upper, pinned ?? Math.floor(world.time)))
  const x = (time: number) => 38 + ((time - lower) / (upper - lower)) * 455
  const y = (v: number) => 14 + ((top - v) / (top - bottom)) * 107
  const colours = ['#ffd353', '#ff9ec9']
  return (
    <div className="samples">
      <div className="row spread">
        <strong>Sensor history</strong>
        <select
          aria-label="Measurement plot"
          value={sensor}
          onChange={(e) => setSensor(e.target.value as typeof sensor)}
        >
          <option value="temp">Temperature (°C)</option>
          <option value="salt">Salinity (ppt)</option>
        </select>
      </div>
      <svg
        viewBox="0 0 510 150"
        role="img"
        aria-label={
          'Time in seconds and ' +
          (sensor === 'temp' ? 'temperature in degrees Celsius' : 'salinity in parts per thousand') +
          '. Missing readings break the line.'
        }
      >
        {[bottom, mid, top].map((v) => (
          <g key={v}>
            <text x="29" y={y(v) + 4} fill="white" textAnchor="end">
              {v}
            </text>
            <path
              d={`M38 ${y(v)}H493`}
              stroke={v === mid ? '#89e6dd' : '#345669'}
              strokeDasharray={v === mid ? '4 4' : ''}
            />
          </g>
        ))}
        {[0, 0.25, 0.5, 0.75, 1].map((f) => {
          const sec = lower + (upper - lower) * f
          return (
            <text key={f} x={x(sec)} y="141" textAnchor="middle" fill="white">
              {Math.floor(sec)}s
            </text>
          )
        })}
        {rows.map((a, i) => (
          <path
            key={i}
            stroke={colours[i]}
            strokeWidth="2"
            fill="none"
            d={a
              .map((r, j) => (j && r.t - a[j - 1].t === 1 ? 'L' : 'M') + x(r.t) + ' ' + y(r[sensor]))
              .join(' ')}
          />
        ))}
        <path stroke="white" strokeWidth="1" opacity=".75" d={`M${x(t)} 12v111`} />
      </svg>
      <input
        type="range"
        aria-label="Sample time"
        min={lower}
        max={Math.max(1, Math.floor(world.time))}
        value={t}
        onChange={(e) => select(+e.target.value)}
      />
      <div className="row spread">
        <span>{t} s</span>
        {rows.map((a, i) => {
          const row = a.find((r) => r.t === t)
          return (
            <b key={i} style={{ color: colours[i] }}>
              {i ? 'Bravo' : 'Alpha'} · {row ? row[sensor].toFixed(2) + ' ' + unit : 'no sample'}
            </b>
          )
        })}
        <button disabled={pinned === undefined} onClick={() => select(undefined)}>
          Follow
        </button>
      </div>
      <p>
        Pause the mission and slide through the last 150 seconds. Gaps show missing samples. The dashed
        line marks {mid} {unit}. The full record is in Report.
      </p>
    </div>
  )
}
