import { useState } from 'react'
import { front, plan, surveys, surveyFrame, type SurveyId } from './surveyTrace'
import { stamp } from './segment'
import './survey-replay.css'

type Coordinate = { east: number; north: number }
const x = (east: number) => 18 + 0.88 * east
const y = (north: number) => 275 - 0.88 * north
const points = (route: Coordinate[]) => route.map((pt) => x(pt.east) + ',' + y(pt.north)).join(' ')
const colours = ['#59e6cf', '#ffcb64']
const clock = (seconds: number) => stamp(seconds).slice(3)

export function SurveyReplay({ id, progress, seek }: { id: SurveyId; progress: number; seek: (v: number) => void }) {
  const [reveal, toggle] = useState(false)
  const adaptive = id === 'masc-188'
  const { end, missing } = surveys[id]
  const frame = surveyFrame(id, progress * end)
  const gap = missing.find((t, i) => t > frame.time && (i === 0 || t - missing[i - 1] > 5))
  function jump(time: number) {
    seek(Math.min(1, Math.max(0, time / end)))
  }
  return (
    <div className="surveyReplay">
      <div className="replayHeader">
        <strong>{adaptive ? 'Paired survey' : 'Fixed survey'}</strong>
        <span>Mission clock · {clock(frame.time)}</span>
      </div>
      <svg
        viewBox="0 0 392 302"
        role="img"
        aria-label={
          (adaptive ? 'Two separate vehicle tracks' : 'Track and five planned survey legs') +
          ' with north up. ' +
          frame.missing +
          ' missing temperatures so far.'
        }
      >
        <defs>
          <linearGradient id="survey-water" x2="0" y2="1">
            <stop stopColor="#154767" />
            <stop offset="1" stopColor="#0c283e" />
          </linearGradient>
          <pattern id="survey-grid" x="18" y="11" width="44" height="44" patternUnits="userSpaceOnUse">
            <path d="M44 0H0V44" fill="none" stroke="#75cbd7" opacity=".27" />
          </pattern>
        </defs>
        <rect width="392" height="302" rx="9" fill="url(#survey-water)" />
        <rect x="18" y="11" width="352" height="264" fill="url(#survey-grid)" stroke="#447495" />
        <path d="M24 42l6-19 6 19-6-4z" fill="#cee5fa" />
        <text x="43" y="33">
          N
        </text>
        <path d="M261 29v-6h88v6" stroke="#d6e6f3" strokeWidth="2" fill="none" />
        <text x="305" y="42" textAnchor="middle">
          100 m
        </text>
        <text x="19" y="295">
          0 m
        </text>
        <text x="370" y="295" textAnchor="end">
          400 m east
        </text>
        {!adaptive && (
          <g>
            <polyline
              points={points([{ east: 20, north: 20 }, ...plan])}
              fill="none"
              stroke="#cae0eb"
              strokeDasharray="4 4"
              strokeWidth="1.4"
            />
            {plan.map((pt, i) => (
              <circle key={i} cx={x(pt.east)} cy={y(pt.north)} r={3} stroke="#d6ebf9" fill="#122a40" />
            ))}
          </g>
        )}
        {reveal && (
          <polyline
            data-front=""
            points={points(front)}
            stroke="#eba3ff"
            strokeWidth="2.5"
            strokeDasharray="7 4"
            fill="none"
          />
        )}
        {frame.tracks.map(({ trail, fix }, i) => {
          const prev = trail.at(-2) ?? surveys[id].paths[i][1]
          const angle =
            (Math.atan2(y(fix.north) - y(prev.north), x(fix.east) - x(prev.east)) * 180) / Math.PI +
            (trail.length === 1 ? 180 : 0)
          return (
            <g key={fix.vehicle} data-vessel={fix.vehicle} stroke={colours[i]}>
              <polyline
                points={points(trail)}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="3"
              />
              {trail.map((pt, j) =>
                pt.temperature === null ? (
                  <circle
                    key={j}
                    cx={x(pt.east)}
                    cy={y(pt.north)}
                    r="4.3"
                    strokeWidth="2"
                    stroke="#ff9d93"
                    fill="#48233b"
                  />
                ) : null,
              )}
              <g transform={'translate(' + x(fix.east) + ' ' + y(fix.north) + ') rotate(' + angle + ')'}>
                <path d="M-13-6L13 0L-13 6L-9 0Z" fill={colours[i]} stroke="#071b2f" strokeWidth="1.4" />
              </g>
            </g>
          )
        })}
      </svg>
      <div className="surveyReadings">
        {frame.tracks.map(({ fix, ended }, i) => (
          <span key={fix.vehicle} style={{ color: colours[i] }}>
            <strong>{fix.vehicle}</strong> ·{' '}
            {ended ? 'Log ended' : fix.temperature === null ? 'Missing' : fix.temperature.toFixed(2) + ' °C'}
          </span>
        ))}
      </div>
      <small>
        {!adaptive && 'Dashed route · 11 waypoints. '}Pink rings · {frame.missing} missing readings.{' '}
        {reveal && 'Violet line · true front for scoring only.'}
      </small>
      <input
        type="range"
        min={0}
        max={end}
        step={5}
        value={frame.time}
        aria-label="Mission time in seconds"
        aria-valuetext={frame.time + ' seconds'}
        onChange={(e) => jump(Number(e.target.value))}
      />
      <div className="row">
        <button onClick={() => jump(frame.time - 5)} disabled={!frame.time}>
          −5 s
        </button>
        <button onClick={() => jump(frame.time + 5)} disabled={frame.time === end}>
          +5 s
        </button>
        <button onClick={() => jump(gap ?? missing[0])}>{gap === undefined ? 'First gap' : 'Next gap'}</button>
        <button aria-pressed={reveal} onClick={() => toggle((v) => !v)}>
          {reveal ? 'Hide front' : 'Reveal front'}
        </button>
      </div>
      <small>
        Reference log · seed 190 · one sample every 5 s.{' '}
        {frame.tracks.some((t) => !t.ended && t.fix.temperature === null)
          ? adaptive
            ? 'A gap adds no evidence for a turn.'
            : 'The thermometer missed a sample. Keep the waypoint and leave the temperature field empty.'
          : adaptive
            ? reveal
              ? 'Compare the turn locations with the violet line. Steering uses temperature alone.'
              : 'Which vehicle has crossed the front? Reveal it to check.'
            : 'Move to a gap and check whether the next waypoint changes.'}
      </small>
    </div>
  )
}
