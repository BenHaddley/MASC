import { useState } from 'react'
import { packages, packageName, scorePlan, type RecoveryPlan } from './recoveryMission'
import { useCore } from './shelf'
import { download } from '../store'
const vessel = ['West', 'East']
const colour = ['#45edcd', '#ffcf55']
export function RecoveryMission() {
  const { core, save } = useCore()
  const plan = core.recovery ?? { routes: [[], []], fault: false }
  const [boat, choose] = useState(0)
  const [checked, check] = useState(false)
  function edit(next: RecoveryPlan) {
    check(false)
    save((s) => ({ ...s, recovery: next }))
  }
  function assign(n: number) {
    const routes = plan.routes.map((list) => list.filter((v) => v !== n))
    if (!plan.routes[boat].includes(n)) routes[boat].push(n)
    edit({ ...plan, routes })
  }
  const { left, craft, ok } = scorePlan(plan)
  return (
    <details className="freshReading">
      <summary>Field challenge · Recover six drifting instruments</summary>
      <p>
        A scout has located six floating sensors. Two surface boats have one opportunity to collect them. Assume their fixes
        stay constant during this short run. Each boat returns to its own dock. Select a boat, then assign instruments in visit
        order. Selecting an assigned instrument transfers it, or releases it from the same boat.
      </p>
      <p>
        Predict which return leg costs more. At 1 m/s each metre takes one second. From West to A the first leg is √(25² + 27²)
        = 36.8 m. The limits already allow for battery reserve. Turns and collection take no time here.
      </p>
      <svg
        viewBox="0 0 380 232"
        className="helmDial"
        role="img"
        aria-label="Instrument fixes in east and north metres. Both docks are on the southern edge. Coordinates and visit order follow."
      >
        {Array.from({ length: 9 }, (_, i) => (
          <path
            key={i}
            d={'M' + (30 + 40 * i) + ' 12v182' + (i < 5 ? 'M30 ' + (194 - i * 40) + 'h320' : '')}
            stroke="#39546a"
          />
        ))}
        {craft.map(({ track }, i) => (
          <g key={i}>
            <polyline
              stroke={colour[i]}
              strokeWidth="2.5"
              fill="none"
              strokeDasharray={i ? '6 3' : undefined}
              points={track.map(([x, y]) => 30 + 2 * x + ',' + (194 - 2 * y)).join(' ')}
            />
            <text x={i ? 287 : 12} y="217">
              {vessel[i]}
            </text>
          </g>
        ))}
        {packages.map(([x, y], n) => {
          const owner = plan.routes.findIndex((a) => a.includes(n))
          return (
            <g key={n} transform={'translate(' + (30 + 2 * x) + ' ' + (194 - 2 * y) + ')'}>
              <circle r="11" fill={colour[owner] ?? '#f7fbff'} />
              <text fill="#102338" textAnchor="middle" y="5">
                {packageName(n)}
              </text>
            </g>
          )
        })}
      </svg>
      <div className="row">
        {vessel.map((v, i) => (
          <button key={v} aria-pressed={boat === i} onClick={() => choose(i)}>
            {v} boat · ({i * 160}, 0)
          </button>
        ))}
      </div>
      <div className="row">
        {packages.map(([x, y], n) => (
          <button key={n} onClick={() => assign(n)} aria-pressed={plan.routes[boat].includes(n)}>
            {packageName(n)} ({x}, {y})
          </button>
        ))}
      </div>
      {craft.map(({ length, limit, margin }, i) => (
        <p key={i}>
          <b>{vessel[i]}</b> → {plan.routes[i].map(packageName).join(' → ')} → dock · {length.toFixed(1)} of {limit} m ·{' '}
          {margin.toFixed(1)} m spare
        </p>
      ))}
      <label>
        <input type="checkbox" checked={plan.fault} onChange={(e) => edit({ ...plan, fault: e.target.checked })} /> West loses
        power. Transfer work to the charged East boat.
      </label>
      <div className="row">
        <button onClick={() => check(true)}>Check recovery plan</button>
        <button onClick={() => edit({ ...plan, routes: [[], []] })}>Clear routes</button>
      </div>
      {checked && (
        <p role="status" className={ok ? 'yes' : 'no'}>
          {left.length
            ? 'Unallocated instruments · ' + left.map(packageName).join(', ')
            : !ok
              ? 'The return trip exceeds a boat’s range. Transfer a distant package or change the order.'
              : plan.fault
                ? 'All instruments recovered after the fault. Both boats returned within range.'
                : 'Both routes fit. Now activate the power fault and check again.'}
        </p>
      )}
      {checked && ok && (
        <button onClick={() => download('recovery.json', { project: core.project, packages, plan, craft })}>
          Export recovery log
        </button>
      )}
      <details>
        <summary>Worked routes</summary>
        <p>
          Try West A–B–C and East D–E–F. West uses 252.3 m. After the fault, leave A–B to West and give C–E–D–F to East. The
          new round trips are 175.5 and 280.4 m. What changed in the allocation and what changed in the order?
        </p>
      </details>
      <p>
        This optional exercise adapts{' '}
        <a href="https://oceanai.mit.edu/2.680/pdfs/lab_class_13_rescue_pt1.pdf">MIT 2.680 Lab 13</a> for scientific recovery.
        Your plan follows you across fleet lessons. It carries no extra course credit.
      </p>
    </details>
  )
}
