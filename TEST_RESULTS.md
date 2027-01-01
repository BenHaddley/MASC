# Verification log · 1 January 2027 NZDT

These are observed runs. “Verified” applies to the named configuration and assertions. An automated quiz run checks the interface against the authored answer key. It cannot establish that every explanation is sufficient for every student.

## Publication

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
