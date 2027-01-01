import { SurveyReplay } from './SurveyReplay'
import { isSurvey } from './surveyTrace'
import { track } from './speechPlan'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import timing from './audioIndex.json'
import { narrate } from './audio'
import { type CoreLesson } from './lessons'
import { row } from './catalogue'
import { specialist } from './videos'
import runs from './scenes.json' with { type: 'json' }
import { stamp } from './segment'
import { get } from '../store'

type Scene = { output: string[]; proof: string[]; samples?: (number | null)[][]; axes?: string[]; say?: string }
const archive = runs as Record<string, Scene>
const teal = '#52e8d1',
  gold = '#ffcf45'
function Sub({ x, y, scale = 1, angle = 0 }: { x: number; y: number; scale?: number; angle?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`}>
      <path d="M-35 0l-10 -17h8l15 12v10l-15 12h-8z" fill="#eeaf24" />
      <rect x="-44" y="-10" width="84" height="20" rx="10" fill={gold} />
      <path d="M-22 -10h34v20h-34z" fill="#cbe6eb" />
      <rect x="-9" y="-16" width="13" height="7" rx="3" fill="#5588a3" />
      <circle cx="31" cy="1" r="5" fill="#17344d" />
      <path d="M-12 -7h30" stroke="white" strokeWidth="2" />
      <path d="M-51 -9v18m2 -9h6" stroke="#9ad6e4" strokeWidth="3" />
    </g>
  )
}
export function Dial({ heading, target = 90 }: { heading: number; target?: number }) {
  return (
    <g transform="translate(106 100)">
      <circle r="77" fill="#102d45" stroke="#688fa4" />
      {Array.from({ length: 36 }, (_, i) => (
        <path key={i} d={i % 9 ? 'M0 -74v5' : 'M0 -74v11'} transform={`rotate(${10 * i})`} stroke="#9cc0cf" />
      ))}
      <text y="-46" textAnchor="middle">
        N
      </text>
      <path d="M0 -78v-9" stroke={gold} strokeWidth="7" transform={`rotate(${target})`} />
      <Sub x={0} y={0} angle={heading - 90} scale={0.95} />
    </g>
  )
}
function SceneView({ lesson: l, phase: p }: { lesson: CoreLesson; phase: number }) {
  const t = l.task,
    record = archive[l.id],
    n = row(l.id)!.n
  const phase = Math.min(2, Math.floor(p * 3)),
    local = p * 3 - phase
  if (l.id === 'masc-049') {
    const speed = ((phase === 0 ? 1 : 4) * 1852) / 3600
    const duration = phase === 0 ? 3600 : phase === 1 ? 1 : 60
    const elapsed = Math.round(duration * local * 10) / 10
    const pos = 40 + 320 * local
    return (
      <>
        <text x={24} y={28} fill={teal} fontWeight={600}>
          {phase === 0 ? '1 knot · one hour' : phase === 1 ? '4 knots · one second' : '4 knots · one minute'}
        </text>
        <text x={24} y={55}>
          {phase === 0
            ? '1 nautical mile = 1,852 m'
            : phase === 1
              ? '4 × 1,852 ÷ 3,600 = 2.058 m/s'
              : '60 s × 2.058 m/s ≈ 123.5 m'}
        </text>
        <path d="M40 110H360" stroke="#6f9dad" strokeWidth={2} />
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={i} d={'M' + (40 + 80 * i) + ' 104v13'} stroke="white" />
        ))}
        <path d={'M40 110H' + pos} stroke={teal} strokeWidth={4} />
        <Sub x={pos} y={90} scale={0.65} />
        <text x={39} y={138}>
          0 m
        </text>
        <text x={360} y={138} textAnchor="end">
          {(speed * duration).toFixed(phase === 0 ? 0 : phase === 1 ? 3 : 1)} m
        </text>
        <text x={200} y={174} textAnchor="middle" fill={gold}>
          {elapsed} s · {(elapsed * speed).toFixed(2)} m
        </text>
      </>
    )
  }
  if (l.id === 'masc-070') {
    // In this reference turn the tangent starts at 280 degrees clockwise from north.
    const degrees = phase === 0 ? 360 * local : phase === 1 ? 300 * local : 300
    const theta = ((100 + degrees) * Math.PI) / 180
    const x = 87 + 60 * Math.cos(theta),
      y = 99 + 60 * Math.sin(theta)
    return (
      <>
        <circle cx="87" cy="99" r="60" stroke="#608598" strokeDasharray="3 4" fill="none" />
        <circle
          cx="87"
          cy="99"
          r="60"
          stroke={teal}
          pathLength="360"
          strokeDasharray={degrees + ' 361'}
          strokeWidth="3"
          transform="rotate(100 87 99)"
          fill="none"
        />
        <path d={'M87 99L' + x + ' ' + y} stroke={gold} strokeWidth={1.5} />
        <Sub x={x} y={y} scale={0.43} angle={190 + degrees} />
        <text x="87" y="187" textAnchor="middle">
          Equal axes
        </text>
        <text x="172" y="26" fontWeight="600" fill={teal}>
          {phase === 0 ? 'Steady starboard turn' : phase === 1 ? 'Measure the arc' : 'Same track, two scales'}
        </text>
        {phase < 2 ? (
          <>
            <text x="172" y="58">
              Heading {Math.round(280 + degrees) % 360}°
            </text>
            <text x="172" y="84">
              Turn {Math.round(degrees)}°
            </text>
            <text x="172" y="110" fill={gold}>
              {(degrees / 15).toFixed(1)} s at 1.5 m/s
            </text>
            <text x="172" y="136">
              Arc {(degrees / 10).toFixed(1)} m
            </text>
            <text x="172" y="166">
              {phase === 1 ? '300° = 5.236 rad' : 'Turn rate 15°/s'}
            </text>
          </>
        ) : (
          <>
            <ellipse cx="274" cy="77" rx="94" ry="33" stroke={teal} strokeWidth="2.5" fill="none" />
            <path d="M180 77h188" stroke={gold} strokeDasharray="4 4" />
            <text x="172" y="137">
              D = 2 × 30 m ÷ 5.236
            </text>
            <text x="172" y="165" fill={gold}>
              Diameter ≈ 11.5 m
            </text>
          </>
        )}
      </>
    )
  }
  if (l.id === 'l2') {
    const x = phase === 2 ? 200 + 84 * Math.cos(Math.PI * Math.min(1, local * 3)) : 284
    const radius = 126 + 28 * Math.max(0, local * 2 - 1)
    return (
      <>
        <path d={`M200 158H${x}V46`} stroke={gold} strokeDasharray="5 3" strokeWidth="3" fill="none" />
        {phase === 2 && <circle cx={x} cy="46" r={radius} fill="#37e1c115" stroke={teal} />}
        <path
          d={`M200 158L${x} 46`}
          stroke={teal}
          pathLength="1"
          strokeDasharray={`${Math.min(1, p * 2)} 1`}
          strokeWidth="3"
        />
        <circle cx={x} cy="46" r="6" fill={gold} />
        <text x={x - 30} y="32">
          Waypoint
        </text>
        <text x={(x + 200) / 2 - 23} y="182">
          30 m
        </text>
        <text x={x + (x < 200 ? -50 : 10)} y="109">
          40 m
        </text>
        <text x="15" y="24">
          {phase === 2 ? Math.round(radius / 2.8) + ' m radius' : 'N ↑'}
        </text>
        <Sub x={200} y={158} scale={0.55} angle={(Math.atan2(-112, x - 200) * 180) / Math.PI} />
      </>
    )
  }
  if (l.id === 'l12') {
    const x = 65 + 270 * (phase === 0 ? 0 : phase === 1 ? local : 1 - local)
    return (
      <>
        <Sub x={62} y={93} scale={0.83} />
        <path d="M333 67v50h-19l-12 14h64l-13 -14h-20" stroke={gold} strokeWidth="4" fill="none" />
        <text x="27" y="54">
          Nautilus
        </text>
        <text x="291" y="54">
          Modem
        </text>
        <path d="M65 144h270m0 -6v12m-270 -12v12" stroke="#c0dce9" />
        <text x="200" y="164" textAnchor="middle">
          3,000 m
        </text>
        <text x="200" y="27" textAnchor="middle">
          {phase === 0
            ? '1,500 m/s'
            : ((phase - 1 + local) * 2).toFixed(1) + ' s · ' + (phase === 1 ? 'Request' : 'Reply')}
        </text>
        {[5, 14, 25].map((r) => (
          <circle key={r} cx={x} cy="94" r={r} stroke={teal} fill="#34dbbc12" />
        ))}
        {p >= 5 / 6 && (
          <text x="200" y="122" fill={gold} textAnchor="middle">
            Timeout
          </text>
        )}
      </>
    )
  }
  if (l.id === 'f4') {
    const angle = phase === 0 ? 70 : phase === 1 ? 70 + local * 14 : 84 + local * 6
    return (
      <>
        <Dial heading={angle} />
        <text x="214" y="50">
          Target 90°
        </text>
        <text x="214" y="86">
          Measured {angle.toFixed(1)}°
        </text>
        <text x="214" y="122">
          Error {(90 - angle).toFixed(1)}°
        </text>
        <text x="214" y="158">
          Rudder {((90 - angle) * 0.6).toFixed(1)}°
        </text>
      </>
    )
  }
  if (n < 3 || n === 7 || n === 9 || n === 10) {
    const y = 111 + 32 * Math.sin(p * Math.PI)
    return (
      <>
        <path d="M0 45Q25 37 50 45T150 45T250 45T350 45T450 45" stroke={teal} fill="none" />
        <path d="M41 27h96l-18 17H55zM62 27v-13h32l12 13" fill="#d2e1ed" />
        <text x="152" y="27">
          USV · Surface
        </text>
        {l.id === 'f1' && phase === 1 ? (
          <>
            <path d={`M101 42Q200 72 205 ${y}`} fill="none" stroke={gold} strokeWidth="2" />
            <rect x="183" y={y - 11} width="48" height="26" rx="7" fill={gold} />
            <text x="245" y={y + 7}>
              ROV
            </text>
          </>
        ) : (
          <>
            <Sub x={85 + p * 210} y={y} scale={n === 2 ? 1.9 : 1} />
            <text x="18" y="80">
              AUV · Nautilus
            </text>
          </>
        )}
        <path d="M0 175l70 -14 36 9 53 -4 74 16 43 -7 59 -22 70 16v34H0Z" fill="#23627a" />
      </>
    )
  }
  const trial = t.kind === 'rig' ? t.run(t.worked(0).runs.at(-1)!) : undefined
  const series = record?.samples ?? trial?.rows
  const g = t.kind === 'code' || t.kind === 'rig' ? t.plot : undefined
  if (series?.length && typeof g === 'object' && series.length > 1) {
    const sample = series.slice(0, Math.min(series.length, 2 + Math.floor(p * series.length)))
    const values = series.flatMap((a) => a.slice(1, 4)).filter(Number.isFinite) as number[]
    const lo = Math.min(...values),
      hi = Math.max(...values)
    const x0 = Math.min(...series.map((a) => a[0] as number)),
      x1 = Math.max(...series.map((a) => a[0] as number))
    const x = (v: number) => 45 + ((v - x0) / (x1 - x0 || 1)) * 330
    const y = (v: number) => 149 - ((v - lo) / (hi - lo || 1)) * 100
    const last = sample.at(-1)!
    const axes = record?.axes || trial?.axes || [g.x, g.y]
    return (
      <>
        <text x="18" y="24">
          {axes[1]?.slice(0, 43)}
        </text>
        {[49, 99, 149].map((v, i) => (
          <g key={v}>
            <path d={'M45 ' + v + 'h330'} stroke="#42647d" />
            <text x="5" y={v - 7} fontSize={12}>
              {+(hi - ((hi - lo) * i) / 2).toPrecision(3)}
            </text>
          </g>
        ))}
        {g.lines.slice(0, 3).map((_, i) => (
          <path
            key={i}
            d={sample
              .filter((a) => Number.isFinite(a[0]) && Number.isFinite(a[i + 1]))
              .map((a, j) => (j ? 'L' : 'M') + x(a[0]!) + ',' + y(a[i + 1]!))
              .join(' ')}
            fill="none"
            stroke={[teal, gold, '#e9b8ff'][i]}
            strokeWidth="2.8"
          />
        ))}
        <text x="45" y="180">
          {axes[0]?.slice(0, 28)} · {last[0]}
        </text>
        {Number.isFinite(last[1]) && <circle cx={x(last[0]!)} cy={y(last[1]!)} r="5" fill={teal} />}
      </>
    )
  }
  const code =
    t.kind === 'code'
      ? t.solution
          .split('\n')
          .filter((a) => a.trim() && !a.trim().startsWith('//') && !a.startsWith('#include') && a.trim() !== '}')
      : []
  const shell = t.kind === 'shell' ? t.worked.map((z) => (typeof z === 'string' ? '$ ' + z : 'Edit ' + z.file)) : []
  const lines = shell.length
    ? shell
    : record
      ? phase === 0
        ? code
        : phase === 1
          ? record.output
          : record.proof
      : l.steps
  const printed = lines
    .join('\n')
    .split('\n')
    .flatMap((line) => line.match(/.{1,43}/g) || [])
  const count = Math.max(1, Math.ceil((shell.length ? p : local) * printed.length))
  const shown = printed.slice(Math.max(0, count - 6), count)
  return (
    <>
      <text x="16" y="24" fill={gold}>
        {t.kind === 'code'
          ? [t.file, 'Console · Worked run', 'Assessment evidence'][phase]
          : t.kind === 'shell'
            ? 'Practice shell'
            : 'Mission plan'}
      </text>
      {shown.map((text, i) => (
        <text
          key={i}
          x="16"
          y={52 + i * 23}
          fontFamily="monospace"
          fontSize={14}
          fill={i + 1 === shown.length ? teal : 'white'}
        >
          {text}
        </text>
      ))}
      <path d={`M16 ${60 + 23 * (shown.length - 1)}h${330 * local}`} stroke={teal} />
    </>
  )
}

export function Walkthrough({ l, done }: { l: CoreLesson; done: () => void }) {
  const captions = useMemo(() => track(l), [l])
  const lengths = (timing as Record<string, { demo?: number[] }>)[l.id].demo!
  const [playing, set] = useState(false),
    [at, jump] = useState(0),
    [rate, speed] = useState(Math.max(0.75, get().pref.rate))
  const [muted, mute] = useState(false),
    [silent, warn] = useState(false)
  const step = Math.min(2, Math.floor(at)),
    scene = archive[l.id],
    mod = row(l.id)!.mod
  const moving = useRef(false)
  const g = 'plot' in l.task ? l.task.plot : null
  const seconds = lengths.slice(0, step).reduce((a, b) => a + b, 0) + (at - step) * lengths[step]
  useEffect(() => {
    const stop = () => {
      if (!moving.current) set(false)
    }
    window.addEventListener('masc-pause', stop)
    return () => window.removeEventListener('masc-pause', stop)
  }, [])
  useEffect(() => {
    if (!playing) return
    const t = performance.now()
    const segment = lengths[step]
    const start = at - step
    let speaking = !muted
    let cancel: undefined | (() => void)
    moving.current = true
    if (!muted) {
      cancel = narrate(
        captions[step],
        () => {
          speaking = false
        },
        () => warn(true),
        rate,
        l,
        start,
      )
    }
    moving.current = false
    const tick = setInterval(() => {
      const elapsed = ((performance.now() - t) * rate) / 1000
      const fraction = start + elapsed / segment
      if (fraction >= 1 && (!speaking || elapsed >= Math.min(55, segment * (1 - start) + 7))) {
        clearInterval(tick)
        jump(step + 1)
        if (step === 2) {
          set(false)
          done()
        }
      } else jump(step + Math.min(0.998, fraction))
    }, 90)
    return () => {
      clearInterval(tick)
      cancel?.()
    }
  }, [playing, step, rate, muted])
  const duration = lengths.reduce((a, b) => a + b, 0)
  return (
    <section className="walkthrough" aria-label="Original MASC demonstration" data-step={step + 1}>
      <div className="walkTitle">
        MASC original <span>Step {step + 1} / 3</span>
      </div>
      {isSurvey(l.id) ? (
        <SurveyReplay
          id={l.id}
          progress={at / 3}
          seek={(v) => {
            set(false)
            jump(3 * v)
          }}
        />
      ) : (
        <svg viewBox="0 0 400 196" role="img" aria-label={specialist[l.id] || row(l.id)!.title}>
          <defs>
            <pattern id="coursegrid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M20 0H0V20" fill="none" stroke="#358095" opacity=".23" />
            </pattern>
          </defs>
          <rect width="400" height="196" fill="url(#coursegrid)" />
          <SceneView lesson={l} phase={at / 3} />
        </svg>
      )}
      {!isSurvey(l.id) && typeof g === 'object' && g && (
        <small>
          {g.lines.slice(0, 3).map((line, i) => (
            <span key={i} style={{ color: [teal, gold, '#e9b8ff'][i] }}>
              ● {line}{' '}
            </span>
          ))}
        </small>
      )}
      <small>
        {mod === 6
          ? 'MOOS teaching emulator'
          : mod === 7
            ? 'ROS 2 teaching emulator'
            : l.task.kind === 'shell'
              ? 'Practice terminal'
              : scene
                ? 'Worked example · Reference run'
                : 'Training simulation'}
      </small>
      <p>{captions[step]}</p>
      {scene?.output.length > 0 && specialist[l.id] && <pre>{scene.output.slice(0, 2 + step * 3).join('\n')}</pre>}
      <div className="filmTime">
        <progress max={duration} value={seconds} aria-label="Demonstration progress" />
        {stamp(seconds).slice(3)} / {stamp(duration).slice(3)}
      </div>
      <div className="row">
        <button
          className="primary"
          onClick={() => {
            if (at === 3) jump(0)
            set(!playing)
          }}
        >
          {playing ? <Pause /> : <Play />}
          {playing ? 'Pause demo' : at === 3 ? 'Replay demo' : at ? 'Resume demo' : 'Play demo'}
        </button>
        <button aria-label="Previous step" disabled={!step} onClick={() => jump(step - 1)}>
          <ChevronLeft />
        </button>
        <button aria-label="Next step" disabled={step === 2} onClick={() => jump(step + 1)}>
          <ChevronRight />
        </button>
        <select value={rate} aria-label="Demo speed" onChange={(e) => speed(+e.target.value)}>
          {[...new Set([0.75, 1, 1.25, 1.5, 2, rate])].map((v) => (
            <option value={v} key={v}>
              {v}×
            </option>
          ))}
        </select>
        <button onClick={() => mute(!muted)} aria-pressed={!muted}>
          Voice {muted ? 'off' : 'on'}
        </button>
      </div>
      {silent && <small>Voice unavailable. Timed captions continue.</small>}
    </section>
  )
}
