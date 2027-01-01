import { useEffect, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import {plan} from './calendar'
import { clip } from './catalogue'
import type { CoreLesson } from './lessons'
import { intros, originals, specialist } from './videos'
import { sourceUrl, stamp } from './segment'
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
      <div className="watchLog">
        <span>{plan(l.id).mission}</span>
        <p className="watch"><strong>{local?'Look for':'Watch for'} </strong>{plan(l.id).watch}</p>
      </div>
      {available && !showDemo && <ClipPlayer clip={cut} onPhase={update} />}
      {available && !showDemo && (phase === 'loading' || phase === 'paused') && (
        <p className="muted">If YouTube asks you to sign in, choose <strong>Use MASC demo</strong> to keep learning here. Your code and progress stay in place.</p>
      )}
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
      <details className="bridge"><summary>How this connects to Nautilus</summary>
       <p>{(local && !['masc-086','f4'].includes(l.id) ? specialist[l.id] || l.predict.ask : l.watch).replaceAll('`','')}</p>
       {(!local || l.id === 'masc-086') && <p className="muted">{l.after.replaceAll('`','')}</p>}
      </details>
    </section>
  )
}
export function Further({ l }: { l: CoreLesson }) {
  const v = intros[l.id]
  if (!v || !(v.followUp || v.alternatives.length || (originals[l.id] && v.contentVerified))) return null
  const pause = () => {
    signal('pause')
    signal('unload-video')
  }
  return (
    <details>
      <summary>Further learning</summary>
      {v.followUp && (
        <p>
          {v.followUp.question}{' '}
          <a href={sourceUrl(v.youtubeId, v.followUp.start)} target="_blank" rel="noopener" onClick={pause}>
            {v.creator} · Open on YouTube at {stamp(v.followUp.start).replace(/^00:/, '')}
          </a>
        </p>
      )}
      {originals[l.id] && v.contentVerified && (
        <p>
          Optional background ·{' '}
          <a href={sourceUrl(v.youtubeId, v.startSeconds)} target="_blank" rel="noopener" onClick={pause}>
            {v.creator} — {v.title}
          </a>
          . {l.after}
        </p>
      )}
      {v.alternatives.map((v) => (
        <p key={v.id}>
          <a href={sourceUrl(v.id)} target="_blank" rel="noopener" onClick={pause}>
            {v.reason}
          </a>
        </p>
      ))}
    </details>
  )
}
