// The last lesson: a surprise run to diagnose, a claim backed by the student's own numbers, and the whole project to keep.
import { row } from './catalogue.ts'
import { lesson, program, solutions, starters, type CodeTask, type Files } from './lessons.ts'
import type { Check } from './report.ts'
export const EARLY = ['f4', 'l2', 'f3', 'masc-052', 'l26', 'masc-187', 'masc-188', 'masc-189']
export type Kept = Record<string, Files | undefined>
export type Scores = { error: number; uncertainty: number; energy: number; coverage: number; crossings: number }
export type Results = { revision: string; baseline: Scores; adaptive: Scores }
export function results(kept: Kept): { mine: boolean; r: Results } {
  const worked = (lesson('masc-189')!.task as CodeTask).made!['results.json']
  try {
    const r = JSON.parse(kept['masc-189']!['results.json'])
    if ([r.baseline, r.adaptive].every((s) => Number.isFinite(s?.error) && Number.isFinite(s?.energy))) return { mine: true, r }
  } catch {
    // The analysis has not been passed yet.
  }
  return { mine: false, r: JSON.parse(worked) }
}
export const causes = ['The compass stopped updating', 'The rudder jammed', 'The thruster lost power']
export const actions = ['Stop using that reading and surface on dead reckoning', 'Stop the thruster and call for recovery', 'Drop to the surface on buoyancy and call for recovery', 'Raise the controller gain and carry on']
/** A minute of a leg with a turn at 20 s. One thing fails. Every later symptom follows from it. */
export function surprise(attempt: number) {
  const kind = [0, 1, 2, 1, 0, 2][attempt % 6]
  const at = [34, 28, 37, 41, 25, 31][attempt % 6]
  let [heading, rate, fin, speed, motor] = [60, 0, 0, 1.5, 0.36]
  let seen = heading
  let seed = 77 + attempt
  const noise = () => (seed = (seed * 48271) % 2147483647) / 2147483647 - 0.5
  const rows: number[][] = []
  for (let i = 0; i <= 1200; i++) {
    const t = i * 0.05
    const failed = t >= at
    // The commanded heading keeps moving a little after the turn, so a jammed rudder shows at once.
    const wanted = t < 20 ? 60 : 120 + 12 * Math.sin((t - 20) / 3)
    const truth = heading + 1.2 * noise()
    if (i % 10 === 0 && !(kind === 0 && failed)) seen = truth
    const command = Math.max(-1, Math.min(1, 0.03 * (wanted - seen)))
    if (!(kind === 1 && failed)) fin += (0.05 * (command - fin)) / 0.18
    const grip = Math.min(1, speed ** 2 / 1.6)
    rate += (0.05 * (42 * fin * grip - rate)) / 0.78
    heading += 0.05 * rate
    if (kind === 2 && failed) motor = 0
    speed += (0.05 * (150 * motor - 24 * speed * speed)) / 132
    if (i % 10 === 0) rows.push([t, wanted, seen, command, fin, Math.max(0, 150 * motor + 2 * noise()), speed, 20 * speed])
  }
  return { kind, at, rows }
}
export type Answers = { at: string; cause: string; action: string; next: string; limit: string; numbers: string[]; claim: string; evidence: string; reasoning: string }
export const nexts = ['The adaptive survey', 'The baseline survey', 'Neither, they cannot be compared']
export const limits = ['That the adaptive plan would also win in a real sea', 'How far each estimate was from the modelled front', 'How much energy each survey used']
export const asks: [string, (r: Results) => number, string, number][] = [
  ['Baseline mean error', (r) => r.baseline.error, 'm', 0.06],
  ['Adaptive mean error', (r) => r.adaptive.error, 'm', 0.06],
  ['Baseline energy', (r) => r.baseline.energy, 'Wh', 0.06],
  ['Adaptive energy', (r) => r.adaptive.energy, 'Wh', 0.06],
]
const words = (t: string) => t.trim().split(/\s+/).filter(Boolean).length
/** The plan their own numbers support. */
export const better = (r: Results) => (r.adaptive.error < r.baseline.error && r.adaptive.energy <= r.baseline.energy + 0.5 ? nexts[0] : nexts[1])
export function defend(a: Answers, attempt: number, kept: Kept, made: boolean): Check[] {
  const s = surprise(attempt)
  const { r } = results(kept)
  const check = (name: string, ok: boolean, detail: string, advice: string): Check => ({ name, ok, detail: detail || 'no answer', advice })
  const n = (v: string) => (v.trim() === '' ? NaN : Number(v.replace('−', '-')))
  const quoted = [...a.evidence.matchAll(/\d+(?:\.\d+)?/g)].map((m) => Number(m[0]))
  const used = asks.filter(([, f]) => quoted.includes(f(r))).length
  return [
    check('When it went wrong', Math.abs(n(a.at) - s.at) <= 2, a.at && a.at + ' s', 'Find the earliest moment when a line stops doing what it should, to within 2 s.'),
    check('What failed', a.cause === causes[s.kind], a.cause, 'Ask which measurement went flat, or which command was ignored first.'),
    check('What to do', a.action === actions[s.kind], a.action, ['The compass is the only thing lost. Nautilus can still steer and estimate.', 'With no steering, moving on makes things worse.', 'With no thrust it cannot drive home. It has a little spare lift.'][s.kind]),
    ...asks.map(([name, f, unit, by], i) => check(name, Math.abs(n(a.numbers[i] ?? '') - f(r)) <= by, a.numbers[i] && `${a.numbers[i]} ${unit}`, 'Copy this from your latest analysis, to one decimal place.')),
    check('The decision fits the numbers', a.next === better(r), a.next, 'Compare the errors, and then the energies, of two surveys flown in the same conditions.'),
    check('What the results cannot show', a.limit === limits[0], a.limit, 'Two of these are in your logs. One is about a place you have not been.'),
    check('Your claim', words(a.claim) >= 8, words(a.claim) + ' words', 'Say what you would do next, in at least 8 words.'),
    check('Your evidence', words(a.evidence) >= 12 && used >= 2, `${words(a.evidence)} words, ${used} of your results quoted`, 'Quote at least two of the results above, with their units.'),
    check('Your reasoning', words(a.reasoning) >= 25, words(a.reasoning) + ' words', 'Say why the numbers support the claim and what they cannot show, in at least 25 words.'),
    check('The project file', made, made ? 'made' : 'not made yet', 'Press Make the project file after your last change.'),
  ]
}
export function report(a: Answers, kept: Kept): string {
  const { r, mine } = results(kept)
  const line = (name: string, s: Scores) => `| ${name} | ${s.error} m | ${s.uncertainty} m | ${s.energy} Wh | ${s.coverage}% | ${s.crossings} |`
  return `# Nautilus expedition report

Vehicle MASC-01. Code revision ${r.revision}. Seed 190.${mine ? '' : '\n\nThese results came from the worked solution, because the analysis had not been passed when this file was made.'}

## Claim

${a.claim.trim() || '(not written yet)'}

## Evidence

${a.evidence.trim() || '(not written yet)'}

| Survey | Mean error | Uncertainty | Energy | Coverage | Crossings |
|---|---|---|---|---|---|
${line('Baseline', r.baseline)}
${line('Adaptive', r.adaptive)}

## Reasoning

${a.reasoning.trim() || '(not written yet)'}

## Limits

The vehicle, water and sensors are simple teaching models. The position was known, there was no current and the front did not move. These results do not show how either survey would do in a real sea.
`
}
/** Every program of the expedition, each in its own folder with all the files it needs. */
export function project(a: Answers, kept: Kept): Files {
  const out: Files = {}
  const parts: [string, string][] = [['1-plan', 'l26'], ['2-baseline', 'masc-187'], ['3-adaptive', 'masc-188'], ['4-analysis', 'masc-189']]
  for (const [folder, id] of parts) {
    const t = lesson(id)!.task as CodeTask
    const own = kept[id] ?? solutions(t)
    const files = program(t, Object.fromEntries(Object.keys(starters(t)).map((k) => [k, own[k]])), kept)
    for (const [name, text] of Object.entries(files)) out[`${folder}/${name}`] = text
  }
  const from = [...new Set(parts.flatMap(([, id]) => [...((lesson(id)!.task as CodeTask).uses ?? []), id]))]
  out['REPORT.md'] = report(a, kept)
  out['run.sh'] = `#!/bin/sh
# Builds and runs the whole expedition. Needs a C++17 compiler and Python 3.
set -e
cd "$(dirname "$0")"
CXX=\${CXX:-c++}
for part in 1-plan 2-baseline 3-adaptive; do
  echo "== $part"
  (cd $part && $CXX -std=c++17 main.cpp -o run && echo submit | ./run > out.txt && grep -v '^@' out.txt)
done
# The analysis reads the logs these runs have just written.
sed -n 's/^@file|baseline.csv|//p' 2-baseline/out.txt > 4-analysis/baseline.csv
sed -n 's/^@file|truth.csv|//p' 2-baseline/out.txt > 4-analysis/truth.csv
sed -n 's/^@file|adaptive.csv|//p' 3-adaptive/out.txt > 4-analysis/adaptive.csv
echo "== 4-analysis"
(cd 4-analysis && echo submit | python3 main.py | tee out.txt | grep -v '^@')
echo
if grep -h '^@check|[^|]*|0|' */out.txt; then echo "Some checks failed."; exit 1; else echo "All checks passed."; fi
`
  out['README.md'] = `# Nautilus expedition

Run everything with \`sh run.sh\`. It needs a C++17 compiler and Python 3, and nothing from the internet.

| Folder | What it is |
|---|---|
| 1-plan | The baseline plan, stamped with a code revision |
| 2-baseline | The fixed survey and its raw log |
| 3-adaptive | The same water with two vehicles that follow the front |
| 4-analysis | Error, uncertainty, energy and coverage from the logs |

\`main.cpp\`, \`main.py\`, \`check.hpp\`, \`check.py\`, \`expedition.hpp\`, \`judge.hpp\` and \`explore.hpp\` came with the course. These files are yours:

${from.map((id) => `- ${Object.keys(starters(lesson(id)!.task as CodeTask)).join(', ')}, from "${row(id)!.title}"${kept[id] ? '' : ' (worked solution, not passed yet)'}`).join('\n')}

Your findings are in REPORT.md.
`
  return out
}
