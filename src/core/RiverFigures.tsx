import { frontAt, priorAt, inspect, type Pair, type Setup } from './riverMission'
import { useId } from 'react'

const blue = '#7dcfff',
  amber = '#ffd16b',
  mint = '#4cf3cc',
  pink = '#ff988a'
const line = (points: number[][]) => points.map((p) => p.join(',')).join(' ')
const seq = (n: number) => Array.from({ length: n }, (_, i) => i)
const Axis = ({ x, y, children }: { x: number; y: number; children: React.ReactNode }) => (
  <text x={x} y={y} textAnchor="middle">
    {children}
  </text>
)
export function Dock({ s }: { s: Setup }) {
  const { trim } = inspect(s)
  const paint = useId()
  return (
    <svg
      role="img"
      aria-label={'Side view of the vehicle. Pitch ' + trim.pitch.toFixed(2) + ' degrees, positive up.'}
      viewBox="0 0 580 310"
    >
      <defs>
        <linearGradient id={paint} x2="0" y2="1">
          <stop stopColor="#fff2a3" />
          <stop offset=".4" stopColor="#ffce3c" />
          <stop offset="1" stopColor="#b3750f" />
        </linearGradient>
      </defs>
      <path d="M0 47 Q65 41 130 47 T260 47 T390 47 T520 47 L580 47V310H0Z" fill="#0a405b" />
      {seq(9).map((i) => (
        <path key={i} d={'M' + i * 80 + ' 47l-90 190h21l112-190Z'} fill="#27849e" opacity=".1" />
      ))}
      <path d="M25 153H555" stroke="#93b6c9" strokeDasharray="5 6" />
      <g transform={'rotate(' + -trim.pitch + ' 290 153)'}>
        <path d="M133 159L84 207H120L170 160M130 148L83 97H120L175 148" fill="#e4a52a" />
        <path d="M135 146H68V160H135" fill="#90aabd" />
        <ellipse cx="70" cy="153" rx="8" ry="34" fill="#1b303e" stroke="#b2d0e4" strokeWidth="3" />
        <path
          d="M91 153 Q140 117 215 117 H420 Q486 118 511 153 Q490 190 420 190 H215Q141 190 91 153Z"
          fill={'url(#' + paint + ')'}
        />
        <path d="M420 117 V190 M170 121V184" stroke="#263b4e" strokeWidth="8" />
        <rect x="196" y="125" width="193" height="55" rx="8" fill="#10273a" stroke="#e3f2fe" strokeWidth="2" />
        <path d="M209 153H378" stroke="#8193a2" strokeDasharray="4 3" />
        <rect x={260 + +s.arm * 6} y="132" width="60" height="41" rx="4" fill={s.power === 'Fuse open' ? pink : mint} />
        <text x={290 + +s.arm * 6} y="158" textAnchor="middle" style={{ fill: '#0e2536', fontWeight: 700 }}>
          2 kg
        </text>
        <circle cx="478" cy="153" r="13" fill="#0e273d" stroke="#f1f6ff" strokeWidth="2" />
      </g>
      <path d="M290 111V65l-6 10 6-10 6 10" fill="none" stroke={blue} strokeWidth="3" />
      <Axis x={290} y={31}>
        Buoyancy ↑
      </Axis>
      <g transform={'translate(' + +s.arm * 6 + ' 0)'}>
        <path d="M290 201V244l-6-10 6 10 6-10" fill="none" stroke={mint} strokeWidth="3" />
        <Axis x={290} y={271}>
          Battery weight
        </Axis>
      </g>
      <text x="470" y="283">
        Bow →
      </text>
    </svg>
  )
}
export function Response({ s }: { s: Setup }) {
  const { yaw } = inspect(s)
  const scale = Math.max(30, ...yaw.series.map((p) => Math.abs(p.estimate)))
  const x = (t: number) => 55 + 60 * t,
    y = (a: number) => 151 - (100 * a) / scale
  return (
    <svg
      role="img"
      viewBox="0 0 580 310"
      aria-label={'Error in degrees versus time, peak absolute disagreement ' + yaw.peak.toFixed(2) + ' degrees'}
    >
      <text x="18" y="23">
        Error (°)
      </text>
      {[-scale, 0, scale].map((v) => (
        <g key={v}>
          <text x="48" y={y(v) + 5} textAnchor="end">
            {Math.round(v)}
          </text>
          <path d={'M55 ' + y(v) + 'H535'} stroke="#678499" strokeDasharray={v ? '4 4' : ''} />
        </g>
      ))}
      {seq(9).map((i) => (
        <g key={i}>
          <path d={'M' + x(i) + ' 51V251'} stroke="#31516b" />
          <Axis x={x(i)} y={274}>
            {i}
          </Axis>
        </g>
      ))}
      <polyline
        fill="none"
        stroke={amber}
        strokeWidth="3"
        points={line(seq(161).map((i) => [x(i / 20), y(30 * Math.exp((-Number(s.gain) * i) / 20))]))}
      />
      <polyline
        fill="none"
        stroke={mint}
        strokeWidth="2"
        points={line(yaw.series.map((p) => [x(p.t), y(p.estimate)]))}
        strokeDasharray="5 3"
      />
      {yaw.series.map((p) => (
        <circle key={p.t} cx={x(p.t)} cy={y(p.estimate)} r="3.6" fill={mint} />
      ))}
      <Axis x={295} y={301}>
        Time (s)
      </Axis>
    </svg>
  )
}
export function Channel({ s }: { s: Setup }) {
  const { link: l } = inspect(s)
  const max = Math.ceil(Math.max(10, +s.wait + l.complete))
  const x = (t: number) => 46 + (495 * t) / max
  const parts = [l.data, l.flight, l.processing, l.reply, l.flight]
  return (
    <svg
      viewBox="0 0 580 310"
      role="img"
      aria-label={
        'Two reservations. Nautilus ends at ' + l.complete.toFixed(4) + ' s. Peer starts at ' + s.wait + ' s.'
      }
    >
      {[0, +s.wait].map((t, i) => (
        <g key={i}>
          <text x="28" y={i * 106 + 44}>
            {i ? 'Vehicle B' : 'Nautilus'} · {t} to {(t + l.complete).toFixed(4)} s
          </text>
          {parts.map((p, j) => (
            <rect
              key={j}
              x={x(t + parts.slice(0, j).reduce((a, b) => a + b, 0))}
              width={x(p) - x(0)}
              y={i * 106 + 61}
              height="38"
              fill={[mint, blue, amber, mint, blue][j]}
              stroke="#122f44"
            />
          ))}
        </g>
      ))}
      {l.overlap && (
        <g>
          <rect
            x={x(+s.wait)}
            y="55"
            width={x(l.complete) - x(+s.wait)}
            height="156"
            fill={pink}
            opacity=".34"
            stroke={pink}
          />
          <text x={x(+s.wait)} y="124" fill={pink}>
            Overlap
          </text>
        </g>
      )}
      <path d={'M' + x(10) + ' 32V235'} stroke="white" strokeDasharray="4 4" />
      <path d="M46 235H541" stroke="#91adbf" />
      {seq(6).map((i) => (
        <Axis key={i} x={x((max * i) / 5)} y={260}>
          {+((i * max) / 5).toFixed(1)}
        </Axis>
      ))}
      <Axis x={290} y={295}>
        Elapsed time (s) · dashed line at cycle end
      </Axis>
    </svg>
  )
}
export function Waters({ s, pair, frame }: { s: Setup; pair: Pair; frame: number }) {
  const chart = useId()
  const x = (m: number) => 45 + m * 4,
    y = (m: number) => 163 - m * 4
  const stop = Math.min(frame, pair?.adaptive.samples.length - 1 || 0)
  const here = pair.adaptive.samples[stop]
  const coast = (d: number) =>
    'M0 ' + (35 + d) + ' Q85 ' + (9 + d) + ' 165 ' + (30 + d) + 'T356 ' + (40 + d) + ' T580 ' + (26 + d)
  const curve = (shift: number) => seq(61).map((i) => [x(2 * i), y(frontAt(2 * i, +s.seed) + shift)])
  return (
    <svg
      viewBox="0 0 580 328"
      role="img"
      aria-label={
        'Survey at ' +
        here.t +
        ' seconds. Adaptive route ' +
        here.north.toFixed(1) +
        ' metres north. Fixed route ' +
        pair.fixed.samples[stop].north.toFixed(1) +
        ' metres north.'
      }
    >
      <defs>
        <linearGradient id={chart} x2="0" y2="1">
          <stop stopColor="#20758a" />
          <stop offset=".5" stopColor="#08233d" />
          <stop offset="1" stopColor="#1a6074" />
        </linearGradient>
      </defs>
      <rect width="580" height="297" fill={'url(#' + chart + ')'} />
      {seq(6).map((i) => (
        <g key={i}>
          <path d={coast(i * 11)} stroke="#8dd3d8" strokeOpacity=".19" fill="none" />
          <path
            transform="translate(0 301) scale(1 -1)"
            d={coast(i * 9)}
            stroke="#89cdd7"
            strokeOpacity=".18"
            fill="none"
          />
        </g>
      ))}
      <path d={coast(-9) + ' V0H0Z'} fill="#7fae98" />
      <path transform="translate(0 297) scale(1 -1)" d={coast(-9) + ' V0H0Z'} fill="#658f82" />
      {seq(7).map((i) => (
        <g key={i}>
          <path d={'M' + x(20 * i) + ' 37V276'} stroke="#adc7cf" opacity=".25" />
          <Axis x={x(i * 20)} y={294}>
            {i * 20}
          </Axis>
        </g>
      ))}
      {[-20, -10, 0, 10, 20].map((i) => (
        <g key={i}>
          <path d={'M45 ' + y(i) + 'H525'} stroke="#adc7cf" opacity=".25" />
          <text x="37" y={y(i) + 5} textAnchor="end">
            {i}
          </text>
        </g>
      ))}
      <Axis x={290} y={319}>
        East from dock (m)
      </Axis>
      <text x="13" y="54">
        N ↑ (m)
      </text>
      <text x="410" y="54">
        t = {here.t} s
      </text>
      <polygon points={line([...curve(2), ...curve(-2).reverse()])} fill="#cefd9d" opacity=".33" />
      <polyline points={line(curve(0))} stroke="#cdf8aa" fill="none" strokeWidth="1.5" />
      <polyline
        points={line(seq(61).map((i) => [x(2 * i), y(priorAt(2 * i, s))]))}
        stroke="#d1b2f8"
        strokeDasharray="4 5"
        fill="none"
        strokeWidth="2"
      />
      {[pair.fixed, pair.adaptive].map((r, i) => {
        const a = r.samples.slice(0, stop + 1),
          p = a[a.length - 1],
          c = i ? mint : amber
        return (
          <g key={r.mode}>
            <polyline
              points={line(a.map((v) => [x(v.east), y(v.north)]))}
              stroke={c}
              strokeWidth="3"
              strokeDasharray={i ? '' : '8 3'}
              fill="none"
            />
            {a.slice(1).map((v) => (
              <circle
                key={v.t}
                cx={x(v.east)}
                cy={y(v.north)}
                r="4"
                fill={v.inBand ? c : '#092943'}
                stroke={c}
                strokeWidth="2"
              />
            ))}
            <path
              transform={'translate(' + x(p.east) + ' ' + y(p.north) + ') rotate(' + (p.heading - 90) + ')'}
              d="M12 0L-9 7L-5 0L-9-7Z"
              stroke="#142d3d"
              fill={c}
            />
          </g>
        )
      })}
      <path
        d={'M' + x(here.east) + ' ' + y(here.north) + 'V' + y(here.estimate)}
        stroke="white"
        strokeDasharray="2 2"
      />
      <circle cx={x(here.east)} cy={y(here.estimate)} r="7" stroke="white" fill="none" strokeWidth="1.6" />
    </svg>
  )
}
