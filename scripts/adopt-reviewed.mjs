// Only explicit, reviewed alternatives are eligible for adoption. This command
// does not push or publish. Read the screenshots and update the lesson handoff.
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { originals, specialist } from '../src/core/videos.ts'
import { faults, overlaps, usable } from '../src/core/segment.ts'
import { reviewedPair } from './clip-approval.mjs'
const read = (file) => JSON.parse(readFileSync(file + '.json', 'utf8'))
const save = (file, value) => writeFileSync(file + '.json', JSON.stringify(value, null, 1) + '\n')
const catalogue = read('src/core/clips'),
  ledger = read('src/core/verification')
const alternatives = read('research/alternate-cuts'),
  attempts = read('docs/checks/appendix-plays')
const ids = process.argv.slice(2)
assert(ids.length > 0)
for (const id of ids) {
  const c = catalogue.find((c) => c.id === id),
    source = alternatives[id]
  assert(c && source && originals[id] && !specialist[id], id + ' is ineligible or already assigned')
  const trial = {
    ...c,
    v: source.video,
    start: source.start,
    end: source.end,
    runtime: Math.floor(source.observedSourceDuration),
  }
  const dual = reviewedPair(trial, source, attempts)
  assert(dual, id + ' has no matching local and live approval')
  assert.deepEqual(faults(trial), [])
  assert(source.channel && source.title && source.screen && source.transition)
  const old = ledger[id]
  Object.assign(c, trial, {
    title: source.title,
    channel: source.channel,
    action: 'replaced',
    review: 'captions',
    note: [source.first, source.last, source.screen, source.limit].join(' '),
    embed: true,
    language: 'en',
    checked: source.checked,
    basis: 'Reviewed alternative',
  })
  ledger[id] = { ...dual.local, pagesReview: dual.pages, previousAttempt: old }
}
assert.deepEqual(overlaps(catalogue.filter(usable)), [])
save('src/core/clips', catalogue)
save('src/core/verification', ledger)
