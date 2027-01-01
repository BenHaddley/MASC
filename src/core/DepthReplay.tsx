import { useEffect, useRef, useState } from 'react'
import { Pause, Play, RotateCcw } from 'lucide-react'
import { get, signal } from '../store'
import { depthFrame, narration, trueDepth } from './depthTrace'
import './depth-replay.css'

const x = (t: number) => 38 + t * 9
const y = (m: number) => 34 + m * 9
const points = Array.from({ length: 72 }, (_, i) => (i + 1) / 2).filter((t) => t <= 12 || t >= 18)
const chapters = [
  [8, 'Dive'],
  [16, 'Silence'],
  [20, 'Recovery'],
  [28, 'Jump'],
  [28.75, 'Return'],
] as const

function DivePlot({ time }: { time: number }) {
  const frame = depthFrame(time)
  const at = x(time)
  const bottom = y(trueDepth(time))
  return (
    <svg
      role="img"
      viewBox="0 0 400 200"
      aria-label={`Simulated dive at ${frame.tick} seconds. True depth ${trueDepth(time).toFixed(2)} metres. ${frame.depth === null ? 'Awaiting first sample' : 'Last depth reading ' + frame.depth.toFixed(2) + ' metres'}.`}
    >
      <defs>
        <linearGradient id="dive-water" x2="0" y2="1">
          <stop stopColor="#105773" />
          <stop offset="1" stopColor="#081e32" />
        </linearGradient>
        <linearGradient id="dive-hull" x2="0" y2="1">
          <stop stopColor="#fffaab" />
          <stop offset=".42" stopColor="#ffcf33" />
          <stop offset="1" stopColor="#cd8003" />
        </linearGradient>
      </defs>
      <rect width="400" height="200" fill="url(#dive-water)" />
      <text x="12" y="20">
        Depth (m)
      </text>
      <circle fill="#64f2d6" r="3" cx="149" cy="15" />
      <text x="158" y="20">
        Sensor
      </text>
      <path d="M249 15h20" stroke="#ffdc55" strokeDasharray="4 3" strokeWidth="2" />
      <text x="275" y="20">
        True depth
      </text>
      <rect x={x(12)} y={34} width={54} height="129" fill="#ffb568" opacity=".12" />
      {[0, 4, 8, 12].map((d) => (
        <g key={d}>
          <path d={`M38 ${y(d)}h324`} stroke={d ? '#38718a' : '#90dee5'} />
          <text textAnchor="end" x="28" y={y(d) + 5}>
            {d}
          </text>
        </g>
      ))}
      {[0, 6, 12, 18, 24, 30, 36].map((s) => (
        <g key={s}>
          <path d={`M${x(s)} 34V163`} stroke="#6e9faf" opacity=".32" />
          <text x={x(s)} y="184" textAnchor="middle">
            {s}
            {s === 36 ? ' s' : ''}
          </text>
        </g>
      ))}
      <path
        d={`M38 34L${x(20)} ${y(12)}L362 ${y(trueDepth(36))}`}
        stroke="#ffdc55"
        strokeWidth="2"
        fill="none"
        strokeDasharray="4 4"
      />
      <path d={`M${at} 34V163`} stroke="white" strokeWidth="1" opacity=".8" />
      {points
        .filter((t) => t <= time && t !== 28)
        .map((t) => (
          <circle key={t} cx={x(t)} cy={y(trueDepth(t))} r="1.9" fill="#64f2d6" />
        ))}
      {time >= 28 && (
        <g>
          <path d="M290 104v50m-5 -6l5 7 5 -7" stroke="#ff9876" fill="none" strokeWidth="2.2" />
          <text x="301" y="155" style={{ fill: '#ffb695' }}>
            60 m
          </text>
        </g>
      )}
      {time > 12 && time < 18 && (
        <text x={x(15)} y="57" textAnchor="middle">
          Silent
        </text>
      )}
      <g transform={`translate(${at} ${bottom}) rotate(${time < 20 ? 31 : -17})`}>
        <path
          fill="url(#dive-hull)"
          stroke="#2d331c"
          strokeWidth=".7"
          d="M-17 0l-5 -8h5l5 4H9Q17 -4 19 0Q17 4 9 4H-12l-5 4h-5z"
        />
        <path d="M-6 -4H2V4H-6z" fill="#e7f5f8" />
        <circle cx="13" r="1.6" fill="#08243e" />
      </g>
    </svg>
  )
}

