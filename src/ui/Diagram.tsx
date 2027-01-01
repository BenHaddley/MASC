import { useEffect, useState } from 'react'
import { Pause, Play, Volume2, ChevronLeft, ChevronRight } from 'lucide-react'
import { get, signal } from '../store'
import type { Lesson } from '../course'
import { steps } from '../course'
const yellow = '#ffd858',
  cyan = '#50e4d9'
function boat(x: number, y: number, a = 0, col = yellow) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${a})`}>
      <path d="M-15 -5H2Q9 -5 16 0Q9 5 2 5H-15Z" stroke="#0c2539" fill={col} />
      <path d="M-14 -8v16m-7 -12h-5m5 8h-7" stroke={col} strokeWidth="2" />
      <rect x="-6" y="-4" width="6" height="8" fill="#d9f1ff" />
      <circle r="2" cx="4" fill="#174360" />
    </g>
  )
}
function trace(points: number[][], u: number, col = cyan) {
  const v = Math.max(0, Math.min(1, u)) * (points.length - 1),
    i = Math.min(Math.floor(v), points.length - 2),
    k = v - i
  const [x, y] = points[i],
    dx = points[i + 1][0] - x,
    dy = points[i + 1][1] - y
  const p = [x + k * dx, y + k * dy],
    str = (a: number[][]) => a.map((x) => x.join(',')).join(' ')
  return (
    <>
      <polyline
        points={str(points)}
        fill="none"
        stroke={col}
        opacity=".58"
        strokeDasharray="5 5"
        strokeWidth="1.7"
      />
      <polyline
        fill="none"
        stroke={col}
        strokeWidth="2.3"
        points={str([...points.slice(0, i + 1), p])}
      />
      {boat(p[0], p[1], (Math.atan2(dy, dx) * 180) / Math.PI, col === cyan ? yellow : col)}
    </>
  )
}
function illustration(l: Lesson, u: number) {
  const id = l.id,
    s = Math.min(2, Math.floor(3 * u)),
    x = 55 + 390 * u
  // Unequal simulated times for the three teaching stages. Keep the step labels
  // aligned with the actual event even at the boundary between two stages.
  function clock(a: number, b: number, c: number, d: number) {
    const times = [a, b, c, d]
    return times[s] + (u * 3 - s) * (times[s + 1] - times[s])
  }
  if (id === 'f3')
    return (
      <>
        <path d="M184 160V20M157 148H353" stroke="#a9d6eb" strokeWidth="1.2" />
        <path d="M184 148H274V28Z" fill="#64ecdc18" stroke={cyan} strokeDasharray="4 3" />
        <path d="M184 109q14 0 23 8" fill="none" stroke={yellow} />
        <text x="145" y="27">
          N ↑
        </text>
        <text x="201" y="168">
          30 m E
        </text>
        <text x="285" y="92">
          40 m N
        </text>
        <text x="225" y="68">
          50 m
        </text>
        <text x="105" y="108">
          36.87°
        </text>
        {trace(
          [
            [184, 148],
            [274, 148],
            [274, 28],
          ],
          clock(0, 0, 0.5, 1),
        )}
      </>
    )
  if (id === 'f2' || id === 'bravo') {
    const sec = clock(0, 150, 200, 270)
    const d =
      id === 'bravo'
        ? Math.min(30, sec, Math.max(10, 180 - sec), Math.max(0, 210 - sec))
        : clock(0, 2, 2, 5)
    const depth = (z: number) => 51 + z * (id === 'bravo' ? 3 : 17)
    return (
      <>
        <path
          d="M0 49Q30 42 60 49T120 49T180 49T240 49T300 49T360 49T420 49T510 49"
          fill="none"
          stroke={cyan}
          strokeWidth="2"
        />
        <text x="18" y="29">
          {id === 'bravo'
            ? Math.floor(sec) +
              ' s  ·  ' +
              (sec < 150
                ? 'West'
                : sec < 200
                  ? 'East'
                  : sec < 210
                    ? 'Ascend'
                    : sec < 270
                      ? 'Dwell'
                      : 'Resume east')
            : 'Pressure above surface'}
        </text>
        <text x="485" y="29" textAnchor="end">
          {id === 'bravo' ? d.toFixed(1) + ' m' : Math.round(d * 10055.25) + ' Pa'}
        </text>
        <path d={`M${x} 50V${depth(d)}`} stroke={cyan} strokeDasharray="3 3" />
        {boat(x, depth(d))}
        <text x="18" y="168">
          {id === 'bravo' ? '0 → 30 m → 10 m → surface' : 'Measured depth  ' + d.toFixed(1) + ' m'}
        </text>
      </>
    )
  }
  if (id === 'l5' || id === 'ray')
    return (
      <>
        <text x="18" y="24">
          Section through a sound ray
        </text>
        <text x="480" y="24" textAnchor="end">
          1 km
        </text>
        <path d="M0 41H510M42 77H468" stroke="#76d7f6" strokeDasharray="5 4" />
        <path d="M42 77Q255 174 468 77" fill="none" stroke={cyan} strokeWidth="2" />
        <circle cx={42 + 426 * u} cy={77 + 194 * u * (1 - u)} r="5" fill={yellow} />
        {boat(42, 77)}
        {boat(468, 77, 180)}
        <text x="255" y="161" textAnchor="middle">
          Increasing speed with depth · bend exaggerated
        </text>
      </>
    )
  if (id === 'goby' || id === 'l12') {
    const slot = id === 'goby'
    const t = slot ? clock(0, 3, 3.5, 7) : clock(0, 0.001, 1, 2)
    const pos = (t: number) => 48 + (t * 410) / (slot ? 7 : 2)
    const bars = slot
      ? [
          [0, 1, 3, 3.5],
          [3.5, 4.5, 6.5, 7],
        ]
      : [[0, 1, 2, 2]]
    return (
      <>
        <text x="22" y="25">
          {slot ? 'Two-vehicle schedule' : '100 bytes at 800 bit/s'}
        </text>
        <text x="482" y="25" textAnchor="end">
          {t.toFixed(2)} s
        </text>
        {bars.map(([start, transmit, arrive, guard], i) => (
          <g key={i}>
            <path
              d={`M${pos(start)} ${56 + i * 43} H${pos(transmit)}`}
              stroke={yellow}
              strokeWidth={21}
            />
            <path
              d={`M${pos(transmit)} ${56 + i * 43} H${pos(arrive)}`}
              stroke={cyan}
              strokeWidth={21}
            />
            <path
              d={`M${pos(arrive)} ${56 + i * 43} H${pos(guard)}`}
              stroke="#ffa3c4"
              strokeWidth={21}
            />
            <text x="20" y={61 + i * 43}>
              {i ? 'B' : 'A'}
            </text>
          </g>
        ))}
        <path d={`M${pos(t)} 34v84`} stroke="white" strokeWidth="3" />
        {(slot ? [0, 1, 3, 3.5, 4.5, 6.5, 7] : [0, 1, 2]).map((time) => (
          <text key={time} textAnchor="middle" x={pos(time)} y="136">
            {time}
          </text>
        ))}
        <text x="46" y="166" style={{ fill: yellow }}>
          Transmit
        </text>
        <text x="185" y="166" style={{ fill: cyan }}>
          Last bit in transit
        </text>
        {slot && (
          <text x="395" y="166" style={{ fill: '#ffa3c4' }}>
            Guard
          </text>
        )}
      </>
    )
  }
  if (['modem', 'share', 'l9', 'l8', 'l7', 'bridge', 'policy'].includes(id)) {
    const origin = 60,
      end = 450,
      pct = Math.min(1, u * 2),
      back = Math.max(0, (u - 0.5) * 2)
    return (
      <>
        <text x="19" y="24">
          Alpha
        </text>
        <text x="484" y="24" textAnchor="end">
          Bravo
        </text>
        <path d="M60 37V159M450 37V159" stroke="#bce0dd" strokeDasharray="4 4" />
        <path d="M60 42L450 92V105L60 153" fill="none" stroke={cyan} strokeWidth="2" />
        <text x="265" y="53" textAnchor="middle">
          Report →
        </text>
        <text x="250" y="156" textAnchor="middle">
          ← Reply
        </text>
        <circle cx={origin + 390 * pct} cy={42 + 50 * pct} r="6" fill={yellow} />
        {u > 0.5 && <circle cx={end - 390 * back} cy={105 + 48 * back} r="6" fill="#ffafbc" />}
        <text x="43" y="119" transform="rotate(-90 43 119)">
          Time
        </text>
      </>
    )
  }
  if (id === 'zig') {
    const seconds = clock(20, 25, 35, 40)
    const course = seconds >= 25 && seconds < 35 ? 25 : 340
    const route = [
      [189, 163],
      [176.35, 128.23],
      [207.62, 61.17],
      [194.97, 26.4],
    ]
    return (
      <>
        <text x="18" y="26">
          North ↑
        </text>
        <text x="484" y="26" textAnchor="end">
          {seconds.toFixed(1)} s
        </text>
        <path d="M176.35 128.23L139.5 27" stroke="#a6c7d9" strokeDasharray="5 4" />
        {trace(route, u)}
        <text x="270" y="78">
          Reference 340°
        </text>
        <text x="270" y="104">
          Requested {course}°
        </text>
        <text x="270" y="143">
          {s === 0 ? 'Approach' : s === 1 ? 'Turn +45°' : 'Release'}
        </text>
      </>
    )
  }
  if (id === 'l18') {
    const seconds = clock(0, 4, 9, 18)
    const posX = 60 + seconds * 20
    return (
      <>
        <text x="17" y="23">
          Index change at 4 s
        </text>
        <text x="489" y="23" textAnchor="end">
          {seconds.toFixed(1)} s
        </text>
        <path d="M60 100H455" stroke="#85c1d5" strokeDasharray="5 4" />
        <path d={`M60 100H${posX}`} stroke={cyan} strokeWidth="2" />
        <circle cx="140" cy="100" r="5" fill={yellow} />
        <text x="131" y="127">
          4 s
        </text>
        <text x="226" y="127">
          9 s
        </text>
        {seconds >= 9 && (
          <circle
            cx="140"
            cy="100"
            r={Math.min(64, 4 + (seconds - 9) * 8)}
            fill="#35d8ed28"
            stroke={cyan}
          />
        )}
        {boat(posX, 100)}
        <text x="480" y="157" textAnchor="end">
          {s === 0 ? 'Approach' : s === 1 ? 'Delay 5 s' : 'Pulse'}
        </text>
      </>
    )
  }
  if (
    ['l19', 'field', 'l20', 'adapt', 'l22', 'l23', 'l24', 'l25', 'logs', 'l26', 'defence'].includes(id)
  ) {
    const f = (x: number) => 92 + 17 * Math.sin(x / 60 - 1.5 * u),
      line = Array.from({ length: 52 }, (_, i) => [i * 10, f(i * 10)].join(',')).join(' ')
    const ty = 152 - 128 * u,
      tx = 174 + 140 * u
    return (
      <>
        <polygon
          points={'0,0 510,0 ' + line.split(' ').reverse().join(' ')}
          fill="#975637"
          fillOpacity=".6"
        />
        <polyline points={line} fill="none" stroke="#ffc379" strokeWidth="2" />
        <path d="M174 152L314 24" stroke={cyan} strokeDasharray="5 4" />
        {Array.from({ length: Math.floor(u * 19) }, (_, i) => (
          <circle key={i} cx={174 + (140 * i) / 19} cy={152 - (128 * i) / 19} r="2.6" fill={yellow} />
        ))}
        {boat(tx, ty, -43)}
        <text x="16" y="24">
          Warm water
        </text>
        <text x="16" y="164">
          Cool water
        </text>
        <text x="489" y="56" textAnchor="end">
          16 °C front
        </text>
        <text x="489" y="157" textAnchor="end">
          {(16 + (8 / Math.PI) * Math.atan((f(tx) - ty) / 12)).toFixed(2)} °C
        </text>
      </>
    )
  }
  if (
    [
      'l10',
      'roc',
      'competition',
      'fuse',
      'l14',
      'l17',
      'threshold',
      'alpha',
      'f1',
      'l6',
      'paths',
      'replan',
      'region',
      'recovery',
      'l11',
    ].includes(id)
  ) {
    const sweep = ['l10', 'roc', 'competition', 'fuse', 'l14', 'l17', 'threshold'].includes(id)
    const route = sweep
      ? [
          [43, 149],
          [43, 35],
          [95, 35],
          [95, 149],
          [147, 149],
          [147, 35],
          [199, 35],
          [199, 149],
        ]
      : [
          [44, 153],
          [172, 38],
          [362, 44],
          [449, 143],
          [44, 153],
        ]
    return (
      <>
        {sweep && (
          <>
            <rect x="19" y="32" width="202" height="121" fill="#29888b" fillOpacity=".45" />
            {trace(
              route.map(([x, y]) => [506 - x, y]),
              u,
              '#ff98bd',
            )}
          </>
        )}
        {!sweep &&
          route
            .slice(1)
            .map(([x, y], i) => <circle cx={x} cy={y} key={i} r="10" stroke="#faf8ac" fill="none" />)}
        {trace(route, u)}
        <text x="14" y="21">
          {sweep ? 'Two survey areas' : s === 0 ? 'Depart' : s === 1 ? 'Survey' : 'Recovery'}
        </text>
      </>
    )
  }
  if (id === 'f4') {
    const a = (358 + u * 4) % 360
    return (
      <>
        <circle cx="170" cy="96" r="64" stroke="#9ac3cf" fill="none" />
        <text x="162" y="23">
          N
        </text>
        <path d="M170 96V34" transform="rotate(2 170 96)" stroke={yellow} strokeDasharray="4 3" />
        <path d="M170 96V34" transform={`rotate(${a} 170 96)`} stroke={cyan} strokeWidth="4" />
        <text x="275" y="75">
          Heading {a.toFixed(2)}°
        </text>
        <text x="275" y="106">
          Turn +{(4 - u * 4).toFixed(2)}°
        </text>
      </>
    )
  }
  return null
}
export function Flow({ lesson: l }: { lesson: Lesson }) {
  const [u, seek] = useState(0),
    [on, run] = useState(false)
  const step = Math.min(2, Math.floor(u * 3))
  const details = steps[l.id]
  const visual = illustration(l, u)
  useEffect(() => {
    if (!on) return
    let last = performance.now()
    const loop = window.setInterval(() => {
      const now = performance.now(),
        delta = (now - last) / 21000
      last = now
      seek((s) => Math.min(1, s + delta))
    }, 50)
    return () => clearInterval(loop)
  }, [on])
  useEffect(() => {
    if (u >= 1) run(false)
  }, [u])
  useEffect(() => {
    let timer = 0,
      last = -1
    const hold = () => {
      clearInterval(timer)
      last = -1
    }
    const show = (e: Event) => {
      const stage = Number((e as CustomEvent).detail)
      if (last === stage) return
      hold()
      run(false)
      last = stage
      const start = performance.now(),
        ms = 4700 / get().pref.rate
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        seek((stage + 0.6) / 3)
        return
      }
      seek(stage / 3)
      timer = window.setInterval(() => {
        const phase = Math.min(0.985, (performance.now() - start) / ms)
        seek((stage + phase) / 3)
        if (phase >= 0.985) clearInterval(timer)
      }, 50)
    }
    window.addEventListener('masc-hold', hold)
    window.addEventListener('masc-scene', show)
    return () => {
      hold()
      window.removeEventListener('masc-scene', show)
      window.removeEventListener('masc-hold', hold)
    }
  }, [])
  function jump(n: number) {
    signal('pause')
    signal('hold')
    run(false)
    seek((n + (l.id === 'f3' ? 0.999 : 0.5)) / 3)
  }
  return (
    <figure className="flow">
      <div className="row spread">
        <strong>Step through the diagram</strong>
        <span>{step + 1} / 3</span>
      </div>
      {visual ? (
        <svg className="visual" role="img" aria-label={l.diagram.join(' then ')} viewBox="0 0 510 180">
          {visual}
        </svg>
      ) : (
        <svg viewBox="0 0 510 100" role="img" aria-label={l.diagram.join(' then ')}>
          {[0, 1].map((i) => (
            <g key={i}>
              <path
                d={`M${154 + i * 177} 50h23l-7 -6m7 6l-7 6`}
                stroke="currentColor"
                fill="none"
                strokeWidth="1.8"
              />
              <circle
                r="4"
                cx={154 + i * 177 + Math.min(23, Math.max(0, u * 69 - i * 23))}
                cy="50"
                fill="#13b7a9"
              />
            </g>
          ))}
          {l.diagram.map((label, i) => {
            const lines = label.split(' ').reduce<string[]>((arr, x) => {
              if (!arr.length || arr.at(-1)!.length + x.length > 15) arr.push(x)
              else arr[arr.length - 1] += ' ' + x
              return arr
            }, [])
            return (
              <g key={i} transform={`translate(${i * 177 + 2},10)`} onClick={() => jump(i)}>
                <rect height="80" width="152" rx="10" className={i === step ? 'selected' : ''} />
                {lines.map((s, j) => (
                  <text
                    x="76"
                    y={45 + (j - (lines.length - 1) / 2) * 17}
                    textAnchor="middle"
                    fontSize={s.length > 16 ? 11 : 14}
                    key={j}
                  >
                    {s}
                  </text>
                ))}
              </g>
            )
          })}
        </svg>
      )}
      <input
        type="range"
        aria-label="Diagram progress"
        min={0}
        max={1}
        step={0.001}
        value={u}
        onChange={(e) => {
          signal('pause')
          signal('hold')
          run(false)
          seek(+e.target.value)
        }}
      />
      <div className="flowline">
        {l.diagram.map((x, i) => (
          <button key={x} aria-pressed={i === step} onClick={() => jump(i)}>
            {x}
          </button>
        ))}
      </div>
      <figcaption>
        {details.slice(0, 3).map((line, i) => (
          <div
            key={i}
            hidden={step !== i}
            data-read="diagram"
            data-scene={i}
            data-speech={l.diagram[i] + '. ' + line}
          >
            {line}
          </div>
        ))}
      </figcaption>
      <div className="row">
        <button
          onClick={() => {
            signal('pause')
            signal('hold')
            if (!on && u >= 1) seek(0)
            run(!on)
          }}
        >
          {on ? <Pause /> : <Play />}
          {on ? 'Pause' : 'Animate'}
        </button>
        <button aria-label="Previous diagram step" disabled={step === 0} onClick={() => jump(step - 1)}>
          <ChevronLeft />
        </button>
        <button aria-label="Next diagram step" disabled={step === 2} onClick={() => jump(step + 1)}>
          <ChevronRight />
        </button>
        <button
          onClick={() => {
            run(false)
            signal('demo', {
              steps: details.slice(0, 3).map((x, i) => l.diagram[i] + '. ' + x),
              step: (i: number) => signal('scene', i),
            })
          }}
        >
          <Volume2 />
          Narrate steps
        </button>
      </div>
    </figure>
  )
}
