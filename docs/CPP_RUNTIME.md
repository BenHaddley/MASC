# Programming Nautilus in C++17

[Open the lab](https://benhaddley.github.io/MASC/#/lab/heading). A new project runs a steering example. Select **Run and debug → Dynamics → Engineering** on desktop for Monaco, or choose an editor explicitly. Changing dynamics or controller rate resets the run while keeping the project. Start with the default 20 Hz. The first compile needs a network connection. [Benchmarks](PERFORMANCE_BENCHMARKS.md) include the transfer and build times.

## First experiment

Replace the contents of `heading_controller.cpp` with the program below, then press **Build & Run**. The lighter editor and Monaco write to the same project.

```cpp
#include <cmath>          // std::remainder selects the shorter turn.
#include "vehicle.hpp"    // Student interface to the simulated hardware.
constexpr double target = 90.0;

void update(Vehicle& auv) {
  static unsigned ticks = 0;  // Lives across updates on this vehicle.
  const double heading = auv.getHeading();
  const double error = std::remainder(target - heading, 360.0);
  auv.setRudder(0.6 * error); // Degrees in this heading exercise.
  if (++ticks == 10) {
    auto s = readWater(auv);  // sensors.hpp is included by main.cpp.
    if (s.valid) {
      auv.print(s.depth_m);
      auv.print(s.temperature_C);
      auv.print(s.salinity);
    }
  }
}
```

The tenth call occurs 0.45 s after the first at 20 Hz. The three numbers are depth in metres, temperature in °C and practical salinity. The CTD, which measures conductivity, temperature and depth, updates more slowly than the controller. Reading faster does not create new measurements. Use **Sensors** to compare readings with the model state. The nominal first turn from 75° has a 15° error and requests 9° rudder. A 350° heading with a 10° target requests a +20° turn before multiplying by the gain.

![Compiled student measurements](integration/console.png)

## Hardware contract

| Call | Quantity or limit | Default measurement or response |
|---|---|---|
| `getHeading()` | Compass degrees clockwise from north | 10 Hz, 0.1 s delay, ±0.15° noise component, wraps at 360° |
| `getDepth()` | Positive down, m | 10 Hz, 0.1 s delay, ±0.01 m noise component, 200 m limit |
| `getSpeed()` | Forward through-water m/s | Simulated DVL channel at 5 Hz with 0.1 s delay, falls back to speed log when bottom lock fails. East and north DVL components include current |
| `getBatteryLevel()` | Remaining percent | Energy integration includes electronics, sensors, lights, propeller, thruster and fins |
| `getTemperature()` and `getSalinity()` | °C and practical salinity | CTD at 2 Hz, 0.2 s delay and ±0.025 noise component. Use `valid()` to check delivery |
| `getYawRate()`, `getPitch()`, `getRoll()` | °/s, °, ° | Rate gyro at 20 Hz and IMU at 10 Hz |
| `setRudder(x)` | **Degrees, ±30°** in the heading pilot. **Fraction, ±1** in the general course hooks | Positive commands starboard. 0.18 s time constant. Check the actual fin in Rudder |
| `setDivePlanes(x)` | ±1 maps to ±25° | Positive raises the nose. Flow is required for effective control |
| `setPropeller(x)` | 0 to 1, at most 1,900 rpm | 0.40 s shaft lag. The engineering heading example supplies 0.65 unless overridden |
| `setVerticalThrust(x)` | ±1, 85 N nominal | Positive dives, independent of forward speed |
| `setScienceLights(x)` | 0 to 1, 14 W maximum | 0.12 s response, defaults to 65% |
| `setScanAngle(x)` | ±65°, 90°/s slew limit | Drives the instrument dome. The camera renders a separate visual viewport |
| `time()` and `dt()` | Seconds and seconds per call | 5, 10, 20 Hz give 0.20, 0.10, 0.05 s intervals |

The [sensor model](../src/laboratory/model.ts) schedules devices on a 20 Hz clock. It holds the last delivered sample, adds seeded uniform noise, configured bias, half the accuracy setting and drift, and rounds delay to clock steps. Limits, failure flags and subscriptions matter. Missing numerics commonly read zero. Check validity before treating a zero as a physical observation. Actuator demands are held between controller calls. Reissue them on each call. A fresh build creates fresh controller state even if an unchanged binary is reused.

## Debug and apply

1. Change the target to 180° and the comment to south. Use **Pause at mission second** set to 60. Compare the chart with the 90° case. Plan the next survey leg with space for the turn.
2. Replace `error` on the rudder line with `notDefined`. Clang reports the undeclared name. Use the linked file and line in the console. Monaco underlines the location. Restore `error` and rebuild.
3. If a loop never returns, wait for **Interrupted** or press Stop in Run and debug. A fresh Build & Run starts a new worker. Your source stays editable. A failure to load a compiler asset is separate from a compiler error. Reconnect and retry the first build.

[Diagnostic screenshot](integration/diagnostic.png) · [Watchdog screenshot](integration/watchdog.png) · [Worker contract and limitations](WASM_ARCHITECTURE.md)

## Native practice

Choose **Run and debug → Versions → Download project ZIP**. Extract the ZIP, review the code, and open a terminal in its root. `c++ -std=c++17 -Iinclude src/host.cpp -o tank` compiles the selected project against the included host. Run `./tank` for a 20-second two-state smoke test. Its printed time, speed and heading let you check the control interface. Its equations differ from the engineering solver. The [MOOS guide](../MOOS_COMPATIBILITY.md) describes the optional native bridge. Native execution runs outside the browser sandbox.

### Verified native exchange

The [published benchmark](PERFORMANCE_BENCHMARKS.md) downloaded a 39-entry ZIP from commit `99bd2d0`. It contained the edited controller with its 1,200-call counter. AppleClang 17 compiled `tank` and `pNautilus` against [MOOSCore at 23ba658](https://github.com/moos-ivp/moos-ivp/tree/23ba658a1c0e5ca731a7f1653deadbc1eb523cff). CTest passed the bench. A second test started a real MOOSDB and the exported app on a temporary local port. `uPokeDB` posted headings and `uQueryDB` checked the resulting demand.

| Input NAV_HEADING | Target minus observation | Demanded angle | Observed LAB_RUDDER |
|---:|---:|---:|---:|
| 80° | +10° | +6° | +0.2 |
| 100° | −10° | −6° | −0.2 |

The factor 0.6 converts error to requested degrees. The heading adapter divides by the 30° travel limit to publish a fraction. These two checks exercise the native mailbox, registration and response path. No physical actuators, full IvP mission or water dynamics participate in this loopback.

After extracting the benchmark ZIP and building MOOS-IvP, run the following commands from the MASC checkout. Set `KIT` to the extracted directory and `IVP` to the built MOOS-IvP checkout. The first command locates `MOOSConfig.cmake`. Adjust `MOOS_DIR` to its parent if the build tree differs. The second builds the two binaries, the third checks that the standalone host runs, and the [last command](../scripts/test-moos-bridge.py) checks both signs to within 0.0001 and closes its test processes.

```sh
cmake -S "$KIT" -B "$KIT/build" -DMOOS_DIR="$IVP/build/MOOS/MOOSCore"
cmake --build "$KIT/build" -j 2
ctest --test-dir "$KIT/build" --output-on-failure
python3 scripts/test-moos-bridge.py "$KIT" "$IVP/bin"
```
