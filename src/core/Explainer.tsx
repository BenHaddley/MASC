import { lesson } from './lessons'
import { narrate } from './audio'
import { useState, useEffect, useRef } from 'react'
import list from './explainers.json' with { type: 'json' }
import './explainer.css'
type Short = { title: string; steps: string[][]; ask: string; answers: string[]; right: number; why: string; compass?: number[] }
const all = list as Record<string, Short>
const Compass = ({ at }: { at: number }) => (
  <svg viewBox="0 0 60 60" aria-hidden="true">
    <circle cx="30" cy="30" r="28" />
    <text x="30" y="13" textAnchor="middle">
      N
    </text>
    <path d="M30 15l6 24-6-4-6 4z" transform={`rotate(${at} 30 30)`} />
  </svg>
)
/** The 16 short explainers made before this course, each kept under its original lesson ID. They are not clips and are never counted as clips. */
export function Explainer({ id, open = false }: { id: string; open?: boolean }) {
  const e = all[id]
  const [shown, show] = useState(open)
  const [pick, choose] = useState<number>()
  const [at, step] = useState(0)
  const [playing, play] = useState(false)
  const [voice, speak] = useState(true)
  const own = useRef(false)
  useEffect(() => {
    const stop = () => {
      if (!own.current) play(false)
    }
    window.addEventListener('masc-pause', stop)
    window.addEventListener('masc-unload-video', stop)
    return () => {
      window.removeEventListener('masc-pause', stop)
      window.removeEventListener('masc-unload-video', stop)
    }
  }, [])
  useEffect(() => {
    if (!playing || !shown || !e) return
    const next = () => {
      if (at === 2) {
        play(false)
        step(3)
      } else step(at + 1)
    }
    if (!voice) {
      const t = setTimeout(next, 10000)
      return () => clearTimeout(t)
    }
    own.current = true
    const stop = narrate(e.steps[at].join('. '), next, () => {}, undefined, lesson(id))
    own.current = false
    return stop
  }, [at, playing, shown, voice, e])
  if (!e) return null
  return (
    <details
      className="explainer"
      open={shown}
      onToggle={(v) => {
        show(v.currentTarget.open)
        if (!v.currentTarget.open) play(false)
      }}
    >
      <summary>In three steps: {e.title.toLowerCase()}</summary>
      <div className="row">
        <button
          onClick={() => {
            if (at === 3) step(0)
            play(!playing)
          }}
        >
          {playing ? 'Pause' : at === 3 ? 'Replay steps' : at ? 'Resume steps' : 'Play steps'}
        </button>
        <button disabled={!at} onClick={() => step(at - 1)}>
          Previous step
        </button>
        <button
          disabled={at === 3}
          onClick={() => {
            if (at >= 2) play(false)
            step(at + 1)
          }}
        >
          {at >= 2 ? 'Quick check' : 'Next step'}
        </button>
        <label>
          <input type="checkbox" checked={voice} onChange={(ev) => speak(ev.target.checked)} /> Narration
        </label>
      </div>
      <ol>
        {e.steps.map(([name, text], i) => (
          <li key={name + i} className={at === i ? 'currentStep' : ''}>
            {e.compass && <Compass at={e.compass[i]} />}
            <p data-read={shown ? 'prose' : undefined}>
              <strong>{name}</strong>
              <span>{text}</span>
            </p>
          </li>
        ))}
      </ol>
      <p>{e.ask}</p>
      <div className="stack">
        {e.answers.map((a, i) => (
          <button
            key={a}
            aria-pressed={pick === i}
            className={pick === i ? (i === e.right ? 'right' : 'wrong') : ''}
            onClick={() => choose(i)}
          >
            {a}
          </button>
        ))}
      </div>
      <p role="status">{pick !== undefined && (pick === e.right ? 'Yes. ' : 'Not that one. ') + e.why}</p>
    </details>
  )
}
