import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { BookOpen, X, Headphones, Download } from 'lucide-react'
import { download, signal } from '../store'
import { narrate } from './audio'
import { row } from './rows'
import { useCore } from './shelf'
import { studies, forLesson, supplements, type StudyId } from './fieldStudies'
import {
  defaults,
  fields,
  validSettings,
  experiment,
  loopReady,
  notebookFile,
  replayNotebook,
  type Settings,
  type Plot,
} from './studyModels'
import './investigate.css'

const palette = ['#54e4d2', '#ffcc4a', '#c5abff', '#fb9388', '#ffffff']
const compact = (n: number) => String(Number(n.toPrecision(3)))
function Chart({ plot, prior }: { plot: Plot; prior?: number }) {
  const points = plot.traces.flatMap((t) => t.xy)
  const xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1])
  const l = Math.min(...xs),
    r = Math.max(...xs),
    b = Math.min(...ys),
    t = Math.max(...ys)
  const x = (n: number) => (l === r ? 255 : 58 + (406 * (n - l)) / (r - l))
  const y = (n: number) => (t === b ? 108 : 182 - (142 * (n - b)) / (t - b))
  const summary = plot.traces
    .map((s) => s.name + ' from ' + compact(s.xy[0][1]) + ' to ' + compact(s.xy[s.xy.length - 1][1]))
    .join('. ')
  return (
    <figure className="studyPlot">
      <svg viewBox="0 0 492 232" role="img" aria-label={plot.y + ' by ' + plot.x + '. ' + summary}>
        <text x="12" y="20">
          {plot.y}
        </text>
        {prior !== undefined && (
          <g>
            <defs>
              <clipPath id="bloom-area">
                <rect x="58" y="40" width="406" height="142" />
              </clipPath>
            </defs>
            <g clipPath="url(#bloom-area)">
              {Array.from({ length: (r - l + 1) * 5 }, (_, i) => {
                const a = l + Math.floor(i / 5),
                  c = i % 5
                return (
                  <rect
                    key={i}
                    x={x(a - 0.5)}
                    y={y(c + 0.5)}
                    width={x(1) - x(0)}
                    height={y(0) - y(1)}
                    fill="#bb88ff"
                    fillOpacity={0.7 * Math.exp(-((a - prior) ** 2 + (c - 4) ** 2) / 4)}
                  />
                )
              })}
            </g>
          </g>
        )}
        {(b === t ? [0] : [0, 1, 2, 3, 4]).map((i) => {
          const a = b + ((t - b) * i) / 4
          return (
            <g key={i}>
              <path d={'M58 ' + y(a) + 'H464'} stroke="#365370" />
              <text x="50" y={y(a) + 4} textAnchor="end">
                {compact(a)}
              </text>
            </g>
          )
        })}
        {(l === r ? [0] : [0, 1, 2, 3, 4]).map((i) => {
          const a = l + ((r - l) * i) / 4
          return (
            <g key={i}>
              <path d={'M' + x(a) + ' 40V182'} stroke="#365370" />
              <text x={x(a)} y="199" textAnchor="middle">
                {compact(a)}
              </text>
            </g>
          )
        })}
        {plot.traces.map((s, i) => (
          <g key={i} stroke={palette[i]}>
            {!s.dots && (
              <polyline
                fill="none"
                strokeWidth="2.6"
                strokeLinejoin="round"
                strokeDasharray={['', '7 4', '3 4', '9 2 2 2', ''][i]}
                points={s.xy.map(([a, c]) => x(a) + ',' + y(c)).join(' ')}
              />
            )}
            {(s.dots || s.xy.length < 20) &&
              s.xy.map(([a, c], j) => (
                <circle
                  key={j}
                  cx={x(a)}
                  cy={y(c)}
                  r={s.dots ? 5 : 2.5}
                  fill={s.dots ? '#0d243a' : palette[i]}
                  strokeWidth={2}
                >
                  <title>{s.name + ' · ' + compact(a) + ', ' + compact(c)}</title>
                </circle>
              ))}
          </g>
        ))}
        <text x="261" y="222" textAnchor="middle">
          {plot.x}
        </text>
      </svg>
      <figcaption>
        {plot.traces.map((s, i) => (
          <span key={i} style={{ color: palette[i] }}>
            {['━', '┄', '⋯', '╌', '◆'][i]} {s.name}
          </span>
        ))}
        {prior !== undefined && <span>Violet shading shows the initial map</span>}
      </figcaption>
      <details>
        <summary>Read values</summary>
        <div className="studyReadings">
          {plot.traces.map((s, i) => (
            <table key={i}>
              <caption>{s.name}</caption>
              <thead>
                <tr>
                  <th>{plot.x}</th>
                  <th>{plot.y}</th>
                </tr>
              </thead>
              <tbody>
                {s.xy.map(([a, c], j) => (
                  <tr key={j}>
                    <td>{compact(a)}</td>
                    <td>{compact(c)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
        </div>
      </details>
    </figure>
  )
}

function LinkDiagram({ v }: { v: Settings }) {
  const connected = v.link === 'Connected',
    fresh = v.nav === 'Fresh'
  return (
    <figure className="studyPlot">
      <svg
        viewBox="0 0 450 175"
        role="img"
        aria-label={
          'Shore link ' + v.link + '. On board, ' + v.nav + ' navigation leads the helm to ' + (fresh ? 'survey' : 'hold')
        }
      >
        <rect x="130" y="8" width="315" height="159" rx="14" fill="#193850" stroke="#489ab2" />
        <text x="150" y="33">
          ON BOARD NAUTILUS
        </text>
        <text x="8" y="67">
          Shore
        </text>
        <text x="8" y="88">
          supervisor
        </text>
        <path
          d="M87 75H159"
          stroke={connected ? palette[0] : palette[3]}
          strokeDasharray={connected ? '' : '4 4'}
          strokeWidth="3"
        />
        <text x="81" y="59">
          {connected ? 'Radio' : 'Lost ×'}
        </text>
        <text x="167" y="79">
          {connected ? 'New' : 'Saved'} route
        </text>
        <text x="148" y="137">
          {v.nav} navigation
        </text>
        <path d="M253 74 L305 94 M270 132 L305 107" fill="none" stroke={fresh ? palette[0] : palette[1]} strokeWidth="2" />
        <rect x="305" y="69" width="125" height="62" rx="7" fill="#10283f" stroke={fresh ? palette[0] : palette[1]} />
        <text x="367" y="94" textAnchor="middle">
          Local helm
        </text>
        <text x="367" y="115" textAnchor="middle">
          {fresh ? 'Survey' : 'Request hold'}
        </text>
      </svg>
    </figure>
  )
}
function Activity({ id, lesson, close }: { id: StudyId; lesson: string; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const inputs = useRef<HTMLDivElement>(null)
  const readings = useRef<HTMLDivElement>(null)
  function jump(to: HTMLDivElement | null) {
    const panel = dialog.current
    if (!panel || !to) return
    to.focus({ preventScroll: true })
    const header = panel.querySelector('header')!
    panel.scrollTop += to.getBoundingClientRect().top - header.getBoundingClientRect().bottom - 12
  }
  const { core, save } = useCore()
  const record = core.studies?.[id]
  const [values, change] = useState<Settings>(() =>
    record && validSettings(id, record.settings) ? record.settings : defaults(id),
  )
  const [pick, answer] = useState('')
  const [raw, rebuild] = useState<number[][]>()
  const [blank, clear] = useState(false)
  const [status, notify] = useState('')
  const [speaking, setSpeaking] = useState(false)
  const stop = useRef<(() => void) | undefined>(undefined)
  const paper = studies[id],
    extra = supplements[id]
  const result = experiment(id, values, raw)
  const lock = id === 'loop' && !loopReady(values)
  const parts = ['Why this matters. ' + paper.why, paper.tryIt, result.formula, result.title, ...result.log, paper.limit]
  const options = result.alternatives.slice()
  options.splice((id.length + result.title.length) % (options.length + 1), 0, result.answer)
  function quiet() {
    stop.current?.()
    stop.current = undefined
    setSpeaking(false)
  }
  function toggle() {
    if (speaking) return quiet()
    setSpeaking(true)
    stop.current = narrate(parts.join(' '), quiet, () => {
      setSpeaking(false)
      notify('Device speech is unavailable. The full text is on this page.')
    })
  }
  useEffect(() => {
    signal('pause')
    signal('unload-video')
    const el = dialog.current!
    el.showModal()
    return () => {
      stop.current?.()
      el.close()
    }
  }, [])
  function edit(v: Settings) {
    quiet()
    change(v)
    answer('')
    notify('')
    clear(false)
    rebuild(undefined)
  }
  function recordRun() {
    const previous = record && { ...record, previous: undefined }
    save((s) => ({
      ...s,
      studies: {
        ...s.studies,
        [id]: { at: new Date().toISOString(), lesson, settings: values, result: result.title, log: result.log, previous },
      },
    }))
    notify('Trial recorded in your project. Your latest two records are kept for comparison.')
  }
  const preflight = id === 'trim'
  return (
    <dialog className="studyWindow" ref={dialog} aria-labelledby="investigation-title" onCancel={close}>
      <header>
        <div>
          <span>FIELD NOTE · OPTIONAL</span>
          <h2 id="investigation-title">{paper.title}</h2>
        </div>
        <button onClick={close} aria-label="Close investigation">
          <X size={19} />
        </button>
      </header>
      <section className="studyGrid">
        <div>
          <span className="studyKicker">{paper.kind}</span>
          <h3>Why this matters</h3>
          <p>{paper.why}</p>
          <p className="studyTask">{paper.tryIt}</p>
          <div className="studyInputs" ref={inputs} tabIndex={-1} role="group" aria-label="Trial settings">
            {fields[id].map((f) => (
              <label key={f.key}>
                {f.label}
                {f.range ? (
                  <>
                    <output>{values[f.key]}</output>
                    <input
                      aria-label={f.label}
                      type="range"
                      disabled={f.key === 'gain' && lock}
                      min={f.range[0]}
                      max={f.range[1]}
                      step={f.range[2]}
                      value={values[f.key]}
                      onChange={(e) => edit({ ...values, [f.key]: e.target.value })}
                    />
                  </>
                ) : f.options ? (
                  <select
                    aria-label={f.label}
                    value={values[f.key]}
                    onChange={(e) => edit({ ...values, [f.key]: e.target.value })}
                  >
                    {f.options.map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                ) : (
                  <textarea
                    value={values[f.key]}
                    maxLength={2400}
                    rows={5}
                    spellCheck={false}
                    onChange={(e) => edit({ ...values, [f.key]: e.target.value })}
                  />
                )}
              </label>
            ))}
          </div>
          <button className="studyJump" onClick={() => jump(readings.current)}>
            {blank ? 'Rebuild run' : result.title} · See results ↓
          </button>
          {lock && (
            <p role="status">
              Match the target to the command, the compass to the measurement and the current to the disturbance to unlock
              gain.
            </p>
          )}
          <div className="row">
            <button onClick={() => edit(defaults(id))}>Reset trial</button>
            <button onClick={toggle} disabled={blank}>
              <Headphones size={16} />
              {speaking ? 'Stop reading' : 'Read study aloud'}
            </button>
          </div>
          <h3>Read the source</h3>
          <p>
            {paper.author}
            <br />
            <a href={paper.url} target="_blank" rel="noopener">
              {paper.section} ↗
            </a>
          </p>
          {extra && (
            <p>
              <a href={extra[1]} target="_blank" rel="noopener">
                {extra[0]} ↗
              </a>
            </p>
          )}
          <p className="studyLimit">
            <strong>Model limits. </strong>
            {paper.limit}
          </p>
        </div>
        <div className="studyOutput" ref={readings} tabIndex={-1} role="group" aria-label="Trial results">
          <button className="studyJump" onClick={() => jump(inputs.current)}>
            ↑ Change settings
          </button>
          {id === 'notebook' && (
            <div className="studyInputs">
              <div className="row">
                <button onClick={() => download('nautilus-comparison.json', notebookFile(values))} disabled={blank}>
                  Export raw run
                </button>
                <button
                  onClick={() => {
                    edit(defaults(id))
                    clear(true)
                  }}
                >
                  Clear working memory
                </button>
              </div>
              <label>
                Rebuild from exported JSON
                <input
                  type="file"
                  accept="application/json,.json"
                  onChange={async (e) => {
                    const file = e.target.files?.[0]
                    e.target.value = ''
                    if (!file) return
                    try {
                      if (file.size > 64000) throw Error()
                      const text = await file.text(),
                        v = replayNotebook(text)
                      edit(v)
                      rebuild(JSON.parse(text).rows)
                      notify('Reproduced all eight observations from the recorded seed. Plot rebuilt from the imported rows.')
                    } catch {
                      notify('Cannot reproduce this run. Check the seed, version, bias, column names and recorded rows.')
                    }
                  }}
                />
              </label>
            </div>
          )}
          {blank ? (
            <p>Working memory cleared. Reload the exported run, or change a control to calculate fresh data.</p>
          ) : (
            <>
              <span className="studyKicker">MASC · simulated measurements</span>
              <h3 aria-live="polite" className="trialResult">
                {result.title}
              </h3>
              {id === 'nested' && <LinkDiagram v={values} />}
              {id === 'rays' && (
                <figure className="studyPlot">
                  <svg
                    viewBox="0 0 490 150"
                    role="img"
                    aria-label="Direct sound and a second path reflected from the sea surface"
                  >
                    <text x="12" y="17">
                      Sea surface
                    </text>
                    <path d="M12 26H478" stroke="#80bbe8" strokeWidth="3" />
                    <path d={'M35 ' + (26 + Number(values.depth)) + 'H455'} stroke={palette[0]} strokeWidth="2.5" />
                    <path
                      d={'M35 ' + (26 + Number(values.depth)) + 'L245 26L455 ' + (26 + Number(values.depth))}
                      stroke={palette[1]}
                      strokeWidth="2.5"
                      strokeDasharray="8 4"
                      fill="none"
                    />
                    <text x="12" y="145">
                      Source
                    </text>
                    <text x="478" y="145" textAnchor="end">
                      Receiver
                    </text>
                  </svg>
                  <figcaption>
                    <span style={{ color: palette[0] }}>Direct · 500 m</span>
                    <span style={{ color: palette[1] }}>Surface reflection</span>
                  </figcaption>
                </figure>
              )}
              {result.plots.map((plot, i) => (
                <Chart plot={plot} key={i} prior={id === 'bloom' ? 7 - Number(values.age) : undefined} />
              ))}
              <ol className="studyEvents">
                {result.log.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ol>
              <p>{result.formula}</p>
              <fieldset>
                <legend>{result.prompt}</legend>
                {options.map((option) => (
                  <button key={option} aria-pressed={pick === option} disabled={lock} onClick={() => answer(option)}>
                    {option}
                  </button>
                ))}
                {pick && (
                  <p role="status" className="diagnosis">
                    <strong>{pick === result.answer ? 'Correct. ' : 'Try again. '}</strong>
                    {result.reason}
                  </p>
                )}
              </fieldset>
              <div className="row">
                <button className="primary" disabled={lock} onClick={recordRun}>
                  {preflight ? 'Record preflight' : 'Record trial'}
                </button>
                <button
                  onClick={() =>
                    download('nautilus-' + id + '.json', {
                      lesson,
                      id,
                      project: core.project?.id,
                      settings: values,
                      source: paper.url,
                      section: paper.section,
                      trial: result,
                    })
                  }
                >
                  <Download size={16} />
                  Export evidence
                </button>
              </div>
            </>
          )}
          {status && <p role="status">{status}</p>}
          {[record, record?.previous].map(
            (r, i) =>
              r &&
              validSettings(id, r.settings) && (
                <details key={i}>
                  <summary>
                    {i ? 'Previous' : 'Latest'} · {r.result}
                  </summary>
                  <p>
                    Lesson {row(r.lesson)?.n} · {new Date(r.at).toLocaleString()}
                  </p>
                  <ul>
                    {r.log.map((line, j) => (
                      <li key={j}>{line}</li>
                    ))}
                  </ul>
                  <button onClick={() => edit(r.settings)}>Restore settings</button>
                </details>
              ),
          )}
        </div>
      </section>
    </dialog>
  )
}
export function FieldStudies({ lesson }: { lesson: string }) {
  const [active, open] = useState<StudyId>()
  const opener = useRef<HTMLButtonElement | null>(null)
  const ids = forLesson(lesson)
  if (!ids.length) return null
  return (
    <section className="studyLinks" aria-label="Investigations">
      <div>
        <BookOpen size={17} />
        Investigate further <span>Optional</span>
      </div>
      <p>{row(lesson)?.evidence}</p>
      {ids.map((id) => (
        <button
          key={id}
          aria-haspopup="dialog"
          onClick={(e) => {
            opener.current = e.currentTarget
            open(id)
          }}
        >
          {studies[id].title}
          <span aria-hidden="true">→</span>
        </button>
      ))}
      {active &&
        createPortal(
          <Activity
            key={active}
            id={active}
            lesson={lesson}
            close={() => {
              open(undefined)
              requestAnimationFrame(() => opener.current?.focus())
            }}
          />,
          document.body,
        )}
    </section>
  )
}
