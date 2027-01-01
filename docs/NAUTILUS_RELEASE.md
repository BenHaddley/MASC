# MASC-01 Nautilus · January 2027

[Course map](https://benhaddley.github.io/MASC/#/learn) · [Per-lesson evidence](LESSON_COVERAGE.md) · [Full source and video manifest](checks/lesson-manifest.json) · [Checks by module and every video gap](VIDEO_VERIFICATION.md)

## Scope

The starting commit aece666 already contained the exact 190 proposed objectives and 17 module totals. The [64 reader routes and 26 university sessions](RECONCILIATION.md) remain accessible. The practical sequence includes 136 C++ assignments, 34 Python assignments, eight simulated terminals, eight experiments and four other tasks covering identification, manual control, communications timing and defence. See [each assignment](INTERACTIVE_ASSIGNMENTS.md). The extension on recovering six instruments shares one plan in three fleet lessons without adding lessons or XP.

The teaching loop now includes inspected inputs, previous passing source and evidence, a separate draft, whole-project transfer, new source notes, spoken equations and an additional feedback trial. The [expedition](https://benhaddley.github.io/MASC/#/learn/l26) assesses measurement quality and the shared energy budget. It accepts either outcome. The comparison changes both route and fleet size. The report must describe that limitation. Author review is explicit. The software checks numeric evidence with units, a replay diagnosis, project coherence and the decision rule. It cannot certify prose or field readiness.

## What was exercised

| Check | Evidence |
| --- | --- |
| Recovery point | Checked origin/main and origin/lesson-explainers at aece666 and 824368e. Independent baseline build from the recovery commit passed. Original suite passed 1,024 checks. |
| New tests | 1,028 checks passed locally. These include native C++ and Python, alternative solutions, failing examples, boundary conditions, a stale revision, lost sensors and the different trajectory produced by a modified early controller. See [expedition tests](../tests/expedition.mjs). |
| Student controls | 70 Chromium tests passed across the course, player and narration guard. The coding suite submits faulty and working programs. Shell tests use the emulated terminal. The hands-on checks include the five vehicle parts, controls, two acoustic scenarios and final defence. Tests with simulated player faults give no YouTube credit. |
| Recovery and transfers | [Continuity checks](../tests/continuity.spec.ts) passed in Chromium, Firefox and WebKit. The native range ZIP was built on the host once. Its redundant WebKit and Firefox native builds were skipped. Total 10 passed, two skips. Two distinct passes gave 10 XP. Restoring a draft and breaking the compiler left the passing revision intact. Fresh-profile reimport, damaged input, quota interruption, undo and recovery after a tab exit retained both stores. See [storage details](../SAVE_FORMAT.md). |
| Audio | The [continuous listening test](checks/nautilus-listening.txt) moved through all 194 expected passages of Module 0 at 1.25× in 583 s from one Play gesture. Nine passes were supplied as a listening fixture. It stopped at lesson ten. Chromium audio output was muted. FFmpeg checked 6,302 passages with signal across 190 recordings plus 101 equations, 31,265 s total. This checks playback progression and digital audio, without assessing every pronunciation. |
| Layout and offline | All 190 lessons in both 1,400 × 900 and 390 × 844 profiles on the production preview. Reloaded offline, tested the local diagram and wrong then right prediction, and checked assignment presence and zero XP from viewing. Keyboard and accessibility checks cover selected screens. |
| Runtime | On this Mac, Chromium 161 took 3.02 s from entering the heading lab to the running controller with an empty cache. Compiler assets totalled 27,164,949 bytes. The engineering trial executed 1,200 updates in 60 simulated seconds, averaging 24 µs in the controller, with 256 KiB of controller memory. The project ZIP had 39 files. Node 26 completed 1,800 simulated seconds in 1.11 s for one boat and 1.21 s for two. Heap samples were 61 and 59 MiB. These are single-host measurements, separate from rendering or total browser memory. |
| Calibration | [Fossen comparison](PHYSICS_VALIDATION.md) documents the pinned Python reference, coefficients, limits and deviations. Existing fixture results establish numerical agreement under those conditions. No calibration against an operational vehicle is implied. |

## Media review

The local player passed 104 complete excerpts. Seven additions were measured at normal speed. Teledyne’s assembly view belongs with the inspection at masc-002. It shows the stern, fins and instruments, so the old proposed use as a route demonstration in masc-187 was withdrawn. The EPFL trajectory comparison illustrates feedback from measured turbidity. The added-mass tank, control input and MOOS survey views have explicit observation prompts. These five visual demonstrations depend on what can be seen. Their speech and caption availability are unconfirmed. The Doppler log and recovery excerpts were checked against time-stamped text. The [new trial history](checks/nautilus-review.json) includes failures. The [published performance table](VIDEO_VERIFICATION.md) separates local and actual Pages evidence.

Specialist footage still needs review. For l6 the monitor and steering rig did not establish how IvP scored alternatives. In masc-072 an environment tour did not supply a matched numerical comparison. In l13 the research ship animation did not demonstrate CTD quantisation. Policy footage showed acoustic power transfer without a comparison of constrained sensor plans. The preflight lead showed handling a vehicle without verifying a failed calibration. Each remains a local lesson. The first unresolved slot is masc-004. Review a time-resolved thrust step and steady speed before proposing a new cut.

## Limits and reproducibility

Read [playback attempts](checks/attempts.json) for transient failures. Use the supported player with a deliberate Play action. Keep blocked material out of the primary player. Whole recordings and the compiler are demand-loaded and need an initial network visit. Browser storage can be cleared. Use **Course map → Your work → Export project** to keep a copy.

Physical iOS and Android devices, locked-screen speech, real modems, field deployments, native ROS 2 and Goby hardware, and an independent academic equivalence review remain outside this test set. A practical pass is evidence for the stated simulated task. The original laboratory resource is linked for further work.
