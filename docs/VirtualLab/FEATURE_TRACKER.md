# Virtual lab implementation tracker

The status reflects the strongest evidence for each item. **Not Started** and **In Progress** denote outstanding work. **Implemented** indicates code or a resource without a completed check. **Visually Verified** denotes reviewed browser output. **Functionally Verified** requires observed behaviour or a checked result. **Blocked** identifies a missing input or test platform.

| Stage | Item | Status | Evidence |
|---|---|---|---|
| 1 | Workstation measurements and recovery point | Visually Verified | [Reference notes](REFERENCE_ANALYSIS.md), previous commit `05773b7` and local recovery tag |
| 1 | Original image file and separate modelling sheet | Blocked | Only the interface image was visible inline. [Comparison tool](compare.html) accepts a local original. |
| 2 | Toolbar, rail, source, console, viewport, graph and status | Visually Verified | [Native layout](evidence/workstation.png), [target overlay](evidence/overlay.png), [eight sizes](VISUAL_COMPARISON.md) |
| 2 | Resizing, tabs, project files and console | Functionally Verified | Drag, reset, create, rename, reload, include, build, collapse and expand in [heading tests](../../tests/heading.spec.ts) |
| 3 | Editable vehicle and three GLBs | Functionally Verified | [Model details](SUBMARINE_MODEL.md), node names and triangle budgets in [assembly tests](../../tests/nautilus.mjs) |
| 3 | Vehicle proportions, materials and camera views | Visually Verified | [Side](evidence/side.png), [top](evidence/above.png), [orbit](evidence/orbit.png), [exploded](evidence/inspection.png) |
| 4 | Water surface, rays, seabed, plants, highlights and shadow | Visually Verified | [Scene iteration](evidence/scene-comparison.png), [lighting and environmental assumptions](RENDERING_ARCHITECTURE.md) |
| 5 | C++ execution, diagnostics, export and recovery | Functionally Verified | [Runtime](PROGRAMMING_RUNTIME.md), line 14, timeout, trap, offline compilation and [native export](FUNCTIONAL_TESTS.md) |
| 6 | Deterministic motion, steering and actuator response | Functionally Verified | [Physics](PHYSICS_MODEL.md), zero steering, altered gain and 180° trial with [measurements](FUNCTIONAL_TESTS.md) |
| 7 | Live sensor, plot, chart and route linkage | Functionally Verified | [Sensor display](evidence/sensors.png), [chart](evidence/chart.png), measured CSVs, PNG output, waypoint projection and frozen state |
| 8 | Guide, real utterances, progress, checkpoints, reload and reopen | Functionally Verified | [Narration](evidence/narration.json), [recovery](../../tests/recovery.spec.ts), [end-to-end project](../../tests/expedition.spec.ts) |
| 9 | Original MASC lessons and MIT session links | Functionally Verified | [Lesson mapping](../../LAB_CURRICULUM_MAPPING.md), [MIT coverage](../../COURSE_COVERAGE.md), 64 mapped identifiers and expedition progression. This check concerns links and exercises. |
| 9 | Separate 190-lesson path | In Progress | [Independent module and video coverage](../../NAUTILUS_PATH_COVERAGE.md). The lab release retains the existing path and progress. |
| 10 | Visual review, comparisons and refinement | Visually Verified | [Review of all 28 criteria](VISUAL_COMPARISON.md). Original-file comparison remains blocked as listed above. |
| 10 | Preset frame rates, repeated runs, controller tests | Functionally Verified | [Performance](PERFORMANCE_RESULTS.md), [acceptance scenarios](FUNCTIONAL_TESTS.md) |
| 10 | Unavailable physical platforms | Blocked | No Windows machine, Linux desktop or discrete GPU in this test environment. Retail Safari has no full rerun of the revised lab. |
| 11 | Course and lab on GitHub Pages | Functionally Verified | [Release run](https://github.com/BenHaddley/MASC/actions/runs/53126566585), [published lab](https://benhaddley.github.io/MASC/#/lab/heading) and [capture metadata](evidence/observations.json) |

See [remaining limitations](KNOWN_LIMITATIONS.md) for simulation, browser and verification boundaries.
