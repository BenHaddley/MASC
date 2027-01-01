import {useExperiment,type Notebook} from './useExperiment'
import { challenge, fits, legs, type Link } from './lessons'
import type { Check } from './report'
import { Slider } from '../ui/common'
const sec = (n: number) => (n < 0.001 ? (n * 1e6).toFixed(0) + ' µs' : +n.toFixed(2) + ' s')
export function Timeline({ k, timeout }: { k: Link; timeout: number }) {
  const { air, travel, processing, reply } = legs(k)
  const end = Math.max(reply, timeout) * 1.08 || 1
  const x = (t: number) => 74 + (t / end) * 326
  const late = timeout < reply
  const parts: [number, number, string, string][] = [
    [0, air, 'near', 'air'],
    [air, travel, 'water', 'travel'],
    [air + travel, processing, 'far', 'processing'],
    [air + travel + processing, air, 'far', 'air'],
    [2 * air + travel + processing, travel, 'water', 'travel'],
  ]
  const row = { near: 30, water: 78, far: 126 }
  const words = `The whole reply arrives at ${sec(reply)}. Your timeout is ${sec(timeout)}. ${late ? 'The sender retries while the reply is still travelling.' : 'The reply arrives first, so there is no needless retry.'}`
  return (
    <figure>
      <svg viewBox="0 0 420 200" role="img" aria-label={words}>
        <rect width="420" height="200" className="sea" />
        {[
          ['Nautilus', 30],
          ['In water', 78],
          ['Far modem', 126],
        ].map(([t, y]) => (
          <text key={t} x="8" y={+y + 15}>{t}</text>
        ))}
        {parts.map(([from, len, where, kind], i) =>
          len > 0 ? (
            <rect key={i} x={x(from)} width={Math.max(1.5, (len / end) * 326)} y={row[where as 'near']} height="24" className={'bar ' + kind} />
          ) : null,
        )}
        <line x1={x(reply)} x2={x(reply)} y1="18" y2="168" className="arrive" />
        <text x={Math.min(x(reply), 330)} y="184">Reply {sec(reply)}</text>
        <line x1={x(timeout)} x2={x(timeout)} y1="18" y2="168" className={late ? 'limit bad' : 'limit'} />
        <text x={Math.min(x(timeout), 320)} y="13">Timeout {sec(timeout)}</text>
      </svg>
      <figcaption>
        <i className="key air" /> Sending <i className="key travel" /> Travelling <i className="key processing" /> Processing. {words}
      </figcaption>
    </figure>
  )
}
export function LinkLab({ attempt, onResult,...notebook }: Notebook & { attempt: number; onResult: (c: Check[]) => void }) {
 const initial={metres:3000,speed:1500,bytes:0,bps:1000,processing:0}
 const [{k,timeout,answers},save]=useExperiment(notebook,{k:initial,timeout:3,answers:['','']},o=>Number.isFinite(o.timeout)&&
  Object.keys(initial).every(key=>Number.isFinite(o.k[key as keyof Link]))&&o.k.speed>0&&o.k.bps>0&&o.answers.length===2&&o.answers.every(v=>typeof v==='string'))
 const part=(p:Partial<Link>)=>save({k:{...k,...p}})
 const type=(answers:string[])=>save({answers})
 const wait=(timeout:number)=>save({timeout})
  const { travel, air, reply } = legs(k)
  const tests = challenge(attempt)
  function submit(e: React.FormEvent) {
    e.preventDefault()
    onResult(
      tests.map((t, i) => {
        const n = answers[i].trim() === '' ? NaN : Number(answers[i])
        const r = legs(t).reply
        const near = Math.abs(n - legs(t).travel) < 0.01
        return {
          name: `Link ${i + 1}, ${t.metres.toLocaleString('en-AU')} m`,
          ok: fits(t, n),
          detail: Number.isFinite(n) ? n + ' s timeout' : 'no number entered',
          advice: !Number.isFinite(n)
            ? 'Enter seconds as a number.'
            : near
              ? 'That covers one crossing. The reply has to come back too.'
              : n < r
                ? 'Too short. The reply is still on its way. Check both crossings, both packets and processing.'
                : 'Long enough, but it waits more than a quarter longer than it needs to.',
        }
      }),
    )
  }
  return (
    <>
      <Timeline k={k} timeout={timeout} />
      <div className="controls">
        <Slider label="Distance" unit=" m" min={500} max={6000} step={250} value={k.metres} on={(metres) => part({ metres })} />
        <Slider label="Sound speed" unit=" m/s" min={1450} max={1550} step={10} value={k.speed} on={(speed) => part({ speed })} />
        <Slider label="Packet size" unit=" bytes" min={0} max={500} step={25} value={k.bytes} on={(bytes) => part({ bytes })} />
        <Slider label="Data rate" unit=" bit/s" min={200} max={5000} step={100} value={k.bps} on={(bps) => part({ bps })} />
        <Slider label="Processing" unit=" s" min={0} max={2} step={0.1} value={k.processing} on={(processing) => part({ processing })} />
        <Slider label="Timeout" unit=" s" min={0.5} max={20} step={0.5} value={timeout} on={wait} />
      </div>
      <p className="readout">
        One crossing {sec(travel)}. One packet {sec(air)}. Full reply {sec(reply)}. The same exchange by radio in air would
        take {sec((2 * k.metres) / 3e8 + 2 * air + k.processing)}.
      </p>
      <form onSubmit={submit} className="linkTest">
        <h3>Choose a timeout for each link</h3>
        {tests.map((t, i) => (
          <label key={i + '/' + attempt}>
            {t.metres.toLocaleString('en-AU')} m, 1,500 m/s, {t.bytes} byte packets at {t.bps.toLocaleString('en-AU')} bit/s, {t.processing} s processing
            <span className="row">
              <input inputMode="decimal" value={answers[i]} onChange={(e) => type(answers.map((a, j) => (i === j ? e.target.value : a)))} /> seconds
            </span>
          </label>
        ))}
        <button className="primary">Submit</button>
      </form>
    </>
  )
}
