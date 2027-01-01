import {useEffect, useState} from 'react'
import {TraceTable} from './TraceTable'
import {Dial} from './Walkthrough'
import type { Report } from './report'
import type { Graph } from './lessons'
/** The chart uses the range the learner's own code returned, next to the true position of the waypoint. */
export function RangeChart({ report }: { report?: Report }) {
  const range = report?.values.range
  const radius = report?.values.radius
  const k = 2.1
  const X = 210
  const Y = 205
  const known = range !== undefined && Number.isFinite(range)
  const arrived = known && radius !== undefined && range <= radius
  const ok = known && Math.abs(range - 50) < 0.01
  const words = !known
    ? 'Run your code to draw its range.'
    : `Your range is ${+range.toFixed(2)} m. The arrival radius is ${radius} m. ${arrived ? 'Arrived, so Nautilus moves to the next waypoint.' : 'Not there yet, so Nautilus keeps steering.'}${ok ? '' : ' The dashed circle misses the waypoint, so the range is wrong.'}`
  return (
    <figure>
      <svg viewBox="0 0 420 300" role="img" aria-label={words}>
        <rect width="420" height="300" className="sea" />
        {[-80, -60, -40, -20, 0, 20, 40, 60, 80].map((m) => (
          <g key={m} className="grid">
            <line x1={X + m * k} x2={X + m * k} y1="0" y2="300" />
            <line y1={Y - m * k} y2={Y - m * k} x1="0" x2="420" />
          </g>
        ))}
        {radius !== undefined && radius > 0 && <circle cx={X + 30 * k} cy={Y - 40 * k} r={Math.min(400, radius * k)} className="radius" />}
        {known && range > 0 && <circle cx={X} cy={Y} r={Math.min(600, range * k)} className="reach" />}
        <path d={`M${X} ${Y}h${30 * k}v${-40 * k}`} className="legs" />
        <line x1={X} y1={Y} x2={X + 30 * k} y2={Y - 40 * k} className="direct" />
        <text x={X + 22} y={Y + 17}>30 m</text>
        <text x={X + 30 * k + 6} y={Y - 36}>40 m</text>
        <circle cx={X + 30 * k} cy={Y - 40 * k} r="5" className={arrived ? 'mark hit' : 'mark'} />
        <text x={X + 30 * k + 9} y={Y - 40 * k - 7}>Waypoint</text>
        <path d={`M${X} ${Y - 11}l6 17h-12z`} className="boat" />
        <text x={X - 62} y={Y + 17}>Nautilus</text>
        <text x="10" y="20">North ↑</text>
      </svg>
      <figcaption>{words}</figcaption>
    </figure>
  )
}
export function HeadingPlot({ report,source }: { report?: Report;source?:string }) {
  const rows = report?.series ?? []
  const [frame,show]=useState(0)
  const [running,play]=useState(false)
  const [quiet,still]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
  const commandLine=source?.split('\n').find(line=>line.includes('.setRudder('))?.trim()
  function seek(i:number){show(i);play(false)}
  const [active,set]=useState(true)
  useEffect(()=>{
    const toggle=(e:Event)=>set((e as CustomEvent).detail)
    window.addEventListener('masc-chart-active',toggle)
    return ()=>window.removeEventListener('masc-chart-active',toggle)
  },[])
  useEffect(()=>{
    const animate=!!report&&!quiet
    show(animate?0:Math.max(0,rows.length-1))
    play(animate)
  },[report])
  useEffect(()=>{
    if(!running||!active)return
    const timer=setInterval(()=>show(i=>Math.min(rows.length-1,i+1)),100)
    return ()=>clearInterval(timer)
  },[running,active,rows.length])
  useEffect(()=>{if(frame>=rows.length-1)play(false)},[frame,rows.length])
  const [seconds,command,current,u]=rows[frame]||[0,90,70,0]
  const top = 130
  const low = 50
  const x = (t: number) => 42 + t * 9.1
  const y = (h: number) => 20 + ((top - Math.max(low, Math.min(top, h))) / (top - low)) * 220
  const line = (i: number) => rows.slice(0,frame+1).map((r, n) => (n ? 'L' : 'M') + x(r[0]).toFixed(1) + ' ' + y(r[i]).toFixed(1)).join('')
  const last = rows.at(-1)
  const off = last ? Math.abs(last[2] - last[1]) : 0
  const words = !last
    ? 'Run your code to plot the heading.'
    : off < 2
      ? `The heading settles ${off.toFixed(1)}° from the command.`
      : `After 40 seconds the heading is ${off.toFixed(0)}° from the command.${last[2] > top ? ' It has gone off the top of the chart.' : ''}`
  return (
    <figure>
      <svg className="helmDial" viewBox="0 0 420 200" role="img" aria-label={`Heading ${current.toFixed(1)} degrees, target ${command}`}>
        <Dial heading={current} target={command}/>
        <text x="213" y="35">{seconds.toFixed(1)} s · 20 Hz</text>
        <text x="213" y="68">Target {command}°</text>
        <text x="213" y="99">Heading {current.toFixed(1)}°</text>
        <text x="213" y="130">Error {(command-current).toFixed(1)}°</text>
        <text x="213" y="161">Rudder {(u*30).toFixed(1)}°</text>
      </svg>
      {rows.length>0&&<div className="row">
        <button onClick={()=>{if(frame===rows.length-1)show(0);play(!running)}}>{running?'Pause trace':'Play trace'}</button>
        <input type="range" aria-label="Response time" max={rows.length-1} value={frame} onChange={e=>{show(+e.target.value);play(false)}}/>
        <small>2× replay</small>
        <button disabled={frame===rows.length-1} onClick={()=>seek(frame+1)}>Step trace</button>
        <label><input type="checkbox" checked={quiet} onChange={e=>{still(e.target.checked);if(e.target.checked)play(false)}}/>Quiet on run</label>
      </div>}
      <svg viewBox="0 0 420 270" role="img" aria-label={words}>
        <rect width="420" height="270" className="sea" />
        {[50, 70, 90, 110, 130].map((h) => (
          <g key={h} className="grid">
            <line x1="42" x2="408" y1={y(h)} y2={y(h)} />
            <text x="8" y={y(h) + 4}>{h}°</text>
          </g>
        ))}
        {[0, 10, 20, 30, 40].map((t) => (
          <text key={t} x={x(t) - 7} y="260">{t} s</text>
        ))}
        {last && (
          <>
            <path d={line(1)} className="reach" fill="none" />
            <path d={line(2)} className="trace" fill="none" />
            <circle cx={x(seconds)} cy={y(current)} r="4" fill="#fede77"/>
          </>
        )}
      </svg>
      <figcaption>
        <i className="key trace" /> Measured heading <i className="key reach" /> Command. {words}
      </figcaption>
      {!!rows.length&&<><p><code>{commandLine||'Rudder command'}</code> · {(u*30).toFixed(2)}° at {seconds.toFixed(1)} s</p>
       <TraceTable headings={['s','Target °','Heading °','Rudder °']} rows={rows.map(([s,t,h,d])=>[s,t,h,d*30])} index={Math.min(frame,rows.length-1)} select={seek}/></>}
    </figure>
  )
}
/** Round numbers inside the range, about four of them. */
function ticks(low: number, high: number) {
  const rough = (high - low) / 4
  const unit = 10 ** Math.floor(Math.log10(rough))
  const step = unit * ([1, 2, 5].find((k) => k * unit >= rough) ?? 10)
  const list: number[] = []
  for (let v = Math.ceil(low / step - 1e-9); v * step <= high + step * 1e-6; v++) list.push(+(v * step).toPrecision(6))
  return list
}
/** Plots the rows a run printed. A value that is not a number leaves a gap in its line. The caption comes from the program, so it always matches the data. */
export function LineChart({ graph, report, idle = 'Run your code to draw the chart.' }: { graph: Graph; report?: Report; idle?: string }) {
  const g = { ...graph, ...(report?.axes && { x: report.axes[0], y: report.axes[1] }) }
  const rows = report?.series ?? []
  const [selected,select]=useState(0)
  const index=Math.min(selected,rows.length-1)
  const words = rows.length ? (report?.say ?? '') : idle
  const xs = rows.map((r) => r[0]).filter(Number.isFinite)
  const ys = rows.flatMap((r) => r.slice(1)).filter(Number.isFinite)
  const span = (v: number[]) => {
    const [a, b] = v.length ? [Math.min(...v), Math.max(...v)] : [0, 1]
    return a === b ? [a - 1, b + 1] : [a, b]
  }
  const [x0, x1] = span(xs)
  const [low, high] = span(ys)
  const [y0, y1] = [low - (high - low) * 0.06, high + (high - low) * 0.06]
  const X = (v: number) => 52 + ((v - x0) / (x1 - x0)) * 352
  const Y = (v: number) => 226 - ((v - y0) / (y1 - y0)) * 206
  const there = (r: number[] | undefined, i: number) => !!r && Number.isFinite(r[0]) && Number.isFinite(r[i])
  const path = (i: number) => rows.map((r, n) => (there(r, i) ? (there(rows[n - 1], i) ? 'L' : 'M') + X(r[0]).toFixed(1) + ' ' + Y(r[i]).toFixed(1) : '')).join('')
  return (
    <figure>
      <svg viewBox="0 0 420 270" role="img" aria-label={`${g.y} against ${g.x}. ${words}`}>
        <rect width="420" height="270" className="sea" />
        {rows.length > 0 &&
          ticks(low, high).map((v) => (
            <g key={v} className="grid">
              <line x1="52" x2="404" y1={Y(v)} y2={Y(v)} />
              <text x="44" y={Y(v) + 4} textAnchor="end">{v}</text>
            </g>
          ))}
        {rows.length > 0 && ticks(x0, x1).map((v) => <text key={v} x={X(v)} y="242" textAnchor="middle">{v}</text>)}
        <text x="52" y="14">{g.y}</text>
        <text x="404" y="260" textAnchor="end">{g.x}</text>
        {g.lines.map((name, i) => (
          <path key={name} className={['trace', 'reach', 'third'][i] ?? 'third'} fill="none" d={path(i + 1)} />
        ))}
        {index>=0&&Number.isFinite(rows[index][0])&&<line x1={X(rows[index][0])} x2={X(rows[index][0])} y1="20" y2="226" stroke="#ffc857" strokeDasharray="3 3"/>}
      </svg>
      <figcaption>
        {g.lines.map((name, i) => (
          <span key={name}><i className={'key ' + (['trace', 'reach', 'third'][i] ?? 'third')} /> {name} </span>
        ))}
        <span className="said">{words}</span>
      </figcaption>
      <TraceTable headings={[g.x,...g.lines.map(name=>name+' · '+g.y)]} rows={rows} index={index} select={select}/>
    </figure>
  )
}
