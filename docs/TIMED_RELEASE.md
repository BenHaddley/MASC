# Nautilus lessons and timed video review

[Continue learning](https://benhaddley.github.io/MASC/#/learn) · [Review the proposed cuts](https://benhaddley.github.io/MASC/#/review) · [Module results](ASSIGNMENT_AUDIT.md#results-by-module) · [All local introductions by stable ID](ASSIGNMENT_AUDIT.md#local-introductions)

GitHub Pages published [70c5194](https://github.com/BenHaddley/MASC/commit/70c51941c937440074ccaa9055aac55f0cd27d4a) in [run 53213662493](https://github.com/BenHaddley/MASC/actions/runs/53213662493). It corrects ten rounded video runtimes and revises the visual questions. The preceding course build [e65238e](https://github.com/BenHaddley/MASC/commit/e65238e687f81bc742507fa9b0e3bdc7525eed82) was published in [run 53209347199](https://github.com/BenHaddley/MASC/actions/runs/53209347199). The public entry bundle and selected recordings matched the production build. Dates in the observation files are UTC. The test date in New Zealand was 2 January 2027.

## A first visit

Try [the waypoint exercise](https://benhaddley.github.io/MASC/#/learn/l2). Predict the range to a mark 30 m east and 40 m north. Run the starter and inspect its 70 m result. That would be the distance for two perpendicular legs. For a straight line, square each offset, add them and take the square root. The answer is 50 m. Reverse the east offset and run again. The bearing changes while the range stays the same. Change the arrival radius to see whether Nautilus would report arrival.

Then try [heading feedback](https://benhaddley.github.io/MASC/#/learn/f4). Recalculate the error when the compass moves from 70° to 84° on a 90° target. A correction based on the old 20° error is too large once the remaining error is 6°. Test it with your own controller in [the split-screen lab](https://benhaddley.github.io/MASC/#/lab/heading). In [the acoustic experiment](https://benhaddley.github.io/MASC/#/learn/l12), change the packet length while keeping range fixed. Only the time spent sending bits should change. The two propagation legs still cover the same distance.

### Screens from the Pages teaching release

[Student video with a live exercise](student/41-live-lesson.png) · [AUV film in the corrected review player](student/40-auv-review.png) · [Official player during lesson 67](student/37-timed-player.png) · [C++ exercise](student/38-timed-exercise.png) · [Running lab and chart](student/39-timed-lab.png) · [Desktop review](student/31-review.png) · [Phone review](student/32-review-phone.png)

The student video and the AUV review show 70c5194. The other screens show the e65238e release. The lesson 67 screenshot is a start observation. The requested interval was 45–120 seconds. The player advanced from 45.12 to 59.90 seconds and then reported error 5. The lesson kept its previous introduction.

## What changed for students

- In [lesson 49](https://benhaddley.github.io/MASC/#/learn/masc-049), follow [the unit scale](student/35-scale.png) from nautical miles per hour to metres per second. The ruler shows where the factors 1,852 and 3,600 enter the calculation.
- [Lesson 70](https://benhaddley.github.io/MASC/#/learn/masc-070) now shows [the steering geometry](student/36-diameter.png). A 300° arc at 1.5 m/s for 20 s has a length of 30 m. Convert 300° to 5.236 radians before dividing the arc length by the angle to obtain a radius of 5.73 m.
- Open [lesson 187](https://benhaddley.github.io/MASC/#/learn/masc-187) and select **Next gap**. At 00:50 a missing temperature leaves the planned track intact. Step ahead twice by five seconds and the next valid reading is 15.04 °C. [The baseline replay](student/33-baseline.png) preserves 12 gaps among 247 logged rows.
- In [lesson 188](https://benhaddley.github.io/MASC/#/learn/masc-188) choose **Use MASC demo**. [The paired replay](student/34-adaptive-phone.png) draws independent trails for 100 and 99 observations, preserves eight missing measurements and stops each vessel at its own final fix. This removes a false line between vehicles. Use **Reveal front** after judging the routes. The simulated reference is for scoring. These demonstrations replay the project's example CSV logs. Run the assessment for a comparison using the student's own revision.

## Video coverage

The [Appendix C register](ASSIGNMENT_AUDIT.md) lists the 190 exact proposed intervals from 150 sources, their questions, teaching checks, playback results and the student introduction alongside each proposal. It records the restoration of five source IDs and the 14 language checks. See [the 28 Draft decisions and visual observations](CLIP_REPAIRS.md) and [the machine-readable file](../research/MASC-190-Clips.json). The 22 previously empty slots each have a different source.

Use **Play clip** to load the official player. A user can also choose **Read**, **Listen** or **Skip to exercise**. Review notes, media evidence and the comparison with the existing introduction are keyed to the lesson, source and both absolute endpoints. The upper limit is 179 seconds everywhere a lesson clip plays, including the original reader. The external full-source link leaves MASC. It has no enforced stop.

Ten listings rounded up their runtimes. For example, the lesson 72 source measured 103.800 s. Its 104-second stop exceeded the measured duration, so the player now stops at 103. The [ten corrections](ASSIGNMENT_AUDIT.md#playback-checks) retain the supplied times alongside the new review intervals. All ten advanced on both origins after correction. The first and last frames of a new interval still require review.

All 190 current intervals received a public Play attempt. Of these, 41 had full playback trials and 149 had only opening checks. Across both groups, 55 advanced at the requested start. Three completed a full play and linked replay on both Pages and local HTTP. The remaining 187 include 29 player errors with code 5, nine stalls and 149 openings without a full trial. No sign-in or explicit creator block was observed in this campaign. The six documented primary-introduction decisions all retain the existing material. No proposed interval has both editorial and technical approval.

The 36-second AUV and 25-second recovery videos also passed independent tests of pause, speed changes and seeking during a separate replay. [The f1 proposal](https://benhaddley.github.io/MASC/#/review/f1) shows an AUV leaving its support vessel. The student must compare the power and data links on different vehicle classes. [Recovery](https://benhaddley.github.io/MASC/#/review/recovery) shows the crew taking over after the vehicle surfaces. The code exercise tests a decision that happens earlier, when energy and distance should override the survey. For these reasons the current introductions remain in the lessons. The [editorial log](../research/assignment-reviews.json) also records three decisions based on caption evidence and an acoustic modem clip that ends on pressure. The assignment tests packet delivery. The corrected [acoustic excerpt](https://benhaddley.github.io/MASC/#/review/masc-156) stopped at 55.002 seconds on Pages and at 55.003 on replay.

The course keeps 112 previously selected student clips from 112 sources. All 112 now have a [recorded student-page pass at 1×](VIDEO_VERIFICATION.md) across the Pages releases. The student trial checks the first play through the stop, a replay that advances from the start, Continue and Skip. The new proposal review also requires that replay to reach the end again. On [masc-007](https://benhaddley.github.io/MASC/#/learn/masc-007) the initial test reached 32 seconds, then stalled on replay. After making the test observe the new frame independently, a fresh run reached 32.003 seconds with zero seeks. Replay started again at 0.03 seconds. Continue and Skip worked. Both attempts are in [the learner log](checks/attempts.json). The other 78 lessons open on a local demonstration. All 190 have a local explanation and recording. No proposed cut was promoted on the strength of the old evidence. A new approval needs a complete editorial review, intact normal-speed playback and linked replay on local HTTP and Pages.

## Assignment results by module

On e65238e the [public browser record](checks/timed-browser.json) maps each of the 190 lessons to its passing Chromium exercise. Matching test names against the 18 Playwright files gives 118 distinct passes out of 118 in Chromium. WebKit and Firefox each passed 25 targeted checks. The remaining 93 per engine were outside this run. A passing exercise measures the assessment and recovery path. It does not certify a video or grade the quality of a student’s argument.

| Module | Original | Added | C++ | Python | Other | Exercised |
| --- | --- | --- | --- | --- | --- | --- |
| 0 · Marine robotics fundamentals | 2 | 8 | 0 | 0 | 10 | 10 |
| 1 · Linux, Git and development tools | 3 | 5 | 0 | 0 | 8 | 8 |
| 2 · C++ for Nautilus | 2 | 18 | 20 | 0 | 0 | 20 |
| 3 · Python for marine data | 0 | 10 | 0 | 10 | 0 | 10 |
| 4 · Physics and mathematics | 1 | 11 | 12 | 0 | 0 | 12 |
| 5 · Submarine hydrodynamics | 0 | 12 | 12 | 0 | 0 | 12 |
| 6 · MOOS-IvP middleware | 9 | 5 | 14 | 0 | 0 | 14 |
| 7 · ROS 2 robotics | 0 | 10 | 0 | 10 | 0 | 10 |
| 8 · Feedback and PID control | 1 | 11 | 12 | 0 | 0 | 12 |
| 9 · Navigation and sensor fusion | 1 | 13 | 14 | 0 | 0 | 14 |
| 10 · Autonomous behaviours | 9 | 3 | 12 | 0 | 0 | 12 |
| 11 · Underwater acoustics | 2 | 10 | 12 | 0 | 0 | 12 |
| 12 · Underwater communications | 6 | 4 | 9 | 0 | 1 | 10 |
| 13 · Multi-vehicle autonomy | 9 | 1 | 7 | 3 | 0 | 10 |
| 14 · Oceanographic sensing and decisions | 9 | 1 | 5 | 5 | 0 | 10 |
| 15 · Adaptive scientific missions | 8 | 0 | 3 | 5 | 0 | 8 |
| 16 · Final Nautilus research expedition | 2 | 4 | 4 | 1 | 1 | 6 |
| Total | 64 | 126 | 136 | 34 | 20 | 190 |

On 70c5194 the same report records 78 additional passing cases, 26 each in Chromium, WebKit and Firefox. This focused run covered the duration guard and error log, clip and audio controls, local replays, accessibility, progress and navigation. Many tests also ran on e65238e. The full programming suite was run on that preceding release.

The other activities were eight tank experiments, identification of vehicle components, one piloting exercise, eight virtual terminal sessions, one acoustic timeline and the evidence-based defence. The defence requires a student judgement and a recorded expedition. Tests checked a missing submission and a completed example against the rubric. The separate [video results by module](ASSIGNMENT_AUDIT.md#results-by-module) show the trials and local alternatives.

## Course, progress and test evidence

The checkout already contained the [190 core lessons](LESSON_COVERAGE.md) across 17 modules, including 64 originals and 126 additions. The same IDs remain in place. See [the full reader and the 26 MIT sessions](RECONCILIATION.md), [handout coverage](../COURSE_COVERAGE.md), [curriculum sources](../NAUTILUS_PATH_SOURCES.md), [further investigations](FIELD_STUDIES.md), [river experiments](RIVER_SURVEY.md), [simulation licences](THIRD_PARTY_LICENSES.md) and [numerical validation and limits](PHYSICS_VALIDATION.md).

- A clean [student journey](checks/timed-student.json) visited one lesson in each module, corrected the waypoint calculation and ran the lab. The heading reached 89.60° after 20.65 simulated seconds. The expedition suite built and exported a student project with 82 observations and reran the mission with an earlier steering controller.
- On 70c5194 the [public route audit](checks/timed-routes.json) and [local production audit](checks/timed-local-routes.json) checked the assigned sources, absolute boundaries, watch prompts, exercise links and 64 original routes without pressing Play. All fields matched across the two origins. After installation, separate [desktop](checks/timed-offline-desktop.json) and [390 px phone](checks/timed-offline-phone.json) profiles reloaded offline. Each exercised the local diagram, prediction retry and assignment surface for all 190 lessons with 5,687 passage matches, zero horizontal overflow and no credit for viewing alone.
- Returning-profile checks covered [backup and restore](../SAVE_FORMAT.md#whole-project-backups), legacy credit, edits and an earlier revision, notes, bookmarks, XP, invalid data, interrupted writes, rollback and reimport. The [test code](../tests/continuity.spec.ts) uses isolated storage. The release requires no save reset.
- Local verification passed 1,065 tests with no skips, the audio and catalogue audit, TypeScript and the production build. Vite still warns about large bundles. The [public browser report](checks/timed-browser.json) separates suites with overlapping tests. Controls, forced errors, seeks, speed changes and linked replay use test players. Only the [independent YouTube attempts](checks/assignment-trials.json) contribute to the new playback report.
- The [recorded reading test](checks/timed-narration.txt) ran for 9 minutes 52 seconds at 1.25×. One press moved through all 195 passages of module 0 and stopped at the final activity. Nine prior completions were seeded only in the listening profile. A [second test](checks/timed-expedition-narration.txt) covered 134 highlighted passages in all six expedition lessons in 8 minutes 34 seconds at 1×. Five prior completions were seeded. Both profiles stopped before the uncompleted activity with no remaining highlight and no fallback to speech synthesis. The tests measured media movement and text state with audio output disabled. It cannot establish subjective speech quality.
- In [one timing run](checks/timed-benchmark.json) from the loaded home page, the lab connected after 4.04 s including a 3.54 s first build. The compiler assets totalled 27,164,949 bytes. The engineering controller ran 1,200 times in 60 simulated seconds at a mean 9.5 microseconds per call. The 262,144 bytes describe controller linear memory alone. The exported native build passed its check. Other tests were running concurrently.

Remaining limits include physical mobile devices, speaker and headphone quality, exhaustive screen-reader testing, browser process memory and field validation of a real vehicle. The proposed videos still need complete viewing, boundary and language checks, repair where needed and repeat playback on both origins. See the [per-lesson practical criteria](INTERACTIVE_ASSIGNMENTS.md) and [next review](ASSIGNMENT_AUDIT.md#playback-checks).
