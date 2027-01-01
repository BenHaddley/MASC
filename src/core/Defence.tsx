import { useMemo, useState } from 'react'
import { strToU8, zipSync } from 'fflate'
import { Download } from 'lucide-react'
import {
  actions,
  asks,
  causes,
  defend,
  limits,
  nexts,
  project,
  provenance,
  results,
  surprise,
  type Answers,
  type Kept,
} from './findings'
import { row } from './rows'
import { useCore } from './shelf'
import type { Files } from './lessons'
import type { Check } from './report'
import { LineChart } from './Plots'
const blank: Answers = {
  at: '',
  cause: '',
  action: '',
  next: '',
  limit: '',
  numbers: ['', '', '', ''],
  claim: '',
  evidence: '',
  reasoning: '',
}
const FILE = 'defence.json'
function saved(draft: Files | undefined): Answers {
  try {
    const a = JSON.parse(draft![FILE])
    const text = (k: keyof Answers) => (typeof a[k] === 'string' ? a[k] : '')
    return {
      ...blank,
      next: text('next'),
      limit: text('limit'),
      claim: text('claim'),
      evidence: text('evidence'),
      reasoning: text('reasoning'),
      numbers: blank.numbers.map((_, i) => String(a.numbers?.[i] ?? '')),
    }
  } catch {
    return blank
  }
}
export function Defence({
  attempt,
  kept,
  draft,
  keep,
  onResult,
}: {
  attempt: number
  kept: Kept
  draft?: Files
  keep: (f: Files) => void
  onResult: (c: Check[], f: Files) => void
}) {
  const [a, set] = useState(() => saved(draft))
  const [made, make] = useState(false)
  const run = useMemo(() => surprise(attempt), [attempt])
  const { mine, r } = results(kept)
  const [reviewed, confirm] = useState(false)
  const { core } = useCore()
  const proof = provenance(kept)
  const changed = ['l26', 'masc-187', 'masc-188', 'masc-189'].find((id) =>
    Object.entries(core.passed[id]?.inputs ?? {}).some(
      ([dep, rev]) => (core.checkpoints[dep]?.revision ?? 'reference') !== rev,
    ),
  )
  const put = (p: Partial<Answers>) => {
    const next = { ...a, ...p }
    set(next)
    confirm(false)
    make(false)
    keep({ [FILE]: JSON.stringify(next) })
  }
  const pick = (label: string, list: string[], k: 'cause' | 'action' | 'next' | 'limit') => (
    <label className="field">
      {label}
      <select aria-label={label} value={a[k]} onChange={(e) => put({ [k]: e.target.value })}>
        <option value="">Choose</option>
        {list.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  )
  const write = (label: string, k: 'claim' | 'evidence' | 'reasoning', rows: number) => (
    <label className="field wide">
      {label}
      <textarea rows={rows} value={a[k]} onChange={(e) => put({ [k]: e.target.value })} />
    </label>
  )
  const chart = (y: string, lines: string[], cols: number[], say: string) => (
    <LineChart
      graph={{ x: 'Seconds', y, lines }}
      report={{ series: run.rows.map((r) => [r[0], ...cols.map((c) => r[c])]), say, checks: [], values: {}, text: '' }}
    />
  )
  function zip() {
    const files = project(a, kept, attempt)
    files['checkpoints.json'] = JSON.stringify({ project: core.project, passes: core.passed }, null, 2)
    const data = zipSync(
      Object.fromEntries(Object.entries(files).map(([name, text]) => ['nautilus-expedition/' + name, strToU8(text)])),
    )
    const link = document.createElement('a')
    link.download = 'nautilus-expedition.zip'
    link.href = URL.createObjectURL(new Blob([data as Uint8Array<ArrayBuffer>], { type: 'application/zip' }))
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    make(true)
  }
  return (
    <form
      className="linkTest"
      onSubmit={(e) => {
        e.preventDefault()
        const bundle = project(a, kept, attempt)
        const checks = defend(a, attempt, kept, made)
        checks.push(
          {
            name: 'Student project',
            ok: proof.ok && !changed,
            detail: changed ? 'Stale input to ' + row(changed)?.title : proof.reason,
            advice: 'Resubmit the linked stages in order.',
          },
          {
            name: 'Report self-review',
            ok: reviewed,
            detail: reviewed ? 'Reviewed by the author' : 'Still to review',
            advice: 'Check the decision, units and limits against your report.',
          },
        )
        onResult(checks, {
          'REPORT.md': bundle['REPORT.md'],
          'replay.csv': bundle['replay.csv'],
          'analysis.json': bundle['analysis.json'],
        })
        make(false)
        confirm(false)
        set((prev) => ({ ...prev, at: '', cause: '', action: '' }))
      }}
    >
      {(!proof.ok || changed) && (
        <section className="wide">
          <p>Practice only · {changed ? 'The inputs changed after a pass. Rebuild the expedition.' : proof.reason}</p>
          {(changed ? ['l26', 'masc-187', 'masc-188', 'masc-189'] : proof.missing).map((id) => (
            <a key={id} href={'#/learn/' + id}>
              {row(id)?.title} →{' '}
            </a>
          ))}
        </section>
      )}
      <h3>The surprise run</h3>
      <p className="muted">Nautilus turns at 20 s. Later, one thing fails. A new run appears each time you submit.</p>
      {chart('Heading, °', ['Compass', 'Commanded'], [2, 1], 'What was asked for, and what the compass said.')}
      {chart('Rudder, −1 to 1', ['Measured', 'Commanded'], [4, 3], 'What the controller sent, and where the fin was.')}
      {chart(
        'Thrust, N, and speed × 20',
        ['Thrust', 'Speed × 20'],
        [5, 7],
        'Thrust from the motor, and speed through the water.',
      )}
      <label className="field">
        When did it first go wrong?
        <span className="row">
          <input aria-label="When did it first go wrong?" value={a.at} onChange={(e) => put({ at: e.target.value })} /> seconds
        </span>
      </label>
      {pick('What failed?', causes, 'cause')}
      {pick('What should Nautilus do?', actions, 'action')}
      <h3>Your decision</h3>
      <div className="wide">
        <p>
          Revision {r.revision} · Seed 190 · {mine ? 'Your analysis' : 'Worked data'}. Prefer the adaptive survey if it reduces
          error for at most 0.5 Wh extra.
        </p>
        {[r.baseline, r.adaptive].map((v, i) => (
          <p key={i}>
            <strong>{i ? 'Adaptive' : 'Baseline'}</strong> · Error {v.error} m · Crossing uncertainty ±{v.uncertainty} m ·
            Coverage {v.coverage}% · Used {v.energy} Wh · Remaining {(235 - v.energy).toFixed(1)} Wh
          </p>
        ))}
      </div>
      {!mine && (
        <p className="no">You have not passed Scientific analysis yet, so these are checked against the worked results.</p>
      )}
      {asks.map(([name, , unit], i) => (
        <label key={name} className="field">
          {name}
          <span className="row">
            <input
              aria-label={name}
              value={a.numbers[i]}
              onChange={(e) => put({ numbers: a.numbers.map((v, j) => (i === j ? e.target.value : v)) })}
            />{' '}
            {unit}
          </span>
        </label>
      ))}
      {pick('Which survey would you fly next?', nexts, 'next')}
      {pick('Which of these can your results not show?', limits, 'limit')}
      {write('Claim', 'claim', 2)}
      {write('Evidence', 'evidence', 3)}
      {write('Reasoning', 'reasoning', 5)}
      <p className="wide">
        Write a claim of at least 8 words. Quote two results in m or Wh in at least 12 words. Use 25 words or more to explain
        the comparison and a limitation. The software checks the figures and diagnosis. You judge the argument.
      </p>
      <label className="wide">
        <input type="checkbox" checked={reviewed} onChange={(e) => confirm(e.target.checked)} /> I checked that my decision
        follows from the measurements, uses the right units and states what the model cannot prove.
      </label>
      <div className="row">
        <button type="button" onClick={zip}>
          <Download /> Make the project file
        </button>
        <button className="primary">Submit</button>
      </div>
      {made && <p className="muted">Saved nautilus-expedition.zip with your code, both logs, the analysis and your report.</p>}
    </form>
  )
}
