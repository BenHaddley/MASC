// One disposable worker per page. A hung program is stopped and the source is kept.
import { fingerprint, read, type Report } from './report.ts'
export type Outcome =
  | { kind: 'ran'; report: Report; key: string; log: string }
  | { kind: 'compile' | 'run' | 'stopped'; log: string; key: string }
let worker: Worker | undefined
let warnings = { key: '', log: '' }
export function dispose() {
  worker?.terminate()
  worker = undefined
}
export async function run(files: Record<string, string>, input: string, onStage: (s: string) => void, link: string[] = []): Promise<Outcome> {
  const key = await fingerprint(files)
  const w = (worker ??= new Worker(new URL('./build.worker.ts', import.meta.url), { type: 'module' }))
  return new Promise((resolve) => {
    let timer = 0
    const finish = (o: Outcome) => {
      clearTimeout(timer)
      w.onmessage = w.onerror = null
      resolve(o)
    }
    const limit = (ms: number, log: string) => {
      clearTimeout(timer)
      timer = window.setTimeout(() => {
        dispose()
        finish({ kind: 'stopped', log, key })
      }, ms)
    }
    onStage('Compiling')
    limit(120000, 'The compiler took too long. Check your connection, then run again. Your code is saved.')
    w.onerror = (e) => {
      dispose()
      finish({ kind: 'stopped', log: e.message || 'The compiler could not start.', key })
    }
    w.onmessage = ({ data }) => {
      if (data.built) {
        warnings = { key, log: data.log }
        onStage('Running')
        limit(5000, 'Stopped after 5 seconds. Look for a loop that never ends. Your code is saved.')
      } else if (data.failed) finish({ kind: data.failed, log: data.log, key })
      else finish({ kind: 'ran', report: read(data.out), key, log: warnings.key === key ? warnings.log : '' })
    }
    const url = new URL(import.meta.env.BASE_URL + 'toolchain-22-13/bundle.js', location.origin).href
    w.postMessage({ files, sources: ['main.cpp', ...link], url, input, key })
  })
}
