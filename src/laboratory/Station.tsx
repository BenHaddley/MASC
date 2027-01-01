import {missionCopy, type PassingController} from './course'
import {useCore} from '../core/shelf'
type ReturnToLesson={active:boolean;leave:()=>void;controller?:PassingController}
import { lazy, Suspense, useEffect, useState, useRef, useMemo } from 'react'
import { Play, Pause, Square, ChevronRight, Check } from 'lucide-react'
import { tasks, task, fileOf, starter } from './curriculum'
import { type Store, type Snapshot, create, load, persist, snapshot } from './storage'
import { Simulation, round, type Report } from './engine'
import { useTank, type Action } from './useTank'
import { sites } from './model'
import Editor from './Editor'
import Chart from './Chart'
import { type Project, type RecordRun } from './storage'
import { type Context } from './types'
import { Guide, VoiceStatus, Inspection, guidance, explain, speak, quiet } from './Guide'
import { profile, sequence } from './missions'
import { defaults } from './model'
import { Graph, Settings, Instruments } from './Instruments'
import { Channel, Science, Middleware, Planner, Faults } from './Operations'
import { Replay, Versions, Notebook } from './Records'
import { configuration, checkpoint, readProject } from './archive'
import { download } from '../store'
import { Volume2, Camera, Search, Bug, FileText, RotateCw, X, Settings as Gear } from 'lucide-react'
import { coaching, controller, example } from './cruise'
import { Console, Choice, Split, AudioPanel, PilotGuide, narrationSteps } from './Controls'
import { Scope, Sensors, reading } from './Scope'
import type { CodeTools } from './Editor'
import EngineeringPanel from './EngineeringPanel'
import { header, support, isSource, projectEntry } from './program'
import './drawers.css'
import './station.css'
const Sea = lazy(() => import('./Scene'))
const views = [
  '3D simulation',
  'Chart',
  'Sensors',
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
const layout = { width: 54400 / 1672, console: 22200 / 834, scope: 25500 / 834, drawer: 30 }
const Monaco = lazy(() => import('./Monaco').catch(() => ({ default: Editor })))
const initialUI = {
  editor: 'Automatic',
  ...layout,
  files: [] as string[],
  file: '',
  font: 1,
  tab: '3D simulation',
  camera: 'Follow camera',
  quality: innerWidth < 700 ? 'Low' : 'Auto',
  meters: ['Heading', 'Depth', 'Speed', 'Battery'],
  layers: ['Previous track', 'Current waypoint'],
  boat: 0,
}
function restoreUI(key: string): typeof initialUI {
  try {
    return { ...initialUI, ...JSON.parse(localStorage.getItem(key) || '{}') }
  } catch {
    return initialUI
  }
}
function sourceOf(p: Pick<Project, 'id' | 'c'>) {
  return p.c.cruise ? controller : fileOf(p.id === 'inspection' ? 'startup' : p.id)
}
export default function Station({ id, course }: { id: string; course?:ReturnToLesson }) {
  const {core}=useCore()
  const [data, open] = useState<Store>(),
    [notice, say] = useState('Opening project…')
  useEffect(() => {
    load()
      .then(({ desk, message }) => {
        open({...desk,projectId:core.project?.id??desk.projectId})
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
  return <Workbench init={data} id={id} notice={notice} course={course} />
}
function Workbench({ init, id, notice, course }: { init: Store; id: string; notice: string; course?:ReturnToLesson }) {
  const [desk, replace] = useState(init),
    [saveMsg, mark] = useState(notice)
  const p = desk.projects[desk.index],
    t = task(p.id),
    c = p.c
  const workspace = 'MASC-desk:' + desk.index
  const [ui, update] = useState(() => restoreUI(workspace))
  function preference(changes: Partial<typeof ui>) {
    update((u) => ({ ...u, ...changes }))
  }
  const { files, file, tab, camera, quality, meters } = ui
  const tools = useRef<CodeTools | null>(null)
  const [panel, open] = useState(''),
    [help, say] = useState(''),
    [manual, adjust] = useState({ MOTOR: 0, RUDDER: 0, THRUST: 0, PLANES: 0 })
  const manualNow = useRef(manual)
  const [partKey, recenter] = useState(0),
    [measure, plot] = useState('Heading'),
    [previous, remember] = useState<RecordRun['history']>(),
    [search, find] = useState(''),
    [full, tall] = useState(false),
    [part, pick] = useState('Hull'),
    [explode, toggle] = useState(false),
    [isolate, solo] = useState(false),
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
    return persist(value)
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
      lastBuild: s,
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
  const focused = tank.frames[ui.boat] || f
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
    preference({ tab: s })
    if (s === 'Inspect') {
      open('Inspect')
      solo(false)
    }
  }
  useEffect(()=>{
    if(!course||course.active)return
    quiet()
    if(running)tank.toggle()
  },[course?.active,running])
  useEffect(()=>{
    if(!course?.controller)return
    const copy=missionCopy(p,course.controller)
    if(!p.versions.some(v=>v.title===copy.title))edit({versions:[copy,...p.versions]})
  },[course?.controller?.revision])
  function openTrial(){
    if(!course?.controller)return
    const version=missionCopy(p,course.controller)
    const {date,title,description,stable,...trial}=version
    switchProject({...trial,branch:title,runs:[],versions:[]})
    open('')
    view('3D simulation')
    say('Your saved controller is in a separate trial project. Press Build & Run.')
  }
  function switchProject(v: Project | number) {
    tank.reset()
    quiet()
    const index = typeof v === 'number' ? v : desk.projects.length,
      projects = typeof v === 'number' ? desk.projects : [...desk.projects, v]
    edit({}, { index, projects })
    ++attempt.current
    const first = sourceOf(projects[index])
    update({ ...restoreUI('MASC-desk:' + index), file: first, files: [first, 'main.cpp'] })
    open('Versions')
    say('Branch opened')
  }
  function select(name: string) {
    update((u) => ({ ...u, file: name, files: u.files.includes(name) ? u.files : [...u.files, name] }))
    if (['Files', 'Search', 'Diagnostics'].includes(panel)) open('')
  }
  function jump(name: string, line: number, highlight = false) {
    select(name)
    requestAnimationFrame(() => tools.current?.jump(line, highlight))
  }
  function close(name: string) {
    const list = files.filter((k) => k !== name)
    if (!list.length) {
      list.push(name === 'main.cpp' ? 'vehicle.hpp' : 'main.cpp')
      open('Files')
    }
    preference({ files: list, file: name === file ? list[0] : file })
  }
  function choose(key: string) {
    const next = task(key === 'scratch' ? 'heading' : key)
    ++attempt.current
    tank.reset()
    quiet()
    remember(undefined)
    const pilot = key === 'scratch' ? false : key === 'heading' ? true : c.pilot
    const nextConfig =
      key === p.id && pilot === c.pilot
        ? c
        : desk.mode === 'Sandbox' && key !== 'heading' && key !== 'scratch' && !c.cruise
          ? c
          : profile(next.id, { ...c, pilot })
    const nextFiles =
      pilot && !(controller in p.files) ? { ...p.files, [controller]: example } : p.files
    edit({ id: next.id, c: nextConfig, files: nextFiles })
    const first = sourceOf({ id: next.id, c: nextConfig })
    preference({ files: [first, 'main.cpp'], file: first })
    plot(
      next.id === 'depth' ? 'Depth' : ['speed', 'propulsion'].includes(next.id) ? 'Speed' : 'Heading',
    )
    open('')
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
    if (!course && location.hash.split('/')[2] && location.hash.split('/')[2] !== key)
      history.replaceState(null, '', '#/lab')
  }
  useEffect(() => {
    const requested = id || (notice === 'New vehicle' ? 'heading' : '')
    if (requested && (requested === 'scratch' || tasks.some((v) => v.id === requested))) {
      if (requested !== p.id || (requested === 'heading' && !c.cruise) || !ui.file) choose(requested)
      if (requested === 'heading' && notice === 'New vehicle') build('Run')
    } else if (!file) {
      const first = sourceOf(p)
      preference({ file: first, files: [first, 'main.cpp'] })
    }
  }, [id])
  useEffect(() => {
    try {
      localStorage.setItem(workspace, JSON.stringify(ui))
    } catch {}
  }, [ui, workspace])
  useEffect(() => {
    document.querySelector('.filetab.active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [file])
  useEffect(() => {
    if (
      ['Running', 'Compiled'].includes(tank.status) &&
      tank.source &&
      tank.log.startsWith('✓') &&
      (tank.frames.length || tank.status === 'Compiled') &&
      tank.source.files !== p.lastBuild?.files
    )
      edit({ lastBuild: tank.source })
    if (tank.status === 'Error') {
      const line = tank.log.match(/([\w.]+\.(?:cpp|hpp|h)):(\d+):\d+: (?:fatal )?error:/)
      if (line) jump(line[1], Number(line[2]))
    }
  }, [tank.status, tank.frames.length > 0])
  const attempt = useRef(0)
  async function build(action: Action) {
    const seq = ++attempt.current
    terminal('Console')
    hide(false)
    if (['Run', 'Diagnostics', 'Manual', 'Files'].includes(panel) && action !== 'Manual') open('')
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
      if (tank.history.length > 1) remember(tank.history)
      if (tank.status !== 'Ready') tank.stop()
      await commit()
      if (attempt.current !== seq || latest.current.projects[latest.current.index].id !== current.id)
        return
      tank.build(snapshot(current), action, action === 'Manual' ? manualNow.current : undefined)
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
          ? projectEntry(c.pilot, c.cruise)
          : (p.files[file] ?? support[file] ?? '')
  const SourceEditor =
    ui.editor === 'Monaco' || (ui.editor === 'Automatic' && c.engineering && innerWidth >= 760)
      ? Monaco
      : Editor
  const activeFiles = c.hooks.length ? new Set(c.hooks) : sequence(t.id)
  const visible =
    desk.mode === 'Sandbox'
      ? tasks.slice(1)
      : tasks.slice(
          1,
          Math.max(2, tasks.indexOf(t) + 1, ...p.passed.map((k) => tasks.indexOf(task(k)) + 1)),
        )
  const first =
    t.module.toString().padStart(2, '0') +
    ' / ' +
    (t.id === 'heading' ? (c.pilot ? 'Heading control' : 'Heading from scratch') : t.title)
  const sourceList = Array.from(
    new Set([
      ...visible.map((x) => fileOf(x.id)),
      ...Object.keys(p.files).filter((k) => isSource(k) && !tasks.some((x) => fileOf(x.id) === k)),
      'main.cpp',
      'vehicle.hpp',
      ...Object.keys(support),
      'training.moos',
    ]),
  )
  const canRename =
    isSource(file) &&
    !(file in support) &&
    file !== controller &&
    !tasks.some((x) => fileOf(x.id) === file)
  function createFile(mode: string) {
    const name = prompt(
      mode + ' · choose a unique .hpp or .cpp filename',
      mode === 'Duplicate' ? 'copy_' + file : 'helper.hpp',
    )
    if (!name) return
    if (!isSource(name) || name in p.files || name in support) {
      say('Choose an unused filename with letters, digits or underscores and a .cpp or .hpp extension.')
      return
    }
    const next = { ...p.files, [name]: mode === 'New' ? '#pragma once\n' : code }
    if (mode === 'Rename') {
      delete next[file]
      preference({ files: files.filter((k) => k !== file) })
    }
    edit({ files: next, versions: [checkpoint(p, 'Before ' + mode), ...p.versions] })
    select(name)
  }
  function starterFile() {
    const x = tasks.find((x) => fileOf(x.id) === file)
    if (
      (x || file === controller) &&
      confirm('Save a checkpoint and restore the starter for this file?')
    )
      edit({
        versions: [checkpoint(p, 'Before starter'), ...p.versions],
        files: { ...p.files, [file]: x ? starter(x) : example },
      })
  }
  function explainSelection() {
    const note = explain(tools.current?.selected() || '')
    say(note)
    speak(note)
    terminal('Console')
    hide(false)
  }
  const stepKey = c.cruise ? 'cruise' : p.id,
    stage = p.instruction?.[stepKey] || 0
  function read(n: number, all: boolean) {
    const steps = narrationSteps(ctx)
    if (n >= steps.length) n = 0
    const cur = latest.current.projects[latest.current.index]
    edit({ instruction: { ...cur.instruction, [stepKey]: n } })
    if (c.cruise) jump(controller, coaching[n][0], true)
    if (all)
      speak(steps[n], () => {
        if (n + 1 < steps.length) read(n + 1, true)
      })
  }
  function flip(s: string) {
    open(panel === s ? '' : s)
  }
  const camOptions = [
    'Follow camera',
    'Orbit camera',
    'Free camera',
    'Vehicle camera',
    'Top-down camera',
    'Side elevation',
    'Surface camera',
    'Engineering inspection',
    'Recenter',
  ]
  const hasSea = ['3D simulation', 'Inspect'].includes(tab)
  const issue = ['Error', 'Interrupted'].includes(tank.status)
  const choosing = panel === 'Guide'
  const navigation = (
    <>
      <select
        aria-label="Laboratory"
        value={p.id === 'heading' && !c.pilot ? 'scratch' : p.id}
        onChange={(e) => choose(e.target.value)}
      >
        {tasks.map((x) => (
          <option key={x.id} value={x.id}>
            {p.passed.includes(x.id) ? '✓ ' : ''}
            {String(x.module).padStart(2, '0')} / {x.id === 'heading' ? 'Heading control' : x.title}
          </option>
        ))}
        <option value="scratch">03 / Heading from scratch</option>
      </select>
      <select
        aria-label="Learning mode"
        value={desk.mode}
        onChange={(e) =>
          edit({ c: { ...c, hooks: c.cruise ? ['heading'] : [] } }, { mode: e.target.value })
        }
      >
        {['Guided', 'Independent', 'Sandbox'].map((k) => (
          <option key={k}>{k}</option>
        ))}
      </select>
      <button onClick={() => build('Assess')} disabled={!t.module || busy}>
        Assess
      </button>
    </>
  )
  const guide = c.cruise ? (
    <PilotGuide ctx={ctx} step={stage} read={read} />
  ) : (
    <Guide key={t.id + desk.mode} {...ctx} />
  )
  return (
    <main
      onKeyDown={(e) => {
        if (e.key === 'Escape') open('')
      }}
      className={'dock station ' + (expanded ? 'expanded ' : '') + (desk.advanced ? 'advanced' : '')}
      style={
        {
          '--source': ui.width + '%',
          '--console': (hidden ? 0 : full ? 80 : ui.console) + '%',
          '--scope': ui.scope + '%',
          '--font': ui.font,
          '--drawer': ui.drawer + '%',
        } as React.CSSProperties
      }
    >
      <header>
        {course&&<button onClick={()=>{commit();course.leave()}}>← Lesson</button>}
        <a href="#/" title="Return to MASC course" className="dbrand" onClick={() => commit()}>
          <svg viewBox="0 0 70 24" aria-hidden>
            <path
              fill="#24f1d3"
              d="M1 19C16 7 25-2 35 4C42 8 45 18 54 15C60 14 65 9 68 8Q71 8 68 11C54 24 45 23 36 13C27 3 19 9 3 20Q0 22 1 19"
            />
          </svg>
          MASC
        </a>
        {course?.controller?<button onClick={openTrial} disabled={busy}>Open my controller in a copy</button>:<span className="dtitle">Virtual Robotics Lab</span>}
        <ChevronRight className="crumb" />
        <button
          title="Guide and laboratory navigator"
          className="trail"
          aria-expanded={choosing}
          onClick={() => flip('Guide')}
        >
          {first}
        </button>
        <div className="dspace" />
        <button className="listen" aria-label="Listen" onClick={() => flip('Listen')}>
          <Volume2 /> <span>Listen</span>
        </button>
        <div className="separator" />
        <button className="dprimary" onClick={() => (busy ? tank.stop() : build('Run'))}>
          {busy ? <Square fill="currentColor" /> : <Play fill="currentColor" />}
          {busy ? 'Cancel' : 'Build & Run'}
        </button>
        <button
          className="playback"
          title="Pause or resume"
          aria-label="Pause or resume"
          onClick={tank.toggle}
          disabled={!running && tank.status !== 'Paused'}
        >
          {tank.status === 'Paused' ? <Play /> : <Pause fill="currentColor" />}
        </button>
        <button
          className="restart"
          aria-label="Restart"
          title="Restart mission with current source"
          onClick={() => build(tank.log.startsWith('Manual') ? 'Manual' : 'Run')}
        >
          <RotateCw />
        </button>
      </header>
      <div className="dbody">
        <nav aria-label="Activity bar">
          {[FileText, Search, Play, Bug].map((Icon, i) => {
            const label = ['Files', 'Search', 'Run', 'Diagnostics'][i]
            const name = ['File explorer', 'Search', 'Run and debug', 'Diagnostics'][i]
            return (
              <button
                key={label}
                title={name}
                aria-label={name}
                className={panel === label ? 'on' : ''}
                onClick={() => flip(label)}
              >
                <Icon />
                {i === 2 && <Gear className="gear" />}
              </button>
            )
          })}
        </nav>
        <div className="dleft">
          <div className="filetabs">
            {files.map((k) => (
              <div key={k} className={'filetab ' + (k === file ? 'active' : '')}>
                <button title={k} onClick={() => select(k)}>
                  <span className="cppIcon">C++</span>
                  {k}
                </button>
                <button title={'Close ' + k} aria-label={'Close ' + k} onClick={() => close(k)}>
                  <X />
                </button>
              </div>
            ))}
          </div>
          <Suspense fallback={<div className="editArea">Opening C++ workspace…</div>}>
            <SourceEditor
              project={workspace}
              file={file}
              value={code}
              change={(v) => edit({ files: { ...p.files, [file]: v } })}
              readOnly={!(file in p.files)}
              save={() => commit()}
              build={() => build('Run')}
              log={changed ? '' : tank.log}
              tools={tools}
            />
          </Suspense>
          <div className="consoleBox" hidden={hidden}>
            {!hidden && (
              <Split
                axis="y"
                title="Resize console"
                value={ui.console}
                change={(n) => {
                  tall(false)
                  preference({ console: n })
                }}
                reverse
                low={12}
                high={80}
                reset={layout.console}
              />
            )}
            <Console
              ctx={ctx}
              jump={jump}
              hide={() => hide(!hidden)}
              max={full}
              toggle={() => tall(!full)}
              help={help}
              changed={!!changed}
              tab={consoleTab}
              select={(v) => {
                terminal(v)
                hide(false)
              }}
            />
          </div>
          <Split
            title="Resize programming workspace"
            axis="x"
            low={22}
            high={62}
            reset={layout.width}
            value={ui.width}
            change={(n) => preference({ width: n })}
          />
        </div>
        <div className="dright">
          <div className="viewtabs">
            {views.slice(0, 3).map((k) => (
              <button
                key={k}
                className={tab === k || (k === views[0] && tab === 'Inspect') ? 'on' : ''}
                onClick={() => {
                  view(k)
                  if (panel === 'Inspect') open('')
                }}
              >
                {k === '3D simulation' ? '3D Simulation' : k}
              </button>
            ))}
            <div className="dspace" />
            <span
              data-build-ms={tank.compileMs}
              data-memory={tank.metrics?.bytes}
              data-calls={tank.metrics?.calls}
              data-runtime-ms={tank.metrics?.elapsed}
              data-heading={f.h}
              data-depth={f.z}
              data-speed={f.speed}
              data-rudder={f.rudderDeg}
              data-command={f.command}
              data-time={f.t}
              data-physics={c.engineering ? 'engineering' : 'beginner'}
              className={'live ' + (issue ? 'bad' : running ? 'connected' : '')}
              role="status"
              title={tank.status + ' · ' + f.t.toFixed(2) + ' s'}
            >
              {running ? 'LIVE' : tank.status}
            </span>
            <div className="separator" />
            <Choice
              label="Simulation speed"
              value={tank.rate + '×'}
              options={[0.25, 0.5, 1, 2, 5, 10].map((n) => n + '×')}
              change={(s) => tank.speed(parseFloat(s))}
            />
          </div>
          <div className={'dview ' + (tab === 'Planner' ? 'planning' : '')}>
            {tab === 'Chart' || (quality === '2D' && hasSea) ? (
              <Chart
                {...ctx}
                setPlan={(key, points) => {
                  edit({ c: { ...c, [key]: points } })
                  tank.update(key === 'route' ? { route: points } : { control: { polygon: points } })
                }}
                interactive={tab === 'Chart'}
              />
            ) : tab === 'Graphs' ? (
              <div className="dscroll">
                <Graph
                  history={tank.history}
                  comparison={previous || p.runs.find((r) => r.history.length)?.history}
                  preset={t.id === 'depth' ? 'Depth' : t.module >= 8 ? 'Science' : 'Heading'}
                />
              </div>
            ) : tab === 'Sensors' ? (
              <Sensors
                ctx={ctx}
                name={measure}
                select={plot}
                meters={meters}
                set={(m) => preference({ meters: m })}
              />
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
                  key={partKey}
                  {...ctx}
                  layers={ui.layers}
                  boat={ui.boat}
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
            {hasSea && (
              <>
                <div className="cam">
                  <Choice
                    label="Vehicle"
                    value={ui.boat && c.pair ? 'Vehicle B' : 'Nautilus'}
                    options={[
                      'Nautilus',
                      ...(c.pair ? ['Vehicle B'] : []),
                      'Vehicle settings',
                      'Graphics & overlays',
                      'Save screenshot',
                    ]}
                    change={(v) => {
                      if (v === 'Save screenshot') {
                        const canvas = document.querySelector<HTMLCanvasElement>('.sea canvas')
                        if (canvas) {
                          const a = document.createElement('a')
                          a.download = 'nautilus.png'
                          a.href = canvas.toDataURL()
                          a.click()
                        } else say('Choose a WebGL quality preset first.')
                      } else if (v === 'Graphics & overlays') open('Graphics')
                      else if (v === 'Vehicle settings') open('Vessel')
                      else preference({ boat: +(v === 'Vehicle B') })
                    }}
                  />
                  <div className="separator" />
                  <Camera />
                  <Choice
                    label="Camera"
                    value={tab === 'Inspect' ? 'Engineering inspection' : camera}
                    options={camOptions}
                    change={(v) => {
                      if (v === 'Recenter') recenter(partKey + 1)
                      else if (v === 'Engineering inspection') view('Inspect')
                      else {
                        open('')
                        preference({ tab: '3D simulation', camera: v })
                      }
                    }}
                  />
                </div>
                {tab !== 'Inspect' && (
                  <button
                    className="dial"
                    title="Heading up · open compass readings"
                    onClick={() => {
                      view('Sensors')
                      plot('Heading')
                    }}
                  >
                    <span className="dialReading">Compass heading {focused.h.toFixed(1)} degrees </span>
                    <svg viewBox="0 0 110 110">
                      <circle cx="55" cy="55" r="54" fill="#081829d9" stroke="#d0dfeb" />
                      <g transform={`rotate(${-focused.h} 55 55)`}>
                        {Array.from({ length: 32 }, (_, i) => (
                          <path
                            key={i}
                            transform={`rotate(${i * 11.25} 55 55)`}
                            stroke="#829ab0"
                            d={'M55 5v' + (i % 4 ? 3 : 6)}
                          />
                        ))}
                        {['N', 'E', 'S', 'W'].map((k, i) => (
                          <text
                            key={k}
                            transform={`rotate(${i * 90} 55 55) rotate(${focused.h - i * 90} 55 17)`}
                            x="55"
                            y="22"
                            textAnchor="middle"
                            fill="white"
                            fontSize="14"
                            fontWeight="700"
                          >
                            {k}
                          </text>
                        ))}
                      </g>
                      <path d="M55 32L66 60L55 54L44 60Z" fill="#20ebcf" />
                      <path d="M55 32L66 60L55 54Z" fill="#09bdb4" />
                    </svg>
                  </button>
                )}
              </>
            )}
          </div>
          <div className="meters">
            {meters.map((k, i) => (
              <button
                key={i}
                onClick={() => {
                  view('Sensors')
                  plot(k)
                  open('')
                }}
              >
                {k}
                <strong data-meter={k}>{reading(focused, k)}</strong>
              </button>
            ))}
          </div>
          <section className="graphBox">
            <Split
              axis="y"
              title="Resize engineering graph"
              value={ui.scope}
              change={(n) => preference({ scope: n })}
              reverse
              low={18}
              high={75}
              reset={layout.scope}
            />
            {choosing ? (
              <div className="dbottom">
                <div className="dbar">
                  {navigation}
                  <button onClick={() => open('Run')}>Tools</button>
                  <button aria-label="Close guide" onClick={() => open('')}>
                    <X />
                  </button>
                </div>
                {guide}
              </div>
            ) : (
              <Scope
                key={t.id}
                ctx={ctx}
                previous={previous || p.runs.find((r) => r.history.length)?.history}
                name={measure}
                select={plot}
              />
            )}
          </section>
        </div>
        {panel && !choosing && (
          <aside className="drawer">
            <Split
              axis="x"
              title="Resize tools"
              value={ui.drawer}
              low={18}
              high={65}
              reset={layout.drawer}
              change={(n) => preference({ drawer: n })}
            />
            <div className="dbar">
              <strong>{panel === 'Run' ? 'Run and debug' : panel}</strong>
              <div className="dspace" />
              {panel !== 'Run' && <button onClick={() => open('Run')}>Tools</button>}
              <button aria-label="Close panel" onClick={() => open('')}>
                <X />
              </button>
            </div>
            <div className="dbottom" key={panel + t.id}>
              {panel === 'Listen' && <AudioPanel ctx={ctx} explain={explainSelection} read={read} />}
              {panel === 'Search' && (
                <>
                  <button
                    onClick={() => {
                      open('')
                      tools.current?.search()
                    }}
                  >
                    Find and replace in editor
                  </button>
                  <label>
                    Search project
                    <input value={search} onChange={(e) => find(e.target.value)} autoFocus />
                  </label>
                  {search &&
                    sourceList.flatMap((k) =>
                      (
                        p.files[k] ??
                        support[k] ??
                        (k === 'vehicle.hpp'
                          ? header
                          : k === 'main.cpp'
                            ? projectEntry(c.pilot, c.cruise)
                            : '')
                      )
                        .split('\n')
                        .map((line, i) =>
                          line.toLowerCase().includes(search.toLowerCase()) ? (
                            <button key={k + i} onClick={() => jump(k, i + 1, true)}>
                              {k} · {i + 1} {line}
                            </button>
                          ) : null,
                        ),
                    )}
                </>
              )}
              {panel === 'Diagnostics' && (
                <>
                  <button onClick={() => open('Faults')}>Faults</button>
                  <button
                    onClick={() => {
                      hide(false)
                      terminal('Variables')
                      open('')
                    }}
                  >
                    Variables
                  </button>
                  <button
                    onClick={() => {
                      hide(false)
                      terminal('Events')
                      open('')
                    }}
                  >
                    Events
                  </button>
                  <p>
                    {tank.status} · {f.t.toFixed(2)} s · {tank.history.length} samples
                  </p>
                  <pre>{tank.log}</pre>
                  <p>{guidance(tank.log)}</p>
                  <button
                    onClick={() => {
                      open('')
                      hide(false)
                      terminal('Console')
                    }}
                  >
                    Go to console
                  </button>
                  {p.lastBuild && (
                    <button
                      onClick={() => {
                        if (confirm('Checkpoint this source and restore your previous build?')) {
                          edit({
                            files: p.lastBuild!.files,
                            versions: [checkpoint(p, 'Before recovery'), ...p.versions],
                          })
                          tank.reset()
                          open('')
                        }
                      }}
                    >
                      Recover last build
                    </button>
                  )}
                </>
              )}
              {panel === 'Run' && (
                <>
                  {navigation}
                  <button onClick={() => build('Compile')} disabled={busy}>
                    Compile
                  </button>
                  <button onClick={tank.step} disabled={tank.status !== 'Paused'}>
                    Single step
                  </button>
                  <label>
                    Pause at mission second
                    <input
                      type="number"
                      min="0"
                      max={c.timeout}
                      step=".05"
                      defaultValue={tank.breakpoint || ''}
                      onChange={(e) => tank.pauseAt(+e.target.value)}
                    />
                  </label>
                  <small>Applies on every restart. Clear the time to disable.</small>
                  <button onClick={tank.stop}>Stop</button>
                  <button
                    onClick={() => {
                      tank.reset()
                      open('')
                    }}
                  >
                    Reset
                  </button>
                  <button disabled={!tank.history.length} onClick={attach}>
                    Record
                  </button>
                  <p data-meter="Time">
                    {f.t.toFixed(2)} s · {sites[c.site]} · {c.controlHz} Hz · {p.passed.length} passed
                  </p>
                  {c.pilot && !c.cruise && t.module >= 3 && (
                    <p>
                      Heading uses {controller} with degrees. Use auv.getTargetHeading() in the error
                      calculation to follow dynamic requests. Select Heading from scratch to switch back
                      to heading.cpp.
                    </p>
                  )}
                  <EngineeringPanel
                    ctx={ctx}
                    editor={ui.editor}
                    select={(editor) => preference({ editor })}
                  />
                  <h3>Laboratory tools</h3>
                  {panels.map((k) => (
                    <button key={k} onClick={() => (k === 'Inspect' ? view('Inspect') : open(k))}>
                      {k}
                    </button>
                  ))}
                  <button onClick={() => open('Graphics')}>Graphics &amp; overlays</button>
                  <button onClick={() => edit({}, { advanced: !desk.advanced })}>
                    {desk.advanced ? 'Beginner layout' : 'Advanced layout'}
                  </button>
                  <h3>Workstation view</h3>
                  <select
                    aria-label="Workstation view"
                    value={tab}
                    onChange={(e) => {
                      open('')
                      view(e.target.value)
                    }}
                  >
                    {views.map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                  </select>
                  <button
                    onClick={() => {
                      expand(!expanded)
                      open('')
                    }}
                  >
                    Toggle full panel
                  </button>
                  <h3>Editor</h3>
                  <button
                    onClick={() => {
                      open('')
                      tools.current?.format()
                    }}
                    disabled={!(file in p.files)}
                  >
                    Format
                  </button>
                  <button
                    onClick={() => {
                      open('')
                      explainSelection()
                    }}
                  >
                    Explain line
                  </button>
                  <label>
                    Font size {Math.round(ui.font * 100)}%
                    <input
                      type="range"
                      min=".7"
                      max="1.6"
                      step=".05"
                      value={ui.font}
                      onChange={(e) => preference({ font: +e.target.value })}
                    />
                  </label>
                  <button
                    onClick={() => {
                      preference({ ...layout, font: 1 })
                      expand(false)
                      hide(false)
                      open('')
                    }}
                  >
                    Restore default layout
                  </button>
                  {desk.advanced &&
                    ctx.frames.map((v, i) => (
                      <p key={i}>
                        {i ? 'B' : 'A'} · East {round(v.NAV_X)} m · North {round(v.NAV_Y)} m ·{' '}
                        {round(v.rpm)} rpm · WP {v.wp} · Samples {v.samples} · RX {v.RX}
                      </p>
                    ))}
                </>
              )}
              {panel === 'Graphics' && (
                <>
                  <label>
                    Quality
                    <select
                      aria-label="Quality"
                      value={quality}
                      onChange={(e) => preference({ quality: e.target.value })}
                    >
                      {['Auto', 'Low', 'Medium', 'High', 'Ultra', '2D'].map((k) => (
                        <option key={k}>{k}</option>
                      ))}
                    </select>
                  </label>
                  <button onClick={() => recenter(partKey + 1)}>Recenter</button>
                  <h3>Navigation overlays</h3>
                  {[
                    'Planned route',
                    'Previous track',
                    'Current waypoint',
                    'Heading vector',
                    'Estimated position',
                    'Actual position',
                    'Current direction',
                    'Sensor coverage',
                    'Scientific sampling points',
                  ].map((k) => (
                    <label key={k}>
                      <input
                        type="checkbox"
                        checked={ui.layers.includes(k)}
                        onChange={(e) =>
                          preference({
                            layers: e.target.checked
                              ? ui.layers.concat(k)
                              : ui.layers.filter((v) => v !== k),
                          })
                        }
                      />
                      {k}
                    </label>
                  ))}
                  <p>
                    Compass is heading-up. The ring turns under the bow pointer. The 3D diamond projects
                    the next waypoint into the camera view. Open Chart for its absolute position.
                  </p>
                </>
              )}
              {panel === 'Files' && (
                <>
                  <b>
                    {p.name} / {p.branch}
                  </b>
                  {desk.projectId&&<p>Course project · {desk.projectId.slice(0,8)}</p>}
                  <p>
                    Scheduled ·{' '}
                    {[...activeFiles]
                      .map((k) => (k === 'heading' && c.pilot ? controller : k))
                      .join(' → ') || 'Manual hardware'}
                  </p>
                  <select
                    aria-label="Source file"
                    value={file}
                    onChange={(e) => select(e.target.value)}
                  >
                    {sourceList.map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                  </select>
                  <h3>src /</h3>
                  {sourceList.map((k) => (
                    <button className={k === file ? 'on' : ''} key={k} onClick={() => select(k)}>
                      {k === 'vehicle.hpp' ? 'include / ' : k === 'training.moos' ? 'missions / ' : ''}
                      {k}
                    </button>
                  ))}
                  <p>{file}</p>
                  <button onClick={() => createFile('New')}>New file</button>
                  <button onClick={() => createFile('Rename')} disabled={!canRename}>
                    Rename
                  </button>
                  <button onClick={() => createFile('Duplicate')}>Duplicate</button>
                  <button onClick={() => download(file, code)}>Download file</button>
                  <button
                    disabled={!tasks.some((x) => fileOf(x.id) === file) && file !== controller}
                    onClick={starterFile}
                  >
                    Starter
                  </button>
                  <p>
                    Include a helper with #include "helper.hpp" in a scheduled source file. The
                    scheduler reserves its filenames. Renaming a helper creates a checkpoint. Update its
                    include statements too.
                  </p>
                  <button onClick={() => open('Vessel')}>config</button>
                  <button
                    onClick={() => {
                      open('')
                      view('Replay')
                    }}
                  >
                    tests / logs
                  </button>
                  <button onClick={() => open('Versions')}>Versions</button>
                  <button onClick={() => open('Versions')}>Export or import project</button>
                </>
              )}
              {panel === 'Inspect' && (
                <>
                  <Inspection
                    ctx={ctx}
                    part={part}
                    setPart={pick}
                    explode={explode}
                    toggle={toggle}
                    isolate={isolate}
                    solo={solo}
                  />
                  <p>
                    Live · {round(f.rpm)} rpm · Rudder {round(f.rudderDeg)}° · Planes{' '}
                    {round(f.planes * 100)}% · Power {round(f.watts)} W · Depth {round(f.z)} m
                  </p>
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
                          manualNow.current = m
                          adjust(m)
                          tank.update({ manual: m })
                        }}
                      />
                    </label>
                  ))}
                  <p>
                    Start manual test disconnects C++ until you rebuild. Positive thrust dives in
                    spatial mode. Reset always returns to launch.
                  </p>
                </>
              )}
              {panel === 'Help' && (
                <>
                  <b>Nautilus field guide</b>
                  <p>
                    Use the top menu to select the exercise. The guide below the view scrolls. Type
                    inside the braces, then Build &amp; Run. Source changes take effect on the next
                    build. Assess runs separate fixed trials. Save a trial with Record before
                    restarting. Use Versions to restore or export.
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
                  <a
                    href="https://github.com/BenHaddley/MASC/blob/main/docs/CPP_RUNTIME.md"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Engineering lab guide ↗
                  </a>
                  <a href="./licenses/MASC-notices.txt" target="_blank" rel="noreferrer">
                    Software credits ↗
                  </a>
                  {c.engineering ? (
                    <p>
                      Engineering advances body motion at 100 Hz with a {c.controlHz} Hz controller.
                      Compare with Python in Run and debug to inspect the error for each physical
                      quantity.
                    </p>
                  ) : (
                    <p>
                      Beginner mode uses Δt = 0.05 s. Surge acceleration = (150 η motor − 24 u |u|) /
                      (1.1 mass). Turn rate approaches 42 × rudder × min(1, u²/1.6) °/s. Net down force
                      = 85 thrust − 9.81 trim − 88 w − 20 w |w|. Energy in Wh adds watts × Δt / 3600.
                      Position integrates ground velocity including current.
                    </p>
                  )}
                </>
              )}
            </div>
          </aside>
        )}
      </div>
      <footer>
        <button
          title="Save project"
          onClick={() => commit()}
          className={saveMsg === 'Saved' ? 'saved' : ''}
        >
          {saveMsg === 'Saved' && <Check />}
          {saveMsg}
        </button>
        {(p.name !== 'MASC-01 Nautilus' || p.branch !== 'main') && (
          <span>
            {p.name} · {p.branch}
          </span>
        )}
        {issue && (
          <button className="bad" onClick={() => open('Diagnostics')}>
            {tank.status === 'Interrupted' ? 'Interrupted' : 'Build or runtime failed'}
          </button>
        )}
        {tank.status === 'Paused' && <span>Paused</span>}
        <VoiceStatus open={() => open('Listen')} />
        {hidden && <button onClick={() => hide(false)}>Show console</button>}
        <div className="dspace" />
        <div className="separator" />
        <button onClick={() => flip('Run')}>C++</button>
        <div className="separator" />
        <span>UTF-8</span>
      </footer>
    </main>
  )
}
