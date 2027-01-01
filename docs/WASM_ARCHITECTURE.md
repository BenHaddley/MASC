# Controller and simulation boundary

## One edit to one measurement

```text
Student files → compiler.worker.ts → Clang + LLD → WebAssembly.Module
                                                           ↓
Editor and plots ← bounded messages ← runtime.worker.ts → Boat
                                               ↑          ↓
                                      delayed sensors ← dynamics
```

- [Station](../src/laboratory/Station.tsx) assembles a snapshot when the student chooses Build & Run, Compile or Assess. The [Monaco component](../src/laboratory/Monaco.tsx) uses a file URI, C++ syntax, hardware method suggestions and Clang markers. The editor worker only provides editing services. The [CodeMirror alternative](../src/laboratory/Editor.tsx) shares the same underlying files.
- The [compiler worker](../src/laboratory/compiler.worker.ts) dynamically imports the same-origin YoWASP bundle and calls [compile](../src/laboratory/program.ts). The project is an in-memory filesystem. Generated `main.cpp` includes hooks in order. It is a single translation unit, so include a helper from a hook. Files do not each need a `main()`.
- The compiler creates a freestanding C++17 binary at O1 using Clang and LLD. The ABI has no process entry point, exceptions, RTTI or general C++ runtime. `<cmath>` and inline templates are useful. Use `auv.print` in this lab. The separate course exercises that accept console programs have their own runtime.
- The compiler captures up to roughly 12,000 diagnostic characters on standard error. The file, line, column, severity and message drive console links and markers. Unsupported unresolved imports fail validation before the module reaches an execution worker.
- [useTank](../src/laboratory/useTank.ts) keeps a compiled module for the last matching set of files, partner source and pilot/mission mode. A changed program crosses the compiler boundary again. Current physics, sensor readings and display frames are absent from the key. The compiler remains available for subsequent builds until cancellation or unmount.
- [runtime.worker.ts](../src/laboratory/runtime.worker.ts) creates a [Simulation](../src/laboratory/engine.ts) and a distinct WebAssembly instance per vehicle. Frames, traces, samples, messages and timing counters travel back by structured clone. The renderer has no access to the controller’s linear memory. No SharedArrayBuffer, threaded Wasm or cross-origin isolation headers are required.

## Files and ABI

| File | Role |
|---|---|
| `main.cpp` | Read-only generated dispatch, constructor-independent hook order and heading adapter |
| `vehicle.hpp` | Read-only typed methods and the five allowed hardware imports |
| `sensors.hpp` | `WaterSample` and `readWater` |
| `actuators.hpp` | Travel limits and `Nautilus::illuminate` |
| `heading_controller.cpp` | Degree-based heading exercise, reused by later pilot missions |
| `depth_controller.cpp` | Includes the editable `depth.cpp` course hook to preserve earlier student work |
| `navigation.cpp` | Waypoint logic, with the navigation estimate and route supplied by the host |
| Additional `.cpp`, `.hpp` and `.h` files | Personal helpers and progressive course hooks. Generated support files yield to existing student files of the same name |

The first eligible call invokes `__wasm_call_ctors` once, then `controller_init()` for enabled startup and sensor hooks. `controller_update()` executes each eligible interval, including the first. A legacy `tick()` wrapper handles initialization for the native host. A host uses one entry path for the lifetime of its instance. Restart or stop terminates the worker. There is no destructor callback. Static variables persist during pause and resume. A new run initializes a new instance. Project persistence stores source, configuration, progress, versions and recorded trials, and does not restore a suspended Wasm stack.

| Import in `env` | Signature | Semantics |
|---|---|---|
| `readChannel` | `(i32) → f64` | NUL-terminated channel name, numeric read with subscription checks |
| `writeChannel` | `(i32, f64) → void` | Uppercase, bounded channel identifier and finite command. The actuator adapter clamps physical demands |
| `printText` | `(i32) → void` | Bounded text read from guest memory |
| `printNumber` | `(f64) → void` | Numeric console sample |
| `active` | `(i32) → i32` | Dispatch eligibility by generated hook index |
| Whitelisted scalar maths | One or two numbers to a number | Includes trigonometry, roots, powers, exponentials, logs, rounding, `fmod` and IEEE-style `remainder`. Clang may emit direct Wasm instructions |

The 20 Hz instrument clock runs independently of controller selection. At 5 Hz the host calls the program every fourth instrument tick and holds actuator commands in between. Engineering takes five 10 ms substeps per tick. Beginner takes one 50 ms step. A display speed change alters requested ticks per frame. It cannot change a numerical step. The simulator can stop at an exact breakpoint during accelerated playback.

## Limits and recovery

| Boundary | Enforcement |
|---|---|
| Source | Simple file names, reserved host and generated names, 128,000 serialized JS characters including support code |
| Guest memory | Initial 262,144 bytes, maximum 524,288 per instance. Compiler memory is separate |
| Interfaces | Explicit function whitelist, 100-byte guest string window, channel value finite and within ±10¹⁰, bounded console/history buffers. No browser DOM, networking, shell, storage or WASI imports for student binaries |
| Work | 90 s compiler watchdog. 30 s runtime load budget, then 3 s first step, 2.2 s ordinary batch, 12 s assessment. These measure elapsed worker time, not instructions |
| Recovery | Terminate a stuck worker from the page, invalidate stale responses, keep editable files and rebuild in a fresh instance. Cancel during compilation terminates the compiler too |

The [standalone proof](../scripts/compiler-probe.mjs) compiles a separate file and header with a fixed compass input. `node scripts/compiler-probe.mjs` produced a 526-byte Wasm module with successive outputs 10 and 11. The [project benchmark](../scripts/integration-benchmark.mjs) checks a static counter over 1,200 real controller calls. [Compiler integration tests](../tests/integration.spec.ts) also exercise bad syntax, a volatile non-terminating loop and successful re-entry.

## From MOOS-IvP to the training community

The [MOOSDB source](https://github.com/moos-ivp/moos-ivp/blob/23ba658a1c0e5ca731a7f1653deadbc1eb523cff/MOOS/MOOSCore/Core/libMOOS/DB/MOOSDB.cpp), [helm and waypoint implementation](REPOSITORY_INTEGRATION.md) informed a numeric teaching broker. Sensors queue observations. Navigation estimates position. Mission hooks advance waypoints, plan survey lanes and add adaptive stations. Control writes actuator demands. Telemetry accounts for packet travel, bandwidth, seeded losses and peer failure. Logger stores scientific samples. Students can stop applications, change subscriptions, inject stale mail and poke variables. These are simulated application lifecycles.

Bravo compares two depth objectives. A 2 m survey request at weight 50 competes with a 1 m guard at weight 60. The weighted absolute error is 50 at 1 m and 60 at 2 m. The helm picks 1 m. The later 4 m objective at weight 80 wins at its own target. Equal weights favour the shallower endpoint. `GUARD_WEIGHT = 0` disables the guard. This instructional rule covers a single dimension. No native IvP optimization, network broker or hardware drivers execute in the page.

The ZIP carries `training.moos`, a `waypoints.bhv` fragment, a bench and a CMOOSApp bridge. With MOOS installed the bridge can register for numeric mail and publish `LAB_` outputs. The example does not start a native helm or replicate the full browser environment. See [native setup](../MOOS_COMPATIBILITY.md).
