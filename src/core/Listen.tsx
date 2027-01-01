import { useEffect, useRef, useState } from 'react'
import { Headphones, Pause, SkipBack, SkipForward } from 'lucide-react'
import { pronounce, splitText } from '../ui/Player'
import { get, signal } from '../store'
/** Reads the lesson text, pausing for the clip and stopping where the learner has to think or build. */
export function Listen({ root }: { root: React.RefObject<HTMLElement | null> }) {
  const [on, set] = useState(false)
  const [at, place] = useState(0)
  const s = useRef({ i: 0, token: 0, el: null as Element | null }).current
  const speech = typeof speechSynthesis === 'undefined' ? null : speechSynthesis
  const parts = () => [...(root.current?.querySelectorAll<HTMLElement>('[data-read],[data-stop]') ?? [])]
  function halt() {
    s.token++
    speech?.cancel()
    s.el?.classList.remove('speaking')
    set(false)
  }
  function say() {
    if (!speech) return
    halt()
    const list = parts()
    const el = list[s.i]
    if (!el) {
      s.i = 0
      place(0)
      return
    }
    if (el.dataset.stop !== undefined) {
      s.i++
      place(s.i)
      return
    }
    const token = s.token
    const p = get().pref
    signal('unload-video')
    s.el = el
    el.classList.add('speaking')
    if (p.scroll) el.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    set(true)
    const bits = splitText(pronounce(el.dataset.speech || el.textContent || ''))
    bits.forEach((text, n) => {
      const u = new SpeechSynthesisUtterance(text)
      u.rate = p.rate
      u.volume = p.volume
      u.pitch = p.pitch
      u.voice = speech.getVoices().find((v) => v.voiceURI === p.voice || v.name === p.voice) ?? null
      if (n === bits.length - 1)
        u.onend = () => {
          if (token !== s.token) return
          s.i++
          place(s.i)
          say()
        }
      speech.speak(u)
    })
  }
  const move = (d: number) => {
    s.i = Math.max(0, Math.min(parts().length - 1, s.i + d))
    place(s.i)
    if (on) say()
  }
  useEffect(() => {
    window.addEventListener('masc-pause', halt)
    return () => {
      window.removeEventListener('masc-pause', halt)
      halt()
    }
  }, [])
  if (!speech) return null
  return (
    <div className="row listen">
      <button onClick={() => (on ? halt() : say())}>
        {on ? <Pause /> : <Headphones />}
        {on ? 'Pause' : at ? 'Keep listening' : 'Listen'}
      </button>
      <button className="icon" aria-label="Previous paragraph" onClick={() => move(-1)}>
        <SkipBack />
      </button>
      <button className="icon" aria-label="Next paragraph" onClick={() => move(1)}>
        <SkipForward />
      </button>
    </div>
  )
}
