import { useEffect, useMemo, useState } from 'react'
import { rows, strands } from './catalogue'
import { reviewClips as clips, evidenceKey, lead, reviewStore as KEY, readingFor } from './research'
import { originals } from './videos'
import { lesson } from './lessons'
import { faults, overlaps, passed, sourceUrl, stamp, usable, type Play, type Clip } from './segment'
import { ClipPlayer } from './ClipPlayer'
import { download } from '../store'
import './core.css'
type Entry = { verdict?: 'fits' | 'wrong'; reviewer?: string; first?: string; last?: string; notes?: string; plays: Play[] }
function saved(): Record<string, Entry> {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) || '{}')
    return Object.fromEntries(
      Object.entries(data).filter(
        ([key, entry]) => /^[\w-]+@[\w-]+@\d+@\d+$/.test(key) && Array.isArray((entry as Entry)?.plays),
      ),
    ) as Record<string, Entry>
  } catch {
    return {}
  }
}
function exportReviews(log: Record<string, Entry>) {
  const cuts = Object.entries(log).map(([key, entry]) => {
    const [id, v, start, end] = key.split('@')
    const interval = { v, start: Number(start), end: Number(end) }
    const selected = clips.find((c) => evidenceKey(c) === key)
    const gap = !selected && v === 'null'
    return {
      lessonId: id,
      fallbackId: id,
      discovery: lead(id),
      sourceId: gap ? null : v,
      start: gap ? null : interval.start,
      end: gap ? null : interval.end,
      embedAllowed: selected?.embed ?? null,
      reviewer: entry.reviewer?.trim() || null,
      firstTeachingPoint: entry.first?.trim() || null,
      lastTeachingPoint: entry.last?.trim() || null,
      fit: entry.verdict ?? null,
      notes: entry.notes ?? null,
      plays: entry.plays.map((p) => ({ ...p, complete: passed(interval, p) })),
    }
  })
  return { exported: new Date().toISOString(), origin: location.origin, log, cuts }
}
const label = {
  captions: 'Captions read',
  visual: 'Visual demonstration checked',
  unheard: 'Needs watching',
  gap: 'No suitable clip yet',
}
const verified = (c: Clip, e?: Entry) =>
  e?.verdict === 'fits' &&
  e.reviewer?.trim() &&
  e.first?.trim() &&
  e.last?.trim() &&
  e.plays.filter((p) => p.origin === location.origin && passed(c, p)).length >= 2
