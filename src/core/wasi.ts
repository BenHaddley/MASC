// The ten system calls a console program needs. No files, network or clock reach the program.
export class Exit extends Error {
  code: number
  constructor(code: number) {
    super('exit ' + code)
    this.code = code
  }
}
export function wasi(input: string, print: (s: string) => void, cap = 400000) {
  let memory: WebAssembly.Memory
  const view = () => new DataView(memory.buffer)
  const stdin = new TextEncoder().encode(input)
  const text = new TextDecoder()
  let at = 0
  let sent = 0
  const BADF = 8
  const env = {
    environ_get: () => 0,
    environ_sizes_get: (n: number, size: number) => {
      view().setUint32(n, 0, true)
      view().setUint32(size, 0, true)
      return 0
    },
    fd_close: () => 0,
    fd_fdstat_get: (fd: number, p: number) => {
      if (fd > 2) return BADF
      new Uint8Array(memory.buffer, p, 24).fill(0)
      view().setUint8(p, 2)
      view().setBigUint64(p + 8, 0xffffffffn, true)
      return 0
    },
    fd_prestat_get: () => BADF,
    fd_prestat_dir_name: () => BADF,
    fd_seek: () => 70,
    fd_read: (fd: number, iovs: number, count: number, out: number) => {
      if (fd) return BADF
      let n = 0
      for (let i = 0; i < count; i++) {
        const p = view().getUint32(iovs + 8 * i, true)
        const part = stdin.subarray(at, at + view().getUint32(iovs + 8 * i + 4, true))
        new Uint8Array(memory.buffer, p, part.length).set(part)
        at += part.length
        n += part.length
      }
      view().setUint32(out, n, true)
      return 0
    },
    fd_write: (fd: number, iovs: number, count: number, out: number) => {
      if (fd !== 1 && fd !== 2) return BADF
      let n = 0
      for (let i = 0; i < count; i++) {
        const p = view().getUint32(iovs + 8 * i, true)
        const len = view().getUint32(iovs + 8 * i + 4, true)
        print(text.decode(new Uint8Array(memory.buffer.slice(p, p + len)), { stream: true }))
        n += len
      }
      view().setUint32(out, n, true)
      if ((sent += n) > cap) throw Error('The program printed too much. Look for a loop that never ends.')
      return 0
    },
    proc_exit: (code: number) => {
      throw new Exit(code)
    },
  }
  return { env, attach: (m: WebAssembly.Memory) => (memory = m) }
}
export async function execute(mod: WebAssembly.Module, input: string) {
  let out = ''
  const host = wasi(input, (s) => (out += s))
  const inst = await WebAssembly.instantiate(mod, { wasi_snapshot_preview1: host.env })
  host.attach(inst.exports.memory as WebAssembly.Memory)
  let code = 0
  try {
    ;(inst.exports._start as () => void)()
  } catch (e) {
    if (!(e instanceof Exit)) throw Object.assign(e as Error, { out })
    code = e.code
  }
  return { out, code }
}
