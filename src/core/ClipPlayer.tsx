import { useEffect, useRef, useState } from 'react'
import { Play as PlayIcon, RotateCcw, ExternalLink } from 'lucide-react'
import { guard, playerErrors, stamp, usable, type Clip, type Play } from './segment'
import { signal } from '../store'
declare global {
  interface Window {
    YT?: any
    onYouTubeIframeAPIReady?: () => void
  }
}
let api: Promise<any> | undefined
function load() {
  return (api ??= new Promise((ok, fail) => {
    if (window.YT?.Player) return ok(window.YT)
    const before = window.onYouTubeIframeAPIReady
    const timer = setTimeout(() => stop('YouTube did not respond.'), 12000)
    function stop(text: string) {
      clearTimeout(timer)
      api = undefined
      fail(Error(text))
    }
    window.onYouTubeIframeAPIReady = () => {
      clearTimeout(timer)
      before?.()
      ok(window.YT)
    }
    const s = document.createElement('script')
    s.src = 'https://www.youtube.com/iframe_api'
    s.onerror = () => {
      s.remove()
      stop(navigator.onLine ? 'YouTube could not be reached.' : 'You are offline.')
    }
    document.head.append(s)
  }))
}
type Phase = 'idle' | 'loading' | 'playing' | 'paused' | 'ended' | 'failed'
export function ClipPlayer({ clip: c, onPlay }: { clip: Clip; onPlay?: (p: Play) => void }) {
  const [phase, set] = useState<Phase>('idle')
  const [error, fail] = useState('')
  const [now, at] = useState(c.start)
  const host = useRef<HTMLDivElement>(null)
  const live = useRef({ player: null as any, timer: 0, wait: 0, token: 0, log: null as Play | null, prev: null as number | null, clock: 0, early: 0 })
  const report = useRef(onPlay)
  report.current = onPlay
  function close(stop: Play['stop'], text?: string) {
    const s = live.current
    if (!s.log) return
    report.current?.({ ...s.log, stop, error: text })
    s.log = null
  }
  function teardown() {
    const s = live.current
    s.token++
    clearInterval(s.timer)
    clearTimeout(s.wait)
    try {
      s.player?.destroy()
    } catch {
      /* The frame may already be gone. */
    }
    s.player = null
    host.current?.replaceChildren()
  }
  function broken(text: string) {
    close('error', text)
    teardown()
    fail(text)
    set('failed')
  }
  useEffect(() => {
    const quiet = () => live.current.player?.pauseVideo?.()
    window.addEventListener('masc-unload-video', quiet)
    return () => {
      window.removeEventListener('masc-unload-video', quiet)
      close('left')
      teardown()
    }
  }, [c.id])
  function watch() {
    const s = live.current
    const t: number | undefined = s.player?.getCurrentTime?.()
    if (t === undefined || !s.log) return
    const running = s.player.getPlayerState() === 1
    if (running) {
      const act = guard(c, t)
      if (act === 'rewind') {
        // YouTube sometimes ignores the start time on the first load. Allow a moment, then move to the cut.
        s.early ||= performance.now()
        if (performance.now() - s.early > 900) {
          s.early = 0
          s.player.seekTo(c.start, true)
        }
        return
      }
      s.early = 0
      s.log.first ??= t
      if (s.prev !== null) {
        const moved = t - s.prev
        // Compare with real time, so a slow timer in a background tab is not mistaken for a jump.
        const most = ((performance.now() - s.clock) / 1000) * (s.player.getPlaybackRate?.() || 1) * 1.25 + 1
        if (moved < -0.5 || moved > most) s.log.seeks++
        else s.log.watched += Math.max(0, moved)
      }
      s.prev = s.log.last = t
      s.clock = performance.now()
      at(t)
      if (act === 'stop') {
        s.player.pauseVideo()
        clearInterval(s.timer)
        close('end')
        set('ended')
      }
    }
  }
  function begin(player: any) {
    const s = live.current
    s.log = { at: new Date().toISOString(), origin: location.origin, first: null, last: null, watched: 0, seeks: 0, stop: 'left' }
    s.prev = null
    s.early = 0
    clearInterval(s.timer)
    s.timer = window.setInterval(watch, 200)
    clearTimeout(s.wait)
    s.wait = window.setTimeout(() => {
      if (live.current.log && live.current.log.first === null) {
        close('stalled', 'The video did not start.')
        fail('The video did not start. YouTube may be asking you to sign in or to press play inside the video.')
      }
    }, 15000)
    player.loadVideoById({ videoId: c.v, startSeconds: c.start, endSeconds: c.end })
  }
  async function play() {
    const s = live.current
    signal('pause')
    fail('')
    if (s.player) {
      set('loading')
      begin(s.player)
      return
    }
    set('loading')
    const token = ++s.token
    try {
      const YT = await load()
      if (token !== s.token || !host.current) return
      const spot = document.createElement('div')
      host.current.replaceChildren(spot)
      const player = new YT.Player(spot, {
        width: '100%',
        height: '100%',
        videoId: c.v,
        playerVars: { playsinline: 1, rel: 0, origin: location.origin, start: c.start, end: c.end },
        events: {
          onReady: () => {
            if (token !== s.token) return
            player.getIframe()?.setAttribute('title', c.title)
            s.player = player
            begin(player)
          },
          onError: (e: { data: number }) => token === s.token && broken(playerErrors[e.data] ?? 'YouTube reported error ' + e.data + '.'),
          onStateChange: (e: { data: number }) => {
            if (token !== s.token) return
            if (e.data === 1) {
              signal('pause')
              fail('')
              set('playing')
            } else if (e.data === 2) set((p) => (p === 'ended' ? p : 'paused'))
            else if (e.data === 0) {
              watch()
              if (s.log) {
                clearInterval(s.timer)
                close('end')
              }
              set('ended')
            }
          },
        },
      })
    } catch (e) {
      if (token === s.token) broken((e as Error).message)
    }
  }
  if (!usable(c)) return null
  const length = c.end - c.start
  const open = phase !== 'idle' && phase !== 'failed'
  return (
    <div className="clip" data-phase={phase}>
      <div ref={host} className="clipFrame" hidden={!open} />
      <p className="clipFacts">
        <strong>{c.title}</strong>
        <span>
          {c.channel} · {stamp(c.start).replace(/^00:/, '')} to {stamp(c.end).replace(/^00:/, '')} · {length} seconds
        </span>
      </p>
      {open && (
        <progress max={length} value={Math.min(length, Math.max(0, now - c.start))} aria-label="Clip progress" />
      )}
      <div className="row">
        {c.embed !== false && (phase === 'idle' || phase === 'failed' || phase === 'ended') && (
          <button className={phase === 'idle' ? 'primary' : ''} onClick={play}>
            {phase === 'ended' ? <RotateCcw /> : <PlayIcon />}
            {phase === 'ended' ? 'Replay' : phase === 'failed' ? 'Try again' : 'Play clip'}
          </button>
        )}
        <a href={`https://www.youtube.com/watch?v=${c.v}&t=${c.start}s`} target="_blank" rel="noreferrer">
          Open on YouTube <ExternalLink size={14} />
        </a>
      </div>
      {c.embed === false && <p className="muted">Its owner only lets it play on YouTube. Stop at {stamp(c.end).replace(/^00:/, '')}.</p>}
      {error && (
        <p role="status" className="no">
          {error} You can keep going without it. The explanation below covers the same idea.
        </p>
      )}
    </div>
  )
}
