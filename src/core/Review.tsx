import { useEffect, useRef, useState } from 'react'
import { rows, strands, clips as released } from './catalogue'
import { evidenceKey, reviewStore as KEY } from './research'
import {
  assignments,
  assignmentChecks,
  noteFor,
  completeReview,
  editorial,
  factsFor,
  parsePosition,
  previewErrors,
  priority,
  reviewOrder,
  toRecord,
  type ReviewNote as Entry,
} from './assignments'
import { originals, intros } from './videos'
import { lesson } from './lessons'
import { faults, passed, sourceUrl, stamp, type Play, type Clip } from './segment'
import { ClipPlayer } from './ClipPlayer'
import { download } from '../store'
import { narrate } from './audio'
import './core.css'
import './review.css'

type Log = Record<string, Entry>
function saved(): Log {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) || '{}')
    return Object.fromEntries(
      Object.entries(data).filter(
        ([key, entry]) => /^[\w-]+@[\w-]+@\d+@\d+$/.test(key) && Array.isArray((entry as Entry)?.plays),
      ),
    ) as Log
  } catch {
    return {}
  }
}
const verified = (c: Clip, e?: Entry) => completeReview(c, e, location.origin)
const explanation = {
  Draft: 'Inspect the lead-in, the entire example and the closing sentence.',
  In: 'A start marker was supplied. Check the last sentence and what follows.',
  Pair: 'Check that both published chapter markers still match the explanation.',
  Full: 'Check the opening and closing frames against the reported runtime.',
}
function exportReviews(log: Log, id?: string) {
  const entries = Object.entries(log).filter(([key]) => !id || key.split('@')[0] === id)
  const cuts = entries.map(([key, entry]) => {
    const [lessonId, v, a, b] = key.split('@')
    const interval = { v, start: Number(a), end: Number(b) }
    return {
      lessonId,
      fallbackId: lessonId,
      sourceId: v,
      ...interval,
      embedAllowed: factsFor(v)?.embed ?? null,
      reviewer: entry.reviewer?.trim() || null,
      firstTeachingPoint: entry.first?.trim() || null,
      lastTeachingPoint: entry.last?.trim() || null,
      watchPrompt: entry.question?.trim() || null,
      fit: entry.verdict ?? null,
      notes: entry.notes ?? null,
      plays: entry.plays.map((p) => ({ ...p, complete: !p.rateChanged && passed(interval, p) })),
    }
  })
  return {
    exported: new Date().toISOString(),
    origin: location.origin,
    log: Object.fromEntries(entries),
    cuts,
    assignments: assignments
      .filter((c) => !id || c.id === id)
      .map((c) => {
        const e = log[evidenceKey(c)]
        return { ...toRecord(c), reviewed: editorial(e), verified: verified(c, e), attempts: e?.plays.length ?? 0 }
      }),
  }
}

