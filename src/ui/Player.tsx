import { useEffect, useRef, useState } from 'react'
import {
  Play,
  Pause,
  Square,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Headphones,
  SlidersHorizontal,
  AudioLines,
  BookOpen,
  RotateCcw,
} from 'lucide-react'
import { get, go, pref, save, signal, useStudent } from '../store'
import { href, lessons, pad, type Lesson } from '../course'
import { Flag, Slider, time, Modal } from './common'

export function pronounce(t: string) {
  return t
    .replace(/MOOS-IvP/gi, 'moose I V P')
    .replace(/MOOSDB/gi, 'moose D B')
    .replace(/MOOS/gi, 'moose')
    .replace(/\bIvP\b/g, 'I V P')
    .replace(/\b(AUV|USV|ROV|UUV|GPS|CTD|UDP|PID|RMS|GUI|UTC|DCCL|ROC|IP|JSON|CLI|CMake)\b/g, (m) =>
      m === 'CMake' ? 'C Make' : m.split('').join(' '),
    )
    .replace(/C\+\+/g, 'C plus plus')
    .replace(/°C/g, ' degrees Celsius')
    .replace(/°/g, ' degrees')
    .replace(/\bm\/s\b/g, 'metres per second')
    .replace(/(\d) m\b/g, '$1 metres')
    .replace(/(\d) s\b/g, '$1 seconds')
    .replace(/uXMS/g, 'you X M S')
    .replace(/pXRelay/g, 'P X relay')
    .replace(/uPokeDB/g, 'you poke D B')
    .replace(/pAntler/g, 'P antler')
    .replace(/\bHz\b/g, 'hertz')
    .replace(/\.bhv\b/g, ' behaviour file')
    .replace(/\.moos\b/g, ' moose file')
}
type Part = { el: HTMLElement; text: string; words: number; scene?: number }
export function splitText(t: string) {
  const out: string[] = []
  for (let rest = t.trim(); rest;) {
    if (rest.length <= 152) {
      out.push(rest)
      break
    }
    const opts = [...rest.slice(0, 152).matchAll(/[.?!,]\s/g)]
    const split = opts.at(-1)?.index ?? -1
    let n = split >= 50 ? split + 1 : rest.lastIndexOf(' ', 150)
    if (n < 1) n = 150
    out.push(rest.slice(0, n))
    rest = rest.slice(n).trim()
  }
  return out
}
const speech =
  typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window
    ? window.speechSynthesis
    : null
