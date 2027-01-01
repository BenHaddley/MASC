# Verification log · 1 January 2027 NZDT

These are observed runs. “Verified” applies to the named configuration and assertions. An automated quiz run checks the interface against the authored answer key. It cannot establish that every explanation is sufficient for every student.

## Publication

The latest [Virtual Robotics Lab checks](docs/VirtualLab/FUNCTIONAL_TESTS.md) cover the full-screen C++ workstation, heading trials and project export. See the [visual review](docs/VirtualLab/VISUAL_COMPARISON.md) and [performance results](docs/VirtualLab/PERFORMANCE_RESULTS.md). The earlier course runs below retain their original test counts.

- [First deployment](https://github.com/BenHaddley/MASC/actions/runs/53113897156) succeeded. Fresh browsers loaded the public overview, mobile view, first lesson, front simulator and WebGL lab. A fast test engine exposed a scroll race when opening a video in WebKit. The fixes defer automatic tracking during manual interaction, stop speech on video pointer-down and test playback at less artificial timing.
- [Expanded course deployment](https://github.com/BenHaddley/MASC/actions/runs/53115833371) succeeded. The public HTML named the locally built entry asset. The complete browser suite on Pages passed 30 checks in 51.7 seconds. Six extra browser/fixture combinations were deliberately skipped because the full route sweep, automated accessibility scan and offline test each run once in Chromium.
- The workflow uses Node 24 for the build. GitHub reported warnings about the runtime declarations in its Pages actions. The hosted runner executed them successfully. Vite warns about the main content and lazy 3D bundles exceeding 500 kB before compression.

## Course and student audit

| Test | Result | What was checked |
|---|---|---|
| `npm test` | Verified, 12 passed | 64 unique lesson IDs, 26 sessions, 10 modules, complete task and quiz fields, spoken KaTeX, three distinct steps and an application per lesson, ten independent exam calculations, link model, route grammar, faults, recovery, controller |
| `npm run build` | Verified | TypeScript, archive, static assets, hashed service worker. Also ran the stricter unused-locals check |
| `npm run test:browser` | Verified, 30 passed locally | Chromium, Firefox, WebKit. Seven earlier interaction cases and added diagram, study and offline checks. All 64 lesson routes checked at 360 px wide, each with both questions, plus all ten exams |
| Fresh-profile public walkthrough | Verified | Start learning, advance diagrams, open progressive assistance, select a wrong option, verify feedback, correct it, submit the short answer and complete each lesson. Dashboard showed 64/64, 26/26, 128/128 and 10/10. Browser automation used the content key and left no data in a personal profile |
| Keyboard and accessibility | Verified for tested paths | Keyboard search, Escape and focus mode, text controls, labels and Axe WCAG A/AA and 2.1 A/AA rules on overview, first lesson, dashboard and lab. Corrected search control naming. The sample covers a subset of accessibility requirements |
| Persistence and offline | Verified | Save note and bookmark, revision after a miss, JSON round trip, changed preferences, reload reading section and voice position, flashcard intervals, offline navigation and ZIP. Fixed Vary-dependent cache misses for precached same-origin files |
| Simulators | Verified | Chart editing, start, pause, reset, return, time warp, MOOS subscriber failure, acoustic sensitivity, peer failure/recovery, temperature/salinity history, adaptive turns and a 15-second outage. Both vehicles recovered |
| Final report | Verified | Browser file accepted for the first five evidence checks. A sample online trial gave 181 and 229 valid samples, with a gap after second 4 for Alpha. Python analysis yielded about 0.33 m crossing RMS for both. The written defence still needs human judgement |

## Continuous narration

Used `node scripts/speech.mjs` with a stable production preview at the /MASC/ base path. The script invokes Chrome for Testing 161.0.8219.4 with real Web Speech voices. It records actual utterance events with audio output muted. The browser had 191 voices. No claim of human listening quality or phonetic review is made.

1. An early run revealed a second start when a lesson auto-advanced. Prevented the settings effect from re-triggering playback on initial mount.
2. The corrected Foundations run reached the first programming lesson in 331 seconds at 2.5×. There were 183 starts, 182 ends, one active segment in Lab 1 and zero reported errors.
3. With expanded content, the repeat run completed all five Foundations lessons and reached the next module in 446 seconds at 2.5×. There were 232 starts, 231 ends and one active speech segment. No errors or fallback alerts were recorded.
4. A local foreground check in macOS Safari 18.6 observed 223 available voices, active speech, highlighted text advancing, a running chart and the lab canvas with changing heading. Safari remote automation was disabled and was left unchanged. Additional WebKit, Chromium and Firefox tests use a deterministic speech adapter for pause, position, navigation, continuous advance and stopping video. A separate silent mode check covers selected text, diagrams and saved reading settings.

No multi-hour background, locked-device, mobile OS or full-course real-voice trial was performed. Voice choice, network availability and device power controls may change results.

## Native tests

Apple Silicon, Apple Clang 17 and CMake 3.31.10. Compiled the pinned upstream headless tree and the kit against MOOS::MOOS. CTest passed the independent sequence parser including an incorrect parity result, empty item and invalid suffix. Ran `python3 scripts/native.py` with the upstream bin directory and kit build directory on PATH. The script uses temporary working directories and local test communities.

- uTimerScript, pSequence and pSequenceTester ran under pAntler. uXMS observed 20, 19 and 12 yielding even and a correct check. The fixed timer produced 3, 5, 7, 9 and 11 with an odd result.
- The native angle executable and mail client agreed on an elevation of −0.309369°. Checked relay seeding, aliases and counter changes. The helm entered DRIVE with DESIRED_SPEED 2 and changing NAV_X.
- The standalone C++ route example returned 60 s for 30 m and 60 m. The controller reached approximately 90.00073° after 600 updates at 20 Hz. The browser’s grammar is restricted to the numeric controller exercise.
- Extracted the 31-file archive in a fresh directory, ran all Python files and supplied the exported chart report to analyse.py. The 8,192 teaching mini-packet combinations round-tripped. The reference mission asserted recovery, crossings, changes, delivery and the 15 missing samples. The baseline deliberately lacks the adaptive policy.
- Hosted Ubuntu runner built the independent C++ examples and ran the Python codec and reference. The GUI toolchain, WSL, Raspberry Pi, Docker, a second physical host and native Goby or modem hardware remain unverified.

## Media and original material

The lab handouts, figure review, archived assignments, updates and individual source mapping are documented in [coverage](COURSE_COVERAGE.md). External manuals were used as topic references. Some historical material is unavailable. [Sources](CONTENT_SOURCES.md) describes those limits.

The public link scan visited 64 units, 15 distinct replacement videos and 72 unique external addresses including player endpoints. Original OCW pages and all fifteen public viewing links responded successfully. The eleven YouTube players were exercised in a muted browser with advancing media time. A CTD spot check was extended to distinguish pre-roll from the requested item. Metadata and representative playback do not establish uninterrupted full-length playback. All four Vimeo viewing pages and oEmbed records were accessible. The embedded players returned HTTP 401 with a connection-verification screen here. Keep the direct Vimeo links and the alternative narrated diagrams. The Mackenzie catalogue returned HTTP 202. GitHub rate-limited some automated HTML requests to repository documentation.

## Reproduction

Use `npm ci`, `npm test`, `npm run build` and `npm run test:browser` in a working copy. For an already served site set MASC_URL to its URL with a trailing slash. Run `node scripts/student.mjs` to walk the lesson key, `node scripts/view.mjs https://benhaddley.github.io/MASC/` to capture layouts, `node scripts/links.mjs` for the public targets and `node scripts/check-players.mjs` for playback probes. Use a stable preview for the speech run. Editing the source on a hot-reloading server can restart an unrelated playback trial.

## Published diagram and archive regression

[Release d8d5dfb](https://github.com/BenHaddley/MASC/actions/runs/53116281077) passed the hosted build and deployment. The JavaScript and CSS asset names on the live page matched the local build. Downloaded the published ZIP, tested its directory and compared the contents of all 31 files byte for byte with public/kit. No differences.

The illustrated time axes initially used equal intervals for physical events of unequal duration. In the updated student walkthrough the second steps show Bravo in the east at 175 s, a 3.25 s guard for Goby, a pending pulse at 6.5 s and a clockwise ZigLeg at 30 s. All 64 transitions, wrong answers, corrections, short answers, hints and completion counts passed again against the public release. A live Chrome voice trial observed all three narrated Bravo stages, 16 distinct animation states during speech, subsequent ordinary playback and the saved segment after a reload.

The final public Playwright run completed in 45.8 seconds with 30 passed, zero failed and the six browser-specific exclusions described above. This included the offline chart and archive, the 360 px route sweep and the updated diagram and assessment checks.

## Persistent Nautilus laboratory · 2027-01-01

The [foundation deployment](https://github.com/BenHaddley/MASC/actions/runs/53117777992) and [integrated deployment](https://github.com/BenHaddley/MASC/actions/runs/53119744648) passed. The original reduced heading editor lives at #/heading. #/lab starts the persistent project. The two stores are independent.

- npm test passed 24 checks. The browser and model tests use real compiled WebAssembly. Each of 25 programming exercises passed two reference trials and rejected an empty hook over the pair. Replacing just one earlier implementation at a time broke the integrated mission. [Measured results](ASSESSMENT_COVERAGE.md) distinguish seeded grading from a normal live mission.
- The production Playwright suite passed 40 cases with 14 intentionally unrun browser variants. The complete student profile, PDF, rendering, accessibility, offline, recovery and persistent restart tests run on Chromium. A subset including the first milestone, course navigation, mobile narration and injected faults runs in all three engines. See tests/*.spec.ts for the exact filters. This is browser automation on macOS, not hardware testing on a phone.
- The tank exercise changed source through CodeMirror. A real 40% request accelerated the simulated vehicle. Reload retained the source. An empty hook stopped it and failed grading. Invalid syntax produced a source location. An infinite loop tripped the watchdog and a wasm trap stopped the controller. Pause and one-step control worked. Browser recovery tests explicitly disabled WebGL, restarted a persistent context, injected a corrupt primary save, migrated an older backup and rejected an invalid upload.
- The fresh student run used Independent mode after inspection and manual testing. Automation typed the worked algorithms one file at a time, including a modified heading declaration. A zero-rudder replacement broke the final mission. Restoring the earlier controller restored the pass. The test played and paused the replay, checked export contents and reimported the archive as a separate branch. These tests establish the workflow, not that a novice has independently derived all algorithms.
- A local browser export generated a five-page PDF. Text extraction confirmed the learner's Findings paragraph, detected front and plotted heading labels. Both native targets built with Apple Clang and the local MOOSCore configuration. CTest passed. A private MOOSDB on port 9023 accepted NAV_HEADING=80 from uPokeDB. uQueryDB returned success for LAB_RUDDER < −2 from the exported pNautilus. This channel is the raw pre-saturation command. The browser applies actuator limits.
- Against the public integrated release, scripts/speak-tank.mjs used Chrome 161.0.8219.4 with muted audio, real speech synthesis and 2.5× speed. Twelve distinct highlighted heading stages took 47 s. All thirteen chunks finished without a speech error. No audible pronunciation review was performed.
- A repeat run exposed an extra sample when a simulation batch extended beyond recovery. Termination now happens inside the fixed-step loop. The default expedition ended at tick 1921 (96.05 s) with identical 82 observations at batch sizes 1, 17 and 50. The 83-observation archive from the earlier public release predates that fix.

See [validation](SIMULATION_VALIDATION.md), [performance](PERFORMANCE_REPORT.md) and [open limits](KNOWN_LIMITATIONS.md).

## Public acceptance audit of 218b620

[Pages run 53121121972](https://github.com/BenHaddley/MASC/actions/runs/53121121972) passed its Ubuntu build, native exercise checks, deployment and public response check. The public module was index-Cp0w4Pe5.js, matching the local production build. GitHub noted older Node targets in the Pages actions and ran them on Node 24.

The fresh reading profile followed all 64 lesson transitions on the live site. It checked for a practicum link in each lesson, advanced each diagram, deliberately chose an incorrect answer, corrected it, submitted the short answer and opened the teaching hints. Final state was 64/64 lessons, 26/26 sessions, 128/128 response checks and 10/10 modules. These are automated interaction results.

The live independent lab profile exported the renamed project with 26 milestones including inspection and 25 C++ files. Its ordinary expedition ended at 96.05 simulated seconds with 82 observations, 87.5% grid coverage and a 2.27 m estimated range to launch. The five-page PDF contained the student note and the first front report at 26.5 s. Seeded assessment trials have different launch conditions and their own results in ASSESSMENT_COVERAGE.md. The final real speech pass observed all 12 heading stages and 13 completed utterances in 48 seconds with muted playback. Desktop and mobile-width inspection screenshots each resolved all 15 assemblies.

The full live Playwright run completed in 2.2 minutes with 40 passes, zero failures and 14 browser-specific skips. The public offline compile, backup recovery and accessibility checks passed on Chromium. The actual editor, recompile, saved motor, invalid source, runtime trap and watchdog tests passed on Chromium, WebKit and Firefox.
