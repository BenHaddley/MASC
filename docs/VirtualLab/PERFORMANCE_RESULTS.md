# Performance of the heading laboratory

Measurements were collected from [GitHub Pages](https://benhaddley.github.io/MASC/#/lab/heading) on an Apple M2 Pro with ANGLE Metal, macOS and Chromium 161.0.8219.4. The browser was automated and used a clean profile. The main comparison used a 1672 × 941 CSS pixel window at device scale one. [Capture data](evidence/observations.json) includes each display size, renderer identity, panel coordinates, model state and any browser errors.

## Rendering

The graphics menu selected each level explicitly. The measurement script waited 1.9 seconds and collected three readings 1.65 seconds apart. The counter records renderer draws over approximately 1.6 seconds. The canvas is the 3D portion of the page. Other interface elements use CSS and SVG.

| Preset | Canvas pixels | Craft triangles | Measured FPS |
|---|---|---:|---|
| Low | 909 × 408 | 12,276 | 30, 30, 30 |
| Medium | 1070 × 480 | 30,392 | 60, 60, 60 |
| High | 1070 × 480 | 54,452 | 60, 60, 60 |
| Ultra | 1070 × 480 | 54,452 | 60, 60, 60 |

Low intentionally draws less often. Ultra increases shadow and environmental detail. The elapsed simulation interval stays 50 ms on every setting. With automatic quality the renderer can step down after two slow windows. The heading controller still runs once per simulated tick. Browser scheduling can limit real-time speed.

All eight desktop viewport sizes fit without document overflow. Their captures were made with the mission paused. The 3840 × 2160 capture establishes screen layout only. A separate public two-vehicle test observed 109 animation callbacks over approximately 1.8 seconds at both 1440 px Medium and 390 px Low, with a longest gap of 19 ms. Callbacks include display frames where Low skips a draw.

## Repeat use

[Sixteen restart cycles](evidence/stability.json) used the cached controller. The fresh-profile time from navigation to the first LIVE indicator was 4.574 s on this connection. The first browser compile requires an online compiler download. Each cycle ran to 12 simulated seconds at 10×, checked all 120 samples, opened Chart, returned to 3D and waited for the GLB. The page retained one simulation worker, one canvas, 622 attached document nodes and 301 JavaScript event listeners per cycle. Stop returned the dedicated worker count to zero.

After explicit garbage collection the page heap moved from 11.96 MiB to 13.92 MiB. A first measurement retained Playwright element handles. Replacing them with locators eliminated the per-cycle accumulation of detached viewports. The renderer disposes of replaced scenes and releases their WebGL contexts. These readings exclude the separate compiler process, graphics memory and service worker cache.

A separate [64-cycle run](evidence/stability-long.json) reached LIVE in 3.584 s. The same worker, canvas, attached node and event listener counts held across all 64 samples, and Stop again left zero dedicated workers. Page heap readings after collection were 12.07 MiB on cycle 1, 13.99 MiB on cycle 16, 14.21 MiB on cycle 32 and 14.25 MiB on cycle 64. Peak was 14.83 MiB. This exercise covers repeated scene disposal and worker replacement. It cannot exclude slow leaks during longer sessions.

## Physics throughput

[Engine benchmark](../../scripts/bench-tank.mjs) ran the complete compiled examples in Node without rendering. Local Clang startup and compilation took 1043 ms. Each run integrated 36,000 ticks covering 1,800 simulated seconds.

| Trial | Boats | Wall time | Recorded rows for vehicle A | Process heap after run |
|---|---:|---:|---:|---:|
| Expedition | 1 | 982 ms | 7,200 | 45 MiB |
| Collaboration | 2 | 1065 ms | 7,200 | 84 MiB |

These results describe the cost of advancing the models outside a browser. Both cases ran in the same process. [Raw timings](evidence/physics-benchmark.txt) include the process memory samples. They cannot establish sustained browser frame rates or total memory consumption.

## Reproduction and limits

Run `node --experimental-strip-types scripts/bench-tank.mjs` to time the model. Run `MASC_URL=https://benhaddley.github.io/MASC/ node scripts/lab-stability.mjs` for restart measurements. `MASC_CYCLES` sets the number of cycles. `MASC_AUDIT` specifies an optional JSON output path. The screenshots and preset readings use the [visual capture script](../../scripts/visual-lab.mjs).

The results are short, foreground observations on one integrated GPU. Physical budget laptops, Windows Chrome, Linux Firefox, discrete graphics, high-DPI hardware at every setting and a complete current Safari session remain unmeasured. The Vite build warns that some separately loaded JavaScript chunks exceed 500 kB before compression.
