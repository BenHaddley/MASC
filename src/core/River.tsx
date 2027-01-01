import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, RotateCcw, Volume2, Pause, Play, ChevronRight, Download } from 'lucide-react'
import { row } from './rows'
import { studies } from './fieldStudies'
import { validSettings } from './studyModels'
import { useCore } from './shelf'
import { download, signal } from '../store'
import { narrate } from './audio'
import { Dock, Response, Channel, Waters } from './RiverFigures'
import { stations, pythonCheck } from './riverGuide'
import { RiverPython } from './RiverPython'
import {
  stages,
  presets,
  standard,
  stageLinks,
  isSetup,
  riverVersion,
  inspect,
  runPair,
  riverCsv,
  decision,
  verdicts,
  type Pair,
  type Run,
  type Setup,
  type Choice,
} from './riverMission'
import './river.css'

const fmt = (v: number, n = 2) => v.toFixed(n)
const trimPhrase = (v: number) =>
  Math.abs(v) < 0.01 ? 'Level' : fmt(Math.abs(v)) + '° ' + (v > 0 ? 'nose up' : 'nose down')
const units = (v: number) => fmt(v, 4) + ' s'
const prediction = ['Fixed line', 'Adaptive route', 'Same count']
const labels: Record<Choice, string> = {
  power: 'Electronics',
  seal: 'Hull check',
  sensor: 'Depth channel',
  gain: 'Gain k (per second)',
  dt: 'Step h (s)',
  gap: 'Injected fault',
  fix: 'Position update at 80 s',
  offer: 'Science writer offers',
  request: 'Science reader needs',
  path: 'Adaptive decisions',
  wait: 'Second sender starts (s)',
  range: 'Acoustic range (m)',
  bps: 'Modem bit rate (bit/s)',
  seed: 'River seed',
  current: 'North current (m/s)',
  age: 'Initial map age (hours)',
  budget: 'Battery budget (Wh)',
}
const controls: Choice[][] = [
  ['power', 'seal', 'sensor'],
  ['gain', 'dt'],
  ['range', 'bps', 'wait', 'offer', 'request', 'path'],
  ['seed', 'age', 'current', 'gap', 'fix', 'budget'],
  [],
]
const comparison = (r: Run) => [
  r.count + ' / ' + (r.samples.length - 1),
  fmt(r.rms) + ' m',
  r.cells,
  r.sent,
  fmt(r.uncertainty) + ' m',
  fmt(r.home) + ' Wh',
  fmt(r.remaining) + ' Wh',
  r.outcome,
]
const measures = [
  'Near the front',
  'RMS miss',
  'Cells visited',
  'Reports received',
  'Position uncertainty',
  'Return cost',
  'Reserve left',
  'Outcome',
]
function Results({ pair }: { pair: Pair }) {
  const a = comparison(pair.fixed),
    b = comparison(pair.adaptive)
  return (
    <table>
      <caption>Matched river and power budget</caption>
      <thead>
        <tr>
          <th>Measure</th>
          <th>Fixed</th>
          <th>Adaptive</th>
        </tr>
      </thead>
      <tbody>
        {measures.map((m, i) => (
          <tr key={m}>
            <th scope="row">{m}</th>
            <td>{a[i]}</td>
            <td>{b[i]}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
function Playback({ s, pair }: { s: Setup; pair: Pair }) {
  const last = pair.adaptive.samples.length - 1
  const [frame, jump] = useState(last)
  const [playing, animate] = useState(false)
  useEffect(() => {
    if (!playing) return
    if (frame === last) {
      animate(false)
      return
    }
    const h = setTimeout(() => jump(frame + 1), 650)
    return () => clearTimeout(h)
  }, [frame, playing, last])
  const p = pair.adaptive.samples[frame]
  return (
    <>
      <div className="rvOcean">
        <Waters s={s} pair={pair} frame={frame} />
        <div className="rvLegend">
          <span>━ Adaptive</span>
          <span>┄ Fixed</span>
          <span style={{ color: '#c7f1a0' }}>■ Front ±2 m</span>
          <span style={{ color: '#d1b2f8' }}>┈ Prior</span>
          <span>○ Estimate</span>
        </div>
      </div>
      <div className="rvScrub">
        <button
          type="button"
          onClick={() => {
            if (frame === last) jump(0)
            animate(!playing)
          }}
        >
          {playing ? <Pause size={15} /> : <Play size={15} />}
          {playing ? 'Pause' : frame === last ? 'Replay' : 'Play'}
        </button>
        <input
          type="range"
          min="0"
          max={last}
          step="1"
          aria-label="Survey time"
          aria-valuetext={p.t + ' seconds'}
          value={frame}
          onChange={(e) => {
            animate(false)
            jump(+e.target.value)
          }}
        />
        <output>{p.t} s</output>
      </div>
      <div className="rvReadings">
        <span>
          North <b>{fmt(p.north)} m</b>
        </span>
        <span>
          Estimated <b>{fmt(p.estimate)} m</b>
        </span>
        <span>
          Chlorophyll <b>{fmt(p.chlorophyll, 1)} µg/L</b>
        </span>
      </div>
      <p>
        {p.lock ? 'Bottom lock available.' : 'Bottom lock lost. The pilot misses the current.'}{' '}
        {frame > 0
          ? p.received
            ? 'Previous report delivered.'
            : 'No fresh report at shore.'
          : 'Both pilots start at the dock.'}{' '}
        {p.fixGain > 0 ? 'Position gain ' + fmt(p.fixGain) + ' applied a ' + fmt(p.correction) + ' m correction.' : ''}
      </p>
      <details>
        <summary>Read the adaptive track</summary>
        <table>
          <caption>Northings and 1σ uncertainty in metres</caption>
          <thead>
            <tr>
              <th>Time</th>
              <th>True</th>
              <th>Est.</th>
              <th>σ</th>
              <th>µg/L</th>
            </tr>
          </thead>
          <tbody>
            {pair.adaptive.samples.map((v) => (
              <tr key={v.t}>
                <th>{v.t} s</th>
                <td>{fmt(v.north, 1)}</td>
                <td>{fmt(v.estimate, 1)}</td>
                <td>{fmt(v.sigma, 1)}</td>
                <td>{fmt(v.chlorophyll, 1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  )
}
export default function River({ from }: { from: string }) {
  const { core, save, message } = useCore()
  const record = core.studies?.river
  const start = record?.settings
  const [s, configure] = useState<Setup>(() => (isSetup(start) ? start : standard))
  const [step, setStep] = useState(0)
  const [guess, choose] = useState('')
  const [run, finish] = useState<{ p: Pair; prediction: string }>()
  const [pick, decide] = useState('')
  const [speaking, say] = useState(false)
  const [notice, tell] = useState('')
  const top = useRef<HTMLHeadingElement>(null)
  const stop = useRef<(() => void) | undefined>(undefined)
  const { trim, yaw, link, dock, control, holds } = inspect(s)
  const stage = stations[step]
  const pair = run?.p
  const expected = pair && decision(pair)
  const winner =
    pair && prediction[pair.adaptive.count === pair.fixed.count ? 2 : pair.adaptive.count > pair.fixed.count ? 1 : 0]
  const trimTrial = core.studies?.trim?.settings
  const reference = stageLinks[step][0]
  const status = [
    !dock.length ? 'Checks passed' : 'Hold at dock',
    yaw.pass ? 'Within tolerance' : yaw.stable ? 'Refine step' : 'Unstable step',
    link.peer
      ? 'Both delivered'
      : link.fresh
        ? 'Only Nautilus delivered'
        : link.overlap
          ? 'Reservations overlap'
          : 'Report unavailable',
    pair ? pair.adaptive.outcome : 'Choose a prediction',
    pick === expected ? 'Evidence checked' : 'Decision pending',
  ][step]
  const keyReading = [
    'Equilibrium pitch · ' + trimPhrase(trim.pitch) + '. Battery moment ' + fmt(trim.torque) + ' newton metres.',
    'Error multiplier ' + fmt(yaw.factor, 3) + '. Peak absolute residual ' + fmt(yaw.peak) + ' degrees.',
    'First bit ' +
      units(link.flight) +
      '. Full packet ' +
      units(link.arrival) +
      '. Reply complete ' +
      units(link.complete) +
      '.',
    pair
      ? 'Fixed line ' + pair.fixed.count + ' near the front. Adaptive route ' + pair.adaptive.count + '.'
      : 'Predict which route will collect more samples near the boundary.',
    pair
      ? 'Reserve after return. Fixed ' +
        fmt(pair.fixed.remaining) +
        ' watt hours. Adaptive ' +
        fmt(pair.adaptive.remaining) +
        ' watt hours.'
      : 'Complete the paired survey first.',
  ][step]
  const verdict =
    pair &&
    (pair.adaptive.aborted
      ? 'The 60 s depth check failed. No complete survey exists.'
      : !pair.adaptive.returns && !pair.fixed.returns
        ? 'Both reserves fall below 0.50 Wh. Extra samples cannot justify spending the recovery reserve.'
        : !pair.adaptive.returns || !pair.fixed.returns
          ? 'Only one policy keeps 0.50 Wh after the return estimate.'
          : 'Both reserves pass. Fixed logged ' +
            pair.fixed.count +
            ' in the band and adaptive logged ' +
            pair.adaptive.count +
            '. A tie gives no winner on this measure.')
  function quiet() {
    stop.current?.()
    stop.current = undefined
    say(false)
  }
  function speak() {
    if (speaking) return quiet()
    say(true)
    stop.current = narrate(
      [stage.name, stage.intro, stage.tryIt, status, keyReading, ...stage.notes].join('. '),
      quiet,
      () => {
        say(false)
        tell('No device voice is available. All steps are shown in text.')
      },
    )
  }
  useEffect(() => {
    signal('pause')
    signal('unload-video')
    return () => stop.current?.()
  }, [])
  function go(n: number) {
    quiet()
    tell('')
    setStep(n)
    requestAnimationFrame(() => {
      top.current?.focus({ preventScroll: true })
      window.scrollTo(0, 0)
    })
  }
  function edit(v: Setup) {
    quiet()
    configure(v)
    finish(undefined)
    choose('')
    decide('')
    tell('')
  }
  function launch() {
    if (!guess || holds.length) return
    quiet()
    finish({ p: runPair(s), prediction: guess })
    decide('')
    tell('')
    requestAnimationFrame(() => document.getElementById('rv-outcome')?.focus())
  }
  function store() {
    if (!pair || !expected || pick !== expected) return
    const prior = record && { ...record, previous: undefined }
    const log = [
      'Seed ' + s.seed + ' · ' + s.path,
      'Predicted ' + run.prediction,
      ...[pair.fixed, pair.adaptive].map((r) => r.mode + ' · ' + r.count + ' hits · ' + fmt(r.remaining) + ' Wh left'),
    ]
    save((c) => ({
      ...c,
      studies: {
        ...c.studies,
        river: {
          at: new Date().toISOString(),
          lesson: row(from)?.id || 'l26',
          settings: { ...s },
          result: expected,
          log,
          previous: prior,
        },
      },
    }))
    tell('Saved in this project. The two latest trials are kept. No XP awarded.')
  }
  const caution = [dock, control, [], holds, []][step]
  return (
    <article className="river">
      <header className="rvTop">
        <a href={row(from) ? '#/learn/' + from : '#/learn'}>
          <ArrowLeft size={16} />
          {row(from) ? 'Back to lesson' : 'Course map'}
        </a>
        <span>
          MASC-01 <b>/</b> Field laboratory
        </span>
        <button onClick={speak} aria-pressed={speaking}>
          <Volume2 size={17} />
          {speaking ? 'Stop' : 'Listen'}
        </button>
      </header>
      <div className="rvWrap">
        <div className="rvBanner">
          <div>
            <div className="rvEyebrow">Optional investigation · synthetic data</div>
            <h1>Charles River survey</h1>
          </div>
          <button
            onClick={() => {
              edit(standard)
              go(0)
              tell('Default settings restored. Saved trials are untouched.')
            }}
          >
            <RotateCcw size={15} />
            Reset trial
          </button>
        </div>
        <nav className="rvSteps" aria-label="Survey stages">
          {stages.map((x, i) => (
            <button key={x} aria-current={i === step ? 'step' : undefined} onClick={() => go(i)}>
              <b>{i + 1}</b>
              {x}
            </button>
          ))}
        </nav>
        <div className="rvColumns">
          <section className="rvBrief">
            <h2 ref={top} tabIndex={-1}>
              {stage.name}
            </h2>
            <p>{stage.intro}</p>
            <p className="rvAsk">{stage.tryIt}</p>
            {step === 0 && (
              <>
                <label className="rvArm">
                  Battery offset <b>{s.arm} cm</b>
                  <input
                    type="range"
                    min="-10"
                    max="10"
                    value={s.arm}
                    aria-label="Battery offset in centimetres"
                    onChange={(e) => edit({ ...s, arm: e.target.value })}
                  />
                </label>
                {trimTrial && validSettings('trim', trimTrial) && (
                  <button
                    onClick={() => {
                      edit({ ...s, ...trimTrial })
                      tell('Dockside settings loaded from your last balance trial.')
                    }}
                  >
                    Load my balance trial
                  </button>
                )}
              </>
            )}
            <div className="rvFields">
              {controls[step].map((k) => (
                <label key={k}>
                  {labels[k]}
                  <select value={s[k]} onChange={(e) => edit({ ...s, [k]: e.target.value })}>
                    {presets[k].map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
            {step === 2 && (
              <p className="rvSub">
                {s.path === 'On board'
                  ? 'Onboard steering can continue with the local science reader.'
                  : 'Shore steering uses the last delivered observation.'}{' '}
                Late or incompatible updates leave the pilot on its prior map.
              </p>
            )}
            {step === 3 && (
              <>
                <p className="rvSub">
                  {s.path} · {s.range} m link · {link.fresh ? 'reports arrive' : 'no fresh reports'} · k = {s.gain} · h
                  = {s.dt} s
                </p>
                <fieldset>
                  <legend>Which route will collect more samples within 2 m?</legend>
                  {prediction.map((p) => (
                    <label key={p}>
                      <input
                        type="radio"
                        name="guess"
                        checked={guess === p}
                        onChange={() => {
                          choose(p)
                          finish(undefined)
                          decide('')
                        }}
                      />
                      {p}
                    </label>
                  ))}
                </fieldset>
                <button className="rvPrimary" onClick={launch} disabled={!!holds.length || !guess}>
                  Run both surveys <Play size={15} />
                </button>
              </>
            )}
            {step === 4 &&
              (pair ? (
                <>
                  <fieldset>
                    <legend>Which decision can you defend?</legend>
                    {verdicts.map((p) => (
                      <label key={p}>
                        <input
                          type="radio"
                          name="decision"
                          checked={pick === p}
                          onChange={() => {
                            decide(p)
                            tell('')
                          }}
                        />
                        {p}
                      </label>
                    ))}
                  </fieldset>
                  {pick && (
                    <p role="status" className="rvAsk">
                      <strong>{pick === expected ? 'Supported. ' : 'Try again. '}</strong>
                      {verdict}
                    </p>
                  )}
                  <button className="rvPrimary" onClick={store} disabled={pick !== expected}>
                    Save comparison
                  </button>
                </>
              ) : (
                <button className="rvPrimary" onClick={() => go(3)}>
                  Set up both surveys <ArrowRight size={16} />
                </button>
              ))}
            {caution.length > 0 && (
              <div role="status" className="rvWarn">
                {caution.map((t) => (
                  <p key={t}>{t}</p>
                ))}
                {step === 3 && (
                  <button onClick={() => go(trim.clear && s.power === presets.power[0] ? 1 : 0)}>
                    Fix the failed check
                  </button>
                )}
              </div>
            )}
            {notice && <p role="status">{notice}</p>}
            {message && <p role="alert">{message}</p>}
          </section>
          <section className="rvPanel" aria-label="Experiment output">
            <div className="rvPanelHead">
              <span>{['Trim tank', 'Error over time', 'Packet schedule', 'Two routes', 'Mission report'][step]}</span>
              <b>{status}</b>
            </div>
            {step < 3 && (
              <div className="rvOcean">
                {step === 0 ? <Dock s={s} /> : step === 1 ? <Response s={s} /> : <Channel s={s} />}
                {step === 1 && (
                  <div className="rvLegend">
                    <span>● Euler calculation</span>
                    <span>━ Exact solution</span>
                  </div>
                )}
                {step === 2 && (
                  <div className="rvLegend">
                    <span>■ Sending bits</span>
                    <span>■ Processing</span>
                    <span style={{ color: '#7dcfff' }}>■ Propagation</span>
                  </div>
                )}
              </div>
            )}
            {step === 3 &&
              (pair ? (
                <Playback key={JSON.stringify(s)} s={s} pair={pair} />
              ) : (
                <div className="rvEmpty">
                  <b>{holds.length ? 'Launch on hold' : 'Ready for a paired trial'}</b>
                  <p>
                    Start at the dock. Both routes sample at 10 m intervals until 120 m east, unless a failed depth
                    check stops the trial. Set your prediction to reveal the chart.
                  </p>
                </div>
              ))}
            {step === 4 && pair && <Results pair={pair} />}
            <p className="rvMetric" id="rv-outcome" tabIndex={-1} aria-live="polite">
              {keyReading}
            </p>
            {step === 1 && (
              <p>
                After one step, Euler gives {fmt(yaw.series[1].estimate)}° and the exact solution gives{' '}
                {fmt(yaw.series[1].exact)}°. The peak limit is 3°.
              </p>
            )}
            {step === 2 && (
              <p>
                {!link.match ? 'The reader requires reliable delivery but the writer offers best effort. ' : ''}
                {!link.route ? 'The shore relay is down. ' : ''}
                {link.overlap ? 'The peer starts ' + units(link.complete - +s.wait) + ' too early. ' : ''}
                {!link.finishes ? 'The peer misses the end of this cycle. ' : ''}
                {link.peer ? 'Both transactions fit in the ten-second cycle.' : ''}
              </p>
            )}
            {step === 3 && pair && (
              <p>
                <strong>{winner === run.prediction ? 'Prediction matched. ' : 'Prediction differed. '}</strong>
                {pair.adaptive.aborted ? 'Only the partial tracks can be compared. ' : ''}A filled marker means the
                sample was near the front.{' '}
                {link.match && (s.path === 'On board' || link.fresh)
                  ? 'Science updates steer the adaptive route.'
                  : 'The adaptive route relies on the older map.'}
              </p>
            )}
            {step === 4 && pair && (
              <div className="rvFiles">
                <button onClick={() => download('river.csv', riverCsv(pair))}>
                  <Download size={16} />
                  Log CSV
                </button>
                <button onClick={() => download('check_river.py', pythonCheck)}>
                  <Download size={16} />
                  Python tests
                </button>
                <button
                  onClick={() =>
                    download('river-run.json', {
                      model: riverVersion,
                      settings: s,
                      prediction: run.prediction,
                      ...pair,
                    })
                  }
                >
                  <Download size={16} />
                  Full run
                </button>
              </div>
            )}
            {step < 4 && (
              <button className="rvNext" onClick={() => go(step + 1)} disabled={step === 3 && !pair}>
                {stages[step + 1]} <ArrowRight size={16} />
              </button>
            )}
          </section>
        </div>
        <section className="rvLearn">
          <h2>How the model works</h2>
          {stage.notes.map((p) => (
            <p key={p}>{p}</p>
          ))}
          {step === 1 && <a href="#/lab/heading">Open the laboratory to compare with the Python reference →</a>}
          {step === 4 && (
            <>
              {pair && <RiverPython pair={pair} />}
              <h3>Repeat the reference check on your computer</h3>
              <p>
                Download the CSV and Python tests into one folder. Open a terminal there. Run{' '}
                <code>python3 check_river.py</code> to load the rows and run three tests. The two printed counts and
                root mean square errors should match the table. <code>OK</code> means the checks passed.
              </p>
              <p>
                Change <code>&lt;=</code> to <code>&lt;</code> in <code>in_band</code>. Run the command again. A
                boundary test should fail because a sample exactly 2 m away now gets discarded. Repair the comparison,
                then add a test for a missing column.
              </p>
              <details>
                <summary>Read the annotated example</summary>
                <pre>{pythonCheck}</pre>
              </details>
              <a href="https://cs50.harvard.edu/python/notes/5/" target="_blank" rel="noopener">
                CS50P · unit tests ↗
              </a>
            </>
          )}
          <h3>From the reading to the experiment</h3>
          {stage.sources.map((k) => (
            <div className="rvRef" key={k}>
              <a href={studies[k].url} target="_blank" rel="noopener">
                {studies[k].author} ↗
              </a>
              <p>{studies[k].why}</p>
            </div>
          ))}
          <a href={'#/learn/' + reference}>
            Practise in the course · {row(reference)?.title} <ChevronRight size={15} />
          </a>
        </section>
        {record && (
          <section className="rvLearn">
            <h2>Saved comparisons</h2>
            {[record, record.previous].map((r, i) =>
              r && isSetup(r.settings) ? (
                <div className="rvSaved" key={i}>
                  <div>
                    <strong>
                      {i ? 'Previous' : 'Latest'} · {r.result}
                    </strong>
                    <p>{r.log.join(' · ')}</p>
                  </div>
                  <button
                    onClick={() => {
                      edit(r.settings as Setup)
                      go(3)
                    }}
                  >
                    Restore {i ? 'previous' : 'latest'}
                  </button>
                </div>
              ) : null,
            )}
          </section>
        )}
        <p className="rvFooter">
          {riverVersion} · Simulated exercise inspired by MIT 2.S01. No site measurements or real vessel trials.
        </p>
      </div>
    </article>
  )
}
