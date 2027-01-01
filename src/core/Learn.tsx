import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ArrowRight, Play, Check as Tick, X, Download, RotateCcw } from 'lucide-react'
import { row, rows, strands } from './catalogue'
import { authored, lesson, original, program, solutions, starters, type CoreLesson, type Files } from './lessons'
import { Introduction, Further } from './Introduction'
import { sentences } from './audio'
import { streak, study } from './study'
import { signal, save as settings, useStudent } from '../store'
import './workspace.css'
const Station = lazy(() => import('../laboratory/Station'))
import { award, decode } from './progress'
import { useCore, usePath } from './shelf'
import { fingerprint, good, type Check, type Report } from './report'
import type { ShellTask } from './shell'
import { dispose, run } from './runner'
import { HeadingPlot, LineChart, RangeChart } from './Plots'
import { LinkLab } from './LinkLab'
import { Parts, Pilot, Rig } from './Hands'
import { Terminal } from './Terminal'
import { Defence } from './Defence'
import { Listen } from './Listen'
import { Explainer } from './Explainer'
import Editor from './Editor'
import { Equation } from '../ui/common'
import { download } from '../store'
import './core.css'
export default function Learn({ id }: { id: string }) {
  const l = lesson(id)
  return l ? <Lesson key={l.id} l={l} /> : <Index />
}
function Index() {
  const { core, save, message } = useCore()
  const { done, before, next } = usePath()
  const [error, fail] = useState('')
  const last = Object.entries(core.passed)
    .filter(([id]) => core.checkpoints[id] && row(id))
    .sort(([, a], [, b]) => b.at.localeCompare(a.at))[0]
  return (
    <div className="sheet core">
      <h1>The Nautilus path</h1>
      <p>
        {strands.length} modules and {rows.length} lessons. Watch a short video or MASC demonstration, make a prediction and try one
        practical task. The <a href="#/">original course</a> is still here too.
      </p>
      {message && (
        <p role="status" className="no">
          {message}
        </p>
      )}
      <p>
        {done.size} of {rows.length} complete{before.size > 0 && `, including ${before.size} from the original course`}. {core.xp}{' '}
        XP.
      </p>
      <progress value={done.size} max={rows.length} aria-label="Lessons complete" />
      <h2>
        {done.size ? 'Next' : 'First'}: {row(next.id)!.title}
      </h2>
      <p>{lesson(next.id)?.will}</p>
      <a className="button primary" href={'#/learn/' + next.id}>
        {done.size ? 'Continue' : 'Start'} <ArrowRight />
      </a>
      {last && (
        <p>
          Your last working code is from <a href={'#/learn/' + last[0]}>{row(last[0])!.title}</a>,{' '}
          {new Date(last[1].at).toLocaleDateString('en-AU', { day: 'numeric', month: 'long' })}.
        </p>
      )}
      <h2>Modules</h2>
      {strands.map((m) => {
        const list = rows.filter((r) => r.mod === m.i)
        return (
          <details key={m.i} className="strand" open={next.mod === m.i || undefined}>
            <summary>
              <span>{m.title}</span>
              <span className="muted">
                {list.filter((r) => done.has(r.id)).length} of {list.length}
              </span>
            </summary>
            {list.map((r) => (
              <a key={r.id} href={'#/learn/' + r.id} className="lessonLink">
                <span>
                  <strong>{r.title}</strong>
                  {lesson(r.id)?.will}
                </span>
                {done.has(r.id) && (
                  <span className="yes">
                    <Tick size={17} /> {core.passed[r.id] ? 'Passed' : 'Done in the original course'}
                  </span>
                )}
              </a>
            ))}
          </details>
        )
      })}
      <h2>Your work</h2>
      <div className="row">
        <button onClick={() => download('masc-nautilus-path.json', core)}>
          <Download /> Export
        </button>
        <label className="button">
          Import
          <input
            type="file"
            accept=".json"
            className="sr"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              if (!file) return
              try {
                const value = decode(await file.text())
                save(() => value)
                fail('Imported.')
              } catch {
                fail('That file is not a Nautilus path export. Nothing was changed.')
              }
            }}
          />
        </label>
      </div>
      {error && <p role="status">{error}</p>}
    </div>
  )
}
function Lesson({ l }: { l: CoreLesson }) {
  const { core, save, message } = useCore()
  const r = row(l.id)!
  const student = useStudent()
  const t = l.task
  const first: Files = t.kind === 'code' ? starters(t) : {}
  const files: Files = { ...first, ...core.drafts[l.id] }
  // Code from earlier lessons. The last version that passed is used, never a draft.
  const kept = Object.fromEntries((t.kind === 'code' ? (t.uses ?? []) : []).map((id) => [id, core.checkpoints[id]?.files]))
  const [file, pickFile] = useState(t.kind === 'code' ? t.file : '')
  const [tab, view] = useState<'read' | 'work'>('read')
  const [stage, say] = useState('')
  const [log, tell] = useState('')
  const [report, show] = useState<Report>()
  const [checks, grade] = useState<Check[]>()
  const [tried, attempt] = useState(0)
  const [hint, reveal] = useState(0)
  const [pick, choose] = useState<number>()
  const [mode, changeMode] = useState<'Guided' | 'Video' | 'Focus' | 'Laboratory'>('Guided')
  const [loaded, mount] = useState(false)
  const [width, resize] = useState(38)
  const [project, status] = useState('')
  const [savedXP, celebrate] = useState(0)
  const [turn, reset] = useState(0)
  const [ready, setReady] = useState(false)
  const assignment = useRef<HTMLHeadingElement>(null)
  const reading = useRef<HTMLHeadingElement>(null)
  const controls = useRef<HTMLDivElement>(null)
  const { done: complete } = usePath()
  const marks = core.scores?.[l.id]
  const module = strands[r.mod]
  const version = core.checkpoints.f4
  const pilot = version?.files['steer.cpp']
  const courseController = pilot?.includes('void update') ? { source: pilot, revision: version.revision } : undefined
  const previous = authored[authored.indexOf(l) - 1]
  function move(next: typeof mode) {
    signal('unload-video')
    signal('pause')
    if (next === 'Laboratory') mount(true)
    view(next === 'Focus' ? 'work' : 'read')
    signal('chart-active', next === 'Guided' || next === 'Focus')
    changeMode(next)
  }
  function reach(el: HTMLElement | null) {
    if (mode === 'Video' || mode === 'Focus') changeMode('Guided')
    view('read')
    requestAnimationFrame(() => {
      el?.focus({ preventScroll: true })
      el?.scrollIntoView({ block: 'start' })
    })
  }
  const text = useRef<HTMLElement>(null)
  const out = useRef<HTMLDivElement>(null)
  const pass = core.passed[l.id]
  const position = authored.indexOf(l)
  const after = authored[position + 1]
  useEffect(() => {
    document.title = r.title + ' · Nautilus · MASC'
    save((s) => ({ ...s, current: l.id }))
    return dispose
  }, [])
  const edit = (v: string) => {
    if (v !== files[file]) put({ ...files, [file]: v })
  }
  const put = (next: Files) => save((s) => ({ ...s, drafts: { ...s.drafts, [l.id]: next } }))
  const same = (a: Files | undefined) => !!a && Object.keys(first).every((k) => a[k] === files[k])
  function settle(list: Check[], revision: string, source: Record<string, string>) {
    const passed = good({ checks: list, series: [], values: {}, text: '' })
    save((s) => study(s, l.id, list.filter((c) => c.ok).length, list.length))
    celebrate(passed && !core.passed[l.id] ? 10 : 0)
    if (passed && l.id === 'f4' && source['steer.cpp']?.includes('void update')) {
      if (loaded) status('Controller added to lab versions. Open a copy to test it in 3D.')
      else
        import('../laboratory/course')
          .then((m) => m.keepController({ source: source['steer.cpp'], revision }))
          .then(() => status('Saved to Nautilus lab versions. Open a copy to test it in 3D.'))
          .catch(() => status('Course checkpoint saved. Lab storage unavailable.'))
    }
    grade(list)
    attempt((n) => n + 1)
    if (good({ checks: list, series: [], values: {}, text: '' }))
      save((s) =>
        award(s, l.id, { at: new Date().toISOString(), revision, evidence: list.map((x) => x.name + ': ' + x.detail) }, source),
      )
  }
  async function go(mode: 'run' | 'submit') {
    if (t.kind !== 'code' || stage) return
    const source = { ...files }
    grade(undefined)
    tell('')
    view('work')
    const result = await run(program(t, source, kept), mode + '\n', say, t.link)
    say('')
    if (result.kind !== 'ran') {
      // A failed build leaves the last checkpoint alone and never scores an older program.
      show(undefined)
      tell(result.log)
    } else {
      show(result.report)
      tell(result.log)
      if (mode === 'submit') settle(result.report.checks, await fingerprint(source), { ...source, ...result.report.files })
    }
    requestAnimationFrame(() => {
      out.current?.focus()
      out.current?.scrollIntoView({ block: 'nearest' })
    })
  }
  function kit() {
    if (t.kind !== 'code') return
    Object.entries(program(t, files, kept)).forEach(([name, text], i) => setTimeout(() => download(name, text), 300 * i))
  }
  const failed = checks?.find((x) => !x.ok)
  return (
    <>
      <div hidden={mode === 'Laboratory'} className={'studyRoom ' + mode}>
        <header className="studyTop">
          <a className="wordmark" href="#/" aria-label="MASC dashboard">
            <img alt="" src="./wave.svg" /> MASC
          </a>
          <a href="#/learn" className="pathName">
            Nautilus · {module.title}
          </a>
          <span>
            Module {String(module.i).padStart(2, '0')} · {r.n - module.first + 1}/{module.count}
          </span>
          <progress aria-label="Course completion" max={rows.length} value={complete.size} />
          <span>
            {Math.round((complete.size * 100) / rows.length)}% · {core.xp} XP · {streak(core)}d streak
          </span>
          <button onClick={() => settings({ dark: !student.dark })} title="Settings · toggle theme">
            {student.dark ? 'Light' : 'Dark'}
          </button>
        </header>
        <div className="modeBar">
          {(['Guided', 'Video', 'Focus', 'Laboratory'] as const).map((v) => (
            <button key={v} aria-pressed={mode === v} onClick={() => move(v)}>
              {v}
            </button>
          ))}
          <span>
            {ready || pass ? 'Assignment' : 'Watch · Understand · Predict'} / {r.n} of {rows.length}
          </span>
        </div>
        <div className={'core split show-' + tab} style={{ '--split': width + '%' } as React.CSSProperties}>
          <div className="tabs2" role="group" aria-label="View">
            <button aria-pressed={tab === 'read'} onClick={() => view('read')}>
              Lesson
            </button>
            <button aria-pressed={tab === 'work'} onClick={() => view('work')}>
              Workspace
            </button>
          </div>
          <article ref={text} className="read">
            <div className="crumb">
              <a href="#/learn">Course map</a> / {l.minutes} min
            </div>
            <h1 data-read="title" data-narrate="lesson">
              {r.title}
            </h1>
            <p className="lead" data-read="goal">
              <span data-narrate="lesson">{l.will}</span> <span data-narrate="lesson">{l.matters}</span>
            </p>
            <Introduction l={l} advance={() => reach(reading.current)} />
            <h2 ref={reading} tabIndex={-1} data-read="heading" data-narrate="lesson">
              How it works
            </h2>
            <Listen root={text} l={l} next={after?.id} passed={!!pass} />
            {l.needs.length > 0 && (
              <p className="muted">
                Builds on{' '}
                {l.needs.map((id, i) => (
                  <span key={id}>
                    {i > 0 && (i === l.needs.length - 1 ? ' and ' : ', ')}
                    <Earlier id={id} />
                  </span>
                ))}
                .
              </p>
            )}
            {message && (
              <p role="status" className="no">
                {message}
              </p>
            )}
            {l.explain.map((p) => (
              <p key={p} data-read="prose">
                {sentences(p).map((line, i) => (
                  <span data-narrate="lesson" key={i}>
                    <Prose text={line} />{' '}
                  </span>
                ))}
              </p>
            ))}
            {l.equation && <Equation text={l.equation.join(' | ')} />}
            {!['l1', 'l2', 'objects'].includes(l.id) && <Explainer id={l.id} />}
            <Further l={l} />
            <h2 data-stop="">Predict</h2>
            <p data-narrate="question">
              <Prose text={l.predict.ask} />
            </p>
            <div className="stack">
              {l.predict.choices.map((o, i) => (
                <button
                  key={o.text}
                  data-narrate="question"
                  aria-pressed={pick === i}
                  className={'choice ' + (pick === i ? (o.right ? 'right' : 'wrong') : '')}
                  onClick={() => {
                    choose(i)
                    setReady(!!o.right)
                    save((s) => ({
                      ...s,
                      reviewed: { ...s.reviewed, [l.id]: !!o.right },
                      guesses: s.guesses[l.id] ? s.guesses : { ...s.guesses, [l.id]: { first: i, right: !!o.right } },
                    }))
                  }}
                >
                  <Prose text={o.text} />
                </button>
              ))}
            </div>
            {pick !== undefined && (
              <p role="status" className={l.predict.choices[pick].right ? 'yes' : 'no'}>
                <Prose text={l.predict.choices[pick].why} />
              </p>
            )}
            {pick !== undefined && (
              <button
                onClick={() => {
                  if (mode === 'Video') changeMode('Guided')
                  view('work')
                  requestAnimationFrame(() => controls.current?.scrollIntoView({ block: 'start' }))
                }}
              >
                Open assignment →
              </button>
            )}
            <h2 ref={assignment} tabIndex={-1} data-stop="">
              {t.kind === 'code' ? 'Build it' : 'Try it'}
            </h2>
            <p data-narrate="assignment">{l.success}</p>
            <ol className="steps">
              {l.steps.map((s) => (
                <li key={s} data-narrate="assignment">
                  <Prose text={s} />
                </li>
              ))}
            </ol>
            {l.hints.slice(0, hint).map((h, i) => (
              <p key={h} className="hint">
                <strong>Hint {i + 1}.</strong> <Prose text={h} />
              </p>
            ))}
            {hint < l.hints.length ? (
              <button onClick={() => reveal(hint + 1)}>{hint ? 'Next hint' : 'Show a hint'}</button>
            ) : t.kind === 'code' ? (
              Object.entries(solutions(t)).map(([name, text]) => <Diff key={name} name={name} from={files[name]} to={text} />)
            ) : (
              t.kind === 'shell' && <Worked t={t} />
            )}
            <details>
              <summary>Optional challenge</summary>
              <p>
                {l.cause.text} {l.cause.lesson && <Earlier id={l.cause.lesson} />}
              </p>
              <p>Reproduce the failure, record a prediction and show which result changes after the repair.</p>
            </details>
            <details>
              <summary>Engineering notebook</summary>
              <textarea
                rows={5}
                aria-label="Lesson notes"
                placeholder="Prediction, evidence, next trial…"
                value={core.notes?.[l.id] || ''}
                onChange={(e) => save((s) => ({ ...s, notes: { ...s.notes, [l.id]: e.target.value } }))}
              />
            </details>
            <p>
              <a href="#/resources">Reference library</a>
            </p>
            {original(l.id) && (
              <p className="muted">
                <a href={'#/lesson/' + l.id}>Open the original lesson</a> for its exercises, references and notes.
              </p>
            )}
            <nav className="row">
              {previous && <a href={'#/learn/' + previous.id}>← Previous lesson</a>}
              {after && <a href={'#/learn/' + after.id}>Next lesson →</a>}
            </nav>
          </article>
          <div
            className="divider"
            role="separator"
            aria-label="Resize lesson"
            aria-orientation="vertical"
            tabIndex={0}
            aria-valuemin={30}
            aria-valuemax={60}
            aria-valuenow={width}
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
                resize(Math.max(30, Math.min(60, width + (e.key === 'ArrowLeft' ? -2 : 2))))
            }}
            onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId))
                resize(Math.max(30, Math.min(60, Math.round((e.clientX * 100) / innerWidth))))
            }}
          />
          <section className="work" ref={controls} aria-label="Workspace">
            <div className="missionBrief">
              <strong>{r.title}</strong> · {l.success}
            </div>
            {mode === 'Focus' && (
              <ol>
                {l.steps.map((x) => (
                  <li key={x}>
                    <Prose text={x} />
                  </li>
                ))}
              </ol>
            )}
            {t.kind === 'code' ? (
              <>
                <div className="row bar2">
                  {t.others ? (
                    Object.keys(first).map((name) => (
                      <button key={name} aria-pressed={name === file} onClick={() => pickFile(name)}>
                        {name}
                      </button>
                    ))
                  ) : (
                    <strong>{t.file}</strong>
                  )}
                  <span className="grow" />
                  <button onClick={() => put(first)} disabled={!!stage || same(first)}>
                    <RotateCcw /> Reset to starter
                  </button>
                  {core.checkpoints[l.id] && !same(core.checkpoints[l.id].files) && (
                    <button
                      onClick={() => put(Object.fromEntries(Object.keys(first).map((k) => [k, core.checkpoints[l.id].files[k]])))}
                    >
                      Last passing version
                    </button>
                  )}
                  <button
                    onClick={() => {
                      reveal(Math.min(l.hints.length, hint + 1))
                      reach(assignment.current)
                    }}
                  >
                    Hint
                  </button>
                  <button onClick={() => go('run')} disabled={!!stage}>
                    <Play /> Run
                  </button>
                  <button className="primary" onClick={() => go('submit')} disabled={!!stage}>
                    Submit
                  </button>
                </div>
                {t.uses?.map((id) => (
                  <p key={id} className="muted">
                    {kept[id]
                      ? 'This runs your own code from'
                      : 'You have not passed an earlier lesson yet, so this runs the worked solution from'}{' '}
                    <Earlier id={id} />.
                  </p>
                ))}
                <Editor file={file} value={files[file]} change={edit} run={() => go('run')} log={log} />
                {t.plot === 'chart' ? (
                  <RangeChart report={report} />
                ) : t.plot === 'heading' ? (
                  <HeadingPlot report={report} />
                ) : (
                  t.plot && <LineChart graph={t.plot} report={report} />
                )}
              </>
            ) : (
              <Hands
                key={turn}
                t={t}
                tried={tried}
                kept={Object.fromEntries(Object.entries(core.checkpoints).map(([id, c]) => [id, c.files]))}
                draft={core.drafts[l.id]}
                keep={put}
                settle={(list, source = {}) => (
                  settle(list, 'answers-' + (tried + 1), source),
                  setTimeout(() => out.current?.scrollIntoView({ block: 'nearest' }))
                )}
              />
            )}
            <div className="results" ref={out} tabIndex={-1} role="status" aria-label="Results">
              {stage && (
                <p>
                  {stage}… {stage === 'Compiling' && 'The first time downloads the compiler, about 27 MB.'}
                  {stage === 'Starting Python' && 'The first time downloads Python, about 7 MB.'}
                </p>
              )}
              {log && report && <p>The compiler built this with a warning. It is often worth fixing.</p>}
              {log && <pre className={report ? '' : 'no'}>{log}</pre>}
              {report?.text && <pre>{report.text}</pre>}
              {report?.files && (
                <p className="row">
                  {Object.entries(report.files).map(([name, text]) => (
                    <button key={name} onClick={() => download(name, text)}>
                      <Download size={16} /> {name}
                    </button>
                  ))}
                </p>
              )}
              {checks && (
                <strong>
                  {checks.filter((x) => x.ok).length} passed · {checks.filter((x) => !x.ok).length} failed
                </strong>
              )}
              {checks?.map((x) => (
                <p key={x.name} className={x.ok ? 'yes' : 'no'}>
                  {x.ok ? <Tick size={16} /> : <X size={16} />} <strong>{x.name}.</strong> {x.detail}. {!x.ok && x.advice}
                </p>
              ))}
              {failed && (
                <p>
                  <Prose text={l.cause.text} />{' '}
                  {l.cause.lesson && (
                    <>
                      <Earlier id={l.cause.lesson} />.
                    </>
                  )}
                </p>
              )}
              {checks && !failed && (
                <div className="won">
                  <p>
                    <strong>Passed.</strong> Lesson complete {savedXP > 0 && ' · +10 XP'}
                    <br />
                    {l.gained} {project}
                  </p>
                  <a className="button primary" href={after ? '#/learn/' + after.id : '#/learn'}>
                    {after ? 'Next: ' + row(after.id)!.title : 'Back to the path'} <ArrowRight />
                  </a>
                </div>
              )}
              {marks && (
                <small>
                  Best {marks.best}/{marks.total} · {marks.attempts} submissions
                </small>
              )}
              {!checks && pass && !stage && (
                <p className="yes">
                  You passed this on {new Date(pass.at).toLocaleDateString('en-AU')}. Anything you change here keeps that version
                  safe.
                </p>
              )}
            </div>
            {t.kind === 'code' && (
              <button className="link" onClick={kit}>
                <Download size={16} /> Download {Object.keys(program(t, files, kept)).join(', ')} to run on your computer
              </button>
            )}
            <div className="lessonFooter row">
              <button onClick={() => reach(assignment.current)}>Instructions</button>
              {t.kind !== 'code' && (
                <>
                  <button
                    onClick={() => {
                      reveal(Math.min(l.hints.length, hint + 1))
                      reach(assignment.current)
                    }}
                  >
                    Hint
                  </button>
                  {t.kind !== 'shell' && (
                    <button
                      onClick={() => {
                        put({})
                        reset(turn + 1)
                        grade(undefined)
                      }}
                    >
                      Reset trial
                    </button>
                  )}
                </>
              )}
              {pass && after && (
                <a href={'#/learn/' + after.id} className="primary button">
                  Continue <ArrowRight />
                </a>
              )}
            </div>
          </section>
        </div>
      </div>
      {loaded && (
        <div className="learningLab" hidden={mode !== 'Laboratory'}>
          <Suspense fallback={<div className="sheet">Launching the lab…</div>}>
            <Station id="" course={{ active: mode === 'Laboratory', leave: () => move('Guided'), controller: courseController }} />
          </Suspense>
        </div>
      )}
    </>
  )
}
type HandsProps = {
  t: Exclude<CoreLesson['task'], { kind: 'code' }>
  tried: number
  kept: Record<string, Files>
  draft?: Files
  keep: (f: Files) => void
  settle: (c: Check[], f?: Files) => void
}
function Hands({ t, tried, kept, draft, keep, settle }: HandsProps) {
  switch (t.kind) {
    case 'link':
      return <LinkLab attempt={tried} onResult={settle} />
    case 'rig':
      return <Rig t={t} attempt={tried} onResult={settle} />
    case 'parts':
      return <Parts attempt={tried} onResult={settle} />
    case 'pilot':
      return <Pilot draft={draft} keep={keep} onResult={settle} />
    case 'defence':
      return <Defence attempt={tried} kept={kept} draft={draft} keep={keep} onResult={settle} />
    case 'shell':
      return <Terminal t={t} draft={draft} keep={keep} onResult={settle} />
  }
}
function Worked({ t }: { t: ShellTask }) {
  const [open, set] = useState(false)
  return (
    <div>
      <button aria-expanded={open} onClick={() => set(!open)}>
        {open ? 'Hide the worked solution' : 'Show a worked solution'}
      </button>
      {open && (
        <pre className="diff">
          {t.worked.map((x) => (typeof x === 'string' ? x : `\n${x.file.split('/').at(-1)} now reads:\n${x.text}`)).join('\n')}
        </pre>
      )}
    </div>
  )
}
/** Text with code between backticks. */
const Prose = ({ text }: { text: string }) => <>{text.split('`').map((t, i) => (i % 2 ? <code key={i}>{t}</code> : t))}</>
/** An earlier lesson, as a link once it is written. */
function Earlier({ id }: { id: string }) {
  const title = row(id)!.title
  return lesson(id) ? <a href={'#/learn/' + id}>{title}</a> : original(id) ? <a href={'#/lesson/' + id}>{title}</a> : <>{title}</>
}
function Diff({ name, from, to }: { name: string; from: string; to: string }) {
  const [open, set] = useState(false)
  const a = from.split('\n')
  const b = to.split('\n')
  return (
    <div>
      <button aria-expanded={open} onClick={() => set(!open)}>
        {open ? 'Hide the worked solution' : 'Compare with a worked solution'} <span className="muted">{name}</span>
      </button>
      {open && (
        <pre className="diff">
          {a
            .filter((x) => x.trim() && !b.includes(x))
            .map((x, i) => (
              <del key={'a' + i}>
                - {x}
                {'\n'}
              </del>
            ))}
          {b
            .filter((x) => x.trim() && !a.includes(x))
            .map((x, i) => (
              <ins key={'b' + i}>
                + {x}
                {'\n'}
              </ins>
            ))}
          {from.trim() === to.trim() && 'Your code already matches.'}
        </pre>
      )}
    </div>
  )
}
