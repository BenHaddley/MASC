import type { Frame } from './engine'
import { useState, useRef, useMemo } from 'react'
import { environment, type Config, type Point } from './model'
export type SceneProps = {
  c: Config
  f: Frame
  frames: Frame[]
  history: Frame[]
  route: Point[]
  samples: Frame[]
  interactive?: boolean
  setPlan?: (key: 'polygon' | 'route', v: Point[]) => void
  onPoint?: (p: Point) => void
}
export default function Chart({
  c,
  f,
  frames,
  history,
  route,
  samples,
  onPoint,
  interactive,
  setPlan,
}: SceneProps) {
  const [zoom, scale] = useState(1),
    [pan, center] = useState<Point>([0, 0]),
    [mode, tool] = useState('Inspect'),
    [follow, track] = useState(false),
    [probe, inspect] = useState<Point>()
  const drag = useRef<{ x: number; y: number; i: number; pan: Point; moved: boolean } | null>(null)
  const e = environment(c, probe?.[0] ?? f.x, probe?.[1] ?? f.y, f.z, f.t)
  function local(ev: React.PointerEvent<SVGSVGElement>) {
    const v = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(
      ev.currentTarget.getScreenCTM()!.inverse(),
    )
    const limit = (x: number) => Math.max(-100, Math.min(100, Math.round(x * 10) / 10))
    return [limit((v.x - 300) / k), limit((170 - v.y) / k)] as Point
  }
  const key = mode === 'Survey' ? 'polygon' : 'route'
  const list = key === 'route' ? route : c.polygon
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
    const min = c.cruise ? 6.93 : [0, 0, 8, 12, 5, 165][c.site],
      range = c.cruise ? 0.1 : [1, 1, 2, 8, 4, 30][c.site]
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
          Bottom {min.toFixed(2)}–{(min + range).toFixed(2)} m · darker is deeper
        </text>
      </g>
    )
  }, [k, c.site, c.cruise])
  const points = (p: Point[]) => p.map(([a, b]) => x(a) + ',' + y(b)).join(' ')
  const cx = follow ? x(f.x) : 300 + pan[0],
    cy = follow ? y(f.y) : 170 + pan[1]
  const zoomBy = (n: number) => scale((z) => Math.min(8, Math.max(0.75, z * n)))
  return (
    <>
      {interactive && (
        <div className="chartTools dbar">
          <select aria-label="Chart tool" value={mode} onChange={(ev) => tool(ev.target.value)}>
            {['Inspect', 'Pan', 'Waypoints', 'Remove waypoint', 'Survey'].map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
          <button onClick={() => track(!follow)} aria-pressed={follow}>
            Follow
          </button>
          <button aria-label="Zoom chart in" onClick={() => zoomBy(1.35)}>
            +
          </button>
          <button aria-label="Zoom chart out" onClick={() => zoomBy(0.75)}>
            −
          </button>
          <button
            onClick={() => {
              track(false)
              scale(1)
              center([0, 0])
            }}
          >
            Fit
          </button>
          {['Survey', 'Waypoints'].includes(mode) && (
            <button onClick={() => setPlan?.(key, list.slice(0, -1))}>Remove last</button>
          )}
          {mode === 'Survey' && <button onClick={() => setPlan?.('polygon', [])}>New boundary</button>}
          <span>
            {probe
              ? 'E ' +
                probe[0] +
                ' N ' +
                probe[1] +
                ' · ' +
                e.temp.toFixed(2) +
                ' °C · ' +
                e.salinity.toFixed(2) +
                ' PSU · bottom ' +
                e.seabed.toFixed(2) +
                ' m'
              : mode === 'Inspect'
                ? 'Select water to sample'
                : 'Drag to move · Click to place'}
          </span>
        </div>
      )}
      <svg
        viewBox={`${cx - 300 / zoom} ${cy - 170 / zoom} ${600 / zoom} ${340 / zoom}`}
        style={{ touchAction: 'none' }}
        onWheel={(ev) => interactive && zoomBy(ev.deltaY > 0 ? 0.8 : 1.2)}
        onPointerDown={(ev) => {
          if (!interactive) return
          const [a, b] = local(ev),
            i = list.findIndex(([u, v]) => Math.hypot(a - u, b - v) * k * zoom < 13)
          drag.current = { x: ev.clientX, y: ev.clientY, i, pan, moved: false }
          ev.currentTarget.setPointerCapture(ev.pointerId)
        }}
        onPointerMove={(ev) => {
          const d = drag.current
          if (!d) return
          const dx = ev.clientX - d.x,
            dy = ev.clientY - d.y
          if (Math.hypot(dx, dy) < 3 && !d.moved) return
          d.moved = true
          if (mode === 'Pan' || mode === 'Inspect') {
            const scale = ev.currentTarget.getScreenCTM()?.a || 1
            track(false)
            center([d.pan[0] - dx / scale, d.pan[1] - dy / scale])
          } else if (d.i >= 0 && mode !== 'Remove waypoint') {
            const pt = local(ev)
            setPlan?.(
              key,
              list.map((v, i) => (i === d.i ? pt : v)),
            )
          }
        }}
        onPointerUp={(ev) => {
          const d = drag.current
          drag.current = null
          if (!d || d.moved) return
          const pt = local(ev)
          if (mode === 'Inspect') inspect(pt)
          if (mode === 'Remove waypoint' && d.i >= 0)
            setPlan?.(
              'route',
              route.filter((_, i) => i !== d.i),
            )
          if ((mode === 'Waypoints' || mode === 'Survey') && d.i < 0 && list.length < 64)
            setPlan?.(key, [...list, pt])
        }}
        onPointerCancel={() => (drag.current = null)}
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
        {(interactive || onPoint || samples.length > 0) && (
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
        {interactive && (
          <g>
            {c.polygon.map(([u, v], i) => (
              <circle key={i} cx={x(u)} cy={y(v)} fill="#afeefa" r={4 / zoom} />
            ))}
            <circle
              cx={x(f.NAV_X)}
              cy={y(f.NAV_Y)}
              r={9 / zoom}
              stroke="#ffe161"
              strokeDasharray="3 3"
              fill="none"
            />
            {probe && <circle cx={x(probe[0])} cy={y(probe[1])} r={4 / zoom} fill="white" />}
            {Math.hypot(e.u, e.v) > 0 && (
              <g
                transform={`translate(${cx} ${cy + 135 / zoom}) rotate(${(-Math.atan2(e.v, e.u) * 180) / Math.PI}) scale(${1 / zoom})`}
              >
                <path d="M-22 0H21L15 5M21 0L15 -5" stroke="#92ff80" strokeWidth="2" fill="none" />
              </g>
            )}
            <g
              transform={`translate(${cx - 278 / zoom} ${cy + 125 / zoom}) scale(${1 / zoom})`}
              fill="white"
            >
              <path stroke="white" fill="none" d={`M0 -5v5h${k * 5 * zoom}v-5`} />
              <text fontSize="12" y="-9">
                5 m · N ↑
              </text>
            </g>
          </g>
        )}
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
    </>
  )
}
