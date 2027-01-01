import { lazy, Suspense, useEffect, useState, useRef, useMemo } from 'react'
import {
  Play,
  Pause,
  RotateCcw,
  Save,
  StepForward,
  Square,
  BookOpen,
  FolderTree,
  SlidersHorizontal,
  ChevronRight,
  Check,
  Terminal,
  Anchor,
} from 'lucide-react'
import { unit } from '../course'
import { tasks, task, fileOf, starter } from './curriculum'
import { type Store, type Snapshot, create, load, persist, snapshot } from './storage'
import { header, entry } from './program'
import { Simulation, round, type Report } from './engine'
import { useTank, type Action } from './useTank'
import { sites } from './model'
import Editor from './Editor'
import Chart from './Chart'
import { type Project, type RecordRun } from './storage'
import { type Context } from './types'
import { Guide, Inspection, guidance, explain, speak, quiet } from './Guide'
import { profile, sequence } from './missions'
import { defaults, rad } from './model'
import { Graph, Settings, Compass, Instruments } from './Instruments'
import { Channel, Science, Middleware, Planner, Faults } from './Operations'
import { Replay, Versions, Notebook } from './Records'
import { configuration, checkpoint, readProject } from './archive'
import { History, AlertTriangle, Scan, CircleHelp, Maximize2, NotebookPen, Download } from 'lucide-react'
import { download } from '../store'
import './station.css'
const Sea = lazy(() => import('./Scene'))
const views = [
  '3D simulation',
  'Chart',
  'Graphs',
  'Instruments',
  'Inspect',
  'MOOS',
  'Planner',
  'Science',
  'Channel',
  'Replay',
]
const panels = [
  'Guide',
  'Files',
  'Manual',
  'Vessel',
  'Inspect',
  'Faults',
  'Versions',
  'Notebook',
  'Help',
]
const icons = [
  BookOpen,
  FolderTree,
  SlidersHorizontal,
  Anchor,
  Scan,
  AlertTriangle,
  History,
  NotebookPen,
  CircleHelp,
]
export default function Station({ id }: { id: string }) {
  const [data, open] = useState<Store>(),
    [notice, say] = useState('Opening project…')
  useEffect(() => {
    load()
      .then(({ desk, message }) => {
        open(desk)
        say(message)
      })
      .catch(() =>
        say(
          'Storage unavailable. Reopen with IndexedDB enabled. Your saved data has not been overwritten.',
        ),
      )
  }, [])
  if (!data)
    return (
      <main className="dock">
        {notice} <a href="#/">Course</a>
        {notice !== 'Opening project…' && (
          <label>
            Recover an exported project
            <input
              type="file"
              accept=".json,.zip"
              onChange={async (e) => {
                const file = e.target.files?.[0]
                if (!file) return
                try {
                  const restored = await readProject(file)
                  const state = create()
                  state.projects = [restored]
                  open(state)
                  say('Recovered export · Save to keep')
                } catch {
                  say('Choose a valid Nautilus ZIP or JSON project.')
                }
              }}
            />
          </label>
        )}
      </main>
    )
  return <Workbench init={data} id={id} notice={notice} />
}
function Workbench({ init, id, notice }: { init: Store; id: string; notice: string }) {
  const [desk, replace] = useState(init),
    [saveMsg, mark] = useState(notice)
  const p = desk.projects[desk.index],
    t = task(p.id),
    c = p.c
  const [file, select] = useState(fileOf(p.id === 'inspection' ? 'startup' : p.id)),
    [panel, open] = useState('Guide'),
    [help, say] = useState(''),
    [manual, adjust] = useState({ MOTOR: 0, RUDDER: 0, THRUST: 0, PLANES: 0 })
  const [tab, show] = useState('3D simulation'),
    [camera, follow] = useState('Follow'),
    [quality, preset] = useState(innerWidth < 700 ? 'Eco' : 'Balanced'),
    [part, pick] = useState('Hull'),
    [explode, toggle] = useState(false),
    [isolate, solo] = useState(false),
    [overlay, vectors] = useState(false),
    [expanded, expand] = useState(false),
    [consoleTab, terminal] = useState('Console')
  const [hidden, hide] = useState(false)
  useEffect(() => () => quiet(), [])
  const latest = useRef(desk),
    revision = useRef(0),
    timer = useRef(0)
  function commit(value = latest.current) {
    clearTimeout(timer.current)
    const n = ++revision.current
    persist(value)
      .then(() => {
        if (revision.current === n) mark('Saved')
      })
      .catch(() => mark('Save failed · Export now'))
  }
  function edit(change: Partial<typeof p>, outer: Partial<Store> = {}) {
    const old = latest.current
    const next = {
      ...old,
      projects: old.projects.map((x, i) => (i === old.index ? { ...x, ...change } : x)),
      ...outer,
    }
    latest.current = next
    replace(next)
    mark('Saving…')
    revision.current++
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => commit(), 220)
  }
  useEffect(() => {
    const flush = () => {
      if (revision.current) commit()
    }
    window.addEventListener('pagehide', flush)
    return () => {
      flush()
      window.removeEventListener('pagehide', flush)
    }
  }, [])
  function result(s: Snapshot, r: Report[]) {
    const cur = latest.current.projects[latest.current.index]
    const ok = r.every((v) => v.passed)
    const record = {
      date: new Date().toISOString(),
      version: cur.branch + ' · ' + cur.versions.length,
      source: s,
      history: [],
      logs: [],
      reports: r,
      samples: [],
    }
    edit({
      passed: ok ? [...new Set([...cur.passed, s.id])] : cur.passed,
      runs: [record, ...cur.runs].slice(0, 16),
      versions: ok
        ? [
            {
              ...s,
              title: 'Passed · ' + task(s.id).title,
              description: r.map((v) => v.detail).join(' / '),
              date: record.date,
              stable: true,
            },
            ...cur.versions,
          ]
        : cur.versions,
    })
  }
  const tank = useTank(result)
  const running = tank.status === 'Running',
    busy = ['Testing', 'Compiling'].includes(tank.status)
  const ready = useMemo(() => {
    try {
      return new Simulation({ id: t.id, c }).boats[0].frame()
    } catch {
      return new Simulation({ id: t.id, c: defaults }).boats[0].frame()
    }
  }, [t.id, c])
  const f = tank.frames[0] ?? ready
  function attach() {
    if (!tank.history.length || !tank.source) return
    const cur = latest.current.projects[latest.current.index]
    const run: RecordRun = {
      date: new Date().toISOString(),
      version: cur.branch + ' · ' + cur.versions.length,
      source: tank.source,
      history: tank.history,
      route: tank.route,
      packets: tank.packets,
      logs: tank.logs,
      reports: tank.reports,
      samples: tank.samples,
    }
    edit({ runs: [run, ...cur.runs].slice(0, 16) })
    say('Recorded in Replay and Notebook')
  }
  useEffect(() => {
    if (tank.status === 'Finished') attach()
  }, [tank.status])
  function view(s: string) {
    show(s)
    if (s === 'Inspect') {
      open('Inspect')
      solo(false)
    }
  }
  function switchProject(v: Project | number) {
    tank.reset()
    quiet()
    const index = typeof v === 'number' ? v : desk.projects.length,
      projects = typeof v === 'number' ? desk.projects : [...desk.projects, v]
    edit({}, { index, projects })
    select(fileOf(projects[index].id === 'inspection' ? 'startup' : projects[index].id))
    say('Branch opened')
  }

  function choose(key: string) {
    const next = task(key)
    tank.reset()
    quiet()
    edit({ id: next.id, c: next.id === p.id || desk.mode === 'Sandbox' ? c : profile(next.id, c) })
    select(fileOf(next.module ? next.id : 'startup'))
    open('Guide')
    say('')
    terminal('Console')
    view(
      next.module === 2
        ? 'MOOS'
        : next.module === 5
          ? 'Planner'
          : next.module === 6
            ? 'Channel'
            : next.module >= 7
              ? 'Chart'
              : '3D simulation',
    )
    if (location.hash.split('/')[2] && location.hash.split('/')[2] !== key)
      history.replaceState(null, '', '#/lab')
  }
  useEffect(() => {
    if (id && tasks.some((t) => t.id === id)) choose(id)
  }, [id])
  function build(action: Action) {
    terminal('Console')
    hide(false)
    quiet()
    if (action === 'Assess' && t.module === 9 && p.checks.length < 5) {
      say('Complete the pre-deployment checklist in Guide before expedition assessment.')
      open('Guide')
      return
    }
    const current = latest.current.projects[latest.current.index]
    if (current.id === 'inspection' && action === 'Run' && !current.c.hooks.length) {
      say('Inspection uses manual controls. Choose First program to deploy startup.cpp.')
      open('Manual')
      return
    }
    try {
      new Simulation({ id: current.id, c: current.c })
      tank.build(snapshot(current), action, action === 'Manual' ? manual : undefined)
      say('')
    } catch (e) {
      say(String(e))
    }
  }
  const ctx: Context = {
    p,
    c,
    desk,
    edit,
    tank,
    f,
    frames: tank.frames.length ? tank.frames : [f],
    route: tank.frames.length ? tank.route : c.route,
    history: tank.history,
    samples: tank.samples,
    choose,
    open,
    say,
    view,
  }
  const changed = tank.source && tank.source.files !== p.files
  const code =
    file === 'training.moos'
      ? configuration(p)
      : file === 'vehicle.hpp'
        ? header
        : file === 'main.cpp'
          ? entry
          : p.files[file] || ''
  const l = unit(t.lesson)
  const activeFiles = c.hooks.length ? new Set(c.hooks) : sequence(t.id)
  const visible =
    desk.mode === 'Sandbox'
      ? tasks.slice(1)
      : tasks.slice(
          1,
          Math.max(2, tasks.indexOf(t) + 1, ...p.passed.map((k) => tasks.indexOf(task(k)) + 1)),
        )
  return (
    <main className={'dock ' + (expanded ? 'expanded ' : '') + (desk.advanced ? 'advanced' : '')}>
      <header>
        <a className="dbrand" href="#/">
          <img src="./wave.svg" alt="" />
          MASC
        </a>
        <span className="dtitle">Virtual Robotics Lab</span>
        <ChevronRight size={16} />
        <select aria-label="Laboratory" value={p.id} onChange={(e) => choose(e.target.value)}>
          {tasks.map((x, i) => (
            <option key={x.id} value={x.id}>
              {p.passed.includes(x.id) ? '✓ ' : ''}
              {String(i).padStart(2, '0')} / {x.id === 'heading' ? 'Heading control' : x.title}
            </option>
          ))}
        </select>
        <div className="dspace" />
        <select
          aria-label="Learning mode"
          value={desk.mode}
          onChange={(e) => edit({ c: { ...c, hooks: [] } }, { mode: e.target.value })}
        >
          {['Guided', 'Independent', 'Sandbox'].map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
        <button onClick={() => commit()} title="Save">
          <Save size={16} />
          {saveMsg}
        </button>
        <button onClick={() => build('Compile')} disabled={busy}>
          Compile
        </button>
        <button className="dprimary" disabled={busy} onClick={() => build('Run')}>
          <Play size={16} fill="currentColor" />
          Build &amp; Run
        </button>
        <button
          title="Pause or resume"
          aria-label="Pause or resume"
          onClick={tank.toggle}
          disabled={!running && tank.status !== 'Paused'}
        >
          {running ? <Pause /> : <Play />}
        </button>
        <button
          title="Single step"
          aria-label="Single step"
          onClick={tank.step}
          disabled={tank.status !== 'Paused'}
        >
          <StepForward />
        </button>
        <button aria-label="Stop" title="Stop" onClick={tank.stop}>
          <Square />
        </button>
        <button aria-label="Reset" title="Reset" onClick={tank.reset}>
          <RotateCcw />
        </button>
      </header>
      <div className="dbody">
        <nav>
          {icons.map((Icon, i) => {
            const label = panels[i]
            return (
              <button
                key={label}
                onClick={() => {
                  open(panel === label ? '' : label)
                  if (label === 'Inspect' && panel !== label) view('Inspect')
                }}
                className={panel === label ? 'on' : ''}
              >
                <Icon />
                {label}
              </button>
            )
          })}
        </nav>
        <div className="dleft">
          <div className="dbar">
            <select aria-label="Source file" value={file} onChange={(e) => select(e.target.value)}>
              {[...visible.map((t) => fileOf(t.id)), 'vehicle.hpp', 'main.cpp', 'training.moos'].map(
                (k) => (
                  <option key={k}>{k}</option>
                ),
              )}
            </select>
            <button
              onClick={() => {
                const x = tasks.find((x) => fileOf(x.id) === file)
                if (x && confirm('Restore this file to its starter?'))
                  edit({
                    versions: [checkpoint(p, 'Before starter'), ...p.versions],
                    files: { ...p.files, [file]: starter(x) },
                  })
              }}
            >
              Starter
            </button>
            <button className="testBtn" disabled={busy || !t.module} onClick={() => build('Assess')}>
              Assess
            </button>
          </div>
          <Editor
            file={file}
            value={code}
            change={(v) => edit({ files: { ...p.files, [file]: v } })}
            readOnly={!(file in p.files)}
            save={() => commit()}
            build={() => build('Run')}
            log={tank.log}
            explain={(v) => {
              const note = explain(v)
              say(note)
              speak(note)
              terminal('Console')
              hide(false)
            }}
          />
          <div className="dbar consoles">
            <button title="Toggle console" onClick={() => hide(!hidden)}>
              <Terminal /> {hidden ? '+' : '−'}
            </button>
            {['Console', 'Variables', 'Events', 'Sensors'].map((k) => (
              <button
                key={k}
                className={consoleTab === k ? 'on' : ''}
                onClick={() => {
                  terminal(k)
                  hide(false)
                }}
              >
                {k}
              </button>
            ))}
          </div>
          {!hidden && (
            <section className="terminal">
              {changed && <p className="bad">Source changed · Build &amp; Run to deploy.</p>}
              {help && <button onClick={() => say('')}>{help} ×</button>}
              {consoleTab === 'Console' ? (
                <>
                  <pre className={['Error', 'Interrupted'].includes(tank.status) ? 'bad' : ''}>
                    {tank.log}
                  </pre>
                  {guidance(tank.log) && <p>{guidance(tank.log)}</p>}
                  {tank.reports.map((r, i) => (
                    <p key={i} className={r.passed ? 'good' : 'bad'}>
                      {r.passed ? 'Pass' : 'Retry'} · Seed {r.seed} · {r.detail} / {r.expected}{' '}
                      {!r.passed && (
                        <>
                          {r.advice} <a href={'#/lesson/' + l.id}>Review lesson</a>
                        </>
                      )}
                    </p>
                  ))}
                  {tank.logs.slice(-8).map((m, i) => (
                    <div key={i}>
                      {round(m.t)}s ▸ {m.msg}
                    </div>
                  ))}
                </>
              ) : consoleTab === 'Events' ? (
                tank.logs.map((m, i) => (
                  <div key={i}>
                    {round(m.t)}s · {m.boat ? 'B' : 'A'} ▸ {m.msg}
                  </div>
                ))
              ) : (
                Object.entries(f)
                  .filter(([k]) => consoleTab === 'Variables' || k.endsWith('_OK'))
                  .map(([k, v]) => (
                    <div key={k}>
                      {k}　{round(v)}
                    </div>
                  ))
              )}
            </section>
          )}
        </div>
        <div className="dright">
          <div className="dbar viewtabs">
            {views.slice(0, 3).map((k) => (
              <button key={k} onClick={() => view(k)} className={tab === k ? 'on' : ''}>
                {k}
              </button>
            ))}
            <select aria-label="Workstation view" value={tab} onChange={(e) => view(e.target.value)}>
              {views.map((k) => (
                <option key={k} value={k}>
                  {k === tab && views.indexOf(k) < 3 ? 'More views' : k}
                </option>
              ))}
            </select>
            <div className="dspace" />
            <span className="good" role="status">
              {tank.status}
            </span>
            <select
              aria-label="Simulation speed"
              value={tank.rate}
              onChange={(e) => tank.speed(+e.target.value)}
            >
              {[0.25, 0.5, 1, 2, 5, 10].map((n) => (
                <option key={n} value={n}>
                  {n}×
                </option>
              ))}
            </select>
            <button aria-label="Toggle full panel" onClick={() => expand(!expanded)}>
              <Maximize2 />
            </button>
          </div>
          <div className={'dview ' + (tab === 'Planner' ? 'planning' : '')}>
            {tab === 'Chart' || (quality === '2D' && ['Inspect', '3D simulation'].includes(tab)) ? (
              <Chart {...ctx} />
            ) : tab === 'Graphs' ? (
              <div className="dscroll">
                <Graph
                  history={tank.history}
                  comparison={p.runs.find((r) => r.history.length)?.history}
                  preset={
                    t.id === 'depth'
                      ? 'Depth'
                      : t.id === 'speed' || t.id === 'propulsion'
                        ? 'Speed'
                        : t.module >= 8
                          ? 'Science'
                          : 'Heading'
                  }
                />
              </div>
            ) : tab === 'Instruments' ? (
              <Instruments {...ctx} />
            ) : tab === 'MOOS' ? (
              <Middleware {...ctx} />
            ) : tab === 'Planner' ? (
              <Planner {...ctx} />
            ) : tab === 'Science' ? (
              <Science {...ctx} />
            ) : tab === 'Channel' ? (
              <Channel {...ctx} />
            ) : tab === 'Replay' ? (
              <Replay {...ctx} />
            ) : (
              <Suspense fallback={<span>Opening ocean view…</span>}>
                <Sea
                  {...ctx}
                  camera={camera}
                  quality={quality}
                  inspect={tab === 'Inspect'}
                  explode={explode}
                  isolate={isolate}
                  part={part}
                  pick={(k) => {
                    pick(k)
                    open('Inspect')
                  }}
                />
              </Suspense>
            )}
            {['3D simulation', 'Inspect'].includes(tab) && (
              <>
                <div className="cam">
                  {tab === 'Inspect' ? (
                    <span>Drag to orbit · Scroll to zoom</span>
                  ) : (
                    <select aria-label="Camera" value={camera} onChange={(e) => follow(e.target.value)}>
                      {['Follow', 'Orbit', 'Free', 'Scientific', 'Side', 'Surface vessel'].map((k) => (
                        <option key={k}>{k}</option>
                      ))}
                    </select>
                  )}
                  <select aria-label="Quality" value={quality} onChange={(e) => preset(e.target.value)}>
                    {['Eco', 'Balanced', 'High', '2D'].map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                  </select>
                  <button onClick={() => vectors(!overlay)}>Vectors</button>
                  <button
                    aria-label="Save screenshot"
                    onClick={() => {
                      const canvas = document.querySelector<HTMLCanvasElement>('.sea canvas')
                      if (canvas) {
                        const a = document.createElement('a')
                        a.href = canvas.toDataURL()
                        a.download = 'nautilus.png'
                        a.click()
                      } else say('Choose a WebGL quality preset to capture this view.')
                    }}
                  >
                    <Download />
                  </button>
                </div>
                {tab === '3D simulation' && (
                  <div title="Compass · open Instruments for details" className="dial">
                    <Compass f={f} />
                  </div>
                )}
                {overlay && (
                  <svg className="overlay" viewBox="0 0 600 320">
                    <defs>
                      <marker
                        id="arrow"
                        markerWidth="6"
                        markerHeight="6"
                        refX="5"
                        refY="3"
                        orient="auto"
                      >
                        <path fill="white" d="M0 0L6 3L0 6Z" />
                      </marker>
                    </defs>
                    <g transform="translate(110 228)" strokeWidth="2" markerEnd="url(#arrow)">
                      <path d="M0 0v-75 M0 0h75" stroke="white" />
                      <path d={`M0 0l${f.east * 29} ${-f.north * 29}`} stroke="#4cffeb" />
                      <path
                        d={`M0 0l${f.force * Math.sin(f.h * rad) * 0.6} ${-f.force * Math.cos(f.h * rad) * 0.6}`}
                        stroke="#ffcf46"
                      />
                    </g>
                    <g fill="white" fontSize={12}>
                      <text x="103" y="144">
                        N
                      </text>
                      <text x="193" y="231">
                        E
                      </text>
                      <text x="28" y="270">
                        Velocity {round(f.speed)} m/s · Thrust {round(f.force)} N · Drag {round(f.drag)}{' '}
                        N · Rudder {round(f.rudder)}
                      </text>
                    </g>
                  </svg>
                )}
              </>
            )}
          </div>
          <div className="meters">
            {Object.entries({
              Time: f.t.toFixed(2) + ' s',
              Heading: round(f.h) + '°',
              Depth: round(f.z) + ' m',
              Speed: round(f.speed) + ' m/s',
              Battery: round(f.battery) + '%',
            }).map(([k, v]) => (
              <div key={k}>
                {k} <strong data-meter={k}>{v}</strong>
              </div>
            ))}
            <button disabled={!tank.history.length} onClick={attach}>
              Record
            </button>
          </div>
          {desk.advanced && (
            <div className="meters">
              {ctx.frames.map((a, i) => (
                <small key={i}>
                  {i ? 'B' : 'A'} · E {round(a.NAV_X)} N {round(a.NAV_Y)} m · {round(a.rpm)} rpm · ψ{' '}
                  {round(a.DESIRED_HEADING)}° · z {a.DESIRED_DEPTH} m · WP {a.wp} · {a.samples} samples ·
                  RX {a.RX}
                </small>
              ))}
            </div>
          )}
          {!panel && tank.history.length > 0 && (
            <section className="dbottom">
              <Graph
                small
                history={tank.history}
                preset={
                  t.id === 'depth'
                    ? 'Depth'
                    : t.id === 'propulsion' || t.id === 'speed'
                      ? 'Speed'
                      : 'Heading'
                }
              />
            </section>
          )}
          {panel && (
            <section key={panel + t.id} className="dbottom">
              {panel === 'Guide' && <Guide key={t.id + desk.mode} {...ctx} />}
              {panel === 'Inspect' && (
                <Inspection
                  ctx={ctx}
                  part={part}
                  setPart={pick}
                  explode={explode}
                  toggle={toggle}
                  isolate={isolate}
                  solo={solo}
                />
              )}
              {panel === 'Files' && (
                <>
                  <b>{p.name} / src</b>
                  {visible.map((x) => (
                    <button key={x.id} onClick={() => select(fileOf(x.id))}>
                      {p.passed.includes(x.id) && <Check />}
                      {fileOf(x.id)}
                    </button>
                  ))}
                  <p>
                    Running order ·{' '}
                    {activeFiles.size
                      ? entry
                          .split('\n')
                          .filter((s) => [...activeFiles].some((k) => s.includes(' ' + k + '(v)')))
                          .map((s) => s.split(') ')[1].split('(')[0])
                          .join(' → ')
                      : 'Manual hardware'}
                  </p>
                  <button onClick={() => select('vehicle.hpp')}>include / vehicle.hpp</button>
                  <button onClick={() => select('training.moos')}>missions / training.moos</button>
                  <button onClick={() => open('Vessel')}>config</button>
                  <button onClick={() => view('Replay')}>tests / logs</button>
                  <button onClick={() => download(file, code)}>Download source</button>
                </>
              )}
              {panel === 'Vessel' && <Settings {...ctx} />}
              {panel === 'Faults' && <Faults {...ctx} />}
              {panel === 'Versions' && <Versions {...ctx} file={file} switchProject={switchProject} />}
              {panel === 'Notebook' && <Notebook p={p} edit={edit} />}
              {panel === 'Manual' && (
                <>
                  <button className="dprimary" onClick={() => build('Manual')}>
                    Start manual test
                  </button>
                  {Object.entries(manual).map(([key, v]) => (
                    <label key={key}>
                      {key} {round(v * 100)}%
                      <input
                        type="range"
                        min={key === 'MOTOR' ? 0 : -1}
                        max="1"
                        step=".05"
                        value={v}
                        onChange={(e) => {
                          const m = { ...manual, [key]: +e.target.value }
                          adjust(m)
                          tank.update({ manual: m })
                        }}
                      />
                    </label>
                  ))}
                  <p>
                    Start manual test disconnects C++ until you rebuild. Positive thrust dives in spatial
                    mode. Reset always returns to launch.
                  </p>
                </>
              )}
              {panel === 'Help' && (
                <>
                  <b>Nautilus field guide</b>
                  <p>
                    Use the top menu to select the exercise. The guide below the view scrolls. Type
                    inside the braces, then Build &amp; Run. Source changes take effect on the next
                    build. Assess runs separate fixed trials. Save a trial with Record before restarting.
                    Use Versions to restore or export.
                  </p>
                  <p>
                    Ctrl or ⌘ S saves. Ctrl or ⌘ F opens search and replace. Ctrl Space completes method
                    names. Format reindents the file. Hover over a method to see the signature.
                  </p>
                  <a href="#/heading">Standalone 3D heading exercise ↗</a>
                  <a href="./masc-labs.zip" download>
                    Native MOOS lab kit
                  </a>
                  <a
                    href="https://github.com/BenHaddley/MASC/blob/main/PROGRAMMING_API.md"
                    target="_blank"
                    rel="noreferrer"
                  >
                    API and equations ↗
                  </a>
                  <p>
                    Δt = 0.05 s. Surge acceleration = (150 η motor − 24 u |u|) / (1.1 mass). Turn rate
                    approaches 42 × rudder × min(1, u²/1.6) °/s. Net down force = 85 thrust − 9.81 trim −
                    88 w − 20 w |w|. Energy in Wh adds watts × Δt / 3600. Position integrates ground
                    velocity including current.
                  </p>
                </>
              )}
            </section>
          )}
        </div>
      </div>
      <footer>
        <span className="good">{p.name}</span> · {p.branch} · v{p.versions.length} · {p.passed.length}{' '}
        passed <div className="dspace" />
        <button onClick={() => edit({}, { advanced: !desk.advanced })}>
          {desk.advanced ? 'Beginner layout' : 'Advanced layout'}
        </button>
        {sites[c.site]} · C++17 · 20 Hz
      </footer>
    </main>
  )
}
