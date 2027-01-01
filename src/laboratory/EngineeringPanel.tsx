import { useState } from 'react'
import type { Context } from './types'
import type { Config } from './model'
import { compare, tolerance } from './validate'

export default function EngineeringPanel({
  ctx,
  editor,
  select,
}: {
  ctx: Context
  editor: string
  select: (s: string) => void
}) {
  const { c, edit, tank } = ctx
  const [results, set] = useState<ReturnType<typeof compare>>()
  const [message, tell] = useState('')
  const m = tank.metrics
  function configure(change: Partial<Config>) {
    tank.reset()
    edit({ c: { ...c, ...change } })
  }
  async function validate() {
    tell('Running eight trials…')
    try {
      const response = await fetch(import.meta.env.BASE_URL + 'reference/remus.json')
      if (!response.ok) throw Error('Python data unavailable. Reconnect and try again.')
      const fixture = await response.json()
      const values = compare(fixture)
      set(values)
      tell(
        values.filter((x) => x.pass).length +
          ' / ' +
          values.length +
          ' passed · PVS ' +
          fixture.rev.slice(0, 7),
      )
    } catch (error) {
      tell(String(error))
    }
  }
  return (
    <section className="engineeringPanel">
      <h3>Simulation</h3>
      <label>
        Dynamics
        <select
          aria-label="Dynamics"
          value={c.engineering ? 'Engineering' : 'Beginner'}
          onChange={(e) => configure({ engineering: e.target.value === 'Engineering' })}
        >
          <option value="Beginner">Beginner · course model</option>
          <option value="Engineering">Engineering · six axes</option>
        </select>
      </label>
      <label>
        Controller rate
        <select
          aria-label="Controller rate"
          value={c.controlHz}
          onChange={(e) => configure({ controlHz: Number(e.target.value) })}
        >
          {[5, 10, 20].map((hz) => (
            <option key={hz} value={hz}>
              {hz} Hz · {1000 / hz} ms
            </option>
          ))}
        </select>
      </label>
      <label>
        Editor
        <select aria-label="Editor" value={editor} onChange={(e) => select(e.target.value)}>
          <option>Automatic</option>
          <option>Monaco</option>
          <option>CodeMirror</option>
        </select>
      </label>
      <p>
        {c.engineering
          ? 'Nautilus moves along and rotates about all three axes. The solver takes 100 steps each second. Watch pitch and depth as speed builds. Course grading is tuned for Beginner.'
          : 'Start here for course exercises. Engineering uses slower turns, coupled motions and Monaco on desktop.'}{' '}
        Changing dynamics or rate resets the run and keeps your code.
      </p>
      {c.engineering && (
        <details>
          <summary>Hydrodynamic parameters</summary>
          <p>Use Vessel for dimensions, mass and buoyancy. Each adjustment below resets the run.</p>
          {(
            [
              ['cgZ', 'Centre of gravity below centre of buoyancy (m)', 0.005, 0.08, 0.001],
              ['finArea', 'Fin pair area (m²)', 0.005, 0.06, 0.001],
              ['cd', 'Drag coefficient', 0.2, 0.95, 0.01],
            ] as const
          ).map(([key, label, min, max, step]) => (
            <label key={key}>
              {label} · {c[key]}{' '}
              <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={c[key]}
                onChange={(e) => configure({ [key]: Number(e.target.value) })}
              />
            </label>
          ))}
          <p>
            At 1.5 m/s the default hull drag estimate is ½ × 1026 × 0.46 × π × 0.15² × 1.5² ≈ 37.5 N.
            Try doubling the fin area and compare the heading curve. Fin force grows with area and the
            square of water speed.
          </p>
        </details>
      )}
      {c.engineering && (
        <details>
          <summary>Try a controlled turn</summary>
          <p>
            Choose Heading control. The bow starts at 75°. A 90° target asks for 15° to starboard. With
            kp = 0.6, the first ideal rudder command is 9°. The compass adds noise. The mechanical fin
            takes time to follow.
          </p>
          <ol>
            <li>
              Set Pause at mission second to 30 and press Build &amp; Run. Record the heading. Open
              Graph controls and select Rudder to compare command and actual angle.
            </li>
            <li>
              Change only kp to 0.1. Predict whether you will get closer to east, run again, then
              compare the end headings.
            </li>
            <li>
              Set auv.setPropeller(0) inside update and try again. Plot Speed. Why does the rudder move
              while the turn slows?
            </li>
          </ol>
          <details>
            <summary>Check your reasoning</summary>
            <p>
              Lower gain commands 1.5° for the same error. Expect about 83° after 30 seconds, compared
              with nearly 90° at the original gain. With the motor off, a halving of water speed leaves
              roughly a quarter of the rudder force. Restore thrust before increasing gain.
            </p>
          </details>
          <p>
            For a survey, change the target to 180°. Check the path in Chart at 60 s. Allow room for the
            turn before the next transect. A heading controller alone cannot hold a track across
            current.
          </p>
        </details>
      )}
      <details>
        <summary>Compare with Python</summary>
        <p>
          Run the same TypeScript solver as the lab against recorded Python trajectories. Fixed
          reference parameters isolate the equations from your code, instrument noise and seabed
          contact.
        </p>
        <button onClick={validate}>Run numerical comparison</button>
        <p role="status" data-validation={results?.filter((r) => r.pass).length}>
          {message}
        </p>
        {results && (
          <>
            <p>
              Maximum absolute differences, with a limit of {tolerance} in each listed unit. Expand any
              trial for details.
            </p>
            {results.map((r) => (
              <details key={r.model + r.scenario}>
                <summary className={r.pass ? 'good' : 'bad'}>
                  {r.model} · {r.scenario} · {r.worst.toExponential(2)}
                </summary>
                {Object.entries(r.errors).map(([key, val]) => (
                  <div key={key}>
                    {key} · {val.toExponential(2)}
                  </div>
                ))}
              </details>
            ))}
          </>
        )}
      </details>
      {m && (
        <p>
          Wasm memory {m.bytes / 1024} KiB · {m.calls} updates · mean{' '}
          {((m.elapsed * 1000) / Math.max(1, m.calls)).toFixed(1)} µs{' '}
          {tank.compileMs != null ? '· build ' + Math.round(tank.compileMs) + ' ms' : '· reused build'}
        </p>
      )}
    </section>
  )
}
