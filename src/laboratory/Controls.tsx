import { useEffect, useRef, useState } from 'react'
import {
  Check,
  ChevronDown,
  Clipboard,
  Download,
  Eraser,
  Maximize2,
  Minimize2,
  Timer,
  Lock,
  Unlock,
  X,
} from 'lucide-react'
import { controller, coaching } from './cruise'
import { download, pref, useStudent } from '../store'
import { task } from './curriculum'
import { guidance, quiet, speak } from './Guide'
import { walkthrough } from './practicum'
import type { Context } from './types'
import { round } from './engine'

export function Choice({
  label,
  value,
  options,
  change,
  caption,
}: {
  label: string
  value: string
  options: string[]
  change: (s: string) => void
  caption?: string
}) {
  return (
    <label className="choice">
      {caption || value}
      <ChevronDown />
      <select aria-label={label} value={value} onChange={(e) => change(e.target.value)}>
        {options.map((k) => (
          <option key={k}>{k}</option>
        ))}
      </select>
    </label>
  )
}
export function Split({
  axis,
  value,
  change,
  reset,
  low,
  high,
  title,
  reverse = false,
}: {
  axis: 'x' | 'y'
  value: number
  change: (n: number) => void
  reset: number
  low: number
  high: number
  title: string
  reverse?: boolean
}) {
  const drag = useRef<((e: React.PointerEvent) => void) | null>(null)
  const limit = (x: number) => change(Math.max(low, Math.min(high, x)))
  return (
    <div
      className={'grip ' + axis}
      aria-label={title}
      role="separator"
      aria-orientation={axis === 'x' ? 'vertical' : 'horizontal'}
      aria-valuenow={Math.round(value)}
      aria-valuemin={low}
      aria-valuemax={high}
      tabIndex={0}
      onPointerDown={(e) => {
        const bounds = e.currentTarget.parentElement!.parentElement!.getBoundingClientRect()
        const start = axis === 'x' ? e.clientX : e.clientY
        const factor = (reverse ? -100 : 100) / (axis === 'x' ? bounds.width : bounds.height)
        e.currentTarget.setPointerCapture(e.pointerId)
        drag.current = (ev) =>
          limit(value + ((axis === 'x' ? ev.clientX : ev.clientY) - start) * factor)
      }}
      onPointerMove={(e) => drag.current?.(e)}
      onLostPointerCapture={() => (drag.current = null)}
      onDoubleClick={() => change(reset)}
      onKeyDown={(e) => {
        const dir =
          e.key === 'ArrowRight' || e.key === 'ArrowDown'
            ? 1
            : e.key === 'ArrowLeft' || e.key === 'ArrowUp'
              ? -1
              : 0
        if (dir) {
          e.preventDefault()
          limit(value + (reverse ? -dir : dir) * 2)
        }
        if (e.key === 'Home') change(reset)
      }}
    />
  )
}
export function Console({
  ctx,
  jump,
  hide,
  max,
  toggle,
  help,
  changed,
  tab,
  select,
}: {
  ctx: Context
  jump: (s: string, n: number) => void
  hide: () => void
  max: boolean
  toggle: () => void
  help: string
  changed: boolean
  tab: string
  select: (s: string) => void
}) {
  const { tank, say, f, p } = ctx,
    [stamp, time] = useState(false),
    [lock, hold] = useState(false),
    [clear, erase] = useState<{ log: string; at: number }>(),
    box = useRef<HTMLElement>(null)
  const failure = ['Error', 'Interrupted'].includes(tank.status),
    connected = tank.frames.length > 0 && tank.log.startsWith('✓')
  const out =
    clear?.log === tank.log
      ? ''
      : tank.log +
        (connected
          ? '\nMASC-01 connected\nController ' +
            (tank.status === 'Running'
              ? 'running at ' + ctx.c.controlHz + ' Hz'
              : tank.status.toLowerCase())
          : '')
  const rows =
    tab === 'Console' || tab === 'Events' ? tank.logs.filter((row) => !clear || row.t > clear.at) : []
  const text = () => box.current?.innerText || ''
  useEffect(() => {
    erase(undefined)
  }, [tank.source, tab, tank.log])
  useEffect(() => {
    if (!lock && box.current) {
      const error = box.current.querySelector<HTMLElement>('.errorLink')
      box.current.scrollTop = failure
        ? error
          ? error.getBoundingClientRect().top -
            box.current.getBoundingClientRect().top +
            box.current.scrollTop -
            4
          : 0
        : box.current.scrollHeight
    }
  }, [lock, tank.logs, tank.log, tab])
  return (
    <>
      <div className="consolebar">
        <Choice
          label="Console view"
          value={tab}
          change={select}
          options={['Console', 'Variables', 'Events', 'Sensors']}
        />
        <button title="Collapse console" aria-label="Collapse console" onClick={hide}>
          <X />
        </button>
        <div className="dspace" />
        <div className="utilities">
          <button
            title="Clear console"
            aria-label="Clear console"
            onClick={() => {
              say('')
              erase({ log: tank.log, at: f.t })
            }}
          >
            <Eraser />
          </button>
          <button
            title="Copy output"
            aria-label="Copy output"
            onClick={() =>
              navigator.clipboard
                .writeText(text())
                .catch(() => say('Clipboard unavailable. Download the log instead.'))
            }
          >
            <Clipboard />
          </button>
          <button
            title="Timestamps"
            aria-label="Timestamps"
            aria-pressed={stamp}
            onClick={() => time(!stamp)}
          >
            <Timer />
          </button>
          <button
            title="Scroll lock"
            aria-label="Scroll lock"
            aria-pressed={lock}
            onClick={() => hold(!lock)}
          >
            {lock ? <Lock /> : <Unlock />}
          </button>
          <button
            title="Download logs"
            aria-label="Download logs"
            onClick={() => download('nautilus.log', text())}
          >
            <Download />
          </button>
          <button
            title="Expand or restore console"
            aria-label="Expand or restore console"
            onClick={toggle}
          >
            {max ? <Minimize2 /> : <Maximize2 />}
          </button>
        </div>
      </div>
      <section className="terminal" ref={box}>
        {help && <button onClick={() => say('')}>{help} ×</button>}
        {tab === 'Console' && (
          <>
            {changed && <div className="warn">Source changed · Build &amp; Run to deploy.</div>}
            {out.split('\n').map((s, i) => {
              const at = s.match(/([\w.]+\.(?:cpp|hpp|h)):(\d+):/),
                warn = s.includes('warning:')
              return (
                <div
                  key={i}
                  className={warn ? 'warn' : failure ? 'bad' : s.startsWith('✓') ? 'good' : ''}
                >
                  {stamp && s && '[0 s] '}
                  {at ? (
                    <button className="errorLink" onClick={() => jump(at[1], +at[2])}>
                      {s}
                    </button>
                  ) : s.startsWith('✓') ? (
                    <>
                      <Check />
                      {s.slice(2)}
                    </>
                  ) : (
                    s
                  )}
                </div>
              )
            })}
            {out && guidance(out) && <p>{guidance(out)}</p>}
            {out &&
              tank.reports.map((r, i) => (
                <p key={i} className={r.passed ? 'good' : 'bad'}>
                  {r.passed ? 'Pass' : 'Retry'} · Seed {r.seed} · {r.detail} / {r.expected}{' '}
                  {!r.passed && (
                    <>
                      {r.advice} <a href={'#/lesson/' + task(p.id).lesson}>Review lesson</a>
                    </>
                  )}
                </p>
              ))}
          </>
        )}
        {rows.map((m, i) => (
          <div key={i}>
            {stamp || tab === 'Events' ? round(m.t) + ' s · ' : ''}
            {m.boat ? 'B ▸ ' : ''}
            {m.msg}
          </div>
        ))}
        {['Variables', 'Sensors'].includes(tab) &&
          Object.entries(f)
            .filter(([k]) => tab === 'Variables' || k.endsWith('_OK'))
            .map(([k, v]) => (
              <div key={k}>
                {k}　{round(v)}
              </div>
            ))}
      </section>
    </>
  )
}
export function narrationSteps({ p }: Context) {
  return p.c.cruise ? coaching.map(([, a, b]) => a + '. ' + b) : walkthrough(task(p.id))
}
export function AudioPanel({
  ctx,
  explain,
  read,
}: {
  ctx: Context
  explain: () => void
  read: (n: number, all: boolean) => void
}) {
  const { pref: settings } = useStudent(),
    [voices, set] = useState<SpeechSynthesisVoice[]>([]),
    s = window.speechSynthesis
  useEffect(() => {
    if (!s) return
    const refresh = () => set(s.getVoices())
    refresh()
    s.addEventListener?.('voiceschanged', refresh)
    return () => s.removeEventListener?.('voiceschanged', refresh)
  }, [])
  if (!s) return <p>Speech unavailable in this browser. Open Guide to read the transcript.</p>
  return (
    <>
      <button className="dprimary" onClick={() => read(0, true)}>
        Read laboratory instructions
      </button>
      <button onClick={() => read(ctx.p.instruction?.[ctx.c.cruise ? 'cruise' : ctx.p.id] || 0, true)}>
        Read from current step
      </button>
      <button onClick={explain}>Explain selected code</button>
      <p className="reading">
        {narrationSteps(ctx)[ctx.p.instruction?.[ctx.c.cruise ? 'cruise' : ctx.p.id] || 0]}
      </p>
      <p />
      <button onClick={() => s.pause()}>Pause narration</button>
      <button onClick={() => s.resume()}>Resume narration</button>
      <button onClick={quiet}>Stop voice</button>
      <label>
        Voice
        <select value={settings.voice} onChange={(e) => pref({ voice: e.target.value })}>
          <option value="">System voice</option>
          {voices.map((v, i) => (
            <option key={i} value={v.voiceURI}>
              {v.name} · {v.lang}
            </option>
          ))}
        </select>
      </label>
      <label>
        Playback speed
        <select value={settings.rate} onChange={(e) => pref({ rate: Number(e.target.value) })}>
          {[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5].map((n) => (
            <option key={n} value={n}>
              {n}×
            </option>
          ))}
        </select>
      </label>
      <p>
        Voice settings apply to the next reading. Press Listen to hide this panel while narration
        continues.
      </p>
    </>
  )
}
export function PilotGuide({
  ctx,
  step,
  read,
}: {
  ctx: Context
  step: number
  read: (n: number, all: boolean) => void
}) {
  const k = Math.min(step, coaching.length - 1),
    [line, title, body] = coaching[k]
  return (
    <>
      <div className="dbar">
        <strong>
          {k + 1} / {coaching.length}　{title}
        </strong>
        <a href="#/lesson/f4">Control theory ↗</a>
      </div>
      <p>Hold a compass heading within 4° for five seconds. Start with the 75° approach at 1.5 m/s.</p>
      <p className="reading">{body}</p>
      <button disabled={!k} onClick={() => read(k - 1, false)}>
        Previous step
      </button>
      <button onClick={() => read(k, false)}>Show line {line}</button>
      <button onClick={() => speak(title + '. ' + body)}>Listen to step</button>
      <button
        disabled={k === coaching.length - 1}
        className="dprimary"
        onClick={() => read(k + 1, false)}
      >
        Next step →
      </button>
      <details>
        <summary>Hints and assessment</summary>
        <p>
          Use Run and debug → Assess to test two starting headings of 45° and 225°. Check the peak final
          error and the sign of the initial turn. If the curve is flat, inspect the RUDDER channel and
          confirm the compass is reporting. The controller in {controller} uses rudder degrees. The
          independent heading.cpp exercise uses a fraction of full travel.
        </p>
      </details>
      <p>
        Next, use the same controller with a varying setpoint or select the independent exercise to
        build one from scratch.
      </p>
      <button onClick={() => ctx.choose('depth')}>Next · Balance buoyancy</button>
      <button onClick={() => ctx.choose('scratch')}>Independent heading exercise</button>
    </>
  )
}
