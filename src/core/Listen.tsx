import { useEffect, useRef, useState } from 'react'
import { Headphones, Pause, SkipBack, SkipForward, RotateCcw } from 'lucide-react'
import { pref, save, get, useStudent } from '../store'
import { narrate } from './audio'
import type { CoreLesson } from './lessons'
import { row } from './catalogue'

function describe(selection: string, l: CoreLesson) {
  const line = selection.trim().slice(0, 220)
  if (!line) return 'Select a line in the editor first.'
  const rules: [RegExp, string][] = [
    [
      /std::hypot/,
      'This computes a straight-line distance by taking the square root of the sum of squares. Negative offsets still contribute a positive square.',
    ],
    [
      /remainder/,
      'This finds the signed residual after removing whole turns. The shorter way from 350 degrees to 10 degrees is plus 20 degrees.',
    ],
    [/getHeading/, 'Read the latest measured compass heading. The target is the heading you want.'],
    [
      /setRudder/,
      'Send a rudder demand in degrees to the simulated actuator. It has a physical limit and takes time to move.',
    ],
    [/\bNotify\b/, 'Publish the key and value to the database so registered processes can receive the update.'],
    [/\bRegister\b/, 'Register interest in this variable before expecting updates in your mail.'],
    [/^#include/, 'Ask the preprocessor to include declarations from this header before compilation.'],
    [/\bconstexpr\b/, 'This constant must have a value the compiler can work out before the program runs.'],
    [/\breturn\b/, 'Return the computed result to the caller. Check the units and the type promised by the function.'],
    [/\b(for|while)\b/, 'Repeat a block. Trace the start, the condition to continue and the change that eventually stops it.'],
    [/\bif\b/, 'Test the condition and enter this branch only when the test is true. Try a value exactly on the threshold.'],
    [/\bdouble\b/, 'A double can hold a fractional value. Check whether an integer division happens before the assignment.'],
    [/=/, 'Follow the calculation on the right to the variable on the left. Check the units of both.'],
  ]
  return line + '. ' + (rules.find(([re]) => re.test(line))?.[1] || l.explain[0]) + ' ' + l.success
}
type Props = { root: React.RefObject<HTMLElement | null>; l: CoreLesson; next?: string; passed: boolean }
export function Listen({ root, l, next, passed }: Props) {
  const key = 'path-' + l.id
  const student = useStudent(),
    settings = student.pref
  const [on, set] = useState(false),
    [at, place] = useState(() => get().listen[key] || 0)
  const [message, say] = useState(''),
    [voices, choices] = useState<SpeechSynthesisVoice[]>([])
  const [through, auto] = useState(() => get().listen['path-auto'] === 1)
  const s = useRef({
    i: at,
    node: null as HTMLElement | null,
    cancel: undefined as (() => void) | undefined,
    starting: false,
    mode: 'lesson',
    selection: '',
    index: 0,
  }).current
  // The prediction now appears before the worked example. Keep the original
  // audio order so bookmarks and continuous playback still point at the same line.
  const parts = () => ['lesson','question','assignment'].flatMap(kind =>
    Array.from(root.current?.querySelectorAll<HTMLElement>('[data-narrate="'+kind+'"]') || []))
  const latest = useRef({ passed, next })
  latest.current = { passed, next }
  function halt() {
    s.cancel?.()
    s.cancel = undefined
    s.node?.classList.remove('speaking')
    set(false)
  }
  function moveTo(i: number) {
    s.i = i
    place(i)
    save({ listen: { ...get().listen, [key]: i } })
  }
  function play(i: number, mode = 'lesson', custom = '') {
    halt()
    const list = parts()
    // Keep indices stable across preference changes and returning visits.
    while (
      !custom &&
      list[i]?.dataset.narrate === mode &&
      ((get().pref.skipEquation && list[i].dataset.read === 'equation') ||
        (get().pref.skipCode && list[i].querySelector('code')))
    )
      i++
    const el = list[i]
    if (!custom && (!el || ((mode === 'lesson' || mode === 'question') && el.dataset.narrate !== mode))) {
      if (mode === 'lesson' && get().listen['path-auto'] && latest.current.passed && latest.current.next) {
        try {
          sessionStorage.setItem('masc-read-next', latest.current.next)
        } catch {
          say('Open the next lesson to resume reading.')
          return
        }
        location.hash = '#/learn/' + latest.current.next
      } else if (mode === 'lesson') say('Your turn. Make a prediction and try the assignment.')
      if (mode === 'lesson') moveTo(0)
      return
    }
    s.mode = mode
    s.index = i
    s.selection = custom
    if (mode === 'lesson') moveTo(i)
    const line = custom || el.dataset.speech || el.textContent || ''
    say(custom)
    if (!custom) {
      s.node = el
      el.classList.add('speaking')
      if (get().pref.scroll) el.scrollIntoView({ block: 'nearest' })
    }
    set(true)
    s.starting = true
    s.cancel = narrate(
      line,
      () => {
        if (custom || (mode === 'assignment' && list[i + 1]?.dataset.narrate !== 'assignment')) halt()
        else play(i + 1, mode)
      },
      () => say('Speech unavailable. Following the highlighted sentences.'),
      get().pref.rate,
      l,
    )
    s.starting = false
  }
  function move(d: number) {
    const list = parts()
    let i = Math.min(at, list.length - 1)
    const parent = list[i]?.closest('[data-read]')
    if (d > 0) while (list[i + 1]?.dataset.narrate === 'lesson' && list[i]?.closest('[data-read]') === parent) i++
    if (d < 0) {
      while (i > 0 && list[i - 1].closest('[data-read]') === parent) i--
      i = Math.max(0, i - 1)
    }
    if (d <= 0) while (i > 0 && list[i - 1].closest('[data-read]') === list[i].closest('[data-read]')) i--
    if (d < 0) {
      while (
        i > 0 &&
        ((get().pref.skipEquation && list[i].dataset.read === 'equation') ||
          (get().pref.skipCode && list[i].querySelector('code')))
      )
        i--
    }
    play(i)
  }
  useEffect(() => {
    const refresh = () => choices(window.speechSynthesis?.getVoices() || [])
    const quiet = () => {
      if (!s.starting) halt()
    }
    refresh()
    window.speechSynthesis?.addEventListener?.('voiceschanged', refresh)
    window.addEventListener('masc-pause', quiet)
    const timer = setTimeout(() => {
      try {
        if (sessionStorage.getItem('masc-read-next') === l.id) {
          sessionStorage.removeItem('masc-read-next')
          play(s.i)
        }
      } catch {
        /* private browser */
      }
    }, 60)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('masc-pause', quiet)
      window.speechSynthesis?.removeEventListener?.('voiceschanged', refresh)
      halt()
    }
  }, [])
  function read(kind: string) {
    play(
      parts().findIndex((el) => el.dataset.narrate === kind),
      kind,
    )
  }
  const selection = () => window.getSelection()?.toString().trim() || ''
  return (
    <div className="listen">
      <div className="row">
        <button onClick={() => (on ? halt() : s.mode === 'lesson' ? play(at) : play(s.index, s.mode, s.selection))}>
          {on ? <Pause /> : <Headphones />}
          {on ? 'Pause' : at || s.mode !== 'lesson' ? 'Resume reading' : 'Listen'}
        </button>
        <button className="icon" aria-label="Previous paragraph" onClick={() => move(-1)}>
          <SkipBack />
        </button>
        <button className="icon" aria-label="Repeat paragraph" onClick={() => move(0)}>
          <RotateCcw />
        </button>
        <button className="icon" aria-label="Next paragraph" onClick={() => move(1)}>
          <SkipForward />
        </button>
        <details>
          <summary>Reading settings</summary>
          <div className="stack">
            <label>
              Voice{' '}
              <select value={settings.voice} onChange={(e) => pref({ voice: e.target.value })}>
                <option value="">MASC recording</option>
                <option value="device">Device default</option>
                {voices.map((v, i) => (
                  <option value={v.voiceURI} key={i}>
                    {v.name} · {v.lang}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Reading speed{' '}
              <select value={settings.rate} onChange={(e) => pref({ rate: +e.target.value })}>
                {[0.65, 0.8, 1, 1.15, 1.25, 1.5, 1.75, 2].map((r) => (
                  <option key={r} value={r}>
                    {r}×
                  </option>
                ))}
              </select>
            </label>
            <label>
              <input type="checkbox" checked={settings.scroll} onChange={(e) => pref({ scroll: e.target.checked })} /> Follow
              the current sentence
            </label>
            <label>
              <input type="checkbox" checked={settings.skipCode} onChange={(e) => pref({ skipCode: e.target.checked })} /> Skip
              sentences containing code
            </label>
            <label>
              <input
                type="checkbox"
                checked={settings.skipEquation}
                onChange={(e) => pref({ skipEquation: e.target.checked })}
              />{' '}
              Skip spoken equations
            </label>
            <label>
              <input
                type="checkbox"
                checked={through}
                onChange={(e) => {
                  auto(e.target.checked)
                  save({ listen: { ...get().listen, 'path-auto': +e.target.checked } })
                }}
              />{' '}
              Listen through course
            </label>
            <small>
              Continue into {next ? row(next)?.title : 'the end of the course'} after a passed assignment. Stop for new work.
            </small>
            <button onClick={() => play(0)}>Read lesson from start</button>
            <button onClick={() => read('question')}>Read question</button>
            <button onClick={() => read('assignment')}>Read assignment</button>
            <button
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => play(0, 'custom', selection() || 'Select some lesson text first.')}
            >
              Read selected text
            </button>
            <button onMouseDown={(e) => e.preventDefault()} onClick={() => play(0, 'custom', describe(selection(), l))}>
              Explain highlighted code
            </button>
          </div>
        </details>
      </div>
      {message && <p className="muted">{message}</p>}
    </div>
  )
}