let queueNext: 'resume' | 'start' | false = false
export function playLesson(l: Lesson, fromStart = false) {
  if (location.hash === href(l)) signal('play')
  else {
    queueNext = fromStart ? 'start' : 'resume'
    go(href(l))
  }
}
export function ReaderSettings() {
  const { pref: p } = useStudent()
  return (
    <div className="stack">
      <Slider
        label="Text size"
        value={p.size}
        min={15}
        max={28}
        unit=" px"
        on={(v) => pref({ size: v })}
      />
      <Slider
        label="Line spacing"
        value={p.leading}
        min={1.4}
        max={2.4}
        step={0.05}
        on={(v) => pref({ leading: v })}
      />
      <Slider
        label="Reading width"
        value={p.width}
        min={470}
        max={930}
        step={10}
        unit=" px"
        on={(v) => pref({ width: v })}
      />
      <Flag label="High contrast" checked={p.contrast} on={(v) => pref({ contrast: v })} />
    </div>
  )
}
export default function Player({ lesson: l, inside }: { lesson: Lesson; inside: boolean }) {
  const user = useStudent(),
    p = user.pref
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const [status, setStatus] = useState<'playing' | 'paused' | 'stopped'>('stopped')
  const [open, setOpen] = useState(false),
    [alert, warn] = useState('')
  const [total, count] = useState(0),
    [index, at] = useState(0),
    [seconds, duration] = useState(0)
  const api = useRef({
    start: (_i?: number) => {},
    pause: () => {},
    stop: () => {},
    move: (_: number) => {},
    change: (_: number) => {},
    selected: () => {},
  })
  useEffect(() => {
    if (!speech) return
    function refresh() {
      setVoices(speech!.getVoices())
    }
    refresh()
    speech.addEventListener?.('voiceschanged', refresh)
    return () => speech.removeEventListener?.('voiceschanged', refresh)
  }, [])
  useEffect(() => {
    let parts: Part[] = [],
      i = get().positions[l.id] || 0,
      token = 0,
      timer = 0,
      playing = false,
      active: HTMLElement | undefined,
      utter: SpeechSynthesisUtterance | undefined
    let stepDemo: ((n: number) => void) | undefined
    let manual = false,
      custom = false,
      extra: Part[] = []
    let followAfter = 0
    const holdScroll = () => {
      followAfter = Date.now() + 6000
    }
    const userScroll = ['wheel', 'touchmove', 'pointerdown']
    for (const k of userScroll) window.addEventListener(k, holdScroll, { passive: true })
    function clear() {
      signal('hold')
      ++token
      clearTimeout(timer)
      if (utter) {
        utter.onend = utter.onerror = null
        utter = undefined
      }
      speech?.cancel()
      playing = false
      active?.classList.remove('speaking')
    }
    function stop() {
      clear()
      custom = false
      stepDemo = undefined
      setStatus('stopped')
    }
    function pause() {
      if (playing) {
        clear()
        setStatus('paused')
      }
    }
    function scan() {
      const opts = get().pref
      const nodes = [...document.querySelectorAll<HTMLElement>('article [data-read]')]
      parts = nodes.flatMap((el) => {
        const k = el.dataset.read
        if (
          (k === 'code' && opts.skipCode) ||
          (k === 'equation' && opts.skipEquation) ||
          (k === 'ref' && opts.skipRefs) ||
          (k === 'url' && opts.skipUrl)
        )
          return []
        let txt = el.dataset.speech || el.textContent || ''
        if (opts.skipUrl) txt = txt.replace(/https?:\/\/\S+/g, '')
        if (k !== 'code') txt = pronounce(txt)
        return splitText(txt).map((text) => ({ el, text, words: text.split(/\s+/).length }))
      })
      i = Math.min(i, Math.max(0, parts.length - 1))
      count(parts.length)
      at(i)
      duration((parts.reduce((n, x) => n + x.words, 0) * 60) / 155)
    }
    function remember(done = false) {
      const u = get()
      at(i)
      save({
        positions: { ...u.positions, [l.id]: i },
        listen: { ...u.listen, [l.id]: done ? 1 : i / Math.max(1, parts.length) },
      })
    }
    function speak(retry = 0) {
      const part = custom ? extra[0] : parts[i]
      if (!part) {
        stop()
        return
      }
      const opts = get().pref
      active?.classList.remove('speaking')
      active = part.el
      active.classList.add('speaking')
      if (active.dataset.scene !== undefined) signal('scene', Number(active.dataset.scene))
      if (opts.scroll && !custom && Date.now() >= followAfter) {
        const box = active.getBoundingClientRect()
        const target = active.closest('.flow') || active
        if (active.hidden || box.top < 105 || box.bottom > window.innerHeight - 115)
          target.scrollIntoView({ block: 'center', behavior: 'instant' })
      }
      if (!custom) remember()
      else stepDemo?.(part.scene ?? 0)
      const id = ++token
      const next = () => {
        if (token !== id) return
        ++token
        clearTimeout(timer)
        if (custom) {
          extra.shift()
          if (extra.length) speak()
          else stop()
          return
        }
        if (i + 1 < parts.length) {
          i++
          speak()
          return
        }
        remember(true)
        stop()
        const after = lessons[l.idx + 1]
        if (after && get().pref.auto) playLesson(after, true)
      }
      if (manual) {
        timer = window.setTimeout(next, Math.max(1150, (part.words * 60000) / 155 / opts.rate))
        return
      }
      const u = (utter = new SpeechSynthesisUtterance(part.text))
      u.voice = speech!.getVoices().find((v) => v.voiceURI === opts.voice) ?? null
      u.lang = u.voice?.lang || 'en-NZ'
      u.rate = opts.rate
      u.volume = opts.volume
      u.pitch = opts.pitch
      u.onend = next
      const recover = () => {
        if (token !== id) return
        ++token
        clearTimeout(timer)
        speech?.cancel()
        if (retry < 1) {
          timer = window.setTimeout(() => speak(1), 220)
        } else {
          warn(
            'Voice unavailable. Continuing in silent read-along mode. Choose another voice in settings.',
          )
          manual = true
          speak()
        }
      }
      u.onerror = recover
      timer = window.setTimeout(recover, Math.max(14000, (part.words * 900 + 3500) / opts.rate))
      try {
        speech!.resume()
        speech!.speak(u)
      } catch {
        recover()
      }
    }
    function start(n?: number, selection?: string) {
      if (!inside) {
        playLesson(l, n === 0)
        return
      }
      if (custom && n === undefined && !selection && extra.length) {
        clear()
        signal('unload-video')
        playing = true
        setStatus('playing')
        speak()
        return
      }
      clear()
      scan()
      followAfter = 0
      warn('')
      signal('unload-video')
      if (n !== undefined) i = Math.max(0, Math.min(n, parts.length - 1))
      else if ((get().listen[l.id] ?? 0) >= 1) i = 0
      manual = !speech || get().pref.manual
      custom = !!selection
      stepDemo = undefined
      if (selection && parts.length)
        extra = splitText(pronounce(selection)).map((text) => ({
          el: parts[i].el,
          text,
          words: text.split(/\s+/).length,
        }))
      playing = true
      setStatus('playing')
      speak()
    }
    function jump(n: number) {
      if (!inside) {
        go(href(l))
        return
      }
      const was = playing
      clear()
      custom = false
      stepDemo = undefined
      i = Math.max(0, Math.min(n, parts.length - 1))
      remember()
      if (was) start(i)
      else {
        active = parts[i]?.el
        if (active?.dataset.scene !== undefined) signal('scene', Number(active.dataset.scene))
        active?.classList.add('speaking')
        ;(active?.closest('.flow') || active)?.scrollIntoView({ block: 'center' })
        setStatus('paused')
      }
    }
    function move(delta: number) {
      let j = i
      if (delta === 1) {
        while (j < parts.length && parts[j]?.el === parts[i]?.el) j++
      } else {
        while (j > 0 && parts[j - 1].el === parts[j]?.el) j--
        j = Math.max(j - 1, 0)
        while (j > 0 && parts[j - 1].el === parts[j]?.el) j--
      }
      jump(j)
    }
    function selected() {
      const s = window.getSelection()?.toString().trim()
      if (s) start(undefined, s)
      else warn('Select some lesson text first, then press Read selection.')
    }
    const from = (e: Event) => {
      scan()
      const detail = (e as CustomEvent).detail as HTMLElement
      const idx = parts.findIndex(
        (x) =>
          x.el === detail ||
          detail.contains(x.el) ||
          Boolean(detail.compareDocumentPosition(x.el) & Node.DOCUMENT_POSITION_FOLLOWING),
      )
      if (idx >= 0) start(idx)
    }
    const update = () => {
      const was = playing
      scan()
      if (was) start(i)
    }
    const demo = (e: Event) => {
      const { steps, step } = (e as CustomEvent).detail as { steps: string[]; step: (i: number) => void }
      clear()
      signal('unload-video')
      stepDemo = step
      custom = true
      manual = !speech || get().pref.manual
      playing = true
      extra = steps.flatMap((line, scene) =>
        splitText(pronounce(line)).map((text) => ({
          text,
          scene,
          words: text.split(/\s+/).length,
          el: document.querySelector<HTMLElement>('.flow')!,
        })),
      )
      setStatus('playing')
      speak()
    }
    const read = () => start()
    const visibility = () => {
      if (!document.hidden && playing && !manual && speech?.paused) speech.resume()
    }
    api.current = { start, pause, stop, move, change: jump, selected }
    scan()
    const events: Record<string, EventListener> = {
      'masc-demo': demo,
      'masc-read': from,
      'masc-play': read,
      'masc-selection': selected,
      'masc-pause': pause,
      'masc-update': update,
    }
    for (const key in events) window.addEventListener(key, events[key])
    document.addEventListener('visibilitychange', visibility)
    if (inside && queueNext) {
      const fromStart = queueNext === 'start'
      queueNext = false
      start(fromStart ? 0 : undefined)
    }
    return () => {
      clear()
      for (const k of userScroll) window.removeEventListener(k, holdScroll)
      for (const k in events) window.removeEventListener(k, events[k])
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [l.id, inside])
  const preferencesReady = useRef(false)
  useEffect(() => {
    if (preferencesReady.current) signal('update')
    preferencesReady.current = true
  }, [p.voice, p.pitch, p.volume, p.rate, p.manual, p.skipCode, p.skipRefs, p.skipEquation, p.skipUrl])
  const playing = status === 'playing',
    elapsed = inside ? user.listen[l.id] || 0 : 0
  const est = (inside ? seconds : (l.raw.split(/\s+/).length * 60) / 155) / p.rate
  const toggle = () => (playing ? api.current.pause() : api.current.start())
  return (
    <>
      <div className="player" aria-label="Narration controls">
        {alert && (
          <button className="alert" onClick={() => warn('')}>
            {alert} ×
          </button>
        )}
        <a className="track" href={href(l)}>
          <span className="phone">
            <Headphones size={20} />
          </span>
          <div>
            <small>
              {p.manual || !speech
                ? 'Read along'
                : playing
                  ? 'Now playing'
                  : status === 'paused'
                    ? 'Paused'
                    : 'Lesson audio'}{' '}
              · {pad(l.mod)}
            </small>
            <strong>{l.title}</strong>
          </div>
        </a>
        <div className="transport">
          <button
            className="icon"
            disabled={!inside}
            title="Previous paragraph"
            aria-label="Previous paragraph"
            onClick={() => api.current.move(-1)}
          >
            <SkipBack size={18} />
          </button>
          <button
            className="play"
            title={playing ? 'Pause' : status === 'paused' ? 'Resume' : 'Play lesson'}
            aria-label={playing ? 'Pause' : status === 'paused' ? 'Resume' : 'Play lesson'}
            onClick={toggle}
          >
            {playing ? <Pause size={19} fill="currentColor" /> : <Play size={19} fill="currentColor" />}
          </button>
          <button
            className="icon"
            disabled={!inside}
            title="Next paragraph"
            aria-label="Next paragraph"
            onClick={() => api.current.move(1)}
          >
            <SkipForward size={18} />
          </button>
          {inside && (
            <button className="icon stop" aria-label="Stop" onClick={() => api.current.stop()}>
              <Square size={15} />
            </button>
          )}
        </div>
        <div className="progressAudio">
          <span>{time(est * elapsed)}</span>
          <input
            type="range"
            aria-label="Listening position"
            min="0"
            max={Math.max(1, total - 1)}
            disabled={!inside}
            value={index}
            onChange={(e) => api.current.change(+e.target.value)}
          />
          <span>{time(est)}</span>
        </div>
        <div className="row audioOptions">
          <select
            value={p.rate}
            aria-label="Playback speed"
            onChange={(e) => pref({ rate: +e.target.value })}
          >
            {Array.from({ length: 9 }, (_, i) => (
              <option key={i} value={0.5 + i * 0.25}>
                {0.5 + i * 0.25}×
              </option>
            ))}
          </select>
          <button
            className="icon mute"
            aria-label={p.volume ? 'Mute' : 'Unmute'}
            onClick={() => pref({ volume: p.volume ? 0 : 1 })}
          >
            {p.volume ? <Volume2 /> : <VolumeX />}
          </button>
          <button
            className="icon"
            title="Listening settings"
            aria-label="Listening settings"
            onClick={() => setOpen(true)}
          >
            <SlidersHorizontal size={20} />
          </button>
        </div>
      </div>
      {open && (
        <Modal title="Listening settings" close={() => setOpen(false)}>
          <div className="stack">
            <div className="row">
              <button
                className="primary"
                onClick={() => {
                  setOpen(false)
                  api.current.start(0)
                }}
              >
                <RotateCcw />
                Read entire lesson
              </button>
              <button onClick={() => api.current.stop()}>
                <Square />
                Stop
              </button>
            </div>
            {!speech ? (
              <p>
                This browser has no speech engine. Use timed read-along or step through paragraphs
                manually.
              </p>
            ) : (
              <label>
                Voice
                <select value={p.voice} onChange={(e) => pref({ voice: e.target.value })}>
                  <option value="">System default · English</option>
                  {voices.map((v) => (
                    <option key={v.voiceURI} value={v.voiceURI}>
                      {v.name} · {v.lang}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <Slider
              label="Reading speed"
              value={p.rate}
              on={(v) => pref({ rate: v })}
              min={0.5}
              max={2.5}
              step={0.25}
              unit="×"
            />
            <Slider
              label="Volume"
              value={p.volume}
              on={(v) => pref({ volume: v })}
              min={0}
              max={1}
              step={0.05}
            />
            <Slider
              label="Pitch"
              value={p.pitch}
              on={(v) => pref({ pitch: v })}
              min={0.5}
              max={2}
              step={0.1}
            />
            <div className="row">
              <AudioLines />
              Estimated listening time {time(est)}
            </div>
            {(
              [
                ['auto', 'Continue to next lesson'],
                ['scroll', 'Scroll to highlighted paragraph'],
                ['manual', 'Silent read-along for practising aloud'],
                ['skipCode', 'Skip code'],
                ['skipEquation', 'Skip equations'],
                ['skipUrl', 'Skip URLs'],
                ['skipRefs', 'Skip references'],
              ] as const
            ).map(([k, v]) => (
              <Flag key={k} label={v} checked={p[k]} on={(value) => pref({ [k]: value })} />
            ))}
            <h3 className="row">
              <BookOpen />
              Reading preferences
            </h3>
            <ReaderSettings />
          </div>
        </Modal>
      )}
    </>
  )
}
