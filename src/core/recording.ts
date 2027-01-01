import { material } from './speechPlan'
import { authored, type CoreLesson } from './lessons'
import { get } from '../store'

// One decoded lesson at a time. A complete GET also works through the offline
// cache, including in browsers that play MP3s with multiple byte-range requests.
type Track = { id: string; file: Promise<{ src: string; cues: number[] }> }
let recent: Track | undefined, audio: HTMLAudioElement | undefined
function recording(id: string) {
  if (recent?.id === id) return recent.file
  const old = recent
  const base = import.meta.env.BASE_URL + 'narration/course/' + id
  async function load(ext: string) {
    const res = await fetch(base + ext)
    if (!res.ok) throw Error('Recording unavailable')
    return res
  }
  const file = Promise.all([load('.json').then((r) => r.json()), load('.mp3').then((r) => r.blob())]).then(([cues, bytes]) => {
    if (!Array.isArray(cues) || !bytes.size || bytes.type.startsWith('text/')) throw Error('Invalid recording')
    return { src: URL.createObjectURL(bytes), cues }
  })
  recent = { id, file }
  old?.file.then((v) => URL.revokeObjectURL(v.src)).catch(() => {})
  file.catch(() => {
    if (recent?.file === file) recent = undefined
  })
  return file
}

export function excerpt(lesson: CoreLesson, text: string, rate: number, offset: number, end: () => void, missing: () => void) {
  if (get().pref.voice) return
  const formula=lesson.equation?.[1]===text
  const lines = formula ? authored.flatMap(l=>l.equation?[l.equation[1]]:[]) : material(lesson)
  const index = lines.indexOf(text.replaceAll(String.fromCharCode(96), '').trim())
  if (index < 0) return
  const player = (audio ??= new Audio())
  let gone = false,
    tick = 0,
    timeout = 0,
    progress = 0
  function cancel() {
    if (gone) return
    gone = true
    clearInterval(tick)
    clearTimeout(timeout)
    player.onerror = player.onended = null
    player.pause()
  }
  function fallback() {
    if (gone) return
    cancel()
    missing()
  }
  function check() {
    clearTimeout(timeout)
    timeout = window.setTimeout(fallback, 6500)
  }
  check()
  recording(formula?'equations':lesson.id)
    .then(({ src, cues }) => {
      if (gone) return
      const from = cues[index],
        to = cues[index + 1]
      if (!(to > from) || cues.length !== lines.length + 1) return fallback()
      player.onerror = fallback
      if (player.src !== src) player.src = src
      player.volume = get().pref.volume
      player.playbackRate = rate
      progress = from + (to - from) * offset
      player.currentTime = progress
      const finish = () => {
        if (!gone) {
          cancel()
          end()
        }
      }
      player.onended = () => (player.currentTime >= to - 0.1 ? finish() : fallback())
      tick = window.setInterval(() => {
        if (player.seeking || gone) return
        if (player.currentTime >= to - 0.035) return finish()
        if (player.currentTime > progress + 0.1) {
          progress = player.currentTime
          check()
        }
      }, 30)
      return player.play()
    })
    .catch(fallback)
  return cancel
}
