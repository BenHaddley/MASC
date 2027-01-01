# One vehicle across the course

Open the [first inspection](https://benhaddley.github.io/MASC/#/lab/inspection) for the complete sequence or the [guided heading exercise](https://benhaddley.github.io/MASC/#/lab/heading) for a working example. Click the lesson name to switch labs. The same IndexedDB project retains source, notes, checks, assessments and run records across changes. Files become visible as the exercise list advances. Sandbox exposes every course file.

| Module | Lab work |
|---|---|
| 00 | Rotate, inspect and isolate the hardware. Start a manual test. |
| 01 | Print, sample, command the motor, turn, use conditions and reusable functions, then negotiate gates. |
| 02 | Publish and subscribe to simulated MOOS variables, inspect reports and recover a process. |
| 03 | Compare gains, regulate depth and speed, apply integral action and follow Alpha and Bravo. |
| 04 | Stagger and compare two vehicle controllers. |
| 05 | Draw a boundary, build survey legs and assess sample coverage. |
| 06 | Send acoustic reports and compare packet delays. |
| 07 | Divide work and recover unvisited legs. |
| 08 | Filter observations, test a front and adapt the transect. |
| 09 | Combine the earlier software, recover through a dropout, replay, document and export. |

[All 64 lesson connections](../../LAB_CURRICULUM_MAPPING.md) and the [26 MIT session comparisons](../../COURSE_COVERAGE.md) remain available. The separate Nautilus path has its own [coverage record](../../NAUTILUS_PATH_COVERAGE.md) and build checks. Its course releases remain independent of this workstation update.

## Continuity

The guided pilot supplies propulsion for a single planar experiment. The final guided step changes the feedback error to use `auv.getTargetHeading()`. Depth, speed and navigation exercises need their own working earlier files. A constant heading controller continues to request that constant even on a curved route. Use the course heading exercise from scratch to re-enable the original normalised `heading.cpp` without overwriting either implementation. The PID exercise explicitly substitutes its own controller.

Listen reads the current instructions using course voice and rate settings. The guided pilot can jump to a source line or read from its stored step. Explain selected code uses local method and statement descriptions. It is a limited teaching aid. Project saves retain the current step as well as the most recent compiled source. The browser stores the presentation settings and cursor offsets separately. Restart creates a fresh controller instance. Reopening saved work requires an explicit run, protecting a student from repeated controller crashes.

