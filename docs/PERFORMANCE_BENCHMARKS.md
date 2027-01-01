# Browser compiler and engineering performance

[Raw observations](integration/benchmarks.json) · [Browser matrix](BROWSER_COMPATIBILITY.md) · [Benchmark script](../scripts/integration-benchmark.mjs)

## Cost to start and to edit

The benchmark opens the course in an empty Chromium 161.0.8219.4 context on an Apple M2 Pro. It checks that the landing page has made zero toolchain requests. It opens the default Heading control project, waits for a running controller, switches to Engineering, edits the C++ through Monaco and runs to a 60 s simulation breakpoint at 10×. Each row is a single observation. The public runs used the same Pages origin on two deployments. Timing varies with disk, CPU load, network, browser startup and cache state.

| Trial | Cold build including compiler load | Open lab to running message | Rebuild after edit | Total time in 1,200 calls | Mean per call |
|---|---:|---:|---:|---:|---:|
| Local production preview | 1.780 s | 2.327 s | 325.5 ms | 31.6 ms | 26.33 µs |
| GitHub Pages `3d64611` | 7.272 s | 8.747 s | 971.0 ms | 146.9 ms | 122.42 µs |
| GitHub Pages `99bd2d0` | 6.989 s | 8.377 s | 465.9 ms | 25.7 ms | 21.42 µs |

[useTank](../src/laboratory/useTank.ts) times a compile request through the response from the worker, including loading the compiler on first use. The separate wall timer covers navigation to the lab, initialisation and the visible confirmation. The changed build reuses the worker and compiles a new input. Running an identical project may reuse the compiled module. Those cache hits are excluded here.

[Boat.tick](../src/laboratory/engine.ts) brackets the actual controller call and its imported functions with `performance.now()`. The total excludes physics, worker message delivery, chart drawing and rendering. Dividing the total by 1,200 gives the mean. Timer resolution and scheduling make short, individual samples unreliable. The default period is 50 ms in simulation time. A 21.42 µs measured mean is about 0.043% of this period. A real-time deadline is a separate question that requires worst-case latency, load variation and a physical target.

## Download and memory

| Toolchain component | Bytes in build | HTTP body bytes on Pages `99bd2d0` |
|---|---:|---:|
| bundle.js | 254,250 | 27,873 |
| llvm-resources.tar.bin | 4,300,576 | 4,302,451 |
| llvm.core.wasm.bin | 22,594,270 | 22,667,495 |
| llvm.core2.wasm.bin | 13,789 | 14,205 |
| llvm.core3.wasm.bin | 1,597 | 1,855 |
| llvm.core4.wasm.bin | 467 | 692 |
| **Six requests** | **27,164,949** | **27,014,571** |

The 25.76 MiB transfer uses Playwright response body sizes with service workers blocked in a fresh context. This excludes HTTP headers, application code, the renderer, model, editor and mapped reference data. GitHub Pages applied gzip even to binary assets that already had compressed content. The resulting binary transfers were slightly larger. The production build separately reported Monaco at 3,381.18 kB minified, 873.81 kB gzip, and its editor worker at 314.40 kB minified.

The [cache script](../scripts/cache.mjs) excludes compiler assets, Monaco, its worker, GLB files and reference fixtures from course precaching. It caches successful same-origin requests for these assets as they are used. The service worker removes obsolete MASC caches after an update. A device may evict cached entries independently.

The measured controller linear memory was 262,144 bytes (256 KiB) both initially and at 1,200 calls, with a linker maximum of 524,288 bytes per instance. The program printed `1200 updates` from a static counter and finished at 89.96824° and 5.68639 m depth. This verifies survival of controller state. The memory counter covers the guest address space only. Browser heap, LLVM peak memory, JS worker overhead, cached files and GPU memory are unmeasured.

## Rendering

The [instrumented graphics run](integration/measurements.json) reported the ANGLE Metal backend on Apple M2 Pro, 15 assemblies, 483,400 scene triangles and spot readings of 60.0 fps on `f094ef6` and 57.5 fps on `99bd2d0` at quality index 2. The [vehicle](UNDERWATER_RENDERING.md) accounts for 54,452 triangles at high detail. The scene count also includes the environment and draw passes. A spot reading is insufficient to establish sustained throughput or a minimum device specification. See [the earlier camera sweep](VirtualLab/PERFORMANCE_RESULTS.md) for other configurations.

## Reproduce

With Node 24, run `npm ci` to install the locked toolchain, then `npx playwright install chromium`. Use the command below from the repository root. The optional path saves the ZIP emitted by the Versions panel. Choose a new path to keep an earlier run.

```sh
MASC_URL=https://benhaddley.github.io/MASC/ MASC_KIT=/tmp/masc-benchmark.zip \
  node scripts/integration-benchmark.mjs
```

The first JSON line reports cold timings and per-file sizes. The second reports the changed build, endpoint, call count and mean latency. The last line confirms the archive contains the edited program, required headers, mission examples and native host. For a local comparison, use `npm run build` and `npm run preview` in another terminal and set `MASC_URL` to its printed URL including `/MASC/`. Match the checkout to the public release when comparing stored asset sizes.
