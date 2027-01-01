import { useState } from 'react'
import list from './explainers.json'
import './explainer.css'
type Short = { title: string; steps: string[][]; ask: string; answers: string[]; right: number; why: string; compass?: number[] }
const all = list as Record<string, Short>
const Compass = ({ at }: { at: number }) => (
  <svg viewBox="0 0 60 60" aria-hidden="true">
    <circle cx="30" cy="30" r="28" />
    <text x="30" y="13" textAnchor="middle">N</text>
    <path d="M30 15l6 24-6-4-6 4z" transform={`rotate(${at} 30 30)`} />
  </svg>
)
/** The 16 short explainers made before this course, each kept under its original lesson ID. They are not clips and are never counted as clips. */
export function Explainer({ id, open = false }: { id: string; open?: boolean }) {
  const e = all[id]
  const [shown, show] = useState(open)
  const [pick, choose] = useState<number>()
  if (!e) return null
  return (
    <details className="explainer" open={shown} onToggle={(v) => show(v.currentTarget.open)}>
      <summary>In three steps: {e.title.toLowerCase()}</summary>
      <ol>
        {e.steps.map(([name, text], i) => (
          <li key={name + i}>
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
          <button key={a} aria-pressed={pick === i} className={pick === i ? (i === e.right ? 'right' : 'wrong') : ''} onClick={() => choose(i)}>{a}</button>
        ))}
      </div>
      <p role="status">{pick !== undefined && (pick === e.right ? 'Yes. ' : 'Not that one. ') + e.why}</p>
    </details>
  )
}
