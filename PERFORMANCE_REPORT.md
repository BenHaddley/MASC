# Performance evidence

Measurements are indicative on the development Mac with Node 26 and local Playwright browsers. The deployment build uses Node 24. There is no guarantee for a specific physical laptop or phone.

## Computation

Run `node --experimental-strip-types scripts/bench-tank.mjs` after npm ci. A 30-minute simulated interval exercises time integration and the telemetry history. Measurements include a shared process, the compiler and both trials. They are neither isolated browser heap figures nor end-to-end playback rates.

|Run|Simulation seconds|Elapsed ms|Effective rate|Recorded rows per primary vehicle|Heap MB approximately|Resident MB approximately|
|---|---:|---:|---:|---:|---:|---:|
|One vehicle|1800|1135|1586×|7200|53|353|
|Two vehicles|1800|1231|1463×|7200|87|384|

The measured first local compilation took 820 ms after installing the toolchain. Network and worker startup add time for a fresh browser. The wasm target caps linear memory per boat. Clang itself needs substantially more memory. Run the lightweight 2D mode when graphics and compilation compete for resources.

## Display and storage

The application resolves CodeMirror and scene modules asynchronously. The original GLB is about 2 MB. The compressed compiler assets are about 26 MB and excluded from the lesson precache. Reading does not start Clang or fetch the model. WebGL falls back to the chart. Active history is sampled at four rows per second, graphics have independent timing, chart paths are decimated and worker batches wait for acknowledgement.

tests/rendering.spec.ts opens two different student programs with software WebGL. At 1440 × 900 it recorded 15 animation callbacks in a roughly 1.8 s window while other browser tests ran. The maximum callback gap was 225 ms. In the 390 × 844 Eco emulation the same check observed 95 callbacks and a 90 ms maximum gap. The recorded canvas dimensions were 808 × 439 and 312 × 288. These are scheduling measurements, not rendered frames per second. The software renderer can visibly stutter. No physical mobile GPU, thermal or battery measurements are available.

The browser test also verifies chart freezing, independent plot axes, zoom, CSV export, the two RPM readings and the absence of shader errors. A separate test explicitly disables WebGL and checks fallback. Stress tests do not exhaust IndexedDB quota or certify an unattended multi-hour session.
