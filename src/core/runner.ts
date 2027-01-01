// One disposable worker per workspace. A hung program is stopped and the source is kept.
import { fingerprint, read, type Report } from './report.ts'
export type Outcome =
  | { kind: 'ran'; report: Report; key: string; log: string }
  | { kind: 'compile' | 'run' | 'stopped'; log: string; key: string }
function createRunner() {
  let worker: Worker | undefined
  let kind: 'cpp' | 'py' | undefined
  let warnings = { key: '', log: '' }
  function dispose() {
    worker?.terminate()
    worker = undefined
  }
  async function run(
    files: Record<string, string>,
    input: string,
    onStage: (s: string) => void,
    link: string[] = [],
  ): Promise<Outcome> {
    const key = await fingerprint(files)
    const wanted = files['main.py'] === undefined ? 'cpp' : 'py'
    if (kind !== wanted) dispose()
    kind = wanted
    const w = (worker ??=
      wanted === 'cpp'
        ? new Worker(new URL('./build.worker.ts', import.meta.url), { type: 'module' })
        : new Worker(new URL('./python.worker.ts', import.meta.url), { type: 'module' }))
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
      onStage(wanted === 'cpp' ? 'Compiling' : 'Starting Python')
      limit(
        120000,
        (wanted === 'cpp' ? 'The compiler' : 'Python') +
          ' took too long to start. Check your connection, then run again. Your code is saved.',
      )
      w.onerror = (e) => {
        dispose()
        finish({ kind: 'stopped', log: e.message || 'This browser could not start the program.', key })
      }
      w.onmessage = ({ data }) => {
        if (data.built) {
          warnings = { key, log: data.log }
          onStage('Running')
          limit(5000, 'Stopped after 5 seconds. Look for a loop that never ends. Your code is saved.')
        } else if (data.failed) finish({ kind: data.failed, log: data.log, key })
        else finish({ kind: 'ran', report: read(data.out), key, log: warnings.key === key ? warnings.log : '' })
      }
      const url = new URL(
        import.meta.env.BASE_URL + (wanted === 'cpp' ? 'toolchain-22-13/bundle.js' : 'toolchain-python-314-0-8/'),
        location.origin,
      ).href
      w.postMessage({ files, sources: ['main.cpp', ...link], url, input, key })
    })
  }
  return { run, dispose }
}
export const { run, dispose } = createRunner()
// A scratch build must not intercept messages or deadlines from the graded editor.
export const practiceRunner = createRunner()