export default function Review({ id }: { id: string }) {
  const [log, set] = useState(saved)
  const i = Math.max(
    0,
    clips.findIndex((c) => c.id === id),
  )
  const normal = clips[i]
  const [manual, setManual] = useState<Clip>()
  const c = manual?.id === normal.id ? manual : normal
  const k = evidenceKey(c)
  const d = lead(c.id)
  const rec = readingFor(c.id)?.video === c.v ? readingFor(c.id) : undefined
  const e = log[k] ?? { plays: [] }
  const [issue, tell] = useState('')
  useEffect(() => {
    setManual(undefined)
    tell('')
  }, [id])
  const problems = useMemo(() => (usable(c) ? faults(c) : []), [c])
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(log))
    } catch {
      /* Export still works without storage. */
    }
  }, [log])
  const update = (patch: Partial<Entry>) => set((l) => ({ ...l, [k]: { ...(l[k] ?? { plays: [] }), ...patch } }))
  const add = (p: Play) => set((l) => ({ ...l, [k]: { ...(l[k] ?? {}), plays: [...(l[k]?.plays ?? []), p].slice(-20) } }))
  const go = (n: number) => (location.hash = '#/review/' + clips[(n + clips.length) % clips.length].id)
  const count = {
    'Course videos': clips.filter((c) => !originals[c.id]).length,
    'Open lessons': Object.keys(originals).length,
    'Complete plays here': clips.filter((c) => log[evidenceKey(c)]?.plays.some((p) => passed(c, p))).length,
    'Reviewed twice here': clips.filter((c) => verified(c, log[evidenceKey(c)])).length,
    'Autoplay blocked': Object.values(log).filter((e) => e.plays.some((p) => p.autoplayBlocked)).length,
    'Sign-in reported': Object.values(log).filter((e) => e.plays.some((p) => p.signInReported)).length,
  }
  return (
    <div className="sheet review">
      <h1>Clip review</h1>
      <p>
        Review the first and last teaching points against the task. Use Play and Replay to check the whole interval twice.
        Checks made on {location.origin} stay on this device and never change the course.
      </p>
      <dl className="tally">
        {Object.entries(count).map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd data-count={k}>{v}</dd>
          </div>
        ))}
      </dl>
      <div className="row">
        <button onClick={() => go(i - 1)}>Previous</button>
        <select aria-label="Lesson" value={c.id} onChange={(ev) => (location.hash = '#/review/' + ev.target.value)}>
          {strands.map((m) => (
            <optgroup key={m.i} label={`${m.i} · ${m.title}`}>
              {rows
                .filter((r) => r.mod === m.i)
                .map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.n} · {r.title}
                    {verified(clips[r.n - 1], log[evidenceKey(clips[r.n - 1])])
                      ? ' ✓'
                      : clips[r.n - 1].review === 'gap'
                        ? ' (no clip)'
                        : ''}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
        <button onClick={() => go(i + 1)}>Next</button>
        <button onClick={() => download('masc-clip-review.json', exportReviews(log))}>Export log</button>
      </div>
      <h2>
        {c.n} · {rows[i].title}
      </h2>
      <p>{rows[i].evidence}</p>
      <div className="leadCard">
        <strong>Appendix C · {d.category}</strong>
        {d.marker !== null ? ' · ' + stamp(d.marker) : ''}
        {d.boundary !== null ? ' to ' + stamp(d.boundary) : ''}
        {d.ceiling !== null
          ? ' · Preview ceiling ' + stamp(d.ceiling) + ' only. Choose an ending after checking the footage.'
          : ''}
        <p>
          {d.category === 'Gap' ? (
            'No match in this queue.'
          ) : d.possibleId ? (
            <>
              <a
                href={d.marker === null ? sourceUrl(d.possibleId) : sourceUrl(d.possibleId, d.marker)}
                target="_blank"
                rel="noopener"
              >
                {d.possibleSource} ↗
              </a>{' '}
              · Possible source from the earlier catalogue. The pasted table had no link targets.
            </>
          ) : (
            d.possibleSource + ' · Link unavailable.'
          )}
        </p>
        {c.id === 'masc-028' && (
          <p>
            The earlier catalogue starts at 6,135 s. The new marker is 5,035 s. Check the source before selecting an interval.
          </p>
        )}
        <details key={normal.id}>
          <summary>Check another interval</summary>
          <form
            onSubmit={(ev) => {
              ev.preventDefault()
              const form = new FormData(ev.currentTarget)
              const v = String(form.get('video')).trim(),
                start = Number(form.get('start')),
                end = Number(form.get('end'))
              const preview: Clip = {
                ...normal,
                v,
                start,
                end,
                title: v === normal.v ? normal.title : 'Research preview · ' + v,
                channel: v === normal.v ? normal.channel : 'YouTube',
                embed: v === normal.v ? normal.embed : null,
                runtime: v === normal.v ? normal.runtime : null,
                review: 'unheard',
                note: 'Manual interval for review only.',
                action: 'kept',
              }
              const errors = faults(preview)
              if (errors.length) {
                tell(errors.join(', '))
                return
              }
              tell('')
              setManual(preview)
            }}
          >
            <label>
              Video ID
              <input name="video" defaultValue={d.possibleId ?? ''} required minLength={11} maxLength={11} />
            </label>
            <label>
              Start (s)
              <input name="start" type="number" min="0" required defaultValue={d.marker ?? ''} />
            </label>
            <label>
              End (s)
              <input name="end" type="number" min="1" required defaultValue={d.boundary ?? ''} />
            </label>
            <button>Load interval</button>
          </form>
          {issue && <p role="alert">{issue}</p>}
        </details>
        {manual?.id === normal.id && <button onClick={() => setManual(undefined)}>Return to selected cut</button>}
      </div>
      <h3>
        {manual?.id === normal.id
          ? 'Manual preview'
          : rec
            ? 'Transcript selection'
            : originals[c.id]
              ? 'Research candidate'
              : 'Current lesson clip'}
      </h3>
      <p>
        <span className={'tag ' + c.review}>
          {c.note.startsWith('Opens') ? 'Opening only · review pending' : label[c.review]}
        </span>{' '}
        {c.note}
      </p>
      {usable(c) ? (
        <>
          {!problems.length && <ClipPlayer key={k} clip={c} onPlay={add} />}
          {!problems.length && c.embed !== false && <p>Use <strong>Record sign-in request</strong> only when YouTube explicitly asks for an account. This closes the frame and leaves the attempt unverified. A slow start alone cannot establish an access restriction.</p>}
          <p>
            <strong>{manual?.id === normal.id ? 'Compare with the lesson question' : 'Watch for'} </strong>{' '}
            {lesson(c.id)?.watch}
          </p>
          <p>
            Cut {stamp(c.start)} to {stamp(c.end)}, {c.end - c.start} seconds.
            {c.action === 'replaced' && ' This is a different source from the original lead.'}
          </p>
          {problems.map((p) => (
            <p key={p} className="no">
              Problem: {p}.
            </p>
          ))}
          <div className="reviewEvidence">
            <label>
              Reviewer
              <input value={e.reviewer ?? ''} onChange={(ev) => update({ reviewer: ev.target.value })} />
            </label>
            <label>
              First teaching point
              <input value={e.first ?? ''} onChange={(ev) => update({ first: ev.target.value })} />
            </label>
            <label>
              Last teaching point
              <input value={e.last ?? ''} onChange={(ev) => update({ last: ev.target.value })} />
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
        </>
      ) : (
        <p>This lesson opens with its written explanation until a clip is found.</p>
      )}
      <label>
        Notes
        <textarea rows={2} value={e.notes ?? ''} onChange={(ev) => update({ notes: ev.target.value })} />
      </label>
      {e.plays.length > 0 && (
        <div style={{ overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>
                {['When', 'Video', 'Duration', 'Started', 'Stopped', 'Watched', 'Near start', 'Jumps', 'Result'].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {e.plays.map((p, n) => (
                <tr key={n}>
                  <td>{new Date(p.at).toLocaleString('en-AU')}</td>
                  <td>{p.observedId ?? 'Unknown'}</td>
                  <td>{p.duration?.toFixed(1) ?? '–'}</td>
                  <td>{p.first === null ? '–' : p.first.toFixed(1) + ' s'}</td>
                  <td>{p.last === null ? '–' : p.last.toFixed(1) + ' s'}</td>
                  <td>{p.watched.toFixed(0)} s</td>
                  <td>{p.nearStart.toFixed(1)} s</td>
                  <td>{p.seeks}</td>
                  <td>
                    {p.autoplayBlocked ? 'Autoplay blocked · ' : ''}
                    {passed(c, p) ? 'Complete' : p.stop === 'end' ? 'Evidence incomplete' : (p.error ?? 'Left early')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {id === '' && overlaps(clips.filter(usable)).length > 0 && <p className="no">Some clips overlap.</p>}
    </div>
  )
}
