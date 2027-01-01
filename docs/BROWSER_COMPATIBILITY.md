# Live lab verification

[Open Heading control](https://benhaddley.github.io/MASC/#/lab/heading) · [Test source](../tests/integration.spec.ts) · [Recorded readings](integration/measurements.json) · [Screen captures](VISUAL_COMPARISON.md)

## Environment and scope

The public target was GitHub Pages under `/MASC/`. Tests used Playwright on macOS with separate browser profiles, a 1672 × 941 viewport, cookies and local storage initially empty, and no special response headers. The browser reported `crossOriginIsolated = false` in all three engines. A student can run C++ in these configurations without a local server. Playwright WebKit is a separate build from Apple Safari.

| Engine on the public site | Changed C++ and printed three sensor values | Compared eight trials | Reopened saved project | Motion, WebGL, bad program and recovery |
|---|---|---|---|---|
| Chromium 161 | Pass | Pass, max 1.72 × 10⁻¹² | Pass | Pass |
| WebKit, UA Version 27.2 | Pass | Pass, max 1.73 × 10⁻¹² | Pass | Unmeasured in this suite |
| Firefox 162 | Pass | Pass, max 1.73 × 10⁻¹² | Pass | Unmeasured in this suite |

[First deployment](https://github.com/BenHaddley/MASC/actions/runs/53149474608) and [camera and bridge correction](https://github.com/BenHaddley/MASC/actions/runs/53150739128) each passed five browser cases. Four combinations were intentionally skipped because the long graphics and watchdog cases run in Chromium. Firefox receives a multiline paste event through Monaco. The other engines receive text insertion. All use real Clang, student Wasm and the engineering solver. The [lab narration deployment](https://github.com/BenHaddley/MASC/actions/runs/53151513632) repeated all five checks and added one controlled voice-recovery test per engine. Eight passed and four combinations were skipped. The run started on commit `99bd2d0`. The [lesson media merge](https://github.com/BenHaddley/MASC/actions/runs/53151781941) landed during the run, before the Firefox and fresh-project checks. Both builds share the same lab code. Motion endpoints, controller counts and error bounds agreed with the previous deployment.

The [final public rerun](integration/release.json) on `6a1c06c` covered the compiler, lab speech recovery, narrated replay and offline media. Twelve browser cases passed in 3.8 minutes. Six combinations were intentionally skipped. Rendering and watchdog cases ran in Chromium, as did the offline range protocol check. The other cases ran in all three engines. The controller outputs matched the previous release. The stored results list each case, its browser and the observed playback path.

## Experiments A–L

| Test | Action | Observed result |
|---|---|---|
| A | Add a static counter to the controller and print the water sample at call ten | [Console](integration/console.png) showed depth 6.40270 m, temperature 12.99950 °C and salinity 33.02881. At 10 Hz, 40 calls ran in 4 s |
| B | Vary only propulsion in [three straight runs](PHYSICS_VALIDATION.md#a-one-variable-experiment-in-the-published-lab), then check a turn separately | At 4 s the straight trials reached 0.82975, 1.50211 and 2.04087 m/s for motor fractions 0, 0.65 and 0.90. The [powered turn](integration/actuators.png) reached 2.00011 m/s with 0.90 propeller and 18° rudder |
| C | Change the heading constant in the student file | [90° target](integration/engineering.png) yielded 89.76687° at 30 s. [180° target](integration/turn.png) yielded 179.79595° at 60 s |
| D | Keep the 90° target, reduce gain from 0.6 to 0.1 | The [measured trace](integration/low-gain.png) changed and reached only 82.55597° at 30 s |
| E | Remove propulsion and set rudder to zero | Both the command and fin read zero. Heading was 75.00033° from a 75° start. The model can still respond to external loads |
| F | Multiply the error by an undeclared name | [Clang error](integration/diagnostic.png) identified `heading_controller.cpp` line 14 and the editor received one diagnostic |
| G | Enter a volatile, non-terminating loop, then rebuild corrected code | The worker reached [Interrupted](integration/watchdog.png). Fresh instance completed 20 calls in 1 s |
| H | Rotate, switch camera and zoom | [Orbit](integration/orbit.png) and [low angle](integration/clearance.png) exposed different surfaces of the 15 assemblies. Both cameras stayed over 0.59 m above the terrain at the sampled poses |
| I | Inspect the pivot transforms in the same timed trial as the actuator readings | Actual 18° rudder gave 0.31415927 rad on the mesh. Plane 5°, scan 50°, shaft 5.73418 rad, lamp intensity 0.62 |
| J | Run [eight Python comparisons](PHYSICS_VALIDATION.md) in the page | All 42,821 integration steps replayed. Every compared channel was within its 10⁻⁶ tolerance |
| K | Wait for Saved, reload and run again | Student counter and sensor code, Engineering and 10 Hz survived. Rebuilt project printed the sample again. A fresh run starts its volatile counter at zero |
| L | Run the test suite against the deployed origin | The table above records which cases ran per engine. Course landing loaded no compiler or Monaco resources |

## A fresh project through the expedition

The [new student exercise](../tests/expedition.spec.ts) passed both locally and on the published release in Chromium. With an empty profile it inspected the battery, applied manual throttle, renamed the submarine and advanced through all 26 laboratory activities using the reference solutions. It saved a modified controller, reloaded, confirmed the edit survived and later deliberately replaced the controller with zero steering. The assessment requested a retry. After restoring working control it reached the final mission, played back the data and produced the portfolio and ZIP.

I checked the exported project separately. It retained 26 passes, 82 scientific observations and an active return flag. The last position was 2.272 m from home, inside the 4 m criterion. The browser then imported the ZIP, restored a branch and switched back to the original branch. This is an automated walkthrough of the laboratory. It does not measure independent mastery of the course or assess a student's written defence. Run `MASC_URL=https://benhaddley.github.io/MASC/ npx playwright test --project=chromium tests/expedition.spec.ts` to repeat it.

The [recovery checks](../tests/recovery.spec.ts) cover saved branches, import and mobile layouts. The [release workflow](https://github.com/BenHaddley/MASC/actions/runs/53154307136) reported 1,023 passing Node tests, with no failures or skips. Browser and native experiments are separate from that count.

## Listening

The earlier [module playback test](../TEST_RESULTS.md) ran 446 seconds at 2.5× through five lessons into the next module. A previous [lab guide test](../scripts/speak-tank.mjs) also completed all 13 utterances over 12 stages in 47 seconds. These are speech events, with no recording or evaluation of voice quality.

The subsequent real-voice check on this host stalled after the first start. A minimal speech test outside MASC also failed to finish in Chromium and WebKit. On both the updated lab preview and GitHub Pages, two starts and zero ends triggered the visible **Voice stalled** prompt. The interrupted passage remained available. Select the prompt, choose an installed voice and use **Read from current step**. The [controlled failure test](../tests/voice-guard.spec.ts) holds a deliberate 70-second pause, simulates a stalled voice, verifies one retry of the same passage with a second voice and checks that Stop prevents delayed restarts. Those checks cannot certify uninterrupted output from the operating system.

## Reproduce the public checks

From the checkout with Node 24, `npm ci` installs the locked dependencies. `npx playwright install chromium firefox webkit` supplies the browsers. The command below opens the public course in new contexts, serializes the experiments to reduce contention and saves screenshots under a temporary directory.

```sh
MASC_URL=https://benhaddley.github.io/MASC/ MASC_EVIDENCE=/tmp/masc-live \
  npx playwright test --workers=1 tests/integration.spec.ts tests/voice-guard.spec.ts tests/depth-replay.spec.ts
```

For a local production preview, run `npm run build` and omit `MASC_URL`. The Playwright configuration then starts its own preview. Use [benchmark instructions](PERFORMANCE_BENCHMARKS.md) to measure a cold download, a changed source build and a student ZIP.

## Compatibility limits

Desktop teaching assumes a keyboard, WebAssembly, module workers and local browser storage. WebGL 2 enables the 3D experience. Use the chart when graphics are unavailable. Opening an unvisited compiler, editor, reference trial, voice or video while offline can fail. Export the project and course progress before moving devices or clearing site data. Private mode and storage eviction can remove progress. Full physical-device testing across iOS, Android, Windows and assistive technology remains open.

## Narrated community replay

[Lesson 86](https://benhaddley.github.io/MASC/#/learn/masc-086) uses an original 36-second [recording](../public/narration/depth-guard.mp3) with synchronized captions and a selectable transcript. The recording is 437,685 bytes. The clip review still records the gap in external footage. The demonstration uses the same dive and sampling schedule as the C++ community in the lesson. The illustration represents a worked solution. The workspace beside it runs the student's submitted program.

| Signal | What to look for |
|---|---|
| NAV_DEPTH | At 12 s the last sample is 7.2 m. The hull continues diving as the message ages. The next sample arrives at 18 s |
| DEPTH_RATE | At 28 s the reported change is 50.25 m in 0.5 s, or +100.5 m/s. The next change is −101.1 m/s. The rate program runs at 5 Hz and the guard at 4 Hz |
| DEPTH_OK | With both checks active the guard rejects old data and excessive rates. Turning off pDepthRate masks the jump while age detection remains active |

The [comparison test](../tests/core.mjs) compiles the lesson twice with and without the rate publisher. All 143 sampled depths and trust decisions agreed with the diagram in each configuration. At exactly 14 s the last reading is still permissible. At the following 14.25 s guard tick it has expired. [The playback test](../tests/depth-replay.spec.ts) checks a real MP3 clock, pause, keyboard seeking, all fault examples, caption highlighting, speed, desktop and mobile accessibility and completion. Chromium also checks offline byte ranges, including an invalid range. The original narration was generated with OpenAI Sound, listened to in full, then encoded and checked as MP3. Automated browser playback uses muted output.

[Desktop capture](integration/depth-1672.png) · [Mobile capture](integration/depth-390.png)

On [release 6a1c06c](https://github.com/BenHaddley/MASC/actions/runs/53154307136) the served recording matched the reviewed MP3 byte for byte. Chromium and Firefox completed playback from the recording. Playwright WebKit reported a playable recording but its clock stopped advancing. The same behaviour occurred with the service worker disabled. After three seconds without clock progress the diagram switched to timed captions and finished at 36 s. This fallback preserves the lesson visually. Audio output in this WebKit environment remains unverified. The replay and the course read-aloud controls use separate audio sources.
