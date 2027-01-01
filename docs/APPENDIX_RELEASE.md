# Nautilus field studies and video checks

This is a historical snapshot. The [river survey release](RIVER_RELEASE.md) and [newer video decisions](RIVER_VIDEO_AUDIT.md) follow it.

[Start learning](https://benhaddley.github.io/MASC/#/learn/f1) · [Deployed revision dcdab5a](https://github.com/BenHaddley/MASC/commit/dcdab5adbc338eb55c30b06294b77cf4db38b588) · [Successful deployment](https://github.com/BenHaddley/MASC/actions/runs/53198182168)

Checked on 2 January 2027 NZDT. Module 0 begins with a choice of underwater vehicle. In **Investigate further**, compare trim with the battery forward and centred. Both trials use the same mass. A failed simulated seal check still prevents launch. The two latest records stay available in any linked lesson, including the expedition preflight.

## What changed

The [field study register](FIELD_STUDIES.md) maps nine teaching resources and twelve research readings to 171 lessons. Each investigation includes the reason for studying it, a worked calculation or trace, controls, feedback, a limitation and a link to the source. Their measurements are synthetic. No research reference awards course credit or establishes that a real vehicle model has been validated.

The [research queue](CLIP_QUEUE.md) lists 90 chapter pairs, four proposed whole videos, 37 starts with provisional ceilings, 37 source-only leads and 22 gaps. These are discovery categories. The [timed manifest](checks/lesson-manifest.json) records the selected or unresolved source, editorial evidence, known and unknown fields, exercise and fallback. The [search notes](RESEARCH_NOTES.md) explain rejected leads and missing original links.

The new selections teach [filtering a dive log](https://benhaddley.github.io/MASC/#/learn/masc-013), [tidal set and drift](https://benhaddley.github.io/MASC/#/learn/masc-069) and [proportional gain](https://benhaddley.github.io/MASC/#/learn/masc-100). [Battery energy](https://benhaddley.github.io/MASC/#/learn/masc-008) compares packs with the same charge at three voltages before setting aside a reserve for the return leg. Each new primary required editorial review and playback on both local HTTP and the deployed review page before inclusion. The previous 106 working excerpts remain in place.

## Results by module

There are 17 modules and 190 distinct assessable lessons. The original 64 IDs are unchanged and all 126 additional activities already existed at baseline b26e7b7. This release adds no compulsory lesson. The [crosswalk](RECONCILIATION.md) relates the original 26 sessions and 64 reader units to the current path.

| Module | Original + new | Tasks | Lessons with studies | Pages 1× | Local introduction only |
| --- | --- | --- | --- | --- | --- |
| 0 · Marine robotics fundamentals | 2 + 8 | 8 experiments, 1 vehicle inspection, 1 manual control | 10 | 8/10 | masc-007, masc-009 |
| 1 · Linux, Git and development tools | 3 + 5 | 8 terminal | 0 | 5/8 | l1, bench, masc-018 |
| 2 · C++ for Nautilus | 2 + 18 | 20 C++ | 20 | 17/20 | masc-019, masc-036, objects |
| 3 · Python for marine data | 0 + 10 | 10 Python | 10 | 7/10 | masc-045, masc-047, masc-048 |
| 4 · Physics and mathematics | 1 + 11 | 12 C++ | 12 | 9/12 | masc-049, masc-052, masc-057 |
| 5 · Submarine hydrodynamics | 0 + 12 | 12 C++ | 12 | 8/12 | masc-066, masc-068, masc-070, masc-072 |
| 6 · MOOS-IvP middleware | 9 + 5 | 14 C++ | 14 | 1/14 | b1, b2, b3, b4, b5, b6, masc-080, l4, masc-082, tester, masc-084, masc-085, masc-086 |
| 7 · ROS 2 robotics | 0 + 10 | 10 Python | 10 | 5/10 | masc-088, masc-090, masc-091, masc-094, masc-096 |
| 8 · Feedback and PID control | 1 + 11 | 12 C++ | 12 | 7/12 | masc-098, masc-099, masc-102, masc-104, masc-106 |
| 9 · Navigation and sensor fusion | 1 + 13 | 14 C++ | 14 | 7/14 | masc-109, masc-112, masc-115, masc-117, masc-119, masc-120, masc-122 |
| 10 · Autonomous behaviours | 9 + 3 | 12 C++ | 12 | 3/12 | l6, l16, l15, alpha, bravo, l18, zig, l11, masc-133 |
| 11 · Underwater acoustics | 2 + 10 | 12 C++ | 12 | 9/12 | masc-138, masc-141, l5 |
| 12 · Underwater communications | 6 + 4 | 1 link budget, 9 C++ | 10 | 5/10 | modem, l13, codec, goby, policy |
| 13 · Multi-vehicle autonomy | 9 + 1 | 7 C++, 3 Python | 10 | 3/10 | l7, l8, l9, bridge, replan, masc-165, competition |
| 14 · Oceanographic sensing and decisions | 9 + 1 | 5 Python, 5 C++ | 2 | 7/10 | field, l14, l17 |
| 15 · Adaptive scientific missions | 8 + 0 | 5 Python, 3 C++ | 5 | 6/8 | l25, logs |
| 16 · Final Nautilus research expedition | 2 + 4 | 4 C++, 1 Python, 1 defence | 6 | 3/6 | masc-186, masc-187, masc-189 |

**Total** · 64 original + 126 additional · 190 exercises · 171 lessons with field studies · 110 of 190 public lesson segments with recorded normal-speed playback · 80 local introductions with an outstanding YouTube requirement.

The Pages column counts exact intervals with a successful normal-speed learner-route record. The [public playback ledger](checks/attempts.json) retains earlier attempts by URL and time. The [new review ledger](checks/appendix-plays.json) has 38 checks and 10 passes, including retries and control runs. Only 5 distinct intervals have the additional measured identity, duration, three-second near-start and replay-control checks on both origins. The earlier logs alone cannot supply missing fields. Among the 80 open lessons, 46 need further visual review, 22 lack a verified command demonstration, nine lack a playback pass, one has embedding disabled and two lack a matching excerpt. The first open lesson is [masc-007](https://benhaddley.github.io/MASC/#/learn/masc-007), about the difference between surface and submerged links. The [per-module video register](VIDEO_VERIFICATION.md) separates failed HTTP candidates from unresolved lessons and breaks out unique sources. All assigned cuts use different source videos. The selected intervals are shorter than the preferred 60–150 seconds.

The [assignment register](INTERACTIVE_ASSIGNMENTS.md) describes the 136 C++ and 34 Python tasks, eight terminal exercises, eight experiments and four other practical assessments. For the scope of the simulation and analytical comparisons see [physics validation](PHYSICS_VALIDATION.md).

## Verification

- The fresh baseline passed 1,028 checks. The expanded local suite passed 1,054 with no skips. These include known failures, reference solutions, sensor loss, invalid data, project migration, the interval gate and all 21 numerical or trace investigations. TypeScript and the production build passed. Vite still reports large chunks.

- The 80 Chromium tests included programming, the virtual terminal, independent project branches, assignment failure and recovery, narration handoff, assessment retention and reuse of the earlier heading controller on the expedition. On Pages, all 12 review and investigation tests passed across Chromium, Firefox and WebKit after correcting an earlier WebKit test timeout. Three additional cross-profile transfers preserved both preflight trials when reopened in lesson 186. The 21 optional investigations have 286 placements and were exercised at 1,360 and 390 pixels. Each optional investigation was tested at one linked lesson plus selected repeats. All 190 prerequisite chains were checked for missing IDs and cycles.

- On Pages the [two offline profiles](checks/routes.json) checked 190 routes each at desktop and phone widths. Each matched 5687 passages, with maximum horizontal overflow of 0 and 0 pixels. The route check selects wrong and right predictions and verifies the assigned exercise. Full submissions run separately in the browser tests.

- [All 64 original deep links](checks/reader-paths.json) opened in fresh documents and reached their corresponding exercise. The previous progress key, recovery copy and project version remain intact. Import and revision tests used isolated browser storage. See [storage and transfer](../SAVE_FORMAT.md).

- The [continuous reading trial](checks/field-listening.txt) used one Play action and recorded progress through 195 of 195 Module 0 passages at 1.25× in 586 seconds. Nine completed exercises were seeded in a temporary profile so progression could be tested. The tenth stopped for the student. The browser audio clock and highlights were observed with the output device muted. Pronunciation was not evaluated by ear.

- The [public project journey](checks/field-tour.json) visited one entry point in each of 17 modules, corrected a failed C++ submission and ran the heading controller in the split-screen laboratory. Nautilus reached 89.6° against a 90° target in 20.65 simulated seconds. [Media handoff](checks/field-handoff.txt) checked independent playback positions and cached audio after reload.

- In [fresh Chromium contexts](checks/field-timing.json), the dashboard took 0.93 seconds and four sampled lessons took 1.05–1.06 seconds to show their controls. JavaScript heap samples were 8.2–12.8 MiB. None loaded the compiler. The first lab run took 5.86 seconds including the download. Engineering mode ran 1,200 updates in 60 simulated seconds. The project archive contained 39 files. These are individual observations on one machine.

- The site was tested on a Mac using desktop browser engines and simulated phone-sized viewports. Physical mobile devices, every assistive technology, every region and signed-in playback have not been checked. The short-clip target remains open. The dive-log introduction stopped early twice in Chromium before completing in Firefox. Its local demonstration remains available. The earlier battery failures and eight unsuccessful initial selections are kept in the [research notes](RESEARCH_NOTES.md#what-the-tests-ruled-out). GitHub reported a Node 20 deprecation warning for two workflow dependencies. The test and publishing jobs succeeded.

## Screenshots

[YouTube lesson 69](student/23-video.png) · [C++ exercise](student/24-exercise.png) · [Split-screen laboratory](student/25-laboratory.png) · [Preflight](student/20-field-trim.png) · [Adaptive bloom survey](student/21-field-bloom.png) · [Mobile settings](student/22-field-mobile.png)
