# MASC course checks

[Current practice and mission checks](TEACHING_RELEASE.md) · [Browser runs](checks/teaching-browser.json) · [Results by lesson](TEACHING_MATRIX.md)

The [Nautilus project release](NAUTILUS_RELEASE.md) records the newer checks. The results below describe earlier commits.

Tested on 2 January 2027, New Zealand time. The recorded timestamps in the playback logs use UTC. The public origin is [GitHub Pages](https://benhaddley.github.io/MASC/). Tests used isolated browser profiles. They did not read or replace a student's saved project.

## Published course

[GitHub Actions run 53183523130](https://github.com/BenHaddley/MASC/actions/runs/53183523130) published [ec0ea28](https://github.com/BenHaddley/MASC/commit/ec0ea28). All 1,024 tests, TypeScript validation, production build, native and Python examples and the public asset check passed. The served application file matched the local build, `index-COT41V1I.js`. A fresh visit covered all 17 modules and the live 3D laboratory. The two offline checks covered all 190 lessons again on this release.

The [video report](VIDEO_VERIFICATION.md) combines real, full runs across releases at identical sources and boundaries. The last eight additions are the tank, compass calibration, pressure calibration, route following, direct arrival, multipath, shared observations and model fit exercises. Open the [review notes](checks/opening-review.json) for the trial intervals, failures and exclusions.

**All 97 assigned introductions from 97 distinct videos passed at normal speed on the published course at least once.** The other 93 lessons use narrated MASC demonstrations first and retain an open video gap. Each of the 190 lessons has a local alternative. The assigned excerpts last 30–47 seconds, below the preferred 60–150 seconds. The [video library](VIDEO_LIBRARY.md) explains each interval and lists further study options.

| Public lesson checks | Result |
| --- | --- |
| Attempts on the exact current source and interval | 135 of 155 passed across both playback speeds. |
| Intervals with both successful and unsuccessful attempts | 17 of 97. The [attempt log](checks/attempts.json) preserves the failures. |
| Tank controls | The player stopped at 51.16 s and 51.86 s in two trials. A subsequent Firefox run reached 52.02 s, then replayed and advanced normally. |
| Route following | Chromium stalled before the first frame. Firefox reached 39.08 s and passed the replay check. |
| Pressure calibration | An unexpected jump invalidated one trial despite reaching the end. The second run passed with no seeks. |

The 155 attempts include rechecks and deliberate retries of earlier failures. These counts describe this test campaign. They cannot predict the probability of success on another connection. When a lesson is interrupted, choose **Use MASC demo** or continue with the local explanation that appears after a player error.

## Earlier public checks

[GitHub Actions run 53180198416](https://github.com/BenHaddley/MASC/actions/runs/53180198416) published [af2fb22](https://github.com/BenHaddley/MASC/commit/af2fb22). All 1,024 tests passed. The TypeScript check, production build and native example checks succeeded. GitHub also reported a runtime deprecation warning for actions that still target Node 20. The course build itself uses Node 24.

I repeated the student walkthrough and both offline route checks on af2fb22. The [video report](VIDEO_VERIFICATION.md) combines tests across releases. The 29 unchanged excerpts had already passed at normal speed on Pages. The other 31 received fresh tests after publication because their boundaries had changed. A pass applies only to the specified lesson, source and time range.

All 60 excerpts in af2fb22 passed at 1× at least once. Across the exact assigned intervals, 98 of 110 public lesson attempts passed at either tested speed. Eleven excerpts had both a failure and a pass. For example, the bearing lesson completed the first viewing but stalled on replay. Another browser stalled before starting. A third attempt completed the full check. This is why the local teaching path remains available alongside the video.

[The following deployment](https://github.com/BenHaddley/MASC/actions/runs/53182631551) published [390ed8d](https://github.com/BenHaddley/MASC/commit/390ed8d) with 29 additional excerpts. The TypeScript check, 1,024 tests, production build, example programs and public asset check passed. All 29 additions passed the full test on local HTTP and on the public lesson pages at 1×. For the ROS 2 graph exercise the first full viewing stalled on replay. After a second unsuccessful attempt, a fresh Firefox session played, paused, resumed, stopped, replayed and advanced successfully. Earlier clips retain their measured results for the same IDs and time ranges.

## Following the course for the first time

[Student walkthrough](../scripts/study-tour.mjs) starts from the home page without a saved account. Continue Learning opened the first vehicle decision. The walkthrough checked a working introduction at the first lesson of every module, then jumped to the three application exercises below. The walkthrough returned to the lab and the guided reader without another login or a fresh project.

| Evidence | What the student did | Result |
| --- | --- | --- |
| [Dashboard](student/01-dashboard.png) | Started from a fresh page, before visiting any lesson | The goal and capability panels loaded before the first lesson. |
| [Playing video](student/02-video.png) | Started Bro Code’s triangle example on the published lesson | Both the player API and the underlying video clock advanced. The test captured this frame during play. |
| [Explanation](student/03-explanation.png) | Followed the two offsets to a straight line | The reading and the instrument share the same 30 m and 40 m inputs. |
| [Prediction](student/04-check.png) | Predicted 70 m, read the reason, then tried 50 m | The message distinguished the route along two legs from the diagonal. |
| [C++ assignment](student/05-assignment.png) | Ran the supplied addition | The browser compiler produced 70 m. |
| [3D laboratory](student/06-simulation.png) | Submitted a heading function, opened the controller in a copy and used Build & Run | The controller reached 89.60° against a 90° target at 20.65 simulated seconds. A paused return to the lesson and back preserved the reading. |
| [Assessment](student/07-assessment.png) | Submitted the incorrect distance calculation | The report exposed the failing cases and kept the source editable. |
| [Completion](student/08-complete.png) | Replaced addition with the reference calculation and resubmitted twice | XP stayed at 10 after the repeat. Reload restored the passing source. |
| [Next lesson](student/09-next.png) | Followed Continue from range | The following lesson opened. Following the heading lesson also exposed a dependency on the saved controller. |
| [Offline explanation](student/10-offline.png) | Disconnected the browser and reloaded, played and paused the demo, then stepped forward | The local diagram and text remained usable. |
| [Mobile lesson](student/11-mobile.png) · [Link simulator](student/12-link.png) | Switched to Workspace and adjusted timeout to 4.5 s | The unnecessary retry cleared. The two-way propagation minimum is 4 s before airtime and processing. |

The [module and heading log](checks/student.json) records the ID visited for each module and the final heading. The lab check used the browser's software WebGL renderer. It exercised a course controller in a copy of the persistent project. It did not put commands on a physical vehicle. Video, Focus and Guided kept the student’s work. A note written about turning across north survived leaving the lesson for the laboratory.

Additional live frames show [Osaka Metropolitan University’s vehicle comparison](student/13-university.png) and [the transmission delay example](student/14-delay.png). These two frames and the triangle video frame came from earlier public builds using the same video IDs and time ranges. The [feedback lesson](student/15-feedback.png) shows the revised clip playing beside the C++ starter and the live compass on af2fb22.

[The MIT river mission](student/16-river.png) shows the 22–55 s introduction playing alongside the Python brief on 390ed8d. The classroom segment passed the complete public test. The later field comparison is a direct link for further study. Both attempted embedded runs of the longer interval stopped near 1:00.

The [optional chapter checks](checks/chapters.json) opened each link in Chromium, WebKit and Firefox. All 21 new tabs opened on the expected YouTube video and timestamp with the lesson still open in the original tab. This test checks the link destination. It gives no playback credit. The [regression test](../tests/study.spec.ts) also checks the seven links without contacting YouTube.

### First tank mission on ec0ea28

I checked [the piloting lesson](student/17-tank-pilot.png) in a new session. After five dive commands I reloaded the page and checked that the display still read 10 seconds. The vehicle passed the first gate at 13.0 s, the second at 27.2 s and surfaced at 40 s. Submitting without a saved replay produced an explanation. Saving the [MASC-01 replay](checks/tank-replay.json) and submitting passed [all four assessment checks](student/18-assessment.png) and awarded 10 XP. I also recomputed the track from the 20 exported commands using the [tank model](../src/core/modules/tank.ts). All 201 sampled poses matched the downloaded path.

## What the playback evidence means

The original standalone page and any one student's screenshot cannot establish a unique cause for failed playback. A file opened directly lacks an HTTP site identity. The integrated [player](../src/core/ClipPlayer.tsx) requires HTTP or HTTPS, supplies the actual origin to the [official IFrame API](https://developers.google.com/youtube/iframe_api_reference), uses browser referrer handling and starts on interaction. The published tests observed the browser-sent GitHub Pages origin in the YouTube frame. They used no forged headers, media proxies or replacement YouTube streams.

The [full test](../scripts/check-video.mjs) checked the configured ID, selected interval, readiness, first movement, native media time, pause hold, resume, the final source time, replay from the start and movement after replay. The lesson route additionally required Continue to focus the explanation and a usable Skip action. Playback could use YouTube’s 2× rate after the pause. Endpoints are in source seconds. The test did not seek through the assigned excerpt. An unexpected seek disqualifies a pass. A screenshot, metadata response or ready event alone is insufficient.

See [lesson-level results](VIDEO_VERIFICATION.md), [local observations](../src/core/verification.json), [published observations](checks/production.json) and [individual attempts](checks/attempts.json). Counts are per exact lesson, ID and pair of timestamps. A later successful test never erases an earlier failure from the attempt log. Entries for the review page and superseded excerpts are retained as context. The production count uses the published lesson route only. A playback pass is a point-in-time observation in one browser. YouTube can still decline a request on another device or connection.

[Media handoff](../scripts/study-media.mjs) also ran against the live range lesson with an actual recording and the official player. Starting the clip paused the recording. Asking for the next paragraph paused the native YouTube video at 5.09 seconds. Reloading restored the segment at second 5. After disconnecting and reloading again, the browser resumed cached speech from the same paragraph. See the [reading and player log](checks/reading-handoff.txt).

## Issues found and corrected

- The dashboard depended on styles from a lesson chunk. Returning visits masked the missing layout. [Dashboard styles](../src/core/dashboard.css) now load with the dashboard. Both the local regression and the public walkthrough check computed layout before entering a lesson.
- Some correctly identified players returned error 5 during playback or a deep seek. Others stalled or emitted an error after the endpoint. The player now retires completed frames and ignores their late callbacks. Replay gets a fresh player. Excerpts that ended mid-example or lacked a reliable interval needed a new source, a different boundary or a local demonstration.
- Normal-speed testing caught problems hidden by faster playback. In one Chromium run eight excerpts failed between 42.59 and 46.56 source seconds. A ninth stalled before starting. I reviewed the surrounding captions and tested later starts at the worked example, or earlier stops at a question that can be answered from the material shown. The normal-speed column requires an explicit 1× test and a native rate reading after resume. A complete accelerated run counts only towards general playback.
- A travelling salesman comparison began before the revised interval was public. Its [separate log](checks/invalidated.json) shows the old player moving past the expected endpoint. It receives no credit for either interval. The test now also checks the displayed beginning and end before pressing Play.
- One browser host lost connectivity during the final portion of a Pages run. The log includes the disconnected visits and their subsequent attempts. Those visits do not establish a problem with the uploader.
- The current duration check accepts 179 seconds, rejects 180 and treats the end as an exclusive absolute time. The reader and practical path share the same player.
- Device speech did not reliably start in the test browser. Every lesson now has timed speech recorded from the MASC script. Selected text and dynamic code explanations still depend on a device voice.

## Automated checks

- WebKit passed five local checks on the production build. The range check compiled C++ and rejected erroneous code. The heading check stopped a runaway loop before accepting the working controller. The other checks exercised both acoustic crossings, preservation of older reading progress and dashboard navigation. Playwright WebKit does not establish behaviour on every iPhone or in every Safari release.

- [Programme cases](../tests/core.mjs) exercise lesson order, old completions, progress recovery, duplicate passes, starter and reference code, and intentionally incorrect examples. Browser exercises ran 34 groups of starter and reference programmes. The two focused C++ cases, range and heading, were also run on Pages. The course has 170 code assignments, eight shell exercises and twelve instrument, simulator or mission tasks.
- [Offline audit](../scripts/student-route-audit.mjs) installed the published service worker, went offline and reloaded. All 190 lesson routes passed at both 1400 × 900 and 390 × 844. It checked a local visual, reading controls, prediction choices, a wrong answer, a correct retry, no embedded frame and no horizontal overflow. All 5,576 displayed passages across lesson text, predictions and assignments matched the recording index in each viewport. See the [route lists](checks/routes.json). This does not test every compiler or reference download offline.
- [Accessibility checks](../tests/core.spec.ts) passed in Chromium across 15 screens at 1672 × 941, 820 × 1100 and 390 × 844. These checks cover the application main region. They do not certify third-party overlays or substitute for assistive technology testing on hardware.
- Eleven Chromium checks on the production build covered optional chapters, eight error cases, audio handoff and delayed callbacks. The chapter test also passed on the public release in Chromium, Firefox and WebKit.
- [Fault simulations](../tests/study.spec.ts) covered invalid IDs, player error 5, removed or private videos, creator blocks, missing identification, failed network requests and a nonresponsive API. They checked fallback, progression, independent positions and mutual exclusion between speech and video. A separate delayed error test checked replay. These simulations contribute zero verified videos.
- [Long reading test](../scripts/lesson-speech.mjs) used a fresh profile with nine explicitly pre-passed assignments to exercise automatic progression. One press in the published app played the ten first-module readings at 1.25× in 572 seconds. Each of the 191 text passages had a corresponding advancing audio clock. The reader stopped for the tenth prediction with no remaining highlight. [Timing log](checks/listening.txt). Output was muted for automated testing. This measures continuity and does not establish a listener's judgement of pronunciation.
- [Recording check](../scripts/check-recordings.mjs) decoded all 190 files with ffmpeg, checked duration against the last cue and detected signal in all 6,194 passages over 30,432 seconds. The separately hashed course index joins each file to its text and cue points.

## Reproduce

Use Node 24 with the dependencies installed and Playwright Chromium available. Firefox was also used for independent checks. Use a new output directory for each run. Course playback takes real time.

```sh
npm test
npm run build
node scripts/check-recordings.mjs
export BASE=https://benhaddley.github.io/MASC/
OUT=test-results/tour node scripts/study-tour.mjs
OUT=test-results/desktop node scripts/student-route-audit.mjs
MOBILE=1 OUT=test-results/mobile node scripts/student-route-audit.mjs
THROUGH=1 node scripts/lesson-speech.mjs
node scripts/study-media.mjs
FULL=1 NORMAL_SPEED=1 ROUTE=learn SHOTS=l2 OUT=test-results/lessons node scripts/check-video.mjs --assigned
```

Use a separate output directory for a second browser with `ENGINE=firefox`. Omitting `NORMAL_SPEED=1` requests a change to 2× after the initial pause where the player supports it. To merge results, keep the existing attempt log as the first input. The collector deduplicates matching attempts and keeps the prior outcomes when a boundary changes.

```sh
DESKTOP=test-results/desktop/routes.json MOBILE=test-results/mobile/routes.json node scripts/collect-checks.mjs docs/checks/attempts.json test-results/lessons/results.jsonl
npm run audit:videos -- --write --require-audio
```

[Course progression](COURSE_PROGRESSION.md) · [Coverage](LESSON_COVERAGE.md) · [Assignments](INTERACTIVE_ASSIGNMENTS.md) · [Research](EDUCATIONAL_DESIGN.md) · [Video library](VIDEO_LIBRARY.md)
