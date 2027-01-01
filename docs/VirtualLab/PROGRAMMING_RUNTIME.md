# C++ in the browser

The project uses CodeMirror 6, the existing C++ language package, the search and completion packages and a custom dark theme. Reusing the editor preserves its keyboard shortcuts, diagnostic decorations and merge support. Format reindents the file using the language grammar. It does not invoke clang-format.

Build & Run waits for a save attempt, checks the simulation configuration and hands the project to an isolated compiler worker. A failure to save remains visible. Clang 22 from YoWASP compiles a generated C++17 translation unit to WebAssembly. The first compiler fetch is approximately 26 MB compressed. The service worker stores the downloaded compiler and GLBs on first use. Later compilations with the same sources and schedule can reuse the compiled module.

The browser target is freestanding C++17 with functions, structs, ordinary branches, loops, scalar arithmetic, arrays, static state, included helpers and a subset of maths. Exceptions, RTTI, operating-system facilities and an arbitrary native standard library are unavailable. Use the methods in [vehicle.hpp](../../src/laboratory/program.ts) for I/O. Only approved function imports are linked. The browser project and native teaching ZIP have separate execution environments.

## What actually runs

The main.cpp tab shows the generated dispatch order. Heading control includes the student's `heading_controller.cpp` in a namespace. The wrapper provides a degree-based Vehicle adapter and publishes the compiled constant `target` as the bench reference before calling `update`. The ordinary default plot reference is 90° if that optional constant is absent. Later missions omit that publication so the steering loop can read navigation requests. The student can also set a reference explicitly. Clang evaluates the code. The UI does not extract an expression or infer a command by matching a variable name.

Names ending in .h, .hpp or .cpp can be added with File explorer. A helper enters the translation unit through an include from a scheduled file. Rename is limited to custom files because the scheduler uses the stock paths. A rename creates a recovery checkpoint. Edit the includes in dependent files too. Locked main.cpp and vehicle.hpp document the active interface.

## Recovery

Set a time in Run and debug to stop at a particular simulation tick. The same stop applies after a restart or rebuild, even when the old run was already past the chosen time. Resume continues past it. Clear the field or reset the mission to remove it. A worker has 30 s to load and announce readiness before the execution clock starts.

The worker has a 128,000-character serialized source budget, a 90 s compile timeout, and Cancel. Student WebAssembly starts with 256 KiB and has a 512 KiB maximum memory. The execution worker has a 3 s initial response deadline, a 2.2 s batch deadline and a 12 s assessment allowance. Invalid outputs, traps and messages from superseded jobs are handled at the host boundary. The worker is terminated on stop, error, reset, timeout and unmount. Source remains editable. These limits apply to the student module and workers, not to all memory used by the browser or compiler.

Use Run and debug → Versions → Download project ZIP. Extract the files, then run `cmake -S . -B build` to generate the build tree and `cmake --build build` to compile the native host. `./build/tank` prints time, speed and heading. The host uses an idealised horizontal model. Installing MOOS independently exposes the optional pNautilus target. Review exported or imported code before running it as native software.

