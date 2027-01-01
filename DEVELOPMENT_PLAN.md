# MASC development and verification register

The learning objective is independent practice from a first survey through a defensible two-vehicle research mission. MASC is a static personal study course. Browser models and optional compiled programs have separate acceptance checks.

**Not Started** indicates no work yet. **In Progress** indicates partial delivery or a concrete evidence gap. **Implemented** means the feature is available but some representative testing remains. **Verified** refers to the stated checks only. It never implies external accreditation or safe vessel operation.

| Area | Status | Evidence and next boundary |
|---|---|---|
| Course ingestion | Verified | Calendar, syllabus, 12 published handouts, eight updates, two supporting mission archives and six MOOS Basics entries mapped in [coverage](COURSE_COVERAGE.md) |
| Historical extras | In Progress | Links to eleven inaccessible videos are preserved. Two legacy clips and some 2012 example hosts were unavailable. External manuals were consulted by topic |
| Modular learning | Verified | 64 units, 26 sessions with at least two units each, ten modules, three walkthrough steps and one applied problem in every lesson |
| Educational parity | In Progress | Independent adaptations for individual study. Course staff have not evaluated equivalence. Classroom group activities, modem hardware and river sessions use simulated alternatives |
| Reference shelves and search | Verified | Ten categories with lookup entries, links, formula and code views, command-key search and interactive terms |
| Replacement video | Implemented | Eleven YouTube and four Vimeo resources with descriptions, direct links and teaching prompts. Vimeo embeds encountered a connection challenge during testing |
| Animated demonstrations | Verified | Animated diagrams with step controls, seeking, captions and narrated mode. Additional original chart, channel and 3D experiments |
| Speech and preferences | Verified | Highlighting, navigation, rate, selection, position, skip controls, continuation and manual mode. Continuous Foundations test and Safari spot check. A locked screen or a particular cloud voice may suspend playback |
| Personal study | Verified | Local save, section and listening restoration, text controls, notes, bookmarks, dashboard and JSON transfer. Learner controls completion separately from listening |
| Assessment | Verified | Two questions per unit, ten cumulative exams with a new calculation each, feedback, review links, spaced-repetition schedule and final evidence rubric |
| Navigation and fleet | Verified | Five vehicle mission modes, time scaling, edited routes, current, recovery, peer failure and log export. Formation uses an offset track |
| Messaging | Verified | Interactive publish and subscriber faults plus independent native DB, relay, rolling window, parser and helm trials |
| Acoustic link | Verified | Uniform water propagation, airtime, spreading, absorption and illustrative error probability. Native constant-gradient ray example checked separately |
| Sensing and field alternative | Verified | Noisy temperature and salinity, adaptive turns, gap handling, peer data, return, JSON assessment and Python analysis |
| 3D controller lab | Verified | WebGL vehicle and cameras, restricted controller interpreter, live response and native C++ harness. Browser grammar intentionally bounded |
| Lab kit | Verified | Standalone C++, Python, CMake targets, localhost integration, archive packaging and browser download |
| Platform variants | Implemented | Apple Silicon headless path exercised. Other native targets documented in [compatibility](SOFTWARE_COMPATIBILITY.md) |
| Goby 3 with a real modem | In Progress | Package and example guidance checked against upstream. No physical modem or target distribution was exercised |
| Offline study | Verified | A fresh lesson, kit and chart loaded with the network disabled after caching |
| Responsive design and accessibility | Verified | Browser interactions, narrow-width route sweep, light/dark rendering and automated accessibility sampling. Real assistive technology testing remains valuable |
| Automated publication | Verified | Actions builds on main, deploys via Pages and fetches the public URL. [Test record](TEST_RESULTS.md) identifies specific runs |

## Release practice

1. Confirm each changed historical objective against the linked handout and any update. Keep the page register and practical exercise together. Update `scripts/coverage.py` and run it when units change.
2. Give each new unit a stable ID, an observable task, feedback, source context, three diagram steps and a mission application. Review new formula units and conventions independently.
3. Run the unit checks, build, browser suites, relevant compiled examples and a clean-profile student trial. Use the speech and external link probes after changes to content or playback.
4. Publish through Actions. Compare production and local asset names, then test the live URL. Keep unsupported cases labelled. Preserve reproducible evidence in the handover.
