import { useEffect, useRef, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { begin, enter, HOME, pack, play, save, type Entry, type Shell, type ShellTask, type Tool } from './shell'
import type { Files } from './lessons'
import type { Check } from './report'
import Editor from './Editor'
let worker: Worker | undefined
const stop = () => {
  worker?.terminate()
  worker = undefined
}
function ask(message: object, program = false): Promise<any> {
  const w = (worker ??= new Worker(new URL('./shell.worker.ts', import.meta.url), { type: 'module' }))
  return new Promise((resolve, fail) => {
    let timer = 0
    const end = (act: () => void) => {
      clearTimeout(timer)
      w.onmessage = w.onerror = null
      act()
    }
    const limit = (ms: number, why: string) => {
      clearTimeout(timer)
      timer = window.setTimeout(() => (stop(), end(() => fail(Error(why)))), ms)
    }
    limit(120000, 'The compiler took too long to start. Check your connection, then try again.')
    w.onerror = (e) => (stop(), end(() => fail(Error(e.message || 'This browser could not start the compiler.'))))
    w.onmessage = ({ data }) => {
      if (data.ready) limit(90000, 'The compiler took too long.')
      else if (data.started) limit(program ? 5000 : 90000, 'Stopped after 5 seconds. Look for a loop that never ends.')
      else if (data.failed) end(() => fail(Error(data.failed)))
      else end(() => resolve(data.done))
    }
    w.postMessage(message)
  })
}
const tool: Tool = {
  cc: (args, files) => ask({ args, files, url: new URL(import.meta.env.BASE_URL + 'toolchain-22-13/bundle.js', location.origin).href }),
  exec: (program, input) => ask({ program, input }, true).catch((e) => ({ out: e.message, code: 1 })),
}
const FILE = 'session.json'
function restore(draft: Files | undefined): Shell | undefined {
  try {
    const s = JSON.parse(draft![FILE])
    return s.tree && Array.isArray(s.log) && Array.isArray(s.repos) ? { ...s, open: undefined } : undefined
  } catch {
    return undefined
  }
}
export function Terminal({ t, draft, keep, onResult }: { t: ShellTask; draft?: Files; keep: (f: Files) => void; onResult: (c: Check[], f: Files) => void }) {
  const [s, show] = useState<Shell>()
  const [line, type] = useState('')
  const [busy, work] = useState('')
  const [back, recall] = useState(0)
  const [open, edit] = useState<string>()
  const input = useRef<HTMLInputElement>(null)
  const screen = useRef<HTMLDivElement>(null)
  const put = (next: Shell) => {
    show({ ...next })
    keep({ [FILE]: pack(next) })
  }
  async function fresh() {
    const n = begin(t)
    await play(n, t.before ?? [], tool)
    n.log = []
    edit(undefined)
    return n
  }
  useEffect(() => {
    let live = true
    const old = restore(draft)
    if (old) show(old)
    else void fresh().then((n) => live && show(n))
    return () => {
      live = false
      stop()
    }
  }, [])
  useEffect(() => {
    screen.current?.scrollTo(0, screen.current.scrollHeight)
  }, [s?.log.length, busy])
  if (!s) return <p>Starting the terminal…</p>
  const past = s.log.map((e) => e.line)
  async function go(e: React.FormEvent) {
    e.preventDefault()
    if (busy || !line.trim() || !s) return
    work(/\+\+|cmake --build|\bmake\b/.test(line) ? 'Compiling. The first time downloads the compiler, about 27 MB.' : 'Running')
    type('')
    recall(0)
    try {
      await enter(s, line, tool)
    } catch (x) {
      s.log.push({ at: s.cwd, line, out: (x as Error).message, code: 1 })
    }
    if (s.open) edit(s.open)
    else if (open && typeof s.tree[open] !== 'string') edit(undefined)
    put(s)
    work('')
    input.current?.focus()
  }
  async function submit() {
    if (!s || busy) return
    work('Checking')
    const copy = structuredClone(s)
    let list: Check[]
    try {
      list = await t.judge(copy, (l) => enter(copy, l, tool))
    } catch (x) {
      list = [{ name: 'The check could not finish', ok: false, detail: (x as Error).message, advice: 'Your files are safe. Submit again.' }]
    }
    work('')
    onResult(list, { [FILE]: pack(s) })
  }
  const prompt = (dir: string) => dir.replace(HOME, '~') + ' $'
  const name = open && (open.startsWith(s.cwd + '/') ? open.slice(s.cwd.length + 1) : open.replace(HOME, '~'))
  return (
    <>
      <div className="row bar2">
        <strong>Practice terminal</strong>
        <span className="grow" />
        <button disabled={!!busy} onClick={async () => put(await fresh())}>
          <RotateCcw /> Start again
        </button>
        <button className="primary" disabled={!!busy} onClick={submit}>Submit</button>
      </div>
      <p className="muted">Its files exist only in this page. The compiler is real. git, cmake and the small commands are imitations. Type <code>help</code> for a list.</p>
      <div className="term" onClick={() => !getSelection()?.toString() && input.current?.focus()}>
        <div ref={screen} className="screen" role="log" aria-label="Terminal output" tabIndex={0}>
          {s.log.map((e, i) => <Line key={i} e={e} prompt={prompt(e.at)} />)}
          {busy && <p>{busy}…</p>}
        </div>
        <form onSubmit={go} className="row">
          <label htmlFor="command">{prompt(s.cwd)}</label>
          <input
            id="command"
            ref={input}
            aria-label={'Command, in ' + prompt(s.cwd).slice(0, -2)}
            value={line}
            autoCapitalize="none"
            autoCorrect="off"
            autoComplete="off"
            spellCheck={false}
            onChange={(e) => type(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
              e.preventDefault()
              const n = Math.max(0, Math.min(past.length, back + (e.key === 'ArrowUp' ? 1 : -1)))
              recall(n)
              type(n ? past[past.length - n] : '')
            }}
          />
          <button disabled={!!busy}>Enter</button>
        </form>
      </div>
      {open && typeof s.tree[open] === 'string' && (
        <>
          <div className="row bar2">
            <strong>{name}</strong>
            <span className="muted">Saved as you type.</span>
            <span className="grow" />
            <button onClick={() => (edit(undefined), input.current?.focus())}>Close</button>
          </div>
          <Editor
            key={open}
            file={open.slice(open.lastIndexOf('/') + 1)}
            value={s.tree[open] as string}
            log={s.log.at(-1)?.out ?? ''}
            change={(v) => {
              if (v === s.tree[open]) return
              save(s, open, v)
              put(s)
            }}
            run={() => input.current?.focus()}
          />
        </>
      )}
    </>
  )
}
const Line = ({ e, prompt }: { e: Entry; prompt: string }) => (
  <div>
    <p className="typed">{prompt} {e.line}</p>
    {e.out && <pre>{e.out}</pre>}
  </div>
)
