import { useState, useEffect, useSyncExternalStore } from 'react'
import { Volume2 } from 'lucide-react'
import { pronounce, splitText } from '../ui/Player'
import { get } from '../store'
import { unit, lessons } from '../course'
import { task, tasks, starter, fileOf } from './curriculum'
import { checks, parts } from './hardware'
import { checkpoint } from './archive'
import { inputs, outputs } from './program'
import type { Context } from './types'
import { Code } from '../ui/common'
import { walkthrough } from './practicum'
import { sequence } from './missions'

let epoch = 0
let voiceTimeout = 0
let utterance: SpeechSynthesisUtterance | undefined
let status = ''
const subscriptions = new Set<() => void>()
function announce(next: string) {
  if (next !== status) {
    status = next
    for (const fn of subscriptions) fn()
  }
}
function subscribe(fn: () => void) {
  subscriptions.add(fn)
  return () => {
    subscriptions.delete(fn)
  }
}
export function VoiceStatus({ open }: { open: () => void }) {
  const message = useSyncExternalStore(subscribe, () => status)
  return message ? (
    <button className="voiceStatus" role="status" onClick={open} title={message}>
      {message}
    </button>
  ) : null
}
function release() {
  clearTimeout(voiceTimeout)
  if (utterance) {
    utterance.onend = utterance.onerror = utterance.onboundary = utterance.onstart = null
    utterance = undefined
  }
}
export function quiet() {
  epoch++
  release()
  announce('')
  window.speechSynthesis?.cancel()
  if (window.speechSynthesis?.paused) window.speechSynthesis.resume()
}
export function speak(text: string, done = () => {}, failed = () => {}) {
  quiet()
  const token = epoch,
    s = window.speechSynthesis
  function stopAtStep() {
    announce('Voice stalled · Choose a voice and resume this step')
    failed()
  }
  if (!s || !window.SpeechSynthesisUtterance) {
    stopAtStep()
    return
  }
  const chunks = splitText(pronounce(text))
  let previous = ''
  function play(retry = false) {
    if (token !== epoch) return
    const words = chunks[0]
    if (!words) {
      announce('')
      done()
      return
    }
    const p = get().pref,
      voices = s.getVoices()
    const preferred = voices.find((v) => v.voiceURI === p.voice)
    const backup = voices.find(
      (v) => v.localService && v.lang.startsWith('en') && v.voiceURI !== previous && !v.default,
    )
    const u = (utterance = new SpeechSynthesisUtterance(words))
    u.voice = retry ? (backup ?? preferred ?? null) : (preferred ?? null)
    u.lang = u.voice?.lang || 'en-NZ'
    previous = u.voice?.voiceURI || voices.find((v) => v.default)?.voiceURI || ''
    u.rate = p.rate
    u.pitch = p.pitch
    u.volume = p.volume
    const current = () => token === epoch && u === utterance
    const budget = Math.max(14000, (words.split(/\s+/).length * 900 + 3500) / p.rate)
    let left = budget,
      last = performance.now()
    const progress = () => {
      if (!current()) return
      left = budget
      last = performance.now()
      announce('')
    }
    const recover = () => {
      if (!current()) return
      release()
      s.cancel()
      if (retry) {
        stopAtStep()
        return
      }
      announce('Retrying this passage…')
      voiceTimeout = window.setTimeout(() => play(true), 250)
    }
    function check() {
      if (!current()) return
      const now = performance.now()
      if (!s.paused) left -= now - last
      last = now
      if (left <= 0) recover()
      else voiceTimeout = window.setTimeout(check, 500)
    }
    u.onstart = progress
    u.onboundary = progress
    u.onerror = recover
    u.onend = () => {
      if (!current()) return
      release()
      chunks.shift()
      play()
    }
    voiceTimeout = window.setTimeout(check, 500)
    try {
      s.resume?.()
      s.speak(u)
    } catch {
      recover()
    }
  }
  play()
}
export function explain(line: string) {
  const getMethod = line.match(/\.(\w+)\s*\(/)?.[1] || ''
  const reads = (inputs as Record<string, string>)[getMethod],
    writes = (outputs as Record<string, string>)[getMethod]
  if (line.includes('std::remainder'))
    return 'Choose the shortest signed difference in degrees. A full revolution is 360 degrees.'
  if (line.includes('kp * error'))
    return 'Multiply gain by signed heading error. A gain of 0.6 and a 15 degree error request 9 degrees of rudder.'
  if (line.includes('auv.setRudder'))
    return 'Command the rudder in degrees. The servo limits travel to 30 degrees on each side and moves progressively.'
  const why = reads
    ? 'Read channel ' + reads + ' from the vehicle.'
    : writes
      ? 'Write ' + writes + ' for this simulation step.'
      : line.includes('static')
        ? 'Static storage retains this value between calls.'
        : line.includes('if')
          ? 'Execute the following statement only when the condition is true.'
          : line.includes('print')
            ? 'Send this value to the console.'
            : line.includes('wrap')
              ? 'Wrap the angular difference into the shortest signed turn.'
              : line.includes('void')
                ? 'Define a function that returns no value. The reference v connects it to the same vehicle.'
                : line.includes('publish')
                  ? 'Post a named numeric value for another application to read.'
                  : line.includes('return')
                    ? 'End this function call and hand control back to the caller.'
                    : line.includes('double')
                      ? 'Create a floating-point value for this calculation.'
                      : 'Inspect the matching API entry and trace the value in Instruments.'
  return line.trim() + ' · ' + why
}
export function guidance(s: string) {
  if (/expected ';'/.test(s))
    return 'The compiler reached the end of a statement. Add a semicolon and check the previous line too.'
  if (s.includes('undeclared'))
    return 'This name has no visible declaration. Check case and scope. Declare the variable before reading it.'
  if (s.includes('no member'))
    return 'Open vehicle.hpp and compare the spelling and capitalisation of the method.'
  if (s.includes('undefined symbol') || s.includes('undeclared identifier'))
    return 'Keep the required function signature even when its body is empty.'
  if (s.includes('time limit'))
    return 'Your function must return before simulated time can advance. Replace blocking waits with a condition checked once each tick.'
  return ''
}
export function Inspection({
  ctx,
  part,
  setPart,
  explode,
  toggle,
  isolate,
  solo,
}: {
  ctx: Context
  part: string
  setPart: (k: string) => void
  explode: boolean
  toggle: (v: boolean) => void
  isolate: boolean
  solo: (v: boolean) => void
}) {
  const [lesson, power, api, what] = parts[part]
  return (
    <>
      <div className="dbar">
        <select aria-label="Component" value={part} onChange={(e) => setPart(e.target.value)}>
          {Object.keys(parts).map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
        <button onClick={() => toggle(!explode)}>{explode ? 'Assemble' : 'Explode'}</button>
        <button onClick={() => solo(!isolate)}>{isolate ? 'Show all' : 'Isolate'}</button>
        <button onClick={() => speak(part + '. ' + what)}>Listen</button>
      </div>
      <p>{what}</p>
      <p>
        {power} · <code>{api}</code> · <a href={'#/lesson/' + lesson}>{unit(lesson).title} ↗</a>
      </p>
      <Checklist {...ctx} />
    </>
  )
}
export function Checklist({ p, edit }: Context) {
  return (
    <details open>
      <summary>
        Pre-deployment checklist · {p.checks.length} / {checks.length}
      </summary>
      {checks.map((k) => (
        <label key={k}>
          <input
            type="checkbox"
            checked={p.checks.includes(k)}
            onChange={(e) => {
              const list = e.target.checked ? [...p.checks, k] : p.checks.filter((x) => x !== k)
              edit({
                checks: list,
                passed: [
                  ...new Set([
                    ...p.passed.filter((id) => id !== 'inspection'),
                    ...(list.length === checks.length ? ['inspection'] : []),
                  ]),
                ],
              })
            }}
          />
          {k}
        </label>
      ))}
    </details>
  )
}
export function Guide(ctx: Context) {
  const { p, desk, edit, view, open, choose } = ctx,
    t = task(p.id),
    l = unit(t.lesson)
  const [stage, read] = useState(
      Math.max(0, Math.min(walkthrough(t).length - 1, Number(p.instruction?.[p.id]) | 0)),
    ),
    [hint, reveal] = useState(0),
    [ref, show] = useState(false),
    [speaking, listen] = useState(false),
    [deep, advanced] = useState(desk.advanced)
  const missing = [...sequence(t.id)].filter(
    (k) => k !== t.id && !p.passed.includes(k) && !['startup', 'sensors'].includes(k),
  )
  const guided = desk.mode === 'Guided',
    idx = tasks.indexOf(t),
    next = tasks[idx + 1],
    prev = tasks[idx - 1]
  useEffect(() => {
    if (stage !== (p.instruction?.[p.id] || 0))
      edit({ instruction: { ...p.instruction, [p.id]: stage } })
  }, [stage])
  const steps = walkthrough(t),
    line = steps[stage]
  useEffect(() => {
    quiet()
    listen(false)
    return quiet
  }, [p.id, desk.mode])
  function play(n: number) {
    read(n)
    listen(true)
    speak(
      (n === 0 ? t.goal + ' ' : '') + steps[n],
      () => {
        if (n < steps.length - 1 && get().pref.auto) play(n + 1)
        else listen(false)
      },
      () => listen(false),
    )
  }
  function apply() {
    edit({
      versions: [checkpoint(p, 'Before ' + t.id + ' example'), ...p.versions],
      files: { ...p.files, [fileOf(t.id)]: starter(t, true) },
    })
  }
  const target = line.match(
    /Manual|Instruments|Planner|MOOS|Graphs|Versions|Notebook|Vessel|Replay|Science|Channel|Files/,
  )?.[0]
  return (
    <>
      <div className="dbar">
        <b>{t.title}</b>
        <div className="dspace" />
        <a href={'#/lesson/' + l.id}>{l.title} ↗</a>
      </div>
      <p>{t.goal}</p>
      {guided && missing.length > 0 && (
        <details>
          <summary>Earlier files to check · {missing.length}</summary>
          <p>
            These checks have no passing record on this branch. Open the first unfinished exercise if
            the vehicle stays still or a report is missing. Returning here keeps your files.
          </p>
          {missing.map((k) => (
            <button key={k} onClick={() => choose(k)}>
              {task(k).title}
            </button>
          ))}
        </details>
      )}
      {guided && (
        <>
          <p className={speaking ? 'reading' : ''}>
            {stage + 1} / {steps.length} · {line}
          </p>
          <div className="dbar">
            <button
              disabled={!stage}
              onClick={() => {
                quiet()
                listen(false)
                read(stage - 1)
              }}
            >
              Back
            </button>
            <button
              onClick={() => {
                if (speaking) {
                  quiet()
                  listen(false)
                } else play(stage)
              }}
            >
              <Volume2 />
              {speaking ? 'Stop voice' : 'Listen'}
            </button>
            <button disabled={hint >= t.hints.length} onClick={() => reveal(hint + 1)}>
              Hint
            </button>
            {target && (
              <button
                className="focusTool"
                onClick={() =>
                  ['Instruments', 'Planner', 'MOOS', 'Graphs', 'Replay', 'Science', 'Channel'].includes(
                    target,
                  )
                    ? view(target)
                    : open(target)
                }
              >
                {target}
              </button>
            )}
            {stage < steps.length - 1 && (
              <button
                className="dprimary"
                onClick={() => {
                  quiet()
                  listen(false)
                  read(stage + 1)
                }}
              >
                Next step →
              </button>
            )}
          </div>
          {t.hints.slice(0, hint).map((v) => (
            <p key={v} className="good">
              {v}
            </p>
          ))}
          {t.module > 0 && (
            <>
              <button onClick={() => show(!ref)}>{ref ? 'Hide example' : 'Show reference'}</button>
              {ref && (
                <>
                  <Code lang="cpp" code={starter(t, true)} />
                  <button onClick={apply}>Checkpoint and load this file</button>
                  <p>Select a line in the editor and choose Explain line to hear what it does.</p>
                </>
              )}
            </>
          )}
        </>
      )}
      {t.module === 0 && (
        <button
          onClick={() => {
            view('Inspect')
            open('Inspect')
          }}
        >
          Inspect Nautilus
        </button>
      )}
      {(t.module === 0 || t.module === 9) && <Checklist {...ctx} />}
      {desk.mode === 'Independent' && (
        <p>
          Use vehicle.hpp, the lesson and the performance tests. The reference is hidden in this mode.
        </p>
      )}
      <button onClick={() => advanced(!deep)}>Engineering detail</button>
      {deep && (
        <>
          <p>
            {l.goal} {l.summary}
          </p>
          <p>
            Active files · {[...sequence(p.id)].join(', ')}. The scheduler runs once per 50 ms. Sensor
            and actuator delays introduce phase lag. Compare measured and actual traces before tuning.
          </p>
          <a href={'#/lesson/' + (lessons[l.idx - 1]?.id || 'f1')}>
            Prerequisite · {lessons[l.idx - 1]?.title || 'Foundations'}
          </a>
        </>
      )}
      <div className="dbar">
        {prev && <button onClick={() => choose(prev.id)}>← {prev.title}</button>}
        {next && <button onClick={() => choose(next.id)}>Next · {next.title} →</button>}
      </div>
    </>
  )
}
