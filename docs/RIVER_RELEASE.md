# Charles River teaching trial

[Open the survey](https://benhaddley.github.io/MASC/#/survey) · [Five guided experiments and sources](RIVER_SURVEY.md) · [Current video results by module and every local introduction](RIVER_VIDEO_AUDIT.md#current-results)

## A first run

A student in [the first lesson](https://benhaddley.github.io/MASC/#/learn/f1) can take a battery adjustment from the preflight investigation into this survey. The survey also opens directly with a viable trim setting. Start at Dockside. Move the battery forward and try to launch, restore trim and then halve the steering time step. A stable calculation can still miss its target. Compare the computed trajectory with the analytic solution before trusting a turn.

At Telemetry, predict whether a second sender can transmit after 4 seconds. Reduce the range from 3,000 to 1,500 metres and check the two reservations again. The round trip drops from 5.5875 to 3.5875 seconds. This allows a new position observation at 80 seconds when the relay is working. Return to the default settings for the following experiment.

## What a result means

The [exported trial](checks/river-run.json) uses river seed 2, a two-hour-old map and loss of bottom lock. Both policies face the same synthetic bloom boundary and current. A hit means that the sample is at most two metres from the actual boundary, including exactly two metres on either side.

| Route | Hits out of 12 | Root mean square miss |
| --- | --- | --- |
| Fixed | 1 | 6.45 m |
| Adaptive | 6 | 2.43 m |

The adaptive policy collects more useful samples under these conditions. Repeat with a 2 Wh budget. Neither option retains the 0.50 Wh recovery reserve. Losing depth instead halts both policies at 60 seconds. The right decision depends on the evidence from that run.

Download the [CSV](checks/river.csv) and [reference script](checks/check_river.py) into one folder. Run `python3 check_river.py` there to check the threshold, missing input and both sets of measurements. In the live exercise, fix the starter and run it against your own trial. The [project backup](../SAVE_FORMAT.md#optional-river-survey) preserves two comparisons and your Python draft.

## Screens from the deployed site

[Dockside](student/26-river-dock.png) · [Survey tracks](student/27-river-track.png) · [Phone layout](student/28-river-phone.png) · [Repaired Python exercise](student/29-river-python.png) · [MOLA in the sensor lesson](student/30-mola.png)

[Earlier C++ exercise](student/24-exercise.png) · [Split-screen robotics lab](student/25-laboratory.png)

## Release checks

The [Pages workflow](https://github.com/BenHaddley/MASC/actions/runs/53202692266) published [9c3a73b](https://github.com/BenHaddley/MASC/commit/9c3a73b5ff97af8a494d332e48939e545a584379) on 2 January 2027 NZDT. Both public bundles matched the tested build byte for byte, including `index-DbAa-uO8.js` and `River-CtgzS-Y0.js`. The equations and lesson 4 narration files matched their local checksums.

- The new activity connects 46 lessons across 15 modules. It is optional. The course retains [17 modules and 190 practical lessons](LESSON_COVERAGE.md), with [64 original IDs, 126 additions and the 26-session crosswalk](RECONCILIATION.md). No existing credit or exercise was replaced.
- The local test suite passed 1,062 tests. The production build passed. All 111 Chromium tests in the full local run passed. They included failing and corrected code, terminal sessions, controller faults and recovery, checks on actual plots, the final expedition and project export. The written defence remains a self-review.
- The deployed site passed 33 distinct browser tests across Chromium, Firefox and WebKit. All three engines exercised the 21 optional investigations, river controls, Python repair, downloads and the [fresh-profile transfer](../tests/river-transfer.spec.ts) of two comparisons plus an incomplete Python draft. The [survey walkthrough](../tests/river.spec.ts) used 1,400 and 390 pixel viewports. The automated accessibility scan covered the desktop Chromium survey stage. The sign-in and player-error interface tests used fixtures.
- Fresh Chromium sessions loaded all [190 offline lessons](checks/routes.json) at each of two widths and followed the [64 original reader links](checks/reader-paths.json) to the corresponding assignments. A route check verifies access, retry and recovery. Grading is checked separately.
- The six exported CSV files matched row by row across the two widths in all three browsers, allowing numerical differences of 1e−9. Independent Python 3 runs passed the three tests for each download. The [map-age experiment](RIVER_SURVEY.md#when-does-the-fixed-line-win) reproduced an adaptive win, a fixed win and a tie in each browser. The initial automation selected two pieces of feedback with the same CSS class. Targeting the status message corrected the test. It required no change to the site.
- A [second experiment](checks/river-sweep.csv) ran 480 matched comparisons at each of two energy budgets. All 960 paired trials used the production equations. Results apply to the synthetic teaching domain. The [engineering model reference comparison](PHYSICS_VALIDATION.md) is a separate test.
- Local decoding found signal in 6,305 passages across the 190 lesson tracks and the equations track, totalling 31,275 seconds. The [previous module run](checks/field-listening.txt) followed 195 passages from one Play gesture in a profile with prior activities credited. The survey is interactive. Each stage has its own Listen action so the learner can change settings between explanations.
- The latest [survey narration run](checks/river-voice.txt) exercised the real Web Speech API on Pages over 8 minutes 2 seconds. All 60 utterances started and ended, with a maximum 59 ms between successive utterances within a stage. The browser output was muted. The test measures event timing. Pronunciation, voice quality and locked-screen playback on physical phones remain unverified.

## Video coverage

The [module table and 80 individual reviews](RIVER_VIDEO_AUDIT.md) preserve the original discovery categories and separate actual results. The [machine-readable record](checks/lesson-manifest.json) and [human-readable ledger](VIDEO_VERIFICATION.md) cover all 190 lessons. The 112 assigned intervals use 112 different videos. Cumulative learner checks on GitHub Pages recorded 111 successful intervals at 1×. That total carries forward 110 earlier passes. Seven intervals passed the more detailed controls on both review origins. Their evidence overlaps with six of the public learner passes.

- [MBARI’s MOLA exercise](https://benhaddley.github.io/MASC/#/learn/policy) advanced through 27 seconds and passed continuation, pause, replay, rate change and seek checks.
- [Surface and submerged links](https://benhaddley.github.io/MASC/#/learn/masc-007) passed a 32-second review in development and on Pages. Six attempts through the public lesson encountered stalls, an early pause or a blocked start. It remains unverified in that view. A learner can use the MASC demonstration. See [recorded trials](checks/attempts.json).
- Another 78 lessons open with a local introduction. The priorities are 44 pending visual reviews, 22 missing task-specific command demonstrations, nine pending playback checks, one disabled embed and two gaps without a matching interval. Of the 40 short opening checks, five advanced. One of those, the CSIRO film, failed during two subsequent full attempts. See [research notes](RESEARCH_NOTES.md#river-survey-review). An opening does not qualify a clip.
- These tests cannot establish availability for signed-in users, other regions or all devices. No sign-in restriction was bypassed. Authentication prompts may be reported separately from playback errors. The physical phone, acoustic modem, live vehicle and river deployment remain outside these browser trials.
