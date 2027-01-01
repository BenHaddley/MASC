# Verification of the student workflow

The controller is compiled by Clang in the browser. Every trial below begins with a fresh launch at 75°, nominal propulsion, depth held at 6.4 m and the same instrument seed. Only the indicated source expression changes. The plotted channel is `NAV_HEADING`, the compass measurement. A test also checks the underlying true heading independently.

| Student change | 5 s | Peak through 30 s | Last sample outside ±1° | 30 s | Download |
|---|---:|---:|---:|---:|---|
| [90°, gain 0.6](evidence/1672x941.png) | 85.64° | 92.42° | 14.4 s | 90.04° | [CSV](evidence/baseline.csv) |
| [180°, gain 0.6](evidence/south.png) | 117.42° | 191.88° | 27.0 s | 179.88° | [CSV](evidence/south.csv) |
| [90°, gain 0.25](evidence/lower-gain.png) | 79.95° | 90.28° | 15.2 s | 90.07° | [CSV](evidence/lower-gain.csv) |
| [90°, rudder set to zero](evidence/zero.png) | 75.04° | 75.19° | Still outside | 75.02° | [CSV](evidence/zero.csv) |

The smaller gain reduces peak overshoot from 2.42° to 0.28° and delays the last excursion by 0.8 s. The next sample, 0.1 s later, begins the final in-band interval observed in this run. This is a finite observation window. Zero rudder leaves the physical heading at exactly 75°. The small changes on the plot are sensor noise.

## Acceptance scenarios

| # | Trial | What was checked |
|---|---|---|
| 1 | Workspace | Source and live GLB side by side. No document overflow at the eight [capture sizes](VISUAL_COMPARISON.md). The main divider drags, persists and resets on double click. |
| 2 | Compile and run | Build & Run produces the success line and connects the controller. A new helper header can be renamed, reopened, included and compiled. Shaft rotation and rudder deflection are read from the scene. |
| 3 | Target | Replacing 90.0 with 180.0 changes both the plotted target and the measured trajectory. The requested 63° initially saturates at 30°. |
| 4 | Gain and output | The browser exports 300 rows per 30 s trial. Peak, measurement at 5 s, last excursion and final heading are calculated from exported data and plotted values. |
| 5 | Compiler and runtime errors | Removing the semicolon on line 14 yields a [clickable file and line](evidence/diagnostic.png), editor focus and error decoration. Corrected code passes assessment. A separate infinite loop and trap test checks termination. |
| 6 | Motion | Unit tests cover thrust, speed decay, turning, lag, trim, energy use and sensor delay. The rendering checks read actual hinged mesh angles. |
| 7 | Camera | Orbit changes the image while the clock is held. Follow, overhead, side, free, orbit, vehicle, surface and exploded views load. All three GLBs contain the moving pivots. |
| 8 | Pause and restart | Time, propeller phase and response curve stay fixed during a paused drag, then resume. A 0.5 s breakpoint entered after 0.5 s stops a restart on its fifth recorded sample. The editor is preserved. |
| 9 | Instrument consistency | The latest graph value matches the strip at its displayed precision. The [sensor view](evidence/sensors.png) reports the channel and GPS availability. Adding a [chart waypoint](evidence/chart.png) updates the 3D route. Graph freeze, zoom, trace visibility and PNG output are exercised. |
| 10 | Persistence | An isolated profile saves gain 0.423, closes and reopens the browser. The selected file and edited value return stopped. Corrupt current storage recovers from a previous schema and a malformed import is rejected. |
| 11 | Progression | A 0.65 controller using the current request passes, reloads and turns toward a 120° navigation request. An independent run switches from 120° to 70°. The full expedition uses the original course scheduling path, checks a deliberately broken controller, replays and exports the project. |
| 12 | Public site | [Deployment of aab2322](https://github.com/BenHaddley/MASC/actions/runs/53126566585) passed. Pages served the same entry script and style hashes as the production build. |

The native ZIP downloaded from the public heading exercise was extracted into an empty directory. Running `c++ -std=c++17 -Iinclude src/host.cpp -o pilot` produced the command-line host. Running `./pilot` [printed](evidence/native-host.txt) 1.5 m/s and 89.7972° at 19 seconds. Its simplified dynamics differ from the browser simulation.

## Reading and accessibility

The [speech trace](evidence/narration.json) records macOS Samantha at 1.5× reading all six guidance sections, including a pause, resume and a separate selected-code explanation. Fifteen utterances started and fifteen ended. Output was muted and no synthesis errors occurred. The independent steering walkthrough also reached its last step with 13 completed utterances in 48 s. [Earlier full-module trials](../../TEST_RESULTS.md#continuous-narration) cover the course reader. Speech events and deterministic navigation tests cannot establish pronunciation quality.

## Test history

The [Node test run](evidence/unit-tests.txt) completed 132 checks with no skips or failures. Type checking, production build and the workflow’s native and Python examples passed. The first combined local browser run recorded 86 passes, 16 deliberate skips and three failures. The failures were a Chromium context setup timeout, a slow initial WebKit worker load and a Firefox compile finishing outside a five-second test wait.

The initial public run exposed a real breakpoint problem. A running mission could clear a stop intended for the next build. Firefox also exceeded a diagnostic test wait. The lab now keeps a stop across rebuilds and starts the execution timeout only after the worker loads. The tests allow more time for compiles and a dedicated regression delays worker loading. The default browser suite uses two concurrent workers. [All ten applicable targeted reruns](evidence/targeted-reruns.txt) passed, with two platform skips.

The [published suite on aab2322](evidence/public-browser.txt) ran against the revised lab. It passed 43 checks in the combined run. Eighteen browser combinations are deliberately skipped where a check runs only in Chromium. Two Firefox expectations timed out during a slow compile and an infinite-loop trial. The test now waits up to 30 s for the diagnostic and starts its separate 10 s interruption check after compilation. [Both Firefox trials passed in isolation](evidence/firefox-reruns.txt) against the same public bundle. This gives 45 applicable checks passed across the combined run and reruns. The timeouts and original results are retained for comparison.

## Reproduction

From a working checkout, `npm test` runs the model, course, compiler, assembly and mapping assertions. `npm run build` type checks and bundles the site. `npm run test:browser` runs the browser projects. The default server is the local production preview. To exercise a deployed site, set `MASC_URL=https://benhaddley.github.io/MASC/` for the test command. Playwright uses disposable browser profiles.

Run `node scripts/check-lab-evidence.mjs` to check captured image dimensions, ground truth, exported rows, plotted values, narration and worker counts without launching another simulation.

The relevant suites are [heading](../../tests/heading.spec.ts), [recovery](../../tests/recovery.spec.ts), [propulsion and errors](../../tests/tank.spec.ts), [rendering](../../tests/rendering.spec.ts), [expedition](../../tests/expedition.spec.ts), [course](../../tests/site.spec.ts) and [model and compiler](../../tests/nautilus.mjs). Run `node --experimental-strip-types scripts/control-response.mjs` for the independent fixed-step controller experiment and `node scripts/audit-voice.mjs` for Web Speech events.
