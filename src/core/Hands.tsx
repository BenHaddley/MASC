// Lessons with something to set, press or steer instead of code.
import { useState } from 'react'
import { useExperiment,type Notebook } from './useExperiment'
import { Download, Play, RotateCcw } from 'lucide-react'
import type { Control, Files, RigTask, Settings, Trial } from './lessons'
import type { Check } from './report'
import { flown, gates, partList, passed, pilot, replay, type Order } from './modules/tank'
import { LineChart } from './Plots'
import { Slider } from '../ui/common'
import { download } from '../store'
function Field({ c, v, on }: { c: Control; v: number | string; on: (v: number | string) => void }) {
  if ('min' in c) return <Slider label={c.label} unit={c.unit} min={c.min} max={c.max} step={c.step} value={Number(v)} on={on} />
  return (
    <label className="field">
      {c.label}
      {'options' in c ? (
        <select aria-label={c.label} value={v} onChange={(e) => on(e.target.value)}>
          {c.options.map((o) => <option key={o}>{o}</option>)}
        </select>
      ) : (
        <span className="row">
          <input aria-label={c.label} inputMode="text" autoComplete="off" value={v} onChange={(e) => on(e.target.value.replace('−', '-'))} /> {c.unit}
        </span>
      )}
    </label>
  )
}
const defaults = (list: Control[]): Settings => Object.fromEntries(list.map((c) => [c.id, 'value' in c ? c.value : '']))
export function Rig({ t, attempt, onResult,...notebook }: Notebook & { t: RigTask; attempt: number; onResult: (c: Check[]) => void }) {
  const [{s,runs,answers},save] = useExperiment(notebook,{s:defaults(t.controls),runs:[] as Settings[],answers:{} as Record<number,Settings>},
   o=>Array.isArray(o.runs)&&!!o.answers&&[o.s,...o.runs].every(set=>t.controls.every(c=>typeof set?.[c.id]===typeof defaults(t.controls)[c.id])))
  const last = runs.at(-1)
  const trial = last && t.run(last)
  const changed = last && t.controls.some((c) => last[c.id] !== s[c.id])
  const inputs = last && t.controls.map((c) => c.label + ' ' + last[c.id] + ('unit' in c ? c.unit ?? '' : '')).join(' · ')
  const q=t.ask(attempt)
  const mine = { ...defaults(q.items), ...answers[attempt] }
  return (
    <>
      <strong>Your experiment</strong>
      <div className="controls">
        {t.controls.map((c) => <Field key={c.id} c={c} v={s[c.id]} on={(v) => save({s:{...s,[c.id]:v}})} />)}
      </div>
      <button className="start" onClick={() => save({runs:[...runs,s]})}>
        <Play /> Run
      </button>
      {last && (
        <div role="status">
          <strong>Last run</strong> · {inputs}
          {changed && <p>Settings changed. Press Run to update the result below.</p>}
        </div>
      )}
      {t.plot && <LineChart graph={t.plot} report={trial && { series: trial.rows ?? [], say: trial.say, checks: [], values: {}, text: '' }} idle="Press Run to draw the chart." />}
      {!t.plot && <p role="status">{trial?.say ?? 'Press Run to see what happens.'}</p>}
      {trial?.facts && (
        <dl className="facts">
          {trial.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
        </dl>
      )}
      <form className="linkTest" aria-label="Separate assessment case" onSubmit={(e) => (e.preventDefault(), onResult(t.judge(runs, mine, attempt)))}>
        <div className="muted"><strong>Separate case</strong> · Use the conditions below for your answers.</div>
        <h3>{q.text}</h3>
        {q.items.map((c) => <Field key={attempt + c.id} c={c} v={mine[c.id]} on={(v) => save({answers:{ ...answers,[attempt]:{...mine,[c.id]:v}}})} />)}
        <p className="muted">The questions change each time you submit.</p>
        <button className="primary">Submit</button>
      </form>
    </>
  )
}
const shapes: Record<string, React.ReactNode> = {
  CTD: <rect x="34" y="106" width="24" height="18" rx="4" />,
  'Pressure housing': <rect x="96" y="66" width="190" height="56" rx="8" />,
  Rudder: <path d="M322 66l18-38h16v40z" />,
  'Stern planes': <path d="M312 96h46l8 16h-62z" />,
  Propeller: <path d="M388 94c-9-22-6-34 2-36 8 2 10 16 4 36 6 20 4 34-4 36-8-2-11-14-2-36z" />,
}
/** Answers are given by where a part is and what it looks like, so the name and the job have to be known. */
export function Parts({ attempt, onResult,...notebook }: Notebook & { attempt: number; onResult: (c: Check[]) => void }) {
  const [{on,given},save]=useExperiment(notebook,{on:undefined as string|undefined,given:undefined as string[]|undefined},o=>
    (!o.on||typeof o.on==='string')&&(!o.given||Array.isArray(o.given)&&o.given.length<partList.length&&o.given.every(k=>partList.some(([name])=>name===k))))
  const order = partList.map((_, i) => partList[(i * 2 + attempt) % partList.length])
  const asking = given && order[given.length]
  const press = (name: string) => {
    if (!given) return save({on:name})
    const all = [...given, name]
    if (all.length < order.length) return save({on:name,given:all})
    save({on:name,given:undefined})
    onResult(
      order.map(([right, , , job], i) => ({
        name: job,
        ok: all[i] === right,
        detail: `you chose the ${all[i].toLowerCase()}`.replace('ctd', 'CTD'),
        advice: `It is the ${right === 'CTD' ? right : right.toLowerCase()}. Press it again and read what it does.`,
      })),
    )
  }
  const part = partList.find(([name]) => name === on)
  return (
    <>
      <svg viewBox="0 0 420 190" role="img" aria-label="Side view of Nautilus. The bow is on the left and the stern is on the right.">
        <rect width="420" height="190" className="sea" />
        <path d="M30 94c0-26 26-38 60-38h214c40 0 64 24 80 38-16 14-40 38-80 38H90c-34 0-60-12-60-38z" className="hull" />
        {partList.map(([name]) => (
          <g key={name} className={'piece' + (on === name ? ' chosen' : '')} onClick={() => press(name)}>{shapes[name]}</g>
        ))}
        <text x="14" y="172">Bow, the front</text>
        <text x="406" y="172" textAnchor="end">Stern, the back</text>
      </svg>
      <p role="status" className="readout">
        {asking ? <><strong>{given.length + 1} of {order.length}.</strong> Which part does this job? <strong>{asking[3]}.</strong></> : part ? <><strong>{part[0]}.</strong> {part[2]}</> : 'Press a part on the drawing or in the list.'}
      </p>
      <div className="stack">
        {partList.map(([name, looks]) => (
          <button key={name} className="choice" aria-pressed={on === name} onClick={() => press(name)}>{looks}</button>
        ))}
      </div>
      <div className="row">
        {given ? <button onClick={() => save({given:undefined})}>Stop the questions</button> : <button className="primary" onClick={() => save({on:undefined,given:[]})}>Start the questions</button>}
        <a className="button" href="#/lab/inspection">Open the 3D inspector</a>
      </div>
    </>
  )
}
const turns: [string, number][] = [['Port', -1], ['Straight', 0], ['Starboard', 1]]
const tips: [string, number][] = [['Rise', 1], ['Level', 0], ['Dive', -1]]
const ORDERS = 'orders.json'
function orders(draft: Files | undefined): Order[] {
  try {
    const list = JSON.parse(draft![ORDERS])
    return Array.isArray(list) && list.length <= 60 && list.every((o) => [-1, 0, 1].includes(o.rudder) && [-1, 0, 1].includes(o.planes)) ? list : []
  } catch {
    return []
  }
}
export function Pilot({ draft, keep, onResult }: { draft?: Files; keep: (f: Files) => void; onResult: (c: Check[], f: Files) => void }) {
  const [list, set] = useState(() => orders(draft))
  const [rudder, steer] = useState(0)
  const [planes, tip] = useState(0)
  const [saved, save] = useState<ReturnType<typeof replay>>()
  const path = pilot(list)
  const now = path.at(-1)!
  const done = passed(path).length
  const put = (next: Order[]) => {
    set(next)
    save(undefined)
    keep({ [ORDERS]: JSON.stringify(next) })
  }
  const X = (e: number) => 30 + (e + 2) * 10.2
  const N = (n: number) => 96 - n * 7.4
  const D = (d: number) => 22 + d * 13
  const line = (y: (p: (typeof path)[0]) => number) => path.map((p, i) => (i ? 'L' : 'M') + X(p.east).toFixed(1) + ' ' + y(p).toFixed(1)).join('')
  const words = `${now.t.toFixed(0)} seconds. ${now.east.toFixed(1)} m east, ${Math.abs(now.north).toFixed(1)} m ${now.north < 0 ? 'south' : 'north'}, ${now.depth.toFixed(1)} m deep, heading ${(((now.heading % 360) + 360) % 360).toFixed(0)}°. ${done} of ${gates.length} gates passed.`
  return (
    <>
      <figure>
        <svg viewBox="0 0 420 200" role="img" aria-label={'Seen from above. ' + words}>
          <rect width="420" height="200" className="sea" />
          <text x="10" y="18">From above</text>
          <text x="410" y="18" textAnchor="end">North ↑</text>
          {gates.map((g, i) => (
            <g key={i} className={i < done ? 'gate hit' : 'gate'}>
              <circle cx={X(g.east)} cy={N(g.north)} r="17" />
              <text x={X(g.east)} y={N(g.north) - 22} textAnchor="middle">Gate {i + 1}, {g.depth} m deep</text>
            </g>
          ))}
          <path d={line((p) => N(p.north))} className="trace" fill="none" />
          <path d="M0 -10l6 16h-12z" className="boat" transform={`translate(${X(now.east)} ${N(now.north)}) rotate(${now.heading})`} />
        </svg>
        <svg viewBox="0 0 420 140" role="img" aria-label={'Seen from the side. ' + words}>
          <rect width="420" height="140" className="sea" />
          <text x="10" y="14">From the side</text>
          {[0, 4, 8].map((d) => (
            <g key={d} className="grid">
              <line x1="30" x2="410" y1={D(d)} y2={D(d)} />
              <text x="26" y={D(d) + 4} textAnchor="end">{d} m</text>
            </g>
          ))}
          {gates.map((g, i) => (
            <g key={i} className={i < done ? 'gate hit' : 'gate'}>
              <line x1={X(g.east)} x2={X(g.east)} y1={D(g.depth - 1.5)} y2={D(g.depth + 1.5)} />
            </g>
          ))}
          <path d={line((p) => D(p.depth))} className="trace" fill="none" />
          <path d="M0 -9l5 14h-10z" className="boat" transform={`translate(${X(now.east)} ${D(now.depth)}) rotate(${90 - now.pitch})`} />
        </svg>
        <figcaption aria-live="polite">{words}</figcaption>
      </figure>
      <div className="helm">
        {([['Rudder', turns, rudder, steer], ['Nose', tips, planes, tip]] as const).map(([name, list, value, on]) => (
          <div key={name} role="group" aria-label={name} className="row">
            <span>{name}</span>
            {list.map(([label, v]) => <button key={label} aria-pressed={value === v} onClick={() => on(v)}>{label}</button>)}
          </div>
        ))}
      </div>
      <div className="row">
        <button className="primary" disabled={list.length >= 60} onClick={() => put([...list, { rudder, planes }])}><Play /> Go for 2 seconds</button>
        <button onClick={() => put([])}><RotateCcw /> Start again</button>
        <button disabled={!list.length} onClick={() => { const r = replay(list); save(r); download('MASC-01-replay.json', r) }}><Download /> Save replay</button>
        <button onClick={() => onResult(flown(list, saved), { 'replay.json': JSON.stringify(saved ?? replay(list)) })}>Submit</button>
      </div>
      {saved && <p className="muted">Saved MASC-01-replay.json with {saved.orders.length} commands.</p>}
    </>
  )
}
