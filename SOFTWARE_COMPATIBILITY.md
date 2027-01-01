# Software compatibility

The [workstation lesson](https://benhaddley.github.io/MASC/#/lesson/l1) has a platform picker. [Build and inspect](https://benhaddley.github.io/MASC/#/lesson/bench) pins [MOOS-IvP 23ba658a](https://github.com/moos-ivp/moos-ivp/tree/23ba658a1c0e5ca731a7f1653deadbc1eb523cff). The [kit notes](public/kit/README.md) take over after that build.

| Target | Evidence and choices | Status |
|---|---|---|
| Apple Silicon macOS | Built locally with Apple Clang 17 and CMake 3.31.10. Used `./build.sh --minrobot --with-proj=off --fetch-proj=off` from an upstream directory with no spaces. Local flat coordinates. Compiled and ran the native kit and helm. | Verified |
| Intel macOS and graphical Mac build | Compared Homebrew dependencies with the [upstream CI matrix](https://github.com/moos-ivp/moos-ivp/blob/23ba658a1c0e5ca731a7f1653deadbc1eb523cff/.github/workflows/build.yml). Use a compiler and package manager of the same architecture. | Implemented |
| Ubuntu 24.04 | Development packages follow that matrix and the [upstream container recipe](https://github.com/moos-ivp/moos-ivp/blob/23ba658a1c0e5ca731a7f1653deadbc1eb523cff/docker/moos-ivp/Dockerfile). The Pages runner compiles standalone examples. | Implemented |
| Windows with WSL2 | [Microsoft installation guide](https://learn.microsoft.com/windows/wsl/install). Install an available Ubuntu 24.04 distribution, check its version and run Linux commands in its home directory. | Implemented |
| Raspberry Pi | 64-bit OS, native development packages, headless build. Limit jobs on small boards. Board-specific verification outstanding. | Implemented |
| Docker | Build from the pinned root with the upstream Dockerfile. This path needs Docker and disk space for an Ubuntu build. | Implemented |
| Goby 3 | [Package guide](https://gobysoft.org/doc/3.0/), [Goby source](https://github.com/GobySoft/goby3) and [examples](https://github.com/GobySoft/goby3-examples) inspected. Use a listed Debian or Ubuntu release with a matching architecture. Native package and modem tests remain open. | In Progress |
| Browser course | Static React and TypeScript under /MASC/. WebGL2 for the 3D camera. Use Chart or Sensors without hardware acceleration. Speech voices and background audio depend on browser, OS and power settings. | Verified |

## Reproducing a native build

Homebrew and distribution package managers change over time. Confirm `cmake --version` before reproducing. If a newer package refuses the older project's CMake policies, use a separate environment with the tested release. On macOS with Python 3 installed, the following commands create a user-owned tools environment, put it first on PATH, install the tested generator and check which version will run.

```sh
python3 -m venv "$HOME/masc-tools"
source "$HOME/masc-tools/bin/activate"
python3 -m pip install cmake==3.31.10
cmake --version
```

The upstream headless build excludes GUI applications. Use uXMS in place of the historical uMS graphical exercise. For a graphical build follow upstream display instructions and reconfigure in a fresh source tree. Activate the tools environment in each shell that builds the kit.

## Historical instructions

The 2012 class assumed shared machines, SVN, old toolpaths, named communities and a specific USB driver. MASC replaces these with a pinned Git checkout, loopback missions and test cases. Do not install the historical OS X Lion driver. A locally configured signed Goby repository and an actual candidate for the target distribution are prerequisites for native Goby exercises. The older package guide uses apt-key. Keep trust scoped to the publisher, verify its signing information independently and skip native installation if the distribution cannot authenticate the repository. The course’s standalone Python examples use no modem and exchange teaching packets. They cannot communicate with a real Goby stack.

## Local data and network

No service keys are required. Student state stays in local storage. Browser speech providers may use a remote service. External video hosts receive a request when a player is opened. The site caches its own production assets after the first successful online visit. Local missions are for isolated simulation. Avoid connecting the exercise programs to vehicle networks.
