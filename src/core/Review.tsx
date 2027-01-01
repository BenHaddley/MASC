import { useEffect, useMemo, useState } from 'react'
import { clips, rows, strands } from './catalogue'
import { lesson } from './lessons'
import { faults, overlaps, passed, stamp, usable, type Play } from './segment'
import { ClipPlayer } from './ClipPlayer'
import { download } from '../store'
import './core.css'
type Entry = { verdict?: 'fits' | 'wrong'; notes?: string; plays: Play[] }
const KEY = 'masc-clip-review-1'
function saved(): Record<string, Entry> {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}')
  } catch {
    return {}
  }
}
const label = { captions: 'Captions read', visual:'Visual demonstration checked', unheard: 'Needs watching', gap: 'No suitable clip yet' }
/** Verified needs a person's yes and two complete plays, the second one being the replay. */
const verified = (i: number, e?: Entry) => e?.verdict === 'fits' && (e.plays.filter((p) => passed(clips[i], p)).length ?? 0) >= 2
export default function Review({ id }: { id: string }) {
  const [log, set] = useState(saved)
  const i = Math.max(0, clips.findIndex((c) => c.id === id))
  const c = clips[i]
  const e = log[c.id] ?? { plays: [] }
  const problems = useMemo(() => (usable(c) ? faults(c) : []), [c])
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(log))
    } catch {
      /* Export still works without storage. */
    }
  }, [log])
  const update = (patch: Partial<Entry>) => set((l) => ({ ...l, [c.id]: { ...(l[c.id] ?? { plays: [] }), ...patch } }))
  const add = (p: Play) => set((l) => ({ ...l, [c.id]: { ...(l[c.id] ?? {}), plays: [...(l[c.id]?.plays ?? []), p].slice(-20) } }))
  const go = (n: number) => (location.hash = '#/review/' + clips[(n + clips.length) % clips.length].id)
  const count = {
    Assigned: clips.filter(usable).length,
    'Captions read': clips.filter((c) => c.review === 'captions').length,
    'Played through': clips.filter((c) => log[c.id]?.plays.some((p) => passed(c, p))).length,
    Verified: clips.filter((_, n) => verified(n, log[clips[n].id])).length,
    Blocked: clips.filter((c) => ['error', 'stalled'].includes(log[c.id]?.plays.at(-1)?.stop ?? '')).length,
    Replaced: clips.filter((c) => c.action === 'replaced').length,
    Missing: clips.filter((c) => !usable(c)).length,
  }
  return (
    <div className="sheet review">
      <h1>Clip review</h1>
      <p>Check each lesson clip before it is used. A clip is verified after you confirm it fits and it plays to the end twice.</p>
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
                    {verified(r.n - 1, log[r.id]) ? ' ✓' : clips[r.n - 1].review === 'gap' ? ' (no clip)' : ''}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
        <button onClick={() => go(i + 1)}>Next</button>
        <button onClick={() => download('masc-clip-review.json', { exported: new Date().toISOString(), origin: location.origin, log })}>
          Export log
        </button>
      </div>
      <h2>
        {c.n} · {rows[i].title}
      </h2>
      <p>{rows[i].evidence}</p>
      <p>
        <span className={'tag ' + c.review}>{label[c.review]}</span> {c.note}
      </p>
      {usable(c) ? (
        <>
          <ClipPlayer key={c.id} clip={c} onPlay={add} />
          <p>
            <strong>Watch for.</strong> {lesson(c.id)?.watch}
          </p>
          <p>
            Cut {stamp(c.start)} to {stamp(c.end)}, {c.end - c.start} seconds.
            {c.action !== 'kept' && ` Was ${stamp(c.assigned[0])} to ${stamp(c.assigned[1])}${c.action === 'replaced' ? ' in another video' : ''}.`}
          </p>
          {problems.map((p) => (
            <p key={p} className="no">
              Problem: {p}.
            </p>
          ))}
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
        <table>
          <thead>
            <tr>
              {['When', 'Started', 'Stopped', 'Watched', 'Jumps', 'Result'].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {e.plays.map((p, n) => (
              <tr key={n}>
                <td>{new Date(p.at).toLocaleString('en-AU')}</td>
                <td>{p.first === null ? '–' : p.first.toFixed(1) + ' s'}</td>
                <td>{p.last === null ? '–' : p.last.toFixed(1) + ' s'}</td>
                <td>{p.watched.toFixed(0)} s</td>
                <td>{p.seeks}</td>
                <td>{passed(c, p) ? 'Complete' : p.stop === 'end' ? 'Reached the end, not all watched' : (p.error ?? 'Left early')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {id === '' && overlaps(clips.filter(usable)).length > 0 && <p className="no">Some clips overlap.</p>}
    </div>
  )
}