function explain(f: ReturnType<typeof depthFrame>, connected: boolean) {
  if (f.age === null)
    return 'Launch the simulator, the rate calculator and the guard. The first reading arrives at 0.5 s.'
  if (f.tick > 12 && f.tick < 18)
    return `The last sample came at 12 s. Its age is ${f.tick} − 12 = ${f.age} s. The guard rejects it only after 2 s.`
  if (f.tick >= 28 && f.tick < 29) {
    if (!connected)
      return 'With no rate publisher, the guard still uses its initial zero. A fresh but impossible message slips through.'
    if (f.tick === 28.75)
      return 'The return from 60 m to 9.45 m takes 0.5 s. That gives −101.1 m/s. The lower limit matters too.'
    if (f.tick === 28.5)
      return 'The new depth has arrived. The 5 Hz rate process next runs at 28.6 s. Check the guard again at 28.75 s.'
    return 'From 9.75 m to 60 m in 0.5 s gives +100.5 m/s. This fresh reading exceeds the 3 m/s limit.'
  }
  if (f.tick >= 18 && f.tick < 18.5)
    return 'Depth increased from 7.2 m to 10.8 m over six seconds. Divide by the whole gap to recover 0.6 m/s.'
  return 'The guard checks age and speed four times per second. A positive depth rate means the submarine is diving.'
}

