import { useEffect, useRef, useState } from 'react'
import { download, signal } from '../store'
import { narrate } from './audio'
import { useCore } from './shelf'
import { row } from './rows'
import { practiceRunner } from './runner'
import { PracticeCopy } from './PracticeCopy'
import { assess, flightFiles, faultTrace } from './flight'
import { FlightTrace } from './FlightTrace'
import {
  dateNumber,
  offers,
  standard,
  names,
  connection,
  stats,
  plan,
  keyOf,
  validDays,
  type Ticket,
  type Draft,
  type Attempt,
  type Plan,
  type Practice,
} from './calendar'
import { begin, remember, practiceTrial, record, expected, labels, example, change, help } from './teaching'
import './practice.css'

function useBook() {
  const { core, save } = useCore()
  const book = core.practice || {}
  function update(f: (p: Practice) => Practice) {
    save((c) => change(c, f))
  }
  const [ticket, select] = useState<Ticket>()
  function open(t: Ticket, fresh = false) {
    signal('pause')
    update((p) => {
      const old = p.drafts?.[keyOf(t)]
      const next = begin(p, t, fresh)
      if (!fresh || !old || (old.run && !old.copy)) return remember(p, next)
      return remember({ ...p, previous: [...(p.previous || []), old] }, next)
    })
    select(t)
  }
  const draft = ticket && book.drafts?.[keyOf(ticket)]
  const dialog = draft && (
    <TrialPanel key={keyOf(draft) + draft.seed} d={draft} close={() => select(undefined)} open={open} />
  )
  return { book, update, open, dialog }
}
function ReadPrompt({ text }: { text: string }) {
  const [speaking, playing] = useState(false)
  const [quiet, muted] = useState(false)
  const cancel = useRef<() => void>(undefined)
  useEffect(() => () => cancel.current?.(), [text])
  function stop() {
    cancel.current?.()
    playing(false)
  }
  function start() {
    muted(false)
    playing(true)
    cancel.current = narrate(
      text,
      () => playing(false),
      () => muted(true),
    )
  }
  return (
    <>
      <button className="link" onClick={speaking ? stop : start}>
        {speaking ? 'Stop reading' : 'Read aloud'}
      </button>
      {quiet && <small>Device speech unavailable. Follow the text here.</small>}
    </>
  )
}
function Worked({ p }: { p: Plan }) {
  return (
    <>
      <ol className="namedSteps">
        {labels(p).map((label, i) => (
          <li key={i}>
            <b>{label}</b> {example(p).model[i]}
          </li>
        ))}
      </ol>
      <ReadPrompt
        text={labels(p)
          .map((h, i) => h + '. ' + example(p).model[i])
          .join(' ')}
      />
    </>
  )
}
function RunResult({ r }: { r: Attempt }) {
  return (
    <div className="observation">
      <b>
        {r.ok ? 'Matched' : 'Try again'} ·{' '}
        {r.assisted ? 'with help or repeated' : r.self ? 'self-review' : 'independent'}
      </b>
      <p>
        Observed <strong>{r.answer}</strong>. Expected <strong>{r.expected}</strong>.
      </p>
      <p>{r.clue}</p>
      {r.why && <p>Your explanation · {r.why}</p>}
      {r.first?.answer && (
        <p>
          Before help · {r.first.answer} {r.first.why}
        </p>
      )}
      {r.replay && <p>{r.replay}</p>}
    </div>
  )
}
function TrialPanel({ d, close, open }: { d: Draft; close: () => void; open: (t: Ticket, fresh?: boolean) => void }) {
  const { core, save } = useCore()
  const panel = useRef<HTMLDialogElement>(null)
  const feedback = useRef<HTMLDivElement>(null)
  const p = plan(d.id),
    trial = practiceTrial(d, d.seed)
  const result = core.practice?.runs?.find((r) => r.uid === d.run)
  const own = typeof trial.answer === 'string' && !trial.alternative
  const [running, setRunning] = useState('')
  const [replay, report] = useState('')
  const taskNo = d.target && [24, 97].includes(p.number) ? plan(d.target).number : p.number
  const source = !trial.values ? '' : taskNo === 116 ? 'l2' : taskNo === 99 ? 'f4' : ''
  const checkpoint = core.checkpoints[source]
  const later = d.target && core.passed[d.target]
  function edit(fields: Partial<Draft>) {
    const first = d.first ?? (fields.hints || fields.revealed ? { answer: d.answer, why: d.why } : undefined)
    save((c) => change(c, (b) => remember(b, { ...d, first, ...fields })))
  }
  function submit(ok: boolean, clue: string) {
    save((c) => change(c, () => record(c, d, ok, clue, replay || undefined)))
    requestAnimationFrame(() => feedback.current?.scrollIntoView({ block: 'nearest' }))
  }
  useEffect(() => {
    const el = panel.current!
    el.showModal()
    return () => {
      practiceRunner.dispose()
      el.close()
    }
  }, [])
  async function testCopy() {
    if (!checkpoint || running) return
    report('')
    setRunning('Preparing')
    try {
      const out = await practiceRunner.run(flightFiles(taskNo, trial, checkpoint.files), 'run\n', setRunning)
      if (out.kind !== 'ran') {
        report((out.kind === 'compile' ? 'Build error · ' : 'Execution stopped · ') + out.log)
        return
      }
      const values = out.report.series.map((r) => r[0])
      const numbers = values
        .slice(0, 4)
        .map((v) => +v.toFixed(3))
        .join(', ')
      let message = 'Checkpoint ' + checkpoint.revision + ' · '
      if (source === 'l2') {
        message +=
          'original and reflected distances (m) · ' +
          numbers +
          '. ' +
          (values.length === 2 && values.every((v) => Math.abs(v - Number(trial.answer)) < 0.005)
            ? 'Both agree.'
            : 'Check both signs against the direct path.')
      } else {
        message +=
          'rudder (°) for errors +10°, −10°, +20°, +6° · ' +
          numbers +
          '. ' +
          (values[0] > 0 && values[1] < 0 && values[2] > values[3] && values[3] > 0
            ? 'The command reverses across north and shrinks on approach.'
            : 'Check the sign and latest measurement.') +
          ' Your saved gain can differ from this exercise.' +
          (values.length > 4
            ? ' Current trial at ' +
              trial.values![2] +
              '° target, 355° measured · ' +
              values[4].toFixed(3) +
              '° rudder.'
            : '')
      }
      report(message)
      if (d.run)
        save((c) =>
          change(c, (b) => ({ ...b, runs: b.runs?.map((r) => (r.uid === d.run ? { ...r, replay: message } : r)) })),
        )
    } finally {
      setRunning('')
    }
  }
  const choices = [String(trial.answer), trial.alternative!]
  if ((p.number + d.seed + d.stage.length) % 2) choices.reverse()
  const retry = () => {
    report('')
    edit({
      checked: false,
      answer: '',
      run: undefined,
      revealed: false,
      rating: undefined,
      reasoned: undefined,
      hints: 0,
    })
  }
  const repair = d.stage === 'repair'
  const probe = repair ? faultTrace(p.number, d.answer === trial.answer) : undefined
  const reference = own && d.checked && !result
  return (
    <dialog
      className="trialPanel core"
      aria-labelledby="trialTitle"
      ref={panel}
      onCancel={(e) => {
        e.preventDefault()
        if (!running) close()
      }}
    >
      <div className="trialTop">
        <span>Nautilus · {names[d.stage]}</span>
        <button disabled={!!running} onClick={close}>
          Save & close
        </button>
      </div>
      <h2 id="trialTitle">{p.skill}</h2>
      {d.stage === 'mission' && !own && <p>{p.challenge}</p>}
      {d.target && (
        <div className="context">
          <b>Revisit {row(d.target)?.title}</b>
          {later ? (
            <p>
              Saved run {later.revision} · {later.evidence[0]}
            </p>
          ) : (
            <p>Use the earlier observation in this mission.</p>
          )}
          <a href={'#/learn/' + d.target} onClick={close}>
            Open the linked workspace
          </a>
        </div>
      )}
      {d.stage === 'transfer' && !d.target && (
        <p>
          {p.destination
            ? 'Try another sample now. The connection will appear when you reach the later mission.'
            : 'Final replay · test a different failure without changing the expedition.'}
        </p>
      )}
      {repair && <p>Inspect the recorded fault. Explain what changed, then select a correction.</p>}
      {d.stage === 'change' && !d.seed && <p>{p.variant}</p>}
      <div className="sample">
        {trial.query} <ReadPrompt text={trial.query} />
      </div>
      {d.stage === 'mission' && own && (
        <>
          <p>
            Use the workspace to test your idea. Save and close this copy to return to the controls, then record the
            observation here.
          </p>
          {core.practice?.last?.[d.id] && <p>Last run · {core.practice.last[d.id]}</p>}
        </>
      )}
      {d.target && <p>Which observation in the later mission would change if this result were wrong?</p>}
      {!d.checked && (
        <fieldset className="trialEntry" disabled={!!running}>
          {trial.alternative ? (
            <fieldset>
              <legend>{repair ? 'Correction' : 'Decision'}</legend>
              {choices.map((x) => (
                <label key={x}>
                  <input type="radio" name="decision" checked={x === d.answer} onChange={() => edit({ answer: x })} />
                  {x}
                </label>
              ))}
            </fieldset>
          ) : own ? (
            <label>
              {d.stage === 'memory' ? 'Recall before looking' : 'Record your change and the result from the workspace'}
              <textarea rows={3} value={d.answer} onChange={(e) => edit({ answer: e.target.value })} />
            </label>
          ) : (
            <label>
              Result in {trial.unit} · within 0.005
              <input
                type="text"
                autoComplete="off"
                value={d.answer}
                onChange={(e) => edit({ answer: e.target.value })}
              />
            </label>
          )}
          <label>
            {repair ? 'What does the log suggest?' : 'What observation explains your prediction?'}
            <textarea rows={2} value={d.why} onChange={(e) => edit({ why: e.target.value })} />
          </label>
          <div className="row">
            <button
              className="primary"
              disabled={!!running || !d.answer.trim()}
              onClick={() => {
                if (own) {
                  edit({ checked: true })
                  return
                }
                const { ok, clue } = assess(trial, d.answer)
                submit(
                  probe ? probe.after === probe.goal : ok,
                  probe
                    ? 'Before ' +
                        probe.before +
                        ' ' +
                        probe.unit +
                        ' → after ' +
                        probe.after +
                        ' ' +
                        probe.unit +
                        '. Expected ' +
                        probe.goal +
                        ' ' +
                        probe.unit +
                        '. ' +
                        clue
                    : clue,
                )
              }}
            >
              {own ? 'Compare my reasoning' : repair ? (probe ? 'Rerun copy' : 'Check correction') : 'Check result'}
            </button>
            {d.hints < 3 && <button onClick={() => edit({ hints: d.hints + 1 })}>Reveal clue {d.hints + 1}</button>}
            {d.hints === 3 && !d.revealed && <button onClick={() => edit({ revealed: true })}>See solution</button>}
          </div>
          {p.hints.slice(0, d.hints).map((h) => (
            <p className="hint" key={h}>
              {h}
            </p>
          ))}
          {d.revealed && (
            <>
              <Worked p={p} />
              <p>
                Reference · {expected(trial)}. {trial.why}
              </p>
            </>
          )}
        </fieldset>
      )}
      <div ref={feedback} role="status">
        {result && <RunResult r={result} />}
      </div>
      {reference && (
        <>
          <p>Your response · {d.answer}</p>
          <p>Reference · {expected(trial)}</p>
          <p>{trial.why}</p>
        </>
      )}
      {d.checked && (
        <>
          <FlightTrace trial={trial} observed={d.answer} />
          {checkpoint && (
            <>
              <button disabled={!!running} onClick={testCopy}>
                {running || 'Test saved ' + (source === 'l2' ? 'range function' : 'controller')}
              </button>
              <p role="status">{replay && !result?.replay ? replay : ''}</p>
            </>
          )}
          <p>Which observation changed your prediction?</p>
          <label>
            <input type="checkbox" checked={!!d.rating} onChange={(e) => edit({ rating: e.target.checked })} />I cited a
            reading or decision from this run.
          </label>
          <label>
            <input type="checkbox" checked={!!d.reasoned} onChange={(e) => edit({ reasoned: e.target.checked })} />I
            explained the cause and what would change it.
          </label>
          {reference && (
            <div className="row">
              <button disabled={!d.rating || !d.reasoned} onClick={() => submit(true, trial.why)}>
                Matches both
              </button>
              <button onClick={() => submit(false, trial.why)}>Needs another try</button>
            </div>
          )}
          {result && (
            <details>
              <summary>Review the method</summary>
              <Worked p={p} />
            </details>
          )}
          {result && (
            <button disabled={!!running} onClick={retry}>
              Retry this case
            </button>
          )}
        </>
      )}
      {(!!result || d.revealed) && (
        <button disabled={!!running} onClick={() => open({ id: d.id, stage: 'change' }, true)}>
          Fresh conditions
        </button>
      )}
      {d.stage !== 'memory' && <PracticeCopy d={d} edit={edit} busy={running} stage={setRunning} />}
      <p className="muted">
        Training copy · no XP. {repair ? 'Your original files stay unchanged. ' : ''}Prose is yours to assess.
      </p>
    </dialog>
  )
}

