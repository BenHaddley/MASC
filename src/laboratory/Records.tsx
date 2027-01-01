import { useEffect, useState } from 'react'
import type { Context } from './types'
import { checkpoint, portfolio, readProject, zipProject } from './archive'
import { type Project, create } from './storage'
import { Graph, Exports } from './Instruments'
import { download } from '../store'
import { sites } from './model'
import { round } from './engine'
import Chart from './Chart'
import { diff } from '@codemirror/merge'

export function Versions({
  p,
  edit,
  desk,
  say,
  file,
  switchProject,
}: Context & { file: string; switchProject: (p: Project | number) => void }) {
  const [title, name] = useState(''),
    [detail, note] = useState(''),
    [stable, check] = useState(false),
    [idx, pick] = useState(0)
  const version = p.versions[idx] || p.versions[0]
  const a = version?.files[file] || '',
    b = p.files[file] || ''
  return (
    <>
      <div className="dbar">
        <select
          aria-label="Active branch"
          value={desk.index}
          onChange={(e) => switchProject(+e.target.value)}
        >
          {desk.projects.map((v, i) => (
            <option key={i} value={i}>
              {v.branch} · {v.name}
            </option>
          ))}
        </select>
        <button
          onClick={() =>
            switchProject({
              ...structuredClone(p),
              branch: title || 'Branch ' + (desk.projects.length + 1),
            })
          }
        >
          Duplicate branch
        </button>
        <button
          onClick={() =>
            switchProject({ ...create().projects[0], branch: 'New ' + (desk.projects.length + 1) })
          }
        >
          New vehicle
        </button>
      </div>
      <label>
        Name
        <input value={title} onChange={(e) => name(e.target.value)} />
      </label>
      <label>
        Description
        <input value={detail} onChange={(e) => note(e.target.value)} />
      </label>
      <label>
        <input type="checkbox" checked={stable} onChange={(e) => check(e.target.checked)} />
        Stable
      </label>
      <button
        onClick={() => {
          edit({
            versions: [
              checkpoint(p, title || 'v' + (p.versions.length + 1), detail, stable),
              ...p.versions,
            ],
          })
          pick(0)
          name('')
          note('')
          say('Checkpoint saved')
        }}
      >
        Save checkpoint
      </button>
      {!!version && (
        <>
          <div className="dbar">
            <select aria-label="Compare checkpoint" value={idx} onChange={(e) => pick(+e.target.value)}>
              {p.versions.map((v, i) => (
                <option key={i} value={i}>
                  {v.stable ? '★ ' : ''}
                  {v.title} · {v.date.slice(0, 16)}
                </option>
              ))}
            </select>
            <button
              onClick={() => {
                const { date, title, stable, description, ...snap } = version
                switchProject({ ...p, ...snap, branch: 'Restored ' + title })
              }}
            >
              Restore as branch
            </button>
          </div>
          <p>
            {version.description} · Comparing {file} with current source. Restore keeps your later
            branch.
          </p>
          {a === b ? (
            'No changes'
          ) : (
            <pre>
              {diff(a, b).map((h, i) => (
                <div key={i}>
                  <del>{a.slice(h.fromA, h.toA)}</del>
                  <ins>{b.slice(h.fromB, h.toB)}</ins>
                </div>
              ))}
            </pre>
          )}
        </>
      )}
      <hr />
      <button className="dprimary" onClick={() => zipProject(p, desk)}>
        Download project ZIP
      </button>
      <button onClick={() => download('project.json', { ...desk, projects: [p], index: 0 })}>
        Project JSON
      </button>
      <label>
        Import as branch
        <input
          aria-label="Import project"
          type="file"
          accept=".json,.zip"
          onChange={async (e) => {
            const file = e.target.files?.[0]
            if (!file) return
            try {
              const project = await readProject(file)
              switchProject({ ...project, branch: 'Imported ' + project.branch })
            } catch {
              say('Project unreadable. Keep the current branch and select a valid Nautilus export.')
            }
          }}
        />
      </label>
      <p>
        Stored locally in this browser. Export each branch before clearing site data. Native C++ and
        optional MOOS instructions are inside the ZIP.
      </p>
    </>
  )
}
// Markdown subset rendered as text nodes so imported notebooks cannot inject HTML.
function NoteText({ text }: { text: string }) {
  return (
    <>
      {text.split('\n').map((row, i) => {
        if (row.startsWith('# ')) return <h2 key={i}>{row.slice(2)}</h2>
        if (row.startsWith('## ')) return <h3 key={i}>{row.slice(3)}</h3>
        if (row.startsWith('### ')) return <h4 key={i}>{row.slice(4)}</h4>
        if (row.startsWith('- ')) return <div key={i}>• {row.slice(2)}</div>
        if (!row) return null
        return (
          <p key={i}>
            {row
              .split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
              .map((s, j) =>
                s.startsWith('**') ? (
                  <strong key={j}>{s.slice(2, -2)}</strong>
                ) : s.startsWith('`') ? (
                  <code key={j}>{s.slice(1, -1)}</code>
                ) : (
                  s
                ),
              )}
          </p>
        )
      })}
    </>
  )
}
export function Notebook({ p, edit }: { p: Project; edit: Context['edit'] }) {
  const [page, set] = useState('Learning'),
    [preview, show] = useState(false)
  return (
    <>
      <div className="dbar">
        <select aria-label="Notebook section" value={page} onChange={(e) => set(e.target.value)}>
          {[
            'Learning',
            'Code changes',
            'Hypothesis',
            'Conditions',
            'Results',
            'Symptom',
            'Troubleshooting',
            'Correction',
            'Verification',
            'Conclusions',
            'Future improvements',
            'Mission report',
          ].map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
        <button onClick={() => download('portfolio.md', portfolio(p))}>Markdown</button>
        <button onClick={() => download('notebook.json', { notes: p.notes, runs: p.runs })}>JSON</button>
        <button onClick={() => show(!preview)}>
          {preview ? 'Hide portfolio' : 'Preview portfolio'}
        </button>
        <button onClick={() => window.print()}>Print / PDF</button>
      </div>
      <textarea
        aria-label="Markdown notes"
        rows={5}
        value={p.notes[page] || ''}
        placeholder={'Write ' + page.toLowerCase() + ' in Markdown…'}
        onChange={(e) => edit({ notes: { ...p.notes, [page]: e.target.value } })}
      />
      <div className={preview ? 'paper preview' : 'paper'}>
        <NoteText text={portfolio(p)} />
        {p.runs
          .filter((r) => r.history.length)
          .map((r, i) => (
            <div key={i}>
              <h3>
                {r.version} · {r.date}
              </h3>
              <Graph small history={r.history} />
            </div>
          ))}
      </div>
      <p>
        {p.runs.length} attached trials. Review recordings and download observations in Replay. Use the
        portfolio to explain what changed, quantify uncertainty and defend your conclusion.
      </p>
    </>
  )
}
export function Replay({ p }: Context) {
  const [idx, select] = useState(0),
    [n, seek] = useState(0),
    [play, toggle] = useState(false),
    [other, compare] = useState(-1)
  const run = p.runs[idx],
    frames = run?.history || [],
    f = frames[n]
  useEffect(() => {
    if (!play || !frames.length) return
    const t = setInterval(() => seek((v) => (v >= frames.length - 1 ? 0 : v + 1)), 250)
    return () => clearInterval(t)
  }, [play, frames.length])
  if (!run)
    return (
      <div className="dscroll">
        Build &amp; Run, then select Record to attach telemetry. Finished missions are attached
        automatically.
      </div>
    )
  return (
    <div className="dscroll">
      <div className="dbar">
        <select
          aria-label="Recorded run"
          value={idx}
          onChange={(e) => {
            select(+e.target.value)
            seek(0)
          }}
        >
          {p.runs.map((r, i) => (
            <option key={i} value={i}>
              {r.source.id} · {r.date.slice(0, 19)}
            </option>
          ))}
        </select>
        <select aria-label="Comparison run" value={other} onChange={(e) => compare(+e.target.value)}>
          <option value={-1}>Compare…</option>
          {p.runs.map((r, i) => (
            <option key={i} value={i}>
              {r.source.id} · {i + 1}
            </option>
          ))}
        </select>
      </div>
      <p>
        {sites[run.source.c.site]} · {run.version} · seed {run.source.c.seed} · {run.samples.length}{' '}
        observations
      </p>
      {run.reports.map((v) => (
        <p key={v.seed}>
          {v.passed ? 'Pass' : 'Retry'} · {v.detail}
        </p>
      ))}
      {f && (
        <>
          <div className="replay">
            <Chart
              c={run.source.c}
              f={f}
              frames={[f]}
              samples={run.samples.filter((s) => s.t <= f.t)}
              history={frames.slice(0, n + 1)}
              route={run.route || run.source.c.route}
            />
          </div>
          <div className="dbar">
            <button onClick={() => toggle(!play)}>{play ? 'Pause replay' : 'Play replay'}</button>
            {round(f.t)} s
            <input
              aria-label="Replay time"
              type="range"
              min="0"
              max={frames.length - 1}
              value={n}
              onChange={(e) => seek(+e.target.value)}
            />
            <Exports name="science" rows={run.samples} />
          </div>
          <p>{run.logs.filter((l) => l.t <= f.t).at(-1)?.msg}</p>
          <Graph history={frames} comparison={p.runs[other]?.history} />
        </>
      )}
      <details>
        <summary>Configuration and deployed source</summary>
        <pre>{JSON.stringify(run.source, null, 2)}</pre>
      </details>
    </div>
  )
}
