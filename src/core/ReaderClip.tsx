import { useState } from 'react'
import { clip } from './catalogue'
import { originals, intros } from './videos'
import { ClipPlayer } from './ClipPlayer'
import { faults } from './segment'
import './core.css'

// The optional, long-form reader reference stays external. Only the same
// approved interval as the student's exercise is eligible for in-page play.
export default function ReaderClip({ id }: { id: string }) {
  const c = clip(id)
  const [failed, setFailed] = useState(false)
  const active = !!c && !originals[id] && !faults(c).length
  return (
    <div className="readerCut" data-reader-intro={id}>
      {active && (
        <>
          <p>
            <strong>Short demonstration</strong> · {intros[id].watchFor.replaceAll('`', '')}
          </p>
          <ClipPlayer reader clip={c} onPhase={(state) => setFailed(state === 'failed')} />
        </>
      )}
      {(!active || failed) && (
        <p>Use the narrated diagram above or open the practical lesson for a worked demonstration.</p>
      )}
      <a href={'#/learn/' + id}>
        {active && !failed ? 'Skip to the practical lesson' : 'Open the MASC demonstration'} →
      </a>
    </div>
  )
}
