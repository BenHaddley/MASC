import type { Frame } from './engine'
import { useMemo } from 'react'
import { environment, type Config, type Point } from './model'
export type SceneProps = {
  c: Config
  f: Frame
  frames: Frame[]
  history: Frame[]
  route: Point[]
  samples: Frame[]
  interactive?:boolean
  onPoint?: (p: Point) => void
}
export default function Chart({ c, f, frames, history, route, samples, onPoint }: SceneProps) {
  const r =
    Math.ceil(
      Math.max(
        22,
        ...[...c.polygon, ...route, ...frames.map((a) => [a.x, a.y])]
          .flat()
          .map((x) => Math.abs(x || 0) + 4),
      ) / 5,
    ) * 5
  const k = 145 / r,
    x = (v: number) => 300 + k * v,
    y = (v: number) => 170 - k * v
  const bathymetry = useMemo(() => {
    if (c.site < 2) return null
    const min = [0, 0, 8, 12, 5, 165][c.site],
      range = [1, 1, 2, 8, 4, 30][c.site]
    const contours: string[][] = Array.from({ length: 8 }, () => [])
    // Group depth cells by shade to keep a constant-size SVG tree.
    for (let u = 0; u < 600; u += 6)
      for (let v = 0; v < 340; v += 6) {
        const depth = environment(c, (u - 300) / k, (170 - v) / k, 0, 0).seabed
        const band = Math.max(0, Math.min(7, Math.floor((8 * (depth - min)) / range)))
        contours[band].push('M' + u + ' ' + v + 'h6v6h-6Z')
      }
    return (
      <g>
        {contours.map((d, i) => (
          <path key={i} d={d.join('')} fill={'hsl(197 64% ' + (29 - i * 2.1) + '%)'} />
        ))}
        <text x="584" y="324" fill="white" fontSize="11" textAnchor="end">
          Bottom {min}–{min + range} m · darker is deeper
        </text>
      </g>
    )
  }, [k, c.site])
  const points = (p: Point[]) => p.map(([a, b]) => x(a) + ',' + y(b)).join(' ')
  return (
    <svg
      viewBox="0 0 600 340"
      className="navChart"
      role="img"
      aria-label="Navigation chart in metres, north up"
      onClick={(e) => {
        const svg = e.currentTarget,
          m = svg.getScreenCTM()?.inverse()
        if (m && onPoint) {
          const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m)
          onPoint([
            Math.max(-100, Math.min(100, Math.round((p.x - 300) / k))),
            Math.max(-100, Math.min(100, Math.round((170 - p.y) / k))),
          ])
        }
      }}
    >
      <defs>
        <pattern id="mesh" width={k * 5} height={k * 5} patternUnits="userSpaceOnUse" x="300" y="170">
          <path d={`M0 ${k * 5}V0H${k * 5}`} stroke="#5295ae" strokeOpacity=".45" fill="none" />
        </pattern>
        <radialGradient id="deep">
          <stop stopColor="#14475c" />
          <stop offset="1" stopColor="#092737" />
        </radialGradient>
      </defs>
      <rect width="600" height="340" fill="url(#deep)" />
      {bathymetry}
      <rect width="600" height="340" fill="url(#mesh)" />
      <g fill="#b9d6e5" fontSize="12">
        <text x="16" y="24">
          N ↑　·　East →　·　5 m grid
        </text>
        <text x="15" y="324">
          ● Actual　 · · · Estimated
        </text>
      </g>
      {(onPoint || samples.length > 0) && (
        <polygon points={points(c.polygon)} fill="#2a9ca52a" stroke="#9ae3fc" strokeDasharray="4 3" />
      )}
      <polyline points={points(route)} stroke="#ffd059" strokeDasharray="4 6" fill="none" />
      {route.map(([a, b], i) => (
        <g key={i} transform={`translate(${x(a)} ${y(b)})`}>
          <path d="M-9 -5v10M9 -5v10" stroke={i < f.wp ? '#4cffcc' : '#ffd75a'} strokeWidth={4} />
          <text x="13" fill="#ffdf90" fontSize={11}>
            {i + 1}
          </text>
        </g>
      ))}
      {samples.map((s, i) => (
        <circle key={i} cx={x(s.x)} cy={y(s.y)} r={k * c.footprint} fill="#29efbc" opacity=".15" />
      ))}
      {['x', 'NAV_X'].map((key, i) => (
        <polyline
          key={i}
          points={points(
            history
              .filter((_, i) => !(i % Math.max(1, Math.ceil(history.length / 1200))))
              .map((p) => [p[key], p[i ? 'NAV_Y' : 'y']]),
          )}
          stroke={i ? '#f5d75b' : '#3cefd1'}
          strokeDasharray={i ? '4 4' : ''}
          strokeWidth="2"
          fill="none"
        />
      ))}
      {frames.map((p, i) => (
        <g key={i} transform={`translate(${x(p.x)} ${y(p.y)}) rotate(${p.h})`}>
          <circle r="24" stroke="#46c8bc" fill="#068c9a" fillOpacity=".17" />
          <path d="M0 -35V-17" stroke="#50f9e3" strokeWidth={2} />
          <path d="M-9 11H9L3 6H-3Z" fill="#ffc02a" />
          <rect x="-5" y="-14" rx="5" width="10" height="28" fill={i ? '#ff926b' : '#ffcf37'} />
          <rect x="-5" y="-5" width="10" height="9" fill="white" />
        </g>
      ))}
    </svg>
  )
}
