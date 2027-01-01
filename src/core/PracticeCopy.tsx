import { useState } from 'react'
import { useCore } from './shelf'
import { lesson, program, starters, type Files } from './lessons'
import { practiceRunner } from './runner'
import { good } from './report'
import type { Draft } from './calendar'

// Run the real assignment driver in a scratch directory. Never call settle,
// award or the lab synchroniser, including on failed compilations.
export function PracticeCopy({
  d,
  edit,
  busy,
  stage,
}: {
  d: Draft
  edit: (fields: Partial<Draft>) => void
  busy: string
  stage: (v: string) => void
}) {
  const { core } = useCore()
  const id = d.target || d.id
  const t = lesson(id)?.task
  const [file, select] = useState('')
  if (!t || t.kind !== 'code') return null
  const task = t
  const inputs = starters(task)
  const name = Object.hasOwn(inputs, file) ? file : task.file
  const earlier = core.checkpoints[id]
  const clone = (files: Files) => Object.fromEntries(Object.keys(inputs).map((k) => [k, files[k] ?? inputs[k]]))
  const source = d.copy || inputs
  async function execute() {
    if (busy) return
    stage('Preparing')
    try {
      const kept = Object.fromEntries((task.uses || []).map((key) => [key, core.checkpoints[key]?.files]))
      const out = await practiceRunner.run(program(task, source, kept), 'submit\n', stage, task.link)
      if (out.kind !== 'ran') {
        edit({
          copy: source,
          output: (out.kind === 'compile' ? 'Build error · ' : 'Stopped · ') + out.log.slice(0, 600),
        })
        return
      }
      const check = out.report.checks.find((c) => !c.ok) || out.report.checks[0]
      const result =
        (good(out.report) ? 'Working copy passed. ' : 'Check this result. ') +
        (check ? [check.name, check.detail, check.ok ? '' : check.advice].join(' ') : out.report.text)
      edit({ copy: source, output: result.slice(0, 680) })
    } finally {
      stage('')
    }
  }
  return (
    <details className="practiceCopy">
      <summary>Experiment with the lesson code</summary>
      <p>
        Run the original assignment checks on a private copy. The short instrument question above has its own inputs.
        Changes here stay separate from your project.
      </p>
      <fieldset disabled={!!busy}>
        {Object.keys(inputs).length > 1 && (
          <select aria-label="Practice file" value={name} onChange={(e) => select(e.target.value)}>
            {Object.keys(inputs).map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        )}
        <label>
          {name} · training copy
          <textarea
            spellCheck={false}
            rows={9}
            value={source[name]}
            onChange={(e) => edit({ copy: { ...source, [name]: e.target.value }, output: undefined })}
          />
        </label>
        <button onClick={execute}>{busy || 'Test training copy'}</button>
        {earlier && (
          <button onClick={() => edit({ copy: clone(earlier.files), output: undefined, usedSaved: true })}>
            Copy pass {earlier.revision}
          </button>
        )}
        <button onClick={() => edit({ copy: inputs, output: undefined })}>Use starter copy</button>
      </fieldset>
      {d.output && <pre role="status">{d.output}</pre>}
    </details>
  )
}