export function DepthReplay() {
  const track = useRef<HTMLAudioElement>(null)
  const [time, seek] = useState(0)
  const [on, playing] = useState(false)
  const [captionsOnly, setCaptionsOnly] = useState(false)
  const attempt = useRef(0)
  const [rate, setRate] = useState(1)
  const [connected, connect] = useState(true)
  const f = depthFrame(time, connected)
  const caption = narration.filter(([start]) => time >= start).at(-1)![1]

  function stop() {
    attempt.current++
    track.current?.pause()
    playing(false)
  }
  useEffect(() => {
    const audio = track.current!
    window.addEventListener('masc-unload-video', stop)
    return () => {
      window.removeEventListener('masc-unload-video', stop)
      attempt.current++
      audio.pause()
    }
  }, [])
  useEffect(() => {
    if (!on) return
    const audio = track.current!
    const token = attempt.current
    let last = performance.now()
    let mediaTime = audio.currentTime
    // A player can emit "playing" with the entire file buffered and a frozen clock.
    const timer = setInterval(
      () => {
        if (token !== attempt.current) return
        const now = performance.now()
        if (captionsOnly) {
          const dt = ((now - last) * rate) / 1000
          last = now
          seek((t) => Math.min(36, t + dt))
        } else if (audio.currentTime !== mediaTime) {
          mediaTime = audio.currentTime
          last = now
          seek(Math.min(36, mediaTime))
        } else if (now - last > 3000) {
          audio.pause()
          setCaptionsOnly(true)
        }
      },
      matchMedia('(prefers-reduced-motion: reduce)').matches ? 250 : 50,
    )
    return () => clearInterval(timer)
  }, [on, captionsOnly, rate])
  useEffect(() => {
    if (on && time >= 36) stop()
  }, [time, on])
  function jump(target: number) {
    stop()
    seek(target)
  }
  function toggle() {
    const audio = track.current!
    if (on) return stop()
    signal('pause')
    const token = ++attempt.current
    const start = time >= 36 ? 0 : time
    seek(start)
    setCaptionsOnly(false)
    playing(true)
    try {
      audio.currentTime = start
      audio.playbackRate = rate
      audio.volume = get().pref.volume
      audio.play().catch(() => {
        if (attempt.current === token) setCaptionsOnly(true)
      })
    } catch {
      setCaptionsOnly(true)
    }
  }
  return (
    <section className="depthReplay" aria-labelledby="replay-heading">
      <h2 id="replay-heading">Can you trust the depth?</h2>
      <p>
        Follow one simulated dive through MOOSDB. The yellow hull follows the true depth. Each green dot is a
        new message. Compare this worked example with the output of your own C++ below.
      </p>
      <audio
        ref={track}
        preload="metadata"
        src={import.meta.env.BASE_URL + 'narration/depth-guard.mp3'}
        onEnded={() => {
          if (track.current?.ended) jump(36)
        }}
      />
      <DivePlot time={time} />
      <div className="diveData">
        <span>
          NAV_DEPTH<b>{f.depth === null ? '—' : f.depth.toFixed(2) + ' m'}</b>
        </span>
        <span>
          Age<b>{f.age === null ? '—' : f.age.toFixed(2) + ' s'}</b>
        </span>
        <span>
          DEPTH_RATE
          <b>{!connected ? 'Offline' : f.rate === null ? '—' : f.rate.toFixed(2) + ' m/s'}</b>
        </span>
      </div>
      <div className="diveDecision" data-time={f.tick}>
        <strong>{f.tick.toFixed(2)} s</strong>
        <strong className={f.ok ? 'yes' : 'no'}>
          DEPTH_OK = {Number(f.ok)} ·{' '}
          {f.age === null
            ? 'Waiting'
            : f.stale
              ? 'Stale'
              : f.jump
                ? 'Rate outside limit'
                : !connected && f.sample === 28
                  ? 'Jump missed'
                  : 'Accepted'}
        </strong>
      </div>
      <input
        aria-label="Dive time in seconds"
        type="range"
        min="0"
        max="36"
        step="0.25"
        value={f.tick}
        onChange={(e) => jump(+e.target.value)}
      />
      <div className="row">
        <button onClick={toggle} className="primary">
          {on ? <Pause /> : <Play />}
          {on ? 'Pause replay' : time >= 36 ? 'Replay dive' : 'Play with narration'}
        </button>
        <button aria-label="Rewind dive" className="icon" onClick={() => jump(0)}>
          <RotateCcw />
        </button>
        <select
          aria-label="Dive playback speed"
          value={rate}
          onChange={(e) => {
            track.current!.playbackRate = +e.target.value
            setRate(+e.target.value)
          }}
        >
          {[0.5, 0.75, 1, 1.5, 2].map((r) => (
            <option key={r} value={r}>
              {r}×
            </option>
          ))}
        </select>
      </div>
      <p className="diveCaption">{caption}</p>
      {captionsOnly && (
        <p role="status">
          Audio stalled. The replay uses timed captions. Press play again to retry the recording.
        </p>
      )}
      <div className="row" role="group" aria-label="Inspect a moment">
        {chapters.map(([at, name]) => (
          <button key={at} aria-pressed={f.tick === at} onClick={() => jump(at)}>
            {name}
          </button>
        ))}
      </div>
      <p className="diveMath">{explain(f, connected)}</p>
      <label>
        <input
          type="checkbox"
          checked={connected}
          onChange={(e) => {
            connect(e.target.checked)
            jump(28)
          }}
        />{' '}
        Launch pDepthRate
      </label>
      <p className="muted">
        Toggle the rate process to replay the jump at 28 s. Revisit Silence to test whether the guard can
        still detect old data.
      </p>
      <details>
        <summary>Read the transcript</summary>
        {narration.map(([start, line]) => (
          <p key={start} className={caption === line ? 'speaking' : ''}>
            <b>{start} s</b> {line}
          </p>
        ))}
      </details>
    </section>
  )
}
