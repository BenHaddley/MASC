// Reproduce the map-age experiment with the same choices a student has in the UI.
// Each row contains two alternative trajectories through an identical environment.
import { presets, riverVersion, runPair, standard, decision } from '../src/core/riverMission.ts'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const summary = []
const rows = []
for (const path of presets.path)
  for (const range of ['3000', '1500']) {
    const score = { adaptive: 0, fixed: 0, tied: 0 }
    for (const seed of presets.seed)
      for (const current of presets.current) {
        let baseline
        for (const age of presets.age) {
          const settings = { ...standard, path, range, seed, age, current }
          const trial = runPair(settings)
          const { fixed, adaptive } = trial
          // The fixed pilot never reads the older map.
          if (baseline) assert.deepEqual(fixed.samples, baseline)
          baseline = fixed.samples
          for (const run of [fixed, adaptive]) {
            assert(run.returns && !run.aborted)
            assert.equal(run.samples.length, 13)
            const hits = run.samples.slice(1).filter((t) => Math.abs(t.north - t.front) <= 2)
            assert.equal(run.count, hits.length)
          }
          const winner = fixed.count === adaptive.count ? 'tied' : fixed.count > adaptive.count ? 'fixed' : 'adaptive'
          score[winner]++
          const tighter = runPair({ ...settings, budget: '2' })
          assert.equal(decision(tighter), 'Shorten both routes')
          rows.push([
            riverVersion,
            path,
            range,
            seed,
            current,
            age,
            fixed.count,
            adaptive.count,
            fixed.remaining,
            adaptive.remaining,
            winner,
            decision(tighter),
          ])
        }
      }
    summary.push({ path, range, ...score })
  }
assert.equal(rows.length, 480)
const columns = [
  'model',
  'path',
  'range_m',
  'seed',
  'current_mps',
  'map_age_h',
  'fixed_hits',
  'adaptive_hits',
  'fixed_remaining_Wh',
  'adaptive_remaining_Wh',
  'winner_at_3_Wh',
  'decision_at_2_Wh',
]
writeFileSync('docs/checks/river-sweep.csv', [columns, ...rows].map((row) => row.join(',')).join('\n') + '\n')
console.table(summary)