export default function Review({ id }: { id: string }) {
  const [log, set] = useState(saved)
  const current = useRef(log)
  const [unsaved, warn] = useState(false)
  const [manual, setManual] = useState<Clip>()
  const [issue, tell] = useState('')
  const [talking, say] = useState(false)
  const stop = useRef<(() => void) | undefined>(undefined)
  const normal = assignments.find((c) => c.id === id) ?? reviewOrder[0]
  const i = normal.n - 1
  const c = manual?.id === normal.id ? manual : normal
  const k = evidenceKey(c)
  const e = log[k] ?? { plays: [] }
  const task = lesson(c.id)!
  const production = released[i]
  const releasedVideo = !originals[c.id]
  const other = evidenceKey(production) !== evidenceKey(normal)
  const comparing = releasedVideo && other && k === evidenceKey(production)
  const compareErrors = releasedVideo && other ? previewErrors(production) : []
  const pos = reviewOrder.indexOf(normal)
  const flags = c.v === normal.v ? assignmentChecks(normal) : []
  const siblings = assignments.filter((v) => v.v === c.v && v.id !== c.id)
  const selected = (v: Clip) => log[evidenceKey(v)]
  const problems = faults(c)
  const goto = (n: number) =>
    (location.hash = '#/review/' + reviewOrder[(n + reviewOrder.length) % reviewOrder.length].id)
  useEffect(() => {
    setManual(undefined)
    tell('')
  }, [id])
  useEffect(() => {
    say(false)
    return () => stop.current?.()
  }, [k])
  function update(patch: Partial<Entry>) {
    const next = { ...current.current, [k]: { ...(current.current[k] ?? { plays: [] }), ...patch } }
    current.current = next
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
      warn(false)
    } catch {
      warn(true)
    }
    set(next)
  }
  const add = (p: Play) => update({ plays: [...(current.current[k]?.plays ?? []), p] })
  const count = {
    Assigned: assignments.length,
    Reviewed: assignments.filter((x) => editorial(selected(x))).length,
    'Complete plays here': assignments.filter((x) =>
      selected(x)?.plays.some((p) => p.origin === location.origin && !p.rateChanged && passed(x, p)),
    ).length,
    'Verified here': assignments.filter((x) => verified(x, selected(x))).length,
    'Autoplay blocked': Object.values(log).filter((x) => x.plays.some((p) => p.autoplayBlocked)).length,
    'Sign-in reported': Object.values(log).filter((x) => x.plays.some((p) => p.signInReported)).length,
  }
  const note = noteFor(c)
  const prompt = e.question || note?.question || (comparing ? intros[c.id].watchFor : c.watch) || task.predict.ask
  return (
    <div className="sheet review queueReview">
      <div className="reviewTop">
        <div>
          <span className="queueLabel">Nautilus · Appendix C</span>
          <h1>Clip review</h1>
        </div>
        <button onClick={() => download('masc-clip-review.json', exportReviews(current.current))}>Export log</button>
      </div>
      <dl className="tally">
        {Object.entries(count).map(([key, value]) => (
          <div key={key}>
            <dt>{key}</dt>
            <dd data-count={key}>{value}</dd>
          </div>
        ))}
      </dl>
      <nav className="reviewNav" aria-label="Review queue">
        <button onClick={() => goto(pos - 1)}>Previous</button>
        <select
          aria-label="Lesson"
          value={normal.id}
          onChange={(ev) => {
            location.hash = '#/review/' + ev.target.value
          }}
        >
          {priority.map((kind) => (
            <optgroup key={kind} label={kind + ' · ' + assignments.filter((t) => t.basis === kind).length}>
              {reviewOrder
                .filter((t) => t.basis === kind)
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.n} · {rows[t.n - 1].title}
                    {verified(t, selected(t)) ? ' ✓' : ''}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
        <button onClick={() => goto(pos + 1)}>Next</button>
      </nav>
      <p className="queueStatus">Queue {pos + 1} of 190 · Draft → In → Pair → Full · Saved in this browser</p>
      {unsaved && <p role="alert">Storage is unavailable. Export your log before leaving.</p>}
      <div className="reviewGrid">
        <section>
          <span className="queueLabel">
            Module {rows[i].mod} · {strands[rows[i].mod].title}
          </span>
          <h2>
            {c.n} · {rows[i].title}
          </h2>
          <p>{rows[i].evidence}</p>
          <div className="leadCard">
            <strong>
              {normal.basis} · {stamp(normal.start)} to {stamp(normal.end)}
            </strong>{' '}
            · {normal.end - normal.start} s
            <p>
              {normal.action === 'recut'
                ? 'The listed length rounded up. The cut stops at the last whole second within the video.'
                : explanation[normal.basis]}
            </p>
            <a href={sourceUrl(normal.v, normal.start)} target="_blank" rel="noopener">
              {normal.channel} · {normal.title} ↗
            </a>
            <p>
              Runtime {normal.action === 'recut' ? normal.runtime.toFixed(3) + ' s' : stamp(normal.runtime)} ·{' '}
              {normal.language === 'unknown' ? 'Language unconfirmed' : normal.language}
            </p>
            <details key={normal.id}>
              <summary>Check another interval</summary>
              <p>Enter whole seconds or HH:MM:SS. The end is an absolute position. Maximum length 179 seconds.</p>
              <form
                onSubmit={(ev) => {
                  ev.preventDefault()
                  const form = new FormData(ev.currentTarget)
                  try {
                    const v = String(form.get('video')).trim(),
                      start = parsePosition(String(form.get('start'))),
                      end = parsePosition(String(form.get('end')))
                    const f = factsFor(v)
                    const preview: Clip = {
                      ...normal,
                      v,
                      start,
                      end,
                      title: f?.title ?? 'Research preview · ' + v,
                      channel: f?.creator ?? 'YouTube',
                      runtime: f?.runtime ?? null,
                      embed: f?.embed ?? null,
                      watch: null,
                      review: 'unheard',
                      note: 'Manual preview',
                      action: 'recut',
                    }
                    const errors = previewErrors(preview)
                    if (errors.length) return tell(errors.join(' '))
                    tell('')
                    setManual(preview)
                  } catch {
                    tell('Enter whole seconds or HH:MM:SS with minutes and seconds from 00 to 59.')
                  }
                }}
              >
                <label>
                  Video ID
                  <input name="video" defaultValue={normal.v} required minLength={11} maxLength={11} />
                </label>
                <label>
                  Start (s)
                  <input name="start" required defaultValue={normal.start} />
                </label>
                <label>
                  End (s)
                  <input name="end" required defaultValue={normal.end} />
                </label>
                <button>Load interval</button>
              </form>
              {issue && <p role="alert">{issue}</p>}
            </details>
            {manual?.id === c.id && <button onClick={() => setManual(undefined)}>Return to selected cut</button>}
          </div>
          {c !== normal && (
            <strong>
              {comparing ? 'Current student clip' : 'Manual preview'} · {stamp(c.start)} to {stamp(c.end)} ·{' '}
              {c.end - c.start} s
            </strong>
          )}
          <p>
            <strong>
              {e.question || comparing || c.watch || (note && !['task only', 'music cues only'].includes(note.basis))
                ? 'Watch for'
                : 'Exercise question'}{' '}
            </strong>
            {prompt.replaceAll('`', '')}
          </p>
          {problems.length ? (
            <p role="alert">{problems.join(' ')}</p>
          ) : (
            <ClipPlayer
              key={k}
              clip={c}
              onPlay={add}
              onPhase={(s) => {
                if (s === 'playing' || s === 'loading') {
                  stop.current?.()
                  say(false)
                }
              }}
            />
          )}
          <p className="muted">
            If YouTube requests an account, use <strong>Record sign-in request</strong>. You can still read the
            explanation and run the exercise.
          </p>
          <div className="row">
            <button
              onClick={() => {
                if (talking) {
                  stop.current?.()
                  say(false)
                  return
                }
                say(true)
                stop.current = narrate(
                  [task.will, task.matters, prompt, note?.check, c.watch, ...flags, ...task.explain]
                    .filter(Boolean)
                    .join(' '),
                  () => say(false),
                  () => say(false),
                )
              }}
            >
              {talking ? 'Stop listening' : 'Listen'}
            </button>
            <details className="reviewRead">
              <summary>Read</summary>
              {task.explain.map((x, j) => (
                <p key={j}>{x.replaceAll('`', '')}</p>
              ))}
            </details>
            <a href={'#/learn/' + c.id}>Skip to exercise →</a>
          </div>
        </section>
        <aside>
          <span className="queueLabel">Editorial checks</span>
          <h3>
            {verified(c, e) ? 'Verified here' : editorial(e) ? 'Awaiting playback evidence' : 'Check both boundaries'}
          </h3>
          {note && (
            <p>
              <strong>
                {note.basis === 'cue samples'
                  ? 'Caption check'
                  : note.basis === 'illustrated transcript'
                    ? 'Illustrated transcript'
                    : note.basis === 'visual samples' || note.basis === 'opening frame'
                      ? 'On screen'
                      : 'Visual check needed'}
              </strong>{' '}
              · {note.check}
            </p>
          )}
          {c.watch && (
            <p>
              <strong>Apply on Nautilus</strong> · {c.watch}
            </p>
          )}
          {flags.map((f) => (
            <p className="attention" key={f}>
              {f}
            </p>
          ))}
          <p>
            {releasedVideo
              ? other
                ? 'The lesson retains a different reviewed clip.'
                : 'The lesson uses this cut.'
              : 'The lesson uses a local demonstration.'}{' '}
            Reviewing a cut leaves the lesson unchanged.
          </p>
          {releasedVideo &&
            other &&
            !comparing &&
            (compareErrors.length ? (
              <p>Keep the student clip separate. {compareErrors.join(' ')}</p>
            ) : (
              <button
                onClick={() => {
                  tell('')
                  setManual(production)
                }}
              >
                Compare current lesson clip
              </button>
            ))}
          {siblings.length > 0 && (
            <details>
              <summary>
                Same source in {siblings.length} other {siblings.length === 1 ? 'lesson' : 'lessons'}
              </summary>
              <p>Recheck every affected cut after a source change.</p>
              {siblings.map((x) => (
                <div key={x.id}>
                  <a href={'#/review/' + x.id}>
                    {x.n} · {stamp(x.start)}–{stamp(x.end)}
                  </a>
                </div>
              ))}
            </details>
          )}
          <p>
            Record the idea at each end. Play the entire cut at 1×, then use Replay segment and let it finish again.
          </p>
          {note && (
            <button type="button" disabled={!!e.question?.trim()} onClick={() => update({ question: note.question })}>
              Use suggested question
            </button>
          )}
          <div className="reviewFields">
            {(
              [
                ['reviewer', 'Reviewer'],
                ['first', 'First teaching point'],
                ['last', 'Last teaching point'],
                ['question', 'Watch question'],
              ] as const
            ).map(([name, title]) => (
              <label key={name}>
                {title}
                <input value={e[name] ?? ''} onChange={(ev) => update({ [name]: ev.target.value })} />
              </label>
            ))}
            <label>
              Notes
              <textarea rows={2} value={e.notes ?? ''} onChange={(ev) => update({ notes: ev.target.value })} />
            </label>
          </div>
          <div className="row">
            <button aria-pressed={e.verdict === 'fits'} onClick={() => update({ verdict: 'fits' })}>
              It fits
            </button>
            <button aria-pressed={e.verdict === 'wrong'} onClick={() => update({ verdict: 'wrong' })}>
              It doesn’t fit
            </button>
          </div>
          <button onClick={() => download('masc-review-' + c.id + '.json', exportReviews(current.current, c.id))}>
            Export lesson log
          </button>
        </aside>
      </div>
      {e.plays.length > 0 && (
        <div style={{ overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>
                {['When', 'Video', 'Duration', 'Started', 'Stopped', 'Watched', 'Near start', 'Jumps', 'Result'].map(
                  (h) => (
                    <th key={h}>{h}</th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {e.plays.map((p, n) => (
                <tr key={n}>
                  <td>{new Date(p.at).toLocaleString('en-AU')}</td>
                  <td>{p.observedId ?? 'Unknown'}</td>
                  {[p.duration, p.first, p.last, p.watched, p.nearStart].map((t, j) => (
                    <td key={j}>{t == null ? '–' : t.toFixed(1) + ' s'}</td>
                  ))}
                  <td>{p.seeks}</td>
                  <td>
                    {p.autoplayBlocked ? 'Autoplay blocked · ' : ''}
                    {p.replayOf ? 'Replay · ' : ''}
                    {p.errorCode ? 'Error ' + p.errorCode + ' · ' : ''}
                    {p.rateChanged ? 'Speed changed · ' : ''}
                    {!p.rateChanged && passed(c, p)
                      ? 'Complete'
                      : p.stop === 'end'
                        ? 'Evidence incomplete'
                        : (p.error ?? 'Left early')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
