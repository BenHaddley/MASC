# MASC-01 Nautilus · January 2027

This page records the earlier 864f59f release. See the [latest field studies, playback results and remaining work](APPENDIX_RELEASE.md) for the subsequent release.

[Course map](https://benhaddley.github.io/MASC/#/learn) · [Per-lesson evidence](LESSON_COVERAGE.md) · [Full source and video manifest](checks/lesson-manifest.json) · [Checks by module and every video gap](VIDEO_VERIFICATION.md)

[Educational sources and permissions](../CONTENT_SOURCES.md) · [Software notices](THIRD_PARTY_LICENSES.md) · [2012 and 2026 teaching](RECONCILIATION.md) · [Physics comparison](PHYSICS_VALIDATION.md) · [Project backups](../SAVE_FORMAT.md)

## Public release

[Start the course](https://benhaddley.github.io/MASC/) · [Deployed revision 864f59f](https://github.com/BenHaddley/MASC/commit/864f59fdfcf8766fb8a730d8c1c5f40613d9e4c1) · [Successful Pages job](https://github.com/BenHaddley/MASC/actions/runs/53191875830)

On 2 January 2027 NZDT, the public entry file matched the production build (`index--fhBeRnE.js`). Checksums matched for the equations and `masc-004` recordings. The last application revision changes only the end of the `l12` clip, the accompanying explanation and the playback record. The [previous deployment](https://github.com/BenHaddley/MASC/actions/runs/53190870611) supplied the full student tour, cold-start measurements and original-link checks. The two builds share the same lesson routes, controls, recordings, assignments and progress format.

- [Vehicle inspection video](student/19-inspection.png), [C++ exercise](student/05-assignment.png) and [split-screen laboratory](student/06-simulation.png) are public browser captures at 1,672 × 941. [Phone-sized timeline](student/12-link.png) uses 390 × 844.
- The [first-time journey](checks/student.json) opened all 17 modules from a fresh profile. It rejected the wrong range, passed the corrected C++, prevented duplicate XP, restored the source after a reload and switched to the offline demo. The student's controller reached 89.60° for a 90° demand after 20.85 simulated seconds. The next task exposed the same saved source. Moving the acoustic timeout to 4.5 s prevented an unnecessary retry.
- [64 original deep links](checks/reader-paths.json) opened in fresh documents. Clicking each assignment reached its mapped title without credit. Run `OUT=reader-paths.json node scripts/check-reader-paths.mjs`. The [returning-profile test](../tests/continuity.spec.ts) also passed all four Chromium cases on Pages in the preceding application release 9828383. The later revisions changed explanations, media, narration, tests and evidence.
- The [offline test](checks/routes.json) exercised all 190 lessons twice on Pages, first at 1,400 × 900 and then at 390 × 844. It compared 5,687 passages on each profile and found zero horizontal overflow. It checked wrong and right predictions, a working local demonstration and the presence of the exercise. Compiling and submitting every program was a separate local exercise.
- [Public timings](checks/pages-timing.json) are single samples on the development Mac. From a new Chromium context the dashboard appeared after 0.82 s. The three example lessons opened directly in 0.65–0.72 s. The compiler was absent at these points. From entering the lab to running the controller took 5.84 s, including the first compiler download. The engineering simulation processed 1,200 controller calls in 60 simulated seconds and exported a 39-file ZIP. The recorded heap samples are JavaScript heap usage only.

## Results by module

Each row counts distinct classroom tasks. The offline column counts lessons that passed in both profiles. A YouTube pass requires a complete public playback at measured normal speed, an endpoint, a stable pause, a moving replay and navigation. Local introductions have working MASC demonstrations and an outstanding YouTube requirement.

| Module | Original + additional | Exercises | Both offline profiles | Pages 1× | Local introduction only |
| --- | --- | --- | --- | --- | --- |
| 0 · Marine robotics fundamentals | 2 + 8 | 8 experiments, 1 inspection, 1 manual control | 10/10 | 7/10 | masc-007, masc-008, masc-009 |
| 1 · Linux, Git and development tools | 3 + 5 | 8 terminal | 8/8 | 4/8 | l1, masc-013, bench, masc-018 |
| 2 · C++ for Nautilus | 2 + 18 | 20 C++ | 20/20 | 17/20 | masc-019, masc-036, objects |
| 3 · Python for marine data | 0 + 10 | 10 Python | 10/10 | 7/10 | masc-045, masc-047, masc-048 |
| 4 · Physics and mathematics | 1 + 11 | 12 C++ | 12/12 | 9/12 | masc-049, masc-052, masc-057 |
| 5 · Submarine hydrodynamics | 0 + 12 | 12 C++ | 12/12 | 7/12 | masc-066, masc-068, masc-069, masc-070, masc-072 |
| 6 · MOOS-IvP middleware | 9 + 5 | 14 C++ | 14/14 | 1/14 | b1, b2, b3, b4, b5, b6, masc-080, l4, masc-082, tester, masc-084, masc-085, masc-086 |
| 7 · ROS 2 robotics | 0 + 10 | 10 Python | 10/10 | 5/10 | masc-088, masc-090, masc-091, masc-094, masc-096 |
| 8 · Feedback and PID control | 1 + 11 | 12 C++ | 12/12 | 6/12 | masc-098, masc-099, masc-100, masc-102, masc-104, masc-106 |
| 9 · Navigation and sensor fusion | 1 + 13 | 14 C++ | 14/14 | 7/14 | masc-109, masc-112, masc-115, masc-117, masc-119, masc-120, masc-122 |
| 10 · Autonomous behaviours | 9 + 3 | 12 C++ | 12/12 | 3/12 | l6, l16, l15, alpha, bravo, l18, zig, l11, masc-133 |
| 11 · Underwater acoustics | 2 + 10 | 12 C++ | 12/12 | 9/12 | masc-138, masc-141, l5 |
| 12 · Underwater communications | 6 + 4 | 1 link timing, 9 C++ | 10/10 | 5/10 | modem, l13, codec, goby, policy |
| 13 · Multi-vehicle autonomy | 9 + 1 | 7 C++, 3 Python | 10/10 | 3/10 | l7, l8, l9, bridge, replan, masc-165, competition |
| 14 · Oceanographic sensing and decisions | 9 + 1 | 5 Python, 5 C++ | 10/10 | 7/10 | field, l14, l17 |
| 15 · Adaptive scientific missions | 8 + 0 | 5 Python, 3 C++ | 8/8 | 6/8 | l25, logs |
| 16 · Final Nautilus research expedition | 2 + 4 | 4 C++, 1 Python, 1 defence | 6/6 | 3/6 | masc-186, masc-187, masc-189 |
| **All modules** | **64 + 126** | **190** | **190/190** | **106/190** | **84 open** |

## Scope

The starting commit aece666 already contained the exact 190 proposed objectives and 17 module totals. The [64 reader routes and 26 university sessions](RECONCILIATION.md) remain accessible. The practical sequence includes 136 C++ assignments, 34 Python assignments, eight simulated terminals, eight experiments and four other tasks covering identification, manual control, communications timing and defence. See [each assignment](INTERACTIVE_ASSIGNMENTS.md). The extension on recovering six instruments shares one plan in three fleet lessons without adding lessons or XP.

The teaching loop now includes inspected inputs, previous passing source and evidence, a separate draft, whole-project transfer, new source notes, spoken equations and an additional feedback trial. The [expedition](https://benhaddley.github.io/MASC/#/learn/l26) assesses measurement quality and the shared energy budget. It accepts either outcome. The comparison changes both route and fleet size. The report must describe that limitation. Author review is explicit. The software checks numeric evidence with units, a replay diagnosis, project coherence and the decision rule. It cannot certify prose or field readiness.

## What was exercised

| Check | Evidence |
| --- | --- |
| Recovery point | Checked origin/main and origin/lesson-explainers at aece666 and 824368e. Independent baseline build from the recovery commit passed. Original suite passed 1,024 checks. |
| New tests | 1,028 checks passed locally. These include native C++ and Python, alternative solutions, failing examples, boundary conditions, a stale revision, lost sensors and the different trajectory produced by a modified early controller. See [expedition tests](../tests/expedition.mjs). |
| Student controls | 70 Chromium tests passed across the course, player and narration guard. The coding suite submits faulty and working programs. Shell tests use the emulated terminal. The hands-on checks include the five vehicle parts, controls, two acoustic scenarios and final defence. Tests with simulated player faults give no YouTube credit. |
| Additional browser trials | Across the heading, workspace recovery and playback suites, 43 passed with eight Chromium-only scenarios skipped in other engines. Six more Chromium checks passed on the 768afd7 preview, covering the 16 explainers, accessibility, narrated depth replay and offline seeking, C++ editing and the laboratory expedition with an 82-observation archive. The final build passed the acoustic exercise and the accessibility suite in all three engines. The accessibility suite uses 15 selected screens at three sizes per engine with a simulated video service. |
| Recovery and transfers | [Continuity checks](../tests/continuity.spec.ts) passed in Chromium, Firefox and WebKit. The native range ZIP was built on the host once. Its redundant WebKit and Firefox native builds were skipped. Total 10 passed, two skips. Two distinct passes gave 10 XP. Restoring a draft and breaking the compiler left the passing revision intact. Fresh-profile reimport, damaged input, quota interruption, undo and recovery after a tab exit retained both stores. See [storage details](../SAVE_FORMAT.md). |
| Audio | The [continuous listening test](checks/nautilus-listening.txt) moved through all 195 expected passages of Module 0 at 1.25× in 597 s from one Play gesture. Nine passes were supplied as a listening fixture. It stopped at lesson ten. The final log reports two browser speech events and no highlighted passage left at the end. The log counts events without distinguishing their types. In the [separate drag lesson replay](checks/thrust-listening.txt), all 22 recordings advanced with zero browser speech events or errors. Chromium audio output was muted. After the final changes to the reader, FFmpeg found a signal in 6,305 passages across 190 recordings plus 101 equations, 31,275 s total. This checks playback progression and digital audio, without assessing every pronunciation. |
| Layout and offline | All 190 lessons in both 1,400 × 900 and 390 × 844 profiles on the production preview. Reloaded offline, tested the local diagram and wrong then right prediction, and checked assignment presence and zero XP from viewing. Keyboard and accessibility checks cover selected screens. |
| Runtime | On this Mac, Chromium 161 took 3.02 s from entering the heading lab to the running controller with an empty cache. Compiler assets totalled 27,164,949 bytes. The engineering trial executed 1,200 updates in 60 simulated seconds, averaging 24 µs in the controller, with 256 KiB of controller memory. The project ZIP had 39 files. Node 26 completed 1,800 simulated seconds in 1.11 s for one boat and 1.21 s for two. Heap samples were 61 and 59 MiB. These are single-host measurements, separate from rendering or total browser memory. |
| Calibration | [Fossen comparison](PHYSICS_VALIDATION.md) documents the pinned Python reference, coefficients, limits and deviations. Existing fixture results establish numerical agreement under those conditions. No calibration against an operational vehicle is implied. |

## Media review

Each of the 106 assigned excerpts from 106 distinct videos has a full normal-speed playback pass on Pages. The earliest failed attempts remain visible in the log. Of the 97 previously assigned clips, 96 retained the same boundaries. This release checked nine additions, repeated l2 and f4 and replaced the original 47-second l12 interval. The other 94 passes come from earlier public trials at the same URL, start and endpoint. Each new clip also passed a full local HTTP trial. These introductions run 22–43 seconds. None reaches the preferred minute. The 84 local introductions remain open video requirements.

Teledyne’s assembly view belongs with the inspection at masc-002. It shows the stern, fins and instruments, so the old proposed use as a route demonstration in masc-187 was withdrawn. The EPFL trajectory comparison illustrates feedback from measured turbidity. The added-mass tank, control input and MOOS survey views have explicit observation prompts. These five visual demonstrations depend on what can be seen. Their speech and caption availability are unconfirmed. The Doppler log and recovery excerpts were checked against time-stamped text.

For masc-004 the [terminal-speed diagrams](https://www.youtube.com/watch?v=2IDCuhZ9mAU&t=11s) show balanced forces and continuing motion in air. The task explicitly changes to a horizontal thruster in water. Automatic captions are unconfirmed. In l3 the [MIT presentation](https://www.youtube.com/watch?v=VJo4w9kBbPY&t=6s) distinguishes middleware from the helm. Its captions render the name MOOS phonetically. The original 51-second endpoint stalled. The 39-second endpoint completes the introduction before the mail example. The [new trial history](checks/nautilus-review.json) includes failures. The [published performance table](VIDEO_VERIFICATION.md) separates local and actual Pages evidence.

The first release attempt failed the standalone content check because masc-187 referred to an assembly clip after it was moved. Its baseline explanation now discusses fixed waypoints and missing readings. We also made the teaching text in the drag, editor, header and torque lessons independent of watching videos.

The official player paused unexpectedly in masc-134. The isolated repeat passed. For l12, Firefox completed the previous cut but Chromium stopped after 41.67, 44.57 and 43.56 s. We retained the attempts, reviewed the captions and ended the excerpt at 36 s. Both latency definitions fit before the speaker repeats the arithmetic. The lesson compares a 3 km radio path in air to the same distance in water. [All attempts](checks/attempts.json) include superseded timings. Current counts require the exact assigned boundaries. The shorter introduction [passed on Pages](checks/production.json) at 36.003 s in both Chromium and Firefox. Each browser paused, replayed and continued without a seek. Across the 106 current introductions, 145 of 166 playback trials passed. Eighteen clips had both a failed and a successful attempt. A previous pass cannot guarantee playback on every visit.

The first live handoff check timed out while waiting for the player. Two clean repeats completed. One showed a pre-roll before the lesson. [Playing the recording](checks/reading-handoff.txt) paused the video near five seconds. A reload restored the video position and cached narration resumed on the same highlighted paragraph while offline. Player availability, adverts and device speech remain variable.

Specialist footage still needs review. For l6 the monitor and steering rig did not establish how IvP scored alternatives. In masc-072 an environment tour did not supply a matched numerical comparison. In l13 the research ship animation did not demonstrate CTD quantisation. Policy footage showed acoustic power transfer without a comparison of constrained sensor plans. The preflight lead showed handling a vehicle without verifying a failed calibration. Each remains a local lesson. The first unresolved slot is [masc-007](https://benhaddley.github.io/MASC/#/learn/masc-007). Review a dive showing which radio and position signals drop below the surface. Keep the local diagram until a segment passes both content and playback checks.

## Limits and reproducibility

Read [playback attempts](checks/attempts.json) for transient failures. Use the supported player with a deliberate Play action. Keep blocked material out of the primary player. Whole recordings and the compiler are demand-loaded and need an initial network visit. Browser storage can be cleared. Use **Course map → Your work → Export project** to keep a copy.

Physical iOS and Android devices, locked-screen speech, real modems, field deployments, native ROS 2 and Goby hardware, and an independent academic equivalence review remain outside this test set. A practical pass is evidence for the stated simulated task. The original laboratory resource is linked for further work.
