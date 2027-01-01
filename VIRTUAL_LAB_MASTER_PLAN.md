# One vehicle through MASC

Baseline 483086f is tagged locally as recovery-before-nautilus-483086f. The course, practice simulators, assessments and standalone heading exercise remain available. Nautilus is supplementary work. Its milestones stay separate from the course's quiz scores.

## Release sequence and exit checks

1. Foundation. Edit real source, compile offline-capable WebAssembly, change motion, refresh, recover and run the same file.
2. Visualisation. Inspect the original model and compare instrument readings with the test tank track, including in 2D.
3. Software. Change a subscription, stop a process and restore an earlier build without overwriting another branch.
4. Navigation. Test both directions across north, close the other loops and follow a route with the same files.
5. Science. Clip parallel legs to a boundary, separate observations from the model field and measure repeat coverage.
6. Fleet. Run independent vehicle states and observe arrivals after propagation and serialisation.
7. Oceanography. Observe sensor outages, detect a gradient and request additional observations.
8. Integration. Open a relevant task from each lesson and test feedback, voice, modes and records.
9. Expedition. Audit accumulated software, export results and native source, replay, check performance and verify Pages.

## Design and evidence

Use a fixed-step, seeded physics core independent of the display. Only observations cross into student code. Use separate disposable workers for compilation and execution. A version snapshot stores source and settings, never executable bytes. A recorded run must describe what actually ran even if the working files change. Keep native MOOS exercises and browser emulation clearly distinguished.

The [OCW labs](https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/pages/labs/), [MOOS-IvP sources](https://github.com/moos-ivp/moos-ivp), [marine craft equations](https://www.fossen.biz/html/marineCraftModel.html) and [YoWASP](https://yowasp.org/) guide this work. See COURSE_COVERAGE.md for the original source audit. The new missions use fictional geometry and uncalibrated parameters.

Track features and evidence in EXERCISE_COVERAGE.md and TEST_RESULTS.md. A successful bundle by itself proves no learning outcome.

## Delivered increments

The first production milestone was 2a15b7c. CodeMirror edits, execution, propulsion, reloading and interruption checks passed before the next increment. The linked visualisation, software, autonomy, science, communication, adaptive sampling, teaching and expedition systems shipped together in fd63ff2. The follow-up release incorporates student testing, per-hook guidance, separate fleet builds, schema validation, exact recovery timing and the portfolio audit. These are integrated releases of the nine roadmap stages.

The [feature tracker](EXERCISE_COVERAGE.md) lists implementation and verification scope. [Lesson links](LAB_CURRICULUM_MAPPING.md) map the practicum to all 64 existing units. Consult [validation](SIMULATION_VALIDATION.md) and [limitations](KNOWN_LIMITATIONS.md) before interpreting a measured result.
