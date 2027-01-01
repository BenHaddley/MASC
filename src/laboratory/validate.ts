import { Hydrodynamics, nautilus, remus } from './engineering.ts'
import { clip, defaults, rad } from './model.ts'
type Run = {
  model: 'Nautilus' | 'REMUS'
  case: 'coast' | 'circle' | 'current' | 'feedback'
  steps: number
  rows: number[][]
  stop?: number
  radius?: number
}
export type Fixture = { rev: string; runs: Run[] }
const bands = {
  'Position (m)': [0, 1],
  'Depth (m)': [2],
  'Roll & pitch (rad)': [3, 4],
  'Heading (rad)': [5],
  'Velocity (m/s)': [6, 7, 8, 24, 25, 26],
  'Angular rates (rad/s)': [9, 10, 11, 27, 28, 29],
  'Actual fins (rad)': [12, 13],
  'Shaft (rpm)': [14, 17],
  'Controller (rad)': [15, 16],
  'Acceleration (m/s²)': [18, 19, 20],
  'Angular acceleration (rad/s²)': [21, 22, 23],
}
export const tolerance = 1e-6
export function compare(fixture: Fixture) {
  return fixture.runs.map((run) => {
    const h = new Hydrodynamics(run.model === 'Nautilus' ? nautilus(defaults) : remus)
    h.eta[2] = 20
    let cmd: number[] = [],
      stop: number | undefined,
      start: number[] = [],
      stopStep = 0
    const errors: Record<string, number> = {}
    for (let i = 0; i < run.steps; i++) {
      if (i % 5 === 0) {
        cmd = [0, 0, 1100]
        if (run.case === 'coast' && i >= 2000) cmd[2] = 0
        if (run.case === 'circle' && i >= 1000) cmd[0] = 8 * rad
        if (run.case === 'current' && i >= 500 && i < 2000) cmd = [-6 * rad, 4 * rad, 1100]
        if (run.case === 'feedback') {
          cmd[0] = clip(0.65 * (Math.PI / 2 - h.eta[5]) - 0.4 * h.nu[5], -0.25, 0.25)
          cmd[1] = clip(0.08 * (22 - h.eta[2]) + 0.8 * h.eta[4] + 0.3 * h.nu[4], -0.25, 0.25)
        }
      }
      if (i === 2000) start = h.eta.slice()
      h.step(cmd, run.case === 'current' ? 0.22 : 0, 110 * rad)
      if (i >= 2000 && h.nu[0] <= 0.1 && !stopStep) {
        stopStep = i + 1
        stop = Math.hypot(h.eta[0] - start[0], h.eta[1] - start[1])
      }
      if (i % 100 === 99) {
        const ref = run.rows[Math.floor(i / 100)]
        const values = [...h.eta, ...h.nu, ...h.actual, ...cmd, ...h.acceleration, ...h.rates]
        for (const [name, columns] of Object.entries(bands))
          errors[name] = Math.max(
            errors[name] ?? 0,
            ...columns.map((j) => Math.abs(values[j] - ref[j])),
          )
      }
    }
    if (run.stop != null)
      errors['Stopping distance (m)'] = stopStep === run.steps ? Math.abs(run.stop - stop!) : Infinity
    if (run.radius != null)
      errors['Turn radius (m)'] = Math.abs(
        run.radius - Math.hypot(h.rates[0], h.rates[1]) / Math.abs(h.rates[5]),
      )
    const worst = Math.max(...Object.values(errors))
    return {
      model: run.model,
      scenario: run.case,
      errors,
      worst,
      pass: worst <= tolerance,
      depth: h.eta[2],
      heading: h.eta[5] / rad,
    }
  })
}
