import type { CoreLesson } from './lessons'
import { excerpt } from './recording'
import { get, signal } from '../store'
import { pronounce, splitText } from '../ui/Player'

// One utterance at a time. Some browser voices lose long queues or never send
// onend. A missing voice uses the same sentence as a timed caption.
export { sentences } from './speechPlan'
export const estimate = (text: string) => Math.max(1.8, text.trim().split(/\s+/).length * 0.45)
let owner: (() => void) | undefined
export function narrate(
  text: string,
  ended: () => void,
  silent: () => void,
  rate = get().pref.rate,
  lesson?: CoreLesson,
  offset = 0,
) {
  owner?.()
  signal('pause')
  signal('unload-video')
  const synth = window.speechSynthesis
  const pieces = splitText(pronounce(text.replaceAll('`', '')))
  let stopRecording: (() => void) | undefined
  let dead = false,
    timer = 0,
    index = 0
  const stop = () => {
    dead = true
    stopRecording?.()
    clearTimeout(timer)
    if (owner === stop) {
      owner = undefined
      synth?.cancel()
    }
  }
  owner = stop
  function next() {
    if (dead) return
    clearTimeout(timer)
    const piece = pieces[index++]
    if (!piece) {
      stop()
      ended()
      return
    }
    const duration = (estimate(piece) * 1000) / rate
    let complete = false
    function advance() {
      if (dead || complete) return
      complete = true
      clearTimeout(timer)
      timer = window.setTimeout(next, 30)
    }
    const fail = () => {
      if (dead || complete) return
      complete = true
      clearTimeout(timer)
      silent()
      timer = window.setTimeout(next, duration)
    }
    if (!synth || !window.SpeechSynthesisUtterance) return fail()
    try {
      const pref = get().pref
      const u = new SpeechSynthesisUtterance(piece)
      u.rate = rate
      u.volume = pref.volume
      u.pitch = pref.pitch
      u.voice = synth.getVoices().find((v) => v.voiceURI === pref.voice || v.name === pref.voice) ?? null
      u.lang = u.voice?.lang || 'en-NZ'
      u.onend = advance
      u.onerror = fail
      timer = window.setTimeout(
        () => {
          if (dead || complete) return
          complete = true
          silent()
          synth.cancel()
          next()
        },
        duration * 1.6 + 3300,
      )
      synth.resume()
      synth.speak(u)
    } catch {
      fail()
    }
  }
  if (lesson)
    stopRecording = excerpt(
      lesson,
      text,
      rate,
      offset,
      () => {
        if (!dead) {
          stop()
          ended()
        }
      },
      next,
    )
  if (!stopRecording) next()
  return stop
}
