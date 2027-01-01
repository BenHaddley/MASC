import { useEffect, useRef, useState } from 'react'
import {
  Play,
  Pause,
  RotateCcw,
  Camera,
  Check,
  Download,
  BookOpen,
  Volume2,
  FileCode,
  SquareTerminal,
  Compass,
  ArrowUp,
} from 'lucide-react'
import Prism from 'prismjs'
import start from '../../public/kit/heading_controller.cpp?raw'
import main from '../../public/kit/main.cpp?raw'
import header from '../../public/kit/vehicle.hpp?raw'
import { initialBoat, buildController, advance, type Boat } from '../controller'
import { save, useStudent, download } from '../store'
import { Modal } from './common'
import Ocean from './Ocean'
import { playLesson } from './Player'
import { unit } from '../course'
function Graph({ b, target }: { b: Boat; target: number }) {
  const high = Math.max(100, Math.min(360, target + 5), ...b.trace.map((p) => p.h)),
    low = Math.min(70, Math.max(0, target - 5), ...b.trace.map((p) => p.h))
  const y = (v: number) => 14 + (125 * (high - v)) / (high - low)
  return (
    <svg
      viewBox="0 0 670 173"
      role="img"
      aria-label={'Heading response to target ' + target + ' degrees'}
    >
      {Array.from({ length: 7 }, (_, i) => (
        <g key={i} fill="#d4e3e9" fontSize="11">
          <path
            d={`M47 ${14 + (i * 125) / 6}h602M${47 + (i * 602) / 6} 14v125`}
            stroke="#34516a"
            strokeWidth=".7"
          />
          <text x="41" y={18 + (i * 125) / 6} textAnchor="end">
            {Math.round(high - (i * (high - low)) / 6)}
          </text>
          <text x={47 + (i * 602) / 6} y="152" textAnchor="middle">
            {i * 5}
          </text>
        </g>
      ))}
      <text transform="translate(11 112) rotate(-90)" fill="white" fontSize="11">
        Heading (°)
      </text>
      <text x="330" y="169" fill="white" fontSize="11">
        Time (s)
      </text>
      <path d={`M47 ${y(target)}h602`} stroke="#ffe54d" strokeDasharray="6 4" strokeWidth="2" />
      <polyline
        points={b.trace.map((p) => [47 + (p.t / 30) * 602, y(p.h)].join(',')).join(' ')}
        fill="none"
        stroke="#2ffde0"
        strokeWidth="2.8"
      />
    </svg>
  )
}
const filenames = ['heading_controller.cpp', 'main.cpp', 'vehicle.hpp']
export default function Lab() {
  const s = useStudent()
  const [file, set] = useState(0),
    [page, tab] = useState(0),
    [camera, view] = useState('Follow'),
    [open, help] = useState(false)
  const [running, run] = useState(false),
    [warp, fast] = useState(1),
    [consoleMsg, log] = useState('Ready · Edit target or kp, then build and run.'),
    [, draw] = useState(0)
  const text = s.controller || start,
    code = [text, main, header][file]
  const [blank, empty] = useState(false)
  const boat = useRef(initialBoat()),
    control = useRef(buildController(start)),
    pre = useRef<HTMLPreElement>(null)
  const b = boat.current,
    target = control.current.target
  function reset() {
    boat.current = initialBoat()
    run(false)
    draw((k) => k + 1)
    log('Reset · initial heading 75°')
  }
  function build() {
    try {
      if (blank) throw Error('Enter a controller first')
      const next = buildController(text)
      if (next.target < 0 || next.target >= 360) throw Error('Choose target from 0 up to 360 degrees')
      control.current = next
      boat.current = initialBoat()
      log('Controller parsed · MASC-01 · 20 Hz')
      run(true)
      draw((k) => k + 1)
    } catch (e) {
      log(String(e))
      run(false)
    }
  }
  useEffect(() => {
    if (!running) return
    const id = setInterval(() => {
      try {
        for (let i = 0; i < warp; i++) advance(boat.current, control.current)
        draw((k) => k + 1)
        if (boat.current.time >= 30) {
          run(false)
          log('Run complete · inspect the measured response.')
        }
      } catch (e) {
        run(false)
        log(String(e))
      }
    }, 50)
    return () => clearInterval(id)
  }, [running, warp])
  const src = blank && !file ? '' : code
  const h = Prism.highlight(src, Prism.languages.cpp, 'cpp')
  return (
    <div className="ide">
      <div className="toolbar row">
        <a href="#/" className="brand">
          <img alt="" src="./wave.svg" />
          MASC
        </a>
        <span className="labname">Virtual Robotics Lab</span>
        <span className="labtitle">03 / Heading control</span>
        <div className="row">
          <button title="Listen to feedback lesson" onClick={() => playLesson(unit('f4'))}>
            <Volume2 />
            <span>Listen</span>
          </button>
          <button className="primary" onClick={build}>
            <Play fill="currentColor" />
            Build &amp; Run
          </button>
          <button
            aria-label={running ? 'Pause simulation' : 'Resume simulation'}
            disabled={b.time >= 30}
            onClick={() => run(!running)}
          >
            {running ? <Pause /> : <Play />}
          </button>
          <button aria-label="Reset simulation" onClick={reset}>
            <RotateCcw />
          </button>
        </div>
      </div>
      <div className="workspace">
        <div className="labrail">
          <button title="Lab instructions" aria-label="Lab instructions" onClick={() => help(true)}>
            <BookOpen />
          </button>
          <button title="Edit controller" aria-label="Edit controller" onClick={() => set(0)}>
            <FileCode />
          </button>
          <button
            title="Download controller"
            aria-label="Download controller"
            onClick={() => download(filenames[0], text)}
          >
            <Download />
          </button>
          <button title="Open sensors" aria-label="Open sensors" onClick={() => tab(2)}>
            <Compass />
          </button>
        </div>
        <div className="editor">
          <div className="labtabs">
            {filenames.map((name, i) => (
              <button className={file === i ? 'sel' : ''} onClick={() => set(i)} key={name}>
                <small>C++</small>
                {name}
              </button>
            ))}
          </div>
          <div className="editbox">
            <pre ref={pre} aria-hidden="true">
              <code
                dangerouslySetInnerHTML={{
                  __html: h
                    .split('\n')
                    .map((line, i) => `<span class="codeLine"><em>${i + 1}</em>${line}</span>`)
                    .join('\n'),
                }}
              />
            </pre>
            <textarea
              autoCapitalize="off"
              autoCorrect="off"
              wrap="off"
              onScroll={(e) => {
                pre.current!.scrollTop = e.currentTarget.scrollTop
                pre.current!.scrollLeft = e.currentTarget.scrollLeft
              }}
              aria-label="Controller code"
              readOnly={file !== 0}
              spellCheck={false}
              value={src}
              onChange={(e) => {
                run(false)
                empty(!e.target.value)
                save({ controller: e.target.value })
                log('Source changed · build to apply')
              }}
            />
          </div>
          <div className="con">
            <div className="row spread">
              <strong>
                <SquareTerminal size={16} /> Console
              </strong>
              <button
                onClick={() => {
                  save({ controller: start })
                  control.current = buildController(start)
                  empty(false)
                  set(0)
                  reset()
                }}
              >
                Restore example
              </button>
            </div>
            <p role="status" className={consoleMsg.includes('Error') ? 'err' : ''}>
              {consoleMsg}
            </p>
            <small>Browser simulation · C++ subset</small>{' '}
            <button onClick={() => help(true)}>Lab guide ↗</button>
          </div>
        </div>
        <div className="labmain">
          <div className="labtabs">
            {['3D Simulation', 'Chart', 'Sensors'].map((t, i) => (
              <button key={t} onClick={() => tab(i)} className={page === i ? 'sel' : ''}>
                {t}
              </button>
            ))}
            <span className={running ? 'live' : ''}>
              ● {running ? 'LIVE' : b.time >= 30 ? 'END' : 'IDLE'}
            </span>
            <select aria-label="Lab speed" value={warp} onChange={(e) => fast(+e.target.value)}>
              {[1, 2, 5, 10].map((i) => (
                <option key={i} value={i}>
                  {i}×
                </option>
              ))}
            </select>
          </div>
          <div className="viewport">
            {page === 0 ? (
              <>
                <Ocean boat={boat} view={camera} target={target} />
                <label className="camera">
                  <Camera size={18} />
                  <select aria-label="Camera" value={camera} onChange={(e) => view(e.target.value)}>
                    {['Follow', 'Chase', 'Overhead'].map((v) => (
                      <option key={v} value={v}>
                        {v} camera
                      </option>
                    ))}
                  </select>
                </label>
              </>
            ) : page === 1 ? (
              <svg className="labchart" viewBox="-96 -50 192 100">
                <defs>
                  <pattern id="mesh" width="5" height="5" patternUnits="userSpaceOnUse">
                    <path d="M5 0H0V5" stroke="#467997" strokeWidth=".16" fill="none" />
                  </pattern>
                </defs>
                <rect x="-96" y="-50" width="192" height="100" fill="url(#mesh)" />
                <polyline
                  points={b.trace.map((p) => p.x + ',' + -p.y).join(' ')}
                  stroke="#19f1d7"
                  strokeWidth=".6"
                  fill="none"
                />
                <path
                  transform={`translate(${b.x} ${-b.y}) rotate(${b.h})`}
                  d="M0 -3L1.5 2L0 1L-1.5 2Z"
                  fill="#ffe043"
                />
                <text x="-86" y="45" fontSize="4" fill="white">
                  Grid 5 m · north up
                </text>
              </svg>
            ) : (
              <div className="readouts">
                {[
                  ['Elapsed', b.time, 's'],
                  ['Yaw rate', b.rate, '°/s'],
                  ['Rudder demand', b.rudder, '°/s'],
                  ['East', b.x, 'm'],
                  ['North', b.y, 'm'],
                  ['Heading', b.h, '°'],
                ].map(([name, v, u]) => (
                  <div key={name}>
                    {name}
                    <strong>
                      {(+v).toFixed(2)} {u}
                    </strong>
                  </div>
                ))}
              </div>
            )}
            {page !== 2 && (
              <div className="compass">
                <span>N</span>
                <ArrowUp size={32} style={{ transform: 'rotate(' + b.h + 'deg)' }} />
              </div>
            )}
          </div>
          <div className="gauges">
            {[
              ['Heading', b.h.toFixed(1) + '°'],
              ['Depth', '6.4 m'],
              ['Speed', '1.5 m/s'],
              ['Battery', (94 - b.time / 300).toFixed(1) + '%'],
            ].map(([k, v]) => (
              <span key={k}>
                {k} <b>{v}</b>
              </span>
            ))}
          </div>
          <div className="graph">
            <div className="row spread">
              <strong>Heading response over time</strong>
              <small>
                <span>━━</span> Measured　<b>┄┄</b> Target
              </small>
            </div>
            <Graph b={b} target={target} />
          </div>
        </div>
      </div>
      <div className="idefoot row spread">
        <span>
          <Check size={16} /> Saved locally
        </span>
        <a href="#/lesson/f4">Feedback lesson</a>
        <span>C++　 |　 UTF-8</span>
      </div>
      {open && (
        <Modal title="Heading control" close={() => help(false)}>
          <p>
            Change target to 120 and compare kp values of 0.2, 0.6 and 1.2. The dashed line in the water
            points along the commanded heading. The diamond moves with the vehicle. Build resets the
            30-second trial. Measure peak overshoot and the time to remain within one degree. Restore
            example returns to the original source.
          </p>
          <p>
            The editor interprets scalar double declarations, arithmetic, parentheses, std::remainder,
            auv.getHeading() and auv.setRudder(). It cannot compile arbitrary C++. The main and header
            tabs show the read-only native harness. Download your controller into the lab kit and compile
            it there.
          </p>
          <pre>c++ -std=c++17 main.cpp heading_controller.cpp -o helm{'\n'}./helm &gt; trace.csv</pre>
          <p>
            The first line links the controller and driver. The next saves one row per 0.05 s step. The
            wrapped error avoids long turns. Gain times error gives the demanded yaw rate, clamped to
            ±30°/s. Actual rate moves 2.5% towards it per step, representing a two-second response.
            Heading integrates that rate. The chart uses constant speed and depth. Battery drain and
            seabed are illustrative.
          </p>
          <a href="./masc-labs.zip" download>
            Download lab kit
          </a>
        </Modal>
      )}
    </div>
  )
}
