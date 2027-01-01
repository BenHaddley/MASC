import { useEffect, useRef, useState } from 'react'
import type { Snapshot } from './storage'
import type { Signals } from './program'
import type { Frame, Report, Log, Delta } from './engine'
import type { Point } from './model'
export type Action = 'Compile' | 'Run' | 'Assess' | 'Manual'
type Response = {
  metrics?: { bytes: number; calls: number; elapsed: number }
  finished?: boolean
  error?: string
  reports?: Report[]
  frames: Frame[]
  history: Frame[]
  logs: Log[]
  route: Point[]
  samples: Frame[]
  packets: Frame[]
}
type Live = {
  worker: Worker | null
  compiler: Worker | null
  metrics?: Response['metrics']
  compileMs?: number
  source?: Snapshot
  code?: WebAssembly.Module
  peerMod?: WebAssembly.Module
  warnings: string
  signature: string
  timer: number
  guard: number
  paused: boolean
  busy: boolean
  seq: number
  delta: Delta
  clock: number
  carry: number
}
export function useTank(onResult: (s: Snapshot, r: Report[]) => void) {
  const [status, set] = useState('Ready'),
    [log, message] = useState('Ready · Choose Manual or compile your C++.'),
    [frames, show] = useState<Frame[]>([]),
    [reports, report] = useState<Report[]>([]),
    [rate, speed] = useState(1)
  const [history, record] = useState<Frame[]>([]),
    [logs, append] = useState<Log[]>([]),
    [route, path] = useState<Point[]>([]),
    [samples, collect] = useState<Frame[]>([]),
    [packets, mail] = useState<Frame[]>([])
  const state = useRef<Live>({
    worker: null,
    compiler: null,
    signature: '',
    warnings: '',
    guard: 0,
    timer: 0,
    busy: false,
    paused: true,
    seq: 0,
    delta: {},
    clock: 0,
    carry: 0,
  }).current
  const until = useRef(0),
    tick = useRef(0)
  const factor = useRef(1)
  factor.current = rate
  function kill() {
    state.seq++
    state.worker?.terminate()
    state.worker = null
    clearTimeout(state.guard)
    clearTimeout(state.timer)
    state.busy = false
    state.paused = true
  }
  function stop() {
    kill()
    if (status === 'Compiling') {
      state.compiler?.terminate()
      state.compiler = null
    }
    set('Stopped')
  }
  useEffect(
    () => () => {
      kill()
      state.compiler?.terminate()
    },
    [],
  )
  function clear() {
    state.metrics = undefined
    state.compileMs = undefined
    show([])
    record([])
    append([])
    path([])
    report([])
    collect([])
    mail([])
  }
  function reset() {
    stop()
    until.current = 0
    clear()
    state.source = undefined
    set('Ready')
    message('Reset · Source retained.')
  }
  function update(patch: Delta) {
    if (patch.route) path(patch.route)
    Object.assign(state.delta, patch)
  }
  function send(payload: object, limit = 2200) {
    if (!state.worker || state.busy) return
    state.busy = true
    state.worker.postMessage({ ...payload, delta: state.delta })
    state.delta = {}
    state.guard = window.setTimeout(() => {
      kill()
      set('Interrupted')
      message('Execution time limit. Check for a loop that never exits. Your source has been retained.')
    }, limit)
  }
  function next() {
    if (state.paused || !state.worker) return
    const now = performance.now()
    state.carry += (Math.min(250, now - state.clock) * factor.current) / 50
    state.clock = now
    const n = Math.min(100, Math.floor(state.carry))
    if (n > 0 && !state.busy) {
      state.carry -= n
      send({ count: until.current > tick.current ? Math.min(n, until.current - tick.current) : n })
    }
    state.timer = window.setTimeout(next, 32)
  }
  function toggle() {
    if (!state.worker) return
    state.paused = !state.paused
    clearTimeout(state.timer)
    if (!state.paused) {
      state.clock = performance.now()
      next()
    }
    set(state.paused ? 'Paused' : 'Running')
  }
  function build(source: Snapshot, action: Action, manual?: Signals) {
    kill()
    const seq = state.seq,
      trial = { id: source.id, c: source.c }
    state.source = source
    state.delta = {}
    state.carry = 0
    tick.current = 0
    clear()
    function fail(s: string) {
      kill()
      message(s)
      set('Error')
    }
    function deploy(mod?: WebAssembly.Module) {
      if (action === 'Compile') {
        set('Compiled')
        return
      }
      const worker = (state.worker = new Worker(new URL('./runtime.worker.ts', import.meta.url), {
        type: 'module',
      }))
      const checking = action === 'Assess'
      set(checking ? 'Testing' : 'Compiling')
      state.guard = window.setTimeout(() => {
        if (seq === state.seq)
          fail('Could not load the simulation worker. Check the connection and retry.')
      }, 30000)
      worker.onerror = (e) => {
        if (seq === state.seq) fail(e.message || 'Runtime unavailable')
      }
      worker.onmessage = ({ data: r }: { data: Response | { ready: true } }) => {
        if (seq !== state.seq) return
        clearTimeout(state.guard)
        // Loading the runtime over the network must not consume the student's execution budget.
        if ('ready' in r) {
          send(
            {
              mod,
              peerMod: checking || manual ? undefined : state.peerMod,
              trial,
              manual,
              assess: checking,
              count: 1,
            },
            checking ? 12000 : 3000,
          )
          if (!checking) {
            set('Running')
            state.paused = false
            state.clock = performance.now()
            next()
          }
          return
        }
        state.busy = false
        if (r.error) {
          fail(r.error)
          return
        }
        if (r.reports) {
          kill()
          report(r.reports)
          onResult(source, r.reports)
          set(r.reports.every((r) => r.passed) ? 'Passed' : 'Retry')
          return
        }
        const previous = tick.current
        tick.current = Math.round(r.frames[0].t * 20)
        // A time already passed on this run still applies to the next build or restart.
        if (previous < until.current && tick.current >= until.current) {
          if (!state.paused) toggle()
        }
        state.metrics = r.metrics
        show(r.frames)
        path(r.route)
        if (r.history.length) record((h) => h.concat(r.history).slice(-7200))
        if (r.logs.length) append((l) => l.concat(r.logs).slice(-200))
        if (r.samples?.length) collect((s) => s.concat(r.samples).slice(-3600))
        if (r.packets?.length)
          mail((s) =>
            [...new Map(s.concat(r.packets).map((p) => [p.from + '-' + p.t, p])).values()].slice(-500),
          )
        if (r.finished) {
          kill()
          set('Finished')
        }
      }
    }
    if (action === 'Manual') {
      message('Manual hardware test · C++ disconnected')
      deploy()
      return
    }
    const partner = action === 'Run' && source.c.pair ? source.peer?.files : undefined
    const signature = JSON.stringify([source.files, partner, source.c.pilot, source.c.cruise])
    if (state.code && state.signature === signature) {
      message('✓ Build successful.' + state.warnings)
      deploy(state.code)
      return
    }
    set('Compiling')
    message('Clang C++17 · First build downloads about 26 MB. Cancel with Stop.')
    const began = performance.now()
    const w = (state.compiler ??= new Worker(new URL('./compiler.worker.ts', import.meta.url), {
      type: 'module',
    }))
    state.guard = window.setTimeout(() => {
      w.terminate()
      state.compiler = null
      fail('Compilation timed out. Check the connection or simplify the program.')
    }, 90000)
    w.onerror = (e) => {
      if (seq !== state.seq) return
      w.terminate()
      state.compiler = null
      fail(e.message || 'Compiler could not start.')
    }
    w.onmessage = ({ data }) => {
      if (seq !== state.seq) return
      clearTimeout(state.guard)
      state.compileMs = performance.now() - began
      if (data.error) {
        fail(data.error)
        return
      }
      state.signature = signature
      state.code = data.mod
      state.peerMod = data.peerMod
      state.warnings = data.log ? '\n' + data.log : ''
      message('✓ Build successful.' + state.warnings)
      deploy(data.mod)
    }
    w.postMessage({
      files: source.files,
      pilot: source.c.pilot,
      cruise: source.c.cruise,
      partner,
      url: new URL(import.meta.env.BASE_URL + 'toolchain-22-13/bundle.js', location.origin).href,
    })
  }
  return {
    metrics: state.metrics,
    compileMs: state.compileMs,
    breakpoint: until.current / 20,
    pauseAt: (seconds: number) => {
      until.current = Number.isFinite(seconds) ? Math.max(0, Math.round(seconds * 20)) : 0
    },
    status,
    log,
    reports,
    frames,
    logs,
    history,
    route,
    samples,
    packets,
    rate,
    speed,
    source: state.source,
    build,
    stop,
    reset,
    update,
    toggle,
    step: () => state.paused && send({ count: 1 }),
  }
}
export type Tank = ReturnType<typeof useTank>
