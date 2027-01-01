import { execute } from './wasi.ts'
let last: { key: string; mod: WebAssembly.Module } | undefined
self.onmessage = async ({ data }) => {
  const { files, sources, url, input, key } = data
  try {
    if (last?.key !== key) {
      last = undefined
      const { runClang } = await import(/* @vite-ignore */ url)
      let log = ''
      const text = new TextDecoder()
      try {
        const out = await runClang(
          ['clang++', ...sources, '-std=c++17', '-O1', '-Wall', '-fno-exceptions', '-fno-color-diagnostics', '-o', 'a.wasm'],
          files,
          { stderr: (b: Uint8Array | null) => b && log.length < 12000 && (log += text.decode(b)), fetchProgress: () => {} },
        )
        last = { key, mod: await WebAssembly.compile(out['a.wasm']) }
      } catch (e) {
        self.postMessage({ failed: 'compile', log: log || String(e) })
        return
      }
      self.postMessage({ built: true, log })
    }
    self.postMessage({ done: true, ...(await execute(last!.mod, input)) })
  } catch (e) {
    self.postMessage({ failed: 'run', log: String((e as Error).message ?? e), out: (e as any).out })
  }
}
