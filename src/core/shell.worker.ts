// Real Clang and real programs for the practice terminal.
import { execute } from './wasi.ts'
import type { Tree } from './shell.ts'
type Nest = { [name: string]: Nest | string | Uint8Array }
function nest(files: Tree) {
  const root: Nest = {}
  for (const [path, v] of Object.entries(files).sort(([a], [b]) => a.length - b.length)) {
    const names = path.split('/')
    const last = names.pop()!
    let dir = root
    for (const n of names) dir = (dir[n] ??= {}) as Nest
    dir[last] ??= v ?? {}
  }
  return root
}
function flat(n: Nest, at = ''): Record<string, string | Uint8Array> {
  return Object.assign({}, ...Object.entries(n).map(([k, v]) => (typeof v === 'string' || v instanceof Uint8Array ? { [at + k]: v } : flat(v, at + k + '/'))))
}
self.onmessage = async ({ data }) => {
  try {
    if (data.program) {
      self.postMessage({ started: true })
      self.postMessage({ done: await execute(await WebAssembly.compile(data.program), data.input) })
      return
    }
    const { runClang } = await import(/* @vite-ignore */ data.url)
    self.postMessage({ ready: true })
    const text = new TextDecoder()
    let log = ''
    const print = (b: Uint8Array | null) => void (b && log.length < 12000 && (log += text.decode(b)))
    try {
      const out = flat((await runClang(['clang++', ...(data.args[0] === '--version' ? [] : ['-fno-exceptions', '-fno-color-diagnostics']), ...data.args], nest(data.files), { stdout: print, stderr: print, decodeASCII: false, fetchProgress: () => {} })) ?? {})
      // Only what the compiler made. Source files come back unchanged.
      self.postMessage({ done: { log, out: Object.fromEntries(Object.entries(out).filter(([p, v]) => v instanceof Uint8Array && typeof data.files[p] !== 'string')) } })
    } catch (e) {
      self.postMessage({ done: { log: log || String(e) } })
    }
  } catch (e) {
    self.postMessage({ failed: String((e as Error).message ?? e) })
  }
}
