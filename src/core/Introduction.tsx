import { useEffect, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { clip } from './catalogue'
import type { CoreLesson } from './lessons'
import { intros, originals, specialist } from './videos'
import { sourceUrl } from './segment'
import { ClipPlayer } from './ClipPlayer'
import { Walkthrough } from './Walkthrough'
import { DepthReplay } from './DepthReplay'
import { signal } from '../store'

export function Introduction({ l, advance }: { l: CoreLesson; advance: () => void }) {
  const [online, set] = useState(navigator.onLine)
  const [phase, update] = useState<string>('idle')
  const [showDemo, toggle] = useState(false)
  const [finished, complete] = useState(false)
  const video = intros[l.id],
    cut = clip(l.id)!
  const available = online && video && !originals[l.id]
  const local = !available || phase === 'failed' || showDemo
  const ended = phase === 'ended' || finished
  useEffect(() => {
    function changed() {
      set(navigator.onLine)
    }
    window.addEventListener('online', changed)
    window.addEventListener('offline', changed)
    return () => {
      window.removeEventListener('online', changed)
      window.removeEventListener('offline', changed)
    }
  }, [])
  return (
    <section className="intro" aria-label="Video introduction">
      <h2>Video introduction</h2>
      <p className="watch">
        <strong>{local ? 'Look for' : 'Watch for'} </strong>
        {(local && !['masc-086', 'f4'].includes(l.id) ? specialist[l.id] || l.predict.ask : l.watch).replaceAll('`', '')}
      </p>
      {available && !showDemo && <ClipPlayer clip={cut} onPhase={update} />}
      {local && (
        <>
          {!online ? (
            <p role="status">Offline · Your saved lesson is available.</p>
          ) : (
            phase === 'failed' && <p>Continue with the built-in demonstration below.</p>
          )}
          {l.id === 'masc-086' ? <DepthReplay /> : <Walkthrough l={l} done={() => complete(true)} />}
        </>
      )}
      <div className="row introActions">
        <button
          className={ended ? 'primary' : 'link'}
          onClick={() => {
            signal('unload-video')
            signal('pause')
            advance()
          }}
        >
          {ended ? 'Continue to lesson' : 'Skip video'} <ArrowRight size={16} />
        </button>
        {available && phase !== 'failed' && (
          <button
            className="link"
            onClick={() => {
              signal('pause')
              signal('unload-video')
              toggle(!showDemo)
            }}
          >
            {showDemo ? 'Show YouTube' : 'Use MASC demo'}
          </button>
        )}
        {video && !online && (
          <a href={video.sourceUrl} target="_blank" rel="noopener">
            Watch full video
          </a>
        )}
      </div>
      {(!local || l.id === 'masc-086') && <p className="muted">{l.after.replaceAll('`', '')}</p>}
    </section>
  )
}
export function Further({ l }: { l: CoreLesson }) {
  const v = intros[l.id]
  if (!v || !(v.alternatives.length || (originals[l.id] && v.contentVerified))) return null
  return (
    <details>
      <summary>Further learning</summary>
      {originals[l.id] && v.contentVerified && (
        <p>
          Optional background ·{' '}
          <a href={sourceUrl(v.youtubeId, v.startSeconds)} target="_blank" rel="noopener">
            {v.creator} — {v.title}
          </a>
          . {l.after}
        </p>
      )}
      {v.alternatives.map((v) => (
        <p key={v.id}>
          <a href={sourceUrl(v.id)} target="_blank" rel="noopener">
            {v.reason}
          </a>
        </p>
      ))}
    </details>
  )
}
