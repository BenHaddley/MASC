import { useState } from 'react'
import { exchange, ranking, signedTurn, windows, type Trial } from './flight'

export function FlightTrace({ trial, observed }: { trial: Trial; observed?: string }) {
  const [a, b, c, gain] = trial.values || []
  const [rate, change] = useState(a)
  const [reverse, flip] = useState(false)
  const [guard, protect] = useState(a)
  const [start, schedule] = useState(1)
  if (trial.shape === 'range') {
    const east = reverse ? -a : a
    const k = 82 / Math.max(Math.abs(a), Math.abs(b))
    const x = 155 + east * k,
      y = 110 - b * k
    return (
      <div>
        <svg viewBox="0 0 310 220" role="img" aria-label="Direct line and two perpendicular legs">
          <path stroke="#567481" d="M5 110H305M155 5V215" />
          <path d={'M155 110H' + x + 'V' + y} stroke="#ffc857" strokeDasharray="5 3" fill="none" strokeWidth="3" />
          <path d={'M155 110L' + x + ' ' + y} stroke="#46ead0" strokeWidth="3" />
          <circle cx={x} cy={y} r="5" fill="#fff" />
          <text x="9" y="18">
            N ↑
          </text>
          <text x={east < 0 ? 6 : 246} y={y + 5}>
            Target
          </text>
          <text x={east < 0 ? 80 : 160} y={b < 0 ? 100 : 130}>
            {east} m E
          </text>
          <text x={east < 0 ? 5 : 245} y={(110 + y) / 2}>
            {b} m N
          </text>
        </svg>
        <button onClick={() => flip(!reverse)}>Flip east sign</button> Direct {+Math.hypot(east, b).toFixed(3)} m · legs{' '}
        {Math.abs(east) + Math.abs(b)} m
      </div>
    )
  }
  if (trial.shape === 'compass') {
    const h = reverse ? b : a,
      t = reverse ? a : b
    const pos = (heading: number, r: number) => [
      151 + r * Math.sin((heading * Math.PI) / 180),
      108 - r * Math.cos((heading * Math.PI) / 180),
    ]
    const arc = (r: number, d: number) =>
      'M' +
      pos(h, r) +
      ' A' +
      r +
      ' ' +
      r +
      ' 0 ' +
      (Math.abs(d) > 180 ? 1 : 0) +
      ' ' +
      (d > 0 ? 1 : 0) +
      ' ' +
      pos(t, r)
    return (
      <div>
        <svg role="img" aria-label="Raw turn in amber and shortest signed turn in aqua" viewBox="0 0 302 214">
          <circle cx="151" cy="108" r="81" fill="#0f3145" stroke="#71909f" />
          <path d={arc(69, t - h)} strokeWidth="6" stroke="#ffc857" fill="none" />
          <path d={arc(81, signedTurn(t, h))} strokeWidth="9" strokeLinecap="round" stroke="#40efd6" fill="none" />
          <path d={'M151 108 L' + pos(h, 79) + ' M151 108 L' + pos(t, 79)} stroke="white" />
          <text x="146" y="16">
            N
          </text>
          <text x="146" y="205">
            S
          </text>
          <text x="16" y="112">
            {h}°
          </text>
          <text x="246" y="112">
            {t}°
          </text>
        </svg>
        <p>
          Raw {t - h}° · wrapped {signedTurn(t, h)}° · same reading {signedTurn(h, h)}°
        </p>
        <button onClick={() => flip(!reverse)}>Swap headings</button>
      </div>
    )
  }
  if (trial.shape === 'score')
    return (
      <table>
        <caption>Utility for {a}°</caption>
        <thead>
          <tr>
            <th>Candidate</th>
            <th>Gap</th>
            <th>Score</th>
          </tr>
        </thead>
        <tbody>
          {ranking(a).map(({ heading, score }) => (
            <tr key={heading}>
              <td>{heading}°</td>
              <td>{180 - score}°</td>
              <td>{score}</td>
            </tr>
          ))}
        </tbody>
      </table>
    )
  if (trial.shape === 'feedback') {
    const kp = reverse ? 0 : gain
    return (
      <>
        <table>
          <caption>
            Target {c}° · gain {kp}
          </caption>
          <thead>
            <tr>
              <th>Compass</th>
              <th>Error</th>
              <th>Rudder</th>
            </tr>
          </thead>
          <tbody>
            {[a, b].map((h) => (
              <tr key={h}>
                <td>{h}°</td>
                <td>{signedTurn(c, h)}°</td>
                <td>{+(kp * signedTurn(c, h)).toFixed(2)}°</td>
              </tr>
            ))}
          </tbody>
        </table>
        <button onClick={() => flip(!reverse)}>{reverse ? 'Restore gain' : 'Test zero gain'}</button>
      </>
    )
  }
  if (!trial.events) return null
  const request = trial.events.length === 5
  const packets = trial.events[0][0] === 'A received'
  const current = windows(start, guard)
  const events = request ? exchange(rate).events : packets ? current.events : trial.events
  const end = Math.max(...events.map((e) => e[2]))
  return (
    <div>
      <svg viewBox={'0 0 366 ' + (events.length * 31 + 28)} role="img" aria-label="Time diagram in seconds">
        {events.map(([name, x, y], i) => (
          <g transform={'translate(0 ' + (i * 31 + 6) + ')'} key={name}>
            <text x="3" y="15">
              {name}
            </text>
            <rect x="109" y="0" width="243" height="19" fill="#1c4056" />
            <rect
              x={109 + (x * 243) / end}
              y="0"
              width={(243 * (y - x)) / end}
              height="19"
              fill={
                request && Number(observed) === 2 && ![1, 3].includes(i) ? '#577283' : i % 2 ? '#ffcb5d' : '#43dfc6'
              }
            />
          </g>
        ))}
        <text x="106" y={events.length * 31 + 17}>
          0
        </text>
        <text textAnchor="end" x="352" y={events.length * 31 + 17}>
          {+end.toFixed(3)} s
        </text>
      </svg>
      {request && (
        <label>
          Bitrate · {rate} bit/s
          <input
            type="range"
            min="200"
            max={Math.max(1600, a)}
            step="100"
            value={rate}
            onChange={(e) => change(+e.target.value)}
          />
        </label>
      )}
      {packets && (
        <>
          <label>
            B starts · {start} s
            <input
              type="range"
              min="0"
              max={Math.max(3, 2 + guard)}
              step=".05"
              value={start}
              onChange={(e) => schedule(+e.target.value)}
            />
          </label>
          <label>
            Guard · {guard} s
            <input
              type="range"
              min="0"
              max={Math.max(1, a)}
              step=".05"
              value={guard}
              onChange={(e) => protect(+e.target.value)}
            />
          </label>
          <p role="status">
            {+current.overlap.toFixed(3)} s overlap · {start >= current.earliest ? 'Guard clear' : 'Move B later'}
          </p>
        </>
      )}
      <table>
        <caption>Simulation time · seconds</caption>
        <thead>
          <tr>
            <th>Event</th>
            <th>From</th>
            <th>Until</th>
          </tr>
        </thead>
        <tbody>
          {events.map(([label, x, y]) => (
            <tr key={label}>
              <td>{label}</td>
              <td>{+x.toFixed(4)}</td>
              <td>{+y.toFixed(4)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {request && (
        <p>
          First bit {+events[4][1].toFixed(4)} s · last bit {+events[4][2].toFixed(4)} s
        </p>
      )}
    </div>
  )
}
