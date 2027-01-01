import { useState } from 'react'
import type { Files } from './lessons'

// One event writes one complete set of controls, observations and answers.
// Preserve the simulation inputs, never a computed pass or executable result.
export type Notebook = { draft?: Files; keep: (draft: Files) => void }
export function useExperiment<T extends object>({ draft, keep }: Notebook, initial: T, valid: (o: T) => boolean) {
  const [data, set] = useState<T>(() => {
    try {
      const o = JSON.parse(draft?.['experiment.json'] || 'null')
      if (o && valid(o)) return o
    } catch {
      /* An incomplete experiment must not stop the rest of the lesson. */
    }
    return initial
  })
  function write(patch: Partial<T>) {
    const next = { ...data, ...patch }
    keep({ 'experiment.json': JSON.stringify(next) })
    set(next)
  }
  return [data, write] as const
}