export function Mission({ id, challengeOnly = false }: { id: string; challengeOnly?: boolean }) {
  const { core, save } = useCore()
  const { book, open, dialog } = useBook()
  const p = plan(id),
    prior = connection(core, id)
  const [show, toggle] = useState(false)
  const [dismiss, hide] = useState(false)
  const resume = Object.values(book.drafts || {})
    .reverse()
    .find((d) => d.id === id && !d.run)
  if (challengeOnly)
    return (
      <>
        <button onClick={() => open({ id, stage: 'change' }, true)}>Test a new case without hints</button>
        {dialog}
      </>
    )
  const success = book.runs
    ?.slice()
    .reverse()
    .find((r) => r.id === id && r.ok && !r.self && !r.assisted && ['change', 'transfer'].includes(r.stage))
  return (
    <div className="mission">
      <p className="missionGoal">
        <b>On Nautilus</b> · {p.challenge}
      </p>
      <div className="row">
        <button onClick={() => open({ id, stage: 'mission' })}>Mission trial</button>
        <button onClick={() => open({ id, stage: 'change' })}>Try a change</button>
        <button onClick={() => open({ id, stage: 'repair' })}>Inspect a fault</button>
        <button
          aria-expanded={show}
          onClick={() => {
            if (!show) save((c) => help(c, id))
            toggle(!show)
          }}
        >
          {show ? 'Fold example' : 'Show me how'}
        </button>
      </div>
      {show && <Worked p={p} />}
      {success && (
        <details>
          <summary>Independent result · {new Date(success.at).toLocaleDateString()}</summary>
          <p>{success.problem}</p>
          <RunResult r={success} />
        </details>
      )}
      {resume && resume.id === id && !resume.run && (
        <button onClick={() => open(resume)}>Resume {names[resume.stage].toLowerCase()}</button>
      )}
      {prior && (
        <button onClick={() => open({ id: prior.id, stage: 'transfer', target: id })}>
          Connect {plan(prior.id).skill}
        </button>
      )}
      {!dismiss && book.last?.[id] && (
        <details>
          <summary>Return to your last observation</summary>
          <p>{book.last[id]}</p>
          <p>
            {core.passed[id]
              ? 'Working version ' + core.passed[id].revision + ' is safe. Try a changed condition.'
              : p.challenge}
          </p>
          <button onClick={() => hide(true)}>Dismiss</button>
        </details>
      )}
      {dialog}
    </div>
  )
}
export function ReviewDesk() {
  const { core, save } = useCore()
  const { book, update, open, dialog } = useBook()
  const [today, setDay] = useState(dateNumber)
  const [days, setDays] = useState(book.days || standard)
  const [confirmReset, ask] = useState(false)

  const [selected, select] = useState('')
  const active = book.active && book.drafts?.[book.active]
  const list = offers(core, today)
  const s = stats(core)
  useEffect(() => {
    const tick = () => setDay(dateNumber())
    const timer = window.setInterval(tick, 30000)
    window.addEventListener('focus', tick)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', tick)
    }
  }, [])
  useEffect(() => {
    if (list.length && (!book.offers || book.offers.day < today))
      update((p) => ({ ...p, offers: { day: today, list } }))
  }, [today, list.length, book.offers?.day])
  const runs = (book.runs || []).slice().reverse()
  const entry = runs.find((r) => r.uid === selected)
  return (
    <section className="reviewDesk" aria-label="Optional practice">
      <h2>Practice aboard Nautilus</h2>
      {active && !active.run && <button onClick={() => open(active)}>Resume practice · {plan(active.id).skill}</button>}
      {book.hiddenDay !== today && list.length > 0 && (
        <>
          <p>Today’s optional review · continue the course at any time.</p>
          {list.map((t) => (
            <div className="row" key={t.id}>
              <button onClick={() => open(t)}>
                {names[t.stage]} · {plan(t.id).skill}
              </button>
              <button onClick={() => update((p) => ({ ...p, later: { ...p.later, [t.id]: today + 1 } }))}>
                Tomorrow
              </button>
            </div>
          ))}
          <button className="link" onClick={() => update((b) => ({ ...b, hiddenDay: today }))}>
            Dismiss today’s list
          </button>
        </>
      )}
      <details>
        <summary>Review settings and evidence · {s.attempts} attempts</summary>
        <p>
          Optional calendar reminders appear here after you pass a lesson. Missed sessions merge. There is no penalty
          for skipping a review.
        </p>
        <label>
          <input
            type="checkbox"
            checked={!book.disabled}
            onChange={() => update((p) => ({ ...p, disabled: !p.disabled }))}
          />
          Offer reviews on this device
        </label>
        <div className="row">
          {days.map((value, i) => (
            <label key={i}>
              {['Recall', 'Repair', 'Change', 'Transfer'][i]} day
              <input
                type="number"
                min={1}
                max={365}
                value={value || ''}
                onChange={(e) => setDays(days.map((d, j) => (i === j ? +e.target.value : d)))}
              />
            </label>
          ))}
          <label>
            Daily limit
            <select value={book.limit ?? 3} onChange={(e) => update((p) => ({ ...p, limit: +e.target.value }))}>
              {[1, 2, 3].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        </div>
        <button disabled={!validDays(days)} onClick={() => update((p) => ({ ...p, days }))}>
          Save review days
        </button>
        {!validDays(days) && <p>Use four increasing whole days from 1 to 365.</p>}
        <p>
          First independent success on changed conditions · {s.first}/{s.changed} skills. Delayed independent success ·{' '}
          {s.delayed}/{s.seen} reviewed with changed conditions. Assisted or repeated · {s.helped}/{s.attempts} runs. No
          follow-up yet · {s.missing}/{s.passed} passes.
        </p>
        {book.previous?.length ? (
          <details>
            <summary>Earlier drafts before a change</summary>
            {book.previous.map((d, i) => (
              <div key={i}>
                <strong>{plan(d.id).skill}</strong>
                <p>{practiceTrial(d, d.seed).query}</p>
                <p>
                  {d.first?.answer || d.answer} {d.why}
                </p>
                {Object.entries(d.copy || {}).map(([file, source]) => (
                  <pre key={file}>
                    {file}
                    {'\n'}
                    {source}
                  </pre>
                ))}
              </div>
            ))}
          </details>
        ) : null}
        {runs.length > 0 && (
          <>
            <label>
              Saved run
              <select value={selected} onChange={(e) => select(e.target.value)}>
                <option value="">Select a run</option>
                {runs.map((r) => (
                  <option value={r.uid} key={r.uid}>
                    {plan(r.id).skill} · {names[r.stage]} · {r.ok ? 'Matched' : 'Retry'} ·{' '}
                    {new Date(r.at).toLocaleString()}
                  </option>
                ))}
              </select>
            </label>
            {entry && (
              <>
                <p>
                  {entry.problem} · {entry.revision}
                </p>
                <RunResult r={entry} />
                <a href={'#/learn/' + entry.id}>Return to lesson</a>
              </>
            )}
          </>
        )}
        <p>
          Only this browser stores practice records. Export a copy before deleting. Core passes, code and XP are
          separate.
        </p>
        <div className="row">
          <button onClick={() => download('nautilus-practice.json', book)}>Export practice</button>
          {confirmReset ? (
            <>
              <button
                onClick={() => {
                  save((c) => ({ ...c, practice: { disabled: true } }))
                  setDays(standard)
                  ask(false)
                  select('')
                }}
              >
                Delete practice history
              </button>
              <button onClick={() => ask(false)}>Keep history</button>
            </>
          ) : (
            <button onClick={() => ask(true)}>Reset practice</button>
          )}
        </div>
      </details>
      {dialog}
    </section>
  )
}
