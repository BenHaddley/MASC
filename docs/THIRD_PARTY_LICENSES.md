# Simulation software notices

The [public notice directory](../public/licenses) is distributed in the static build. Start with [MASC-notices.txt](../public/licenses/MASC-notices.txt). The [matrix](REPOSITORY_INTEGRATION.md) links each upstream licence at the reviewed revision. The [course credits](../CONTENT_SOURCES.md) and [Nautilus teaching sources](../NAUTILUS_PATH_SOURCES.md) cover other course material.

| Component | What ships | Notice |
| --- | --- | --- |
| Thor I. Fossen, PythonVehicleSimulator | Adapted TypeScript equations and recorded Python outputs. The upstream MIT file names the Python Packaging Authority as copyright holder. Its wording is retained verbatim. | [MIT](../public/licenses/PythonVehicleSimulator.txt) |
| Three 0.188.0 | Renderer, loader, controls and environment tools | [MIT](../public/licenses/Three.txt) |
| Monaco 0.58.0 | Standalone editor, worker, contributions and C++ grammar | [MIT](../public/licenses/Monaco.txt) and [third-party notices](../public/licenses/Monaco-ThirdPartyNotices.txt) |
| CodeMirror and Lezer | Beginner editor, syntax and commands | [Bundled notices](../public/licenses/CodeMirror.txt) |
| YoWASP Clang | Compiler worker assets. MASC changes the fetch transport in generated JS. The upstream [npm template](https://github.com/YoWASP/clang/blob/944dd7c774954180e621cc8e12984023a7f8bcbe/npmjs/package-in.json) declares ISC while the repository has an Apache licence. Both are carried forward. | [Package attribution and ISC](../public/licenses/MASC-notices.txt), [repository text](../public/licenses/YoWASP.txt) |
| LLVM and wasi-libc | WebAssembly toolchain and resource archive | [LLVM exceptions](../public/licenses/LLVM.txt), [WASI](../public/licenses/WASI-libc.txt), [additional notices](../public/licenses/WASI-dependencies.txt) |

The compiler repository pins [LLVM](https://github.com/YoWASP/llvm-project/tree/97196c8eeb1d495fa43bb8af2fb26af5ef5b89fb) and [wasi-libc](https://github.com/WebAssembly/wasi-libc/tree/ac020b86fd44bafe60aa4fa12f407d16e3731329) as submodules. The licence texts follow those revisions. The package version and integrity in the lockfile identify the distributed npm build. The repository has since been archived. Recheck provenance, notices, VFS ABI and transport hooks on any toolchain replacement.

Stonefish, MOOS-IvP, CPP Forge, browser_wasi_shim, wasm-clang, Fiber, drei, threejs-caustics and three-good-godrays were reviewed as references. No code or assets from those projects were incorporated in this integration. The optional native bridge targets a separately installed MOOS community. Redistributing a linked native build would require its own licence review. The procedural reef, shaders, Blender model and examples are maintained as MASC sources.
