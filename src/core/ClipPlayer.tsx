import { useEffect, useRef, useState } from 'react'
import { Play as PlayIcon, RotateCcw, ExternalLink } from 'lucide-react'
import { faults, playerErrors, sourceUrl, stamp, usable, type Clip, type Play } from './segment'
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
type Props = { clip: Clip; reader?: boolean; onPlay?: (p: Play) => void; onPhase?: (phase: Phase) => void }
const time = (s: number) => stamp(Math.max(0, s)).replace(/^00:/, '')
export function ClipPlayer({ clip: c, onPlay, onPhase, reader }: Props) {
  const key = 'masc-video-' + [c.id, c.v, c.start, c.end].join('-')
  const [phase, set] = useState<Phase>('idle')
  const [error, fail] = useState('')
  const [now, at] = useState(() => {
    try {
      const stored = onPlay ? 0 : Number(localStorage.getItem(key))
      if (stored > c.start && stored < c.end - 1) return Math.floor(stored)
    } catch {
      /* a private session */
    }
    return c.start
  })
  const [rate, speed] = useState(1)
  const [endpoint, seen] = useState<Play>()
  const [ready, mark] = useState(false)
  const host = useRef<HTMLDivElement>(null)
  const live = useRef({
    player: null as any,
    timer: 0,
    wait: 0,
    token: 0,
    log: null as Play | null,
    prev: null as number | null,
    clock: 0,
    early: 0,
    movement: 0,
    sample: -1,
    saved: -1,
    paused: false,
    ended: false,
  })
  const report = useRef(onPlay)
  report.current = onPlay
  useEffect(() => onPhase?.(phase), [phase, onPhase])
  function remember(t: number) {
    const s = live.current
    if (report.current || s.saved === Math.floor(t)) return
    s.saved = Math.floor(t)
    try {
      localStorage.setItem(key, String(s.saved))
    } catch {
      /* still playable */
    }
  }
  function attempt(): Play {
    return {
      at: new Date().toISOString(),
      replayOf: phase === 'ended' ? endpoint?.at : undefined,
      origin: location.origin,
      route: location.pathname + location.hash,
      first: null,
      last: null,
      watched: 0,
      seeks: 0,
      stop: 'left',
      observedId: null,
      duration: null,
      playing: false,
      nearStart: 0,
      autoplayBlocked: false,
    }
  }
  function close(stop: Play['stop'], text?: string) {
    const s = live.current
    if (!s.log) return
    if (stop === 'error' || stop === 'stalled' || stop === 'sign-in') seen({ ...s.log, stop, error: text })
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
      /* a blocked frame might already be gone */
    }
    s.player = null
    host.current?.replaceChildren()
  }
  function broken(text: string, stalled = false) {
    close(stalled ? 'stalled' : 'error', text)
    teardown()
    mark(false)
    fail(text)
    set('failed')
  }
  function markSignIn() {
    // The IFrame API has no specific sign-in code. Only an explicit report counts.
    if (!report.current || !live.current.log) return
    const text = 'Reviewer saw a YouTube sign-in request. Playback is unverified.'
    live.current.log.signInReported = true
    close('sign-in', text)
    teardown()
    mark(false)
    fail(text)
    set('failed')
  }
  function pause() {
    const s = live.current
    s.paused = true
    s.player?.pauseVideo?.()
    if (s.player && !s.ended) set('paused')
  }
  useEffect(() => {
    const quiet = () => {
      const s = live.current
      // While the API or an advert is loading, pauseVideo may be ignored.
      if (reader || !s.player || (s.log && s.log.first === null)) {
        close('left')
        teardown()
        mark(false)
        set((p) => (p === 'loading' || p === 'playing' || p === 'paused' ? 'idle' : p))
      } else pause()
    }
    const offline = () => broken('You are offline.')
    window.addEventListener('masc-unload-video', quiet)
    window.addEventListener('offline', offline)
    return () => {
      window.removeEventListener('masc-unload-video', quiet)
      window.removeEventListener('offline', offline)
      close('left')
      teardown()
    }
  }, [c.id])
  function finish() {
    const s = live.current
    if (s.ended) return
    seen(s.log ? { ...s.log } : undefined)
    s.ended = true
    s.player?.pauseVideo()
    clearInterval(s.timer)
    close('end')
    // A paused iframe can buffer the unassigned remainder and emit an error
    // after the end. Retire this player and its callbacks before offering replay.
    teardown()
    mark(false)
    remember(c.start)
    at(c.end)
    set('ended')
  }
  function watch() {
    const s = live.current
    if (!s.player || !s.log) return
    const p = s.player
    const t = p.getCurrentTime() as number
    const state = p.getPlayerState()
    const id = p.getVideoData?.()?.video_id
    const duration = p.getDuration?.()
    const clock = performance.now()
    // This clock is only a failure detector. Only media time can finish an excerpt.
    if (state === 2 || s.paused || (state === 1 && Number.isFinite(t) && Math.abs(t - s.sample) > 0.035)) {
      s.movement = clock
      s.sample = t
    } else if (clock - s.movement > (s.log.first == null ? 75000 : 28000)) {
      broken('Playback stalled. Check the connection or the browser’s media permissions.', true)
      return
    }
    if (![1, 2, 0].includes(state) || !Number.isFinite(t)) {
      s.prev = null
      return
    }
    // YouTube may still be changing videos. Never take credit for an advert,
    // a buffering interval, or an unidentified playback clock.
    if (id && id !== c.v) {
      s.prev = null
      return
    }
    const identified = id === c.v && Number.isFinite(duration) && duration > 0
    if (state === 1 && s.log.playing && identified) {
      if ((p.getPlaybackRate?.() || 1) !== 1) s.log.rateChanged = true
      s.log.observedId = id
      s.log.duration = duration
      // The listing can round the runtime up. Keep the measured duration in
      // the failed attempt so a reviewer can choose a valid whole second.
      if (duration < c.end)
        return broken('The selected end is beyond this video. The player reports ' + duration.toFixed(3) + ' s.')
    }
    if (t < c.start - 0.15) {
      s.early ||= clock
      if (clock - s.early > 350) {
        s.early = 0
        p.seekTo(c.start, true)
        if (state === 2) p.pauseVideo()
      }
      return
    }
    s.early = 0
    if (state === 1 && s.log.playing && identified) {
      s.log.first ??= t
      if (s.prev !== null) {
        const moved = t - s.prev
        const most = Math.min(1.4, ((clock - s.clock) / 1000) * (p.getPlaybackRate?.() || 1) * 1.25 + 0.45)
        if (moved < -0.45 || moved > most) s.log.seeks++
        else if (moved > 0) {
          s.log.watched += moved
          if (s.prev >= c.start - 0.15 && t <= c.start + 6) s.log.nearStart += moved
        }
      }
      s.prev = t
      s.clock = clock
    }
    s.log.last = t
    if (t >= c.end - 0.05) return finish()
    remember(t)
    at(t)
  }
  function begin(from: number) {
    const s = live.current
    if (s.player && s.log?.playing) close('left')
    set('loading')
    at(from)
    s.log ??= attempt()
    seen(undefined)
    s.ended = s.paused = false
    s.prev = null
    s.sample = -1
    s.early = 0
    s.movement = performance.now()
    clearInterval(s.timer)
    s.timer = window.setInterval(watch, 120)
    s.player.loadVideoById({ videoId: c.v, startSeconds: from, endSeconds: c.end })
  }
  async function play(from: number) {
    const s = live.current
    signal('pause')
    fail('')
    s.log ??= attempt()
    const invalid = faults(c)
    if (invalid.length) return broken(invalid.join(' '))
    if (!navigator.onLine) return broken('You are offline.')
    if (!/^https?:$/.test(location.protocol)) return broken('YouTube needs an HTTP or HTTPS page with a referrer.')
    if (s.player) return begin(from)
    set('loading')
    const token = ++s.token
    try {
      const YT = await load()
      if (token !== s.token || !host.current) return
      const spot = document.createElement('div')
      host.current.replaceChildren(spot)
      s.wait = window.setTimeout(() => broken('The embedded player did not become ready.'), 25000)
      const player = new YT.Player(spot, {
        width: '100%',
        height: '100%',
        videoId: c.v,
        playerVars: {
          controls: 1,
          fs: 1,
          playsinline: 1,
          rel: 0,
          origin: location.origin,
          cc_lang_pref: 'en',
          cc_load_policy: 1,
          start: from,
          end: c.end,
        },
        events: {
          onReady: () => {
            if (token !== s.token) return
            clearTimeout(s.wait)
            player.getIframe()?.setAttribute('title', c.title)
            s.player = player
            mark(true)
            begin(from)
          },
          onAutoplayBlocked: () => {
            if (s.token !== token) return
            if (s.log) s.log.autoplayBlocked = true
            s.paused = true
            set('paused')
            fail('Press Play inside the YouTube player to give this browser permission.')
          },
          onPlaybackRateChange: (e: { data: number }) => token === s.token && speed(e.data),
          onError: (e: { data: number }) => {
            if (token !== s.token) return
            if (s.log) s.log.errorCode = e.data
            broken(playerErrors[e.data] ?? 'YouTube reported error ' + e.data + '.')
          },
          onStateChange: (e: { data: number }) => {
            if (token !== s.token || !s.player) return
            if (s.ended) {
              if (e.data === 1) s.player.pauseVideo()
              return
            }
            if (e.data === 1) {
              if (s.log) s.log.playing = true
              signal('pause')
              s.paused = false
              fail('')
              set('playing')
              watch()
            } else if (e.data === 2) {
              set('paused')
              watch()
            } else if (e.data === 0 && s.log?.first != null) {
              watch()
              if (s.log && Math.max(s.log.last ?? 0, s.prev ?? 0) >= c.end - 1.2) finish()
              else if (s.log) broken('YouTube ended before the assigned explanation finished.')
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
  const open = phase !== 'idle' && phase !== 'failed' && phase !== 'ended'
  return (
    <div
      className="clip"
      data-phase={phase}
      data-ready={ready}
      data-observed={endpoint?.last}
      data-video-id={(endpoint ?? live.current.log)?.observedId}
      data-duration={(endpoint ?? live.current.log)?.duration}
      data-playing={(endpoint ?? live.current.log)?.playing}
      data-near-start={(endpoint ?? live.current.log)?.nearStart}
      data-blocked={(endpoint ?? live.current.log)?.autoplayBlocked}
      data-watched={endpoint?.watched}
      data-seeks={endpoint?.seeks}
      data-time={now.toFixed(2)}
      data-source={c.v}
    >
      <div ref={host} className="clipFrame" hidden={!open} />
      <p className="clipFacts">
        <strong>{c.title}</strong>
        <span>
          {c.channel} · {time(c.start)} to {time(c.end)}
        </span>
      </p>
      <div className="filmTime">
        <progress max={length} value={Math.min(length, Math.max(0, now - c.start))} aria-label="Clip progress" />
        <span>
          {time(now - c.start)} / {time(length)}
        </span>
      </div>
      <div className="row">
        {c.embed !== false && !open && (
          <button
            className={phase === 'idle' ? 'primary' : ''}
            onClick={() => play(phase === 'ended' ? c.start : Math.floor(now))}
          >
            {phase === 'ended' ? <RotateCcw /> : <PlayIcon />}
            {phase === 'ended'
              ? 'Replay segment'
              : phase === 'failed'
                ? 'Try again'
                : reader
                  ? 'Watch here'
                  : 'Play clip'}
          </button>
        )}
        {phase === 'loading' && <span role="status">Waiting for the selected excerpt…</span>}
        {onPlay && open && <button onClick={markSignIn}>Record sign-in request</button>}
        {(phase === 'playing' || phase === 'paused') && (
          <>
            <button
              onClick={() => {
                if (phase === 'playing') pause()
                else {
                  signal('pause')
                  live.current.paused = false
                  live.current.player?.playVideo()
                }
              }}
            >
              {phase === 'playing' ? 'Pause video' : 'Resume video'}
            </button>
            <label>
              Speed{' '}
              <select
                aria-label="Video speed"
                value={rate}
                onChange={(e) => live.current.player?.setPlaybackRate?.(+e.target.value)}
              >
                {(live.current.player?.getAvailablePlaybackRates?.() || [0.5, 1, 1.5, 2]).map((v: number) => (
                  <option key={v} value={v}>
                    {v}×
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
        {ready && open && phase !== 'loading' && <button onClick={() => play(c.start)}>Restart</button>}
        <a href={sourceUrl(c.v!)} target="_blank" rel="noopener">
          Watch full video <ExternalLink size={14} />
        </a>
      </div>
      {open && <small>Use the player for available captions, volume and fullscreen.</small>}
      {c.embed === false && <p className="muted">Its owner only lets it play on YouTube. Stop at {time(c.end)}.</p>}
      {error && (
        <p role="status" className="no">
          {error}
        </p>
      )}
    </div>
  )
}
