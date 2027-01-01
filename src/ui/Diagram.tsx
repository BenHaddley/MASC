import { useEffect, useState } from 'react'
import { Pause, Play, Volume2, ChevronLeft, ChevronRight } from 'lucide-react'
import { signal } from '../store'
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
            [184, 148],
          ],
          u,
        )}
      </>
    )
  if (id === 'f2' || id === 'bravo') {
    const d =
      id === 'bravo'
        ? Math.min(30, 270 * u, Math.max(10, 180 - 270 * u), Math.max(0, 210 - 270 * u))
        : Math.min(5, 10 * u, 10 - 10 * u)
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
            ? Math.floor(u * 270) +
              ' s  ·  ' +
              (u < 150 / 270 ? 'West' : u < 200 / 270 ? 'East' : u < 210 / 270 ? 'Ascend' : 'Dwell')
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
  if (['l12', 'goby', 'modem', 'share', 'l9', 'l8', 'l7', 'bridge', 'policy'].includes(id)) {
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
  if (id === 'l18' || id === 'zig') {
    const zig = id === 'zig'
    const seconds = u * 24,
      dx = 14 * Math.min(10, Math.max(0, seconds - 9)),
      posX = 50 + seconds * 13 + (zig ? dx * 0.25 : 0),
      posY = 143 - (zig ? dx * 0.77 : 0)
    return (
      <>
        <text x="17" y="23">
          Index change at 4 s
        </text>
        <text x="490" y="23" textAnchor="end">
          {seconds.toFixed(1)} s
        </text>
        <path d="M50 143H475" fill="none" stroke="#80c3db" strokeDasharray="5 4" />
        <circle cx="102" cy="143" r="5" fill={yellow} />
        <text x="91" y="127">
          4
        </text>
        <text x="160" y="165">
          9
        </text>
        <path
          d={`M50 143H${Math.min(posX, 167)}L${Math.min(posX, zig ? 332 : 475)} ${posY}H${posX}`}
          stroke={cyan}
          strokeWidth="2"
          fill="none"
        />
        {!zig && seconds > 9 && (
          <circle
            cx="102"
            cy="143"
            r={Math.min(75, (seconds - 9) * 9)}
            fill="#35d8ed21"
            stroke={cyan}
            opacity={Math.max(0.2, 1 - (seconds - 9) / 15)}
          />
        )}
        {boat(posX, posY, zig && seconds >= 9 && seconds < 19 ? -33 : 0)}
        <text x="476" y="105" textAnchor="end">
          {seconds < 4
            ? 'Approach'
            : seconds < 9
              ? 'Delay 5 s'
              : zig
                ? seconds < 19
                  ? 'Turn active'
                  : 'Release'
                : 'Pulse'}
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
    const show = (e: Event) => {
      run(false)
      seek(((e as CustomEvent).detail + 0.5) / 3)
    }
    window.addEventListener('masc-scene', show)
    return () => window.removeEventListener('masc-scene', show)
  }, [])
  function jump(n: number) {
    signal('pause')
    run(false)
    seek((n + 0.5) / 3)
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
              step: (i: number) => seek((i + 0.5) / 3),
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
