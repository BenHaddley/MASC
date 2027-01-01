import { useState } from 'react'
import { Dial } from './Walkthrough'
import type { Report } from './report'

// Same reduced yaw model, actuator lag and 20 Hz sample clock as the f4 harness.
// The initial fix is prescribed, the curves then evolve from the selected law.
function response(feedback: boolean, heading: number) {
  let fin = 0,
    yaw = 0
  const points: number[] = []
  for (let tick = 0; tick <= 100; tick++) {
    const demand = feedback ? 0.02 * (90 - heading) : 0.4
    points.push(heading)
    fin += (0.05 * (demand - fin)) / 0.18
    yaw += (0.05 * (42 * fin - yaw)) / 0.78
    heading += 0.05 * yaw
  }
  return points
}
export function FreshReading({ intro, report }: { intro: boolean; report?: Report }) {
  const [choice, answer] = useState<number>()
  const [reading, measure] = useState(84)
  const [tick, seek] = useState(0)
  const closed = response(true, reading),
    open = response(false, reading)
  const y = (v: number) => 175 - (v - 60) * 1.23
  const path = (a: number[]) =>
    a
      .slice(0, tick + 1)
      .map((v, i) => (i ? 'L' : 'M') + (248 + 1.76 * i) + ' ' + y(v))
      .join('')
  const at = closed[tick]
  return (
    <section className="freshReading">
      <h3>Same target, new reading</h3>
      <p>
        The target is 90°. At 70° the pilot requested 12° of rudder. The compass now reads 84°. Should we send the same
        command?
      </p>
      {[
        'Yes, the target is still 90°',
        'No, the error fell from 20° to 6°',
        'No, reverse the rudder because the heading increased',
      ].map((v, i) => (
        <button key={v} aria-pressed={choice === i} onClick={() => answer(i)}>
          {v}
        </button>
      ))}
      {choice !== undefined && (
        <>
          <p role="status" className={choice === 1 ? 'yes' : 'no'}>
            {
              [
                'The target stayed fixed, but the distance to it changed. Recompute 90 minus 84.',
                'Correct. With 0.6° of rudder per degree of error, the new demand is 3.6°, or 0.12 of full travel.',
                '84° is still below 90°. The error stays positive. Ease the starboard turn.',
              ][choice]
            }
          </p>
          <p>
            Compare two simulated runs from the new reading. Both begin with a centred fin and zero yaw rate. The yellow line
            holds the original 12° rudder. The green line recomputes the command every 0.05 s.
          </p>
          <svg
            className="helmDial"
            viewBox="0 0 440 203"
            role="img"
            aria-label={'Feedback compass ' + at.toFixed(1) + ' degrees. Held rudder ' + open[tick].toFixed(1) + ' degrees.'}
          >
            <Dial heading={at} />
            <path d="M248 28v147h176" fill="none" stroke="#afc6d9" />
            <path d={'M248 ' + y(90) + 'h176'} stroke="white" strokeDasharray="3 4" />
            <text x="207" y={y(90) + 4}>
              90°
            </text>
            <text x="247" y="193">
              0 s
            </text>
            <text x="391" y="193">
              5 s
            </text>
            {[open, closed].map((data, i) => (
              <path key={i} d={path(data)} stroke={i ? '#46efc8' : '#ffc64e'} fill="none" strokeWidth="3" />
            ))}
          </svg>
          <label>
            New compass fix · {reading}°
            <input type="range" min="70" max="98" value={reading} onChange={(e) => measure(+e.target.value)} />
          </label>
          <label>
            Elapsed time · {(tick / 20).toFixed(2)} s
            <input type="range" min="0" max="100" value={tick} onChange={(e) => seek(+e.target.value)} />
          </label>
          <button onClick={() => seek(tick === 100 ? 0 : 100)}>
            {tick === 100 ? 'Rewind comparison' : 'Compare after 5 s'}
          </button>
          <p>
            Held rudder {open[tick].toFixed(1)}° · Feedback {at.toFixed(1)}° · Error {(90 - at).toFixed(1)}°. Try a reading
            beyond the target and watch the correction change sign.
          </p>
          {intro ? (
            <a href="#/learn/f4">Revisit this loop in Module 8 with your C++ controller →</a>
          ) : (
            <p>
              {report?.values.at84 !== undefined
                ? 'Your compiled function requested ' +
                  report.values.at70.toFixed(1) +
                  '° at 70° and ' +
                  report.values.at84.toFixed(1) +
                  '° at 84°.'
                : 'Run your own C++ in the workspace to compare its demands with the reference pilot.'}
            </p>
          )}
        </>
      )}
    </section>
  )
}
