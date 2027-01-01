# Nautilus engineering model and numerical validation

**What the comparison establishes.** With matched coefficients and commands the TypeScript integrator follows Thor I. Fossen’s [REMUS 100 dynamics](https://github.com/cybergalactic/PythonVehicleSimulator/blob/85a47da8d861f715e217d1803539b8eb7fcfe5b6/src/python_vehicle_simulator/vehicles/remus100.py), [GNC functions](https://github.com/cybergalactic/PythonVehicleSimulator/blob/85a47da8d861f715e217d1803539b8eb7fcfe5b6/src/python_vehicle_simulator/lib/gnc.py) and [pose update order](https://github.com/cybergalactic/PythonVehicleSimulator/blob/85a47da8d861f715e217d1803539b8eb7fcfe5b6/src/python_vehicle_simulator/lib/mainLoop.py) over 42,821 steps. The result measures numerical agreement. Nautilus is a simulated design with no tow-tank or field calibration.

## Repeat it

Open [Heading control](https://benhaddley.github.io/MASC/#/lab/heading) and choose **Run and debug → Compare with Python → Run numerical comparison**. Expand a trial to see the error in each channel. The browser runs the same [solver](../src/laboratory/engineering.ts) used by the worker. [The comparator](../src/laboratory/validate.ts) uses fixed independent scenarios, so this check leaves your project untouched. The [recorded fixture](../public/reference/remus.json) contains seconds of output, the final step counts and two derived distances for each hull. It does not contain a second browser simulation.

![Browser comparison](integration/reference.png)

To generate fresh reference data from an independent checkout, run these commands from the MASC repository with Git, Python 3, Node 24 or newer and NumPy available.

```sh
git clone https://github.com/cybergalactic/PythonVehicleSimulator.git ../pvs-reference
git -C ../pvs-reference checkout --detach 85a47da8d861f715e217d1803539b8eb7fcfe5b6
python3 -m venv ../pvs-env
../pvs-env/bin/python -m pip install numpy
../pvs-env/bin/python scripts/reference.py ../pvs-reference
node --experimental-strip-types --test tests/nautilus.mjs
npx playwright test tests/integration.spec.ts --project=chromium
```

The first two commands fix the exact force laws and strip quadrature. The next two provide NumPy in isolation. [The generator](../scripts/reference.py) checks the commit and tracked source, imports the upstream dynamics directly without the optional plotting package, and writes eight trajectories. Each line prints the step count, terminal pose and applicable stopping distance or radius. The Node tests compare them, deliberately perturb a sample and require detection. The last command checks browser integration after `npm ci`, `npm run build` and installation of Playwright Chromium. See [browser results](BROWSER_COMPATIBILITY.md).

## Two operating modes

**Beginner** uses the [existing course approximation](../PHYSICS_MODELS.md) at 20 Hz. It preserves earlier gains, missions, checkpoints and assessment targets. The optional extra axes in Vessel are simplified. **Engineering** always advances six degrees of freedom at 100 Hz and shares the instrument queue, terrain, power budget and controller API. Graded tasks were tuned for the beginner model. A different turn radius can materially change the feasibility of their deadlines.

| Parameter | REMUS comparison | MASC-01 default |
|---|---:|---:|
| Length and diameter, m | 1.60 × 0.19 | 2.00 × 0.30 |
| Mass, kg | 31.029385 from the spheroid | 120 plus payload |
| Excess buoyant mass, kg | 0 | +0.18 |
| CG below volume centre, m | 0.020 | 0.025 |
| Frontal drag coefficient | 0.42 | 0.46 |
| Area of each fin pair, m² | 0.0133 | 0.022 |
| Rudder and stern travel | ±15°, ±15° | ±30°, ±25° |
| Servo and motor lag, s | 0.10, 1.00 | 0.18, 0.40 |
| Maximum commanded shaft speed, rpm | 1525 | 1900 |

The larger fairing, separate payload, lamp housings and expressive actuator range motivate these design estimates. The engineering panel changes CG, fin area and drag. Vessel changes mass, payload, hull size, trim, current and sensor characteristics. Rebuild after editing the vessel. The nominal mesh retains its proportions when testing alternative dynamics.

## From the fins to the map

1. The world pose is north, east, down, roll, pitch and heading. Body velocity is forward, starboard, down and three body rates. Angles and rates use radians internally. Current is projected onto horizontal body axes at the current yaw. The model uses relative flow for hydrodynamics and includes the rotating-frame current derivative.
2. A prolate spheroid supplies principal inertias and eccentricity-based added mass. The vertical CG offset couples surge to pitch and sway to roll. The default translational added masses are 4.631, 111.402, 111.402 kg. The integral solves two coupled 2 × 2 systems plus two diagonal equations.
3. Net force is thrust plus fin, lift, drag and cross-flow loads minus Coriolis, damping and restoring terms. The implementation preserves the reference’s suppressed added-mass pitch and yaw terms, 20 midpoint strips for lateral drag, and advance-dependent propeller torque and thrust. A 0.18 kg trim surplus gives 0.18 × 9.81 = 1.77 N upward at level attitude.
4. At 1.5 m/s, level, with straight fins, approximate pressure drag is ½ × 1026 × 0.46 × π × 0.15² × 1.5² = 37.53 N. Halving speed divides the ideal fin load by four. The heading exercise starts at 65% shaft command, about 1,235 rpm, to maintain the starting speed. Students can override this in C++.
5. Each 10 ms step updates body velocity and first-order actuator state, then rotates the updated velocity into the world using the previous attitude. The UI displays heading clockwise from north and depth positive down. The C++ convention for positive planes is nose up. Conversion reverses the reference stern command sign.


## Recorded trajectories

Both sides start from rest at 20 m, level, facing north, in water of density 1,026 kg/m³. Commands update every five substeps. A row holds the six pose entries, six velocities, three realized actuator values, three demands, six accelerations and six world pose derivatives at each whole second. The independent controller calculations on each side use full precision. Samples serialize to 12 decimal places.

- **Coast.** Command 1,100 rpm for 20 s then cut power. Record horizontal displacement between cutoff and the first body surge speed at or below 0.1 m/s. Both implementations must cross the threshold on the same 10 ms step.
- **Circle.** Step the rudder to +8° at 10 s and maintain 1,100 rpm. Final horizontal ground speed divided by absolute heading rate estimates the instantaneous turn radius at 55 s. The trial does not require completing a full circle.
- **Current.** Use 0.22 m/s toward 110°. Hold −6° rudder and +4° reference stern from 5 s to 20 s. Heading is continuous here, so a negative final angle is west of north.
- **Feedback.** Hold 1,100 rpm. Demand east and 22 m. Rudder is `0.65(π/2 − ψ) − 0.4r`. Stern is `0.08(22 − depth) + 0.8θ + 0.3q`. Clip each demand to ±0.25 rad. This common test law deliberately bypasses sensor error. Nautilus retains depth error at 70 s because of trim and finite controller authority.

| Model | Test | Time (s) | End depth (m) | Heading (°) | Largest difference | Stopping distance or radius (m) |
|---|---|---:|---:|---:|---:|---:|
| REMUS | coast | 49.79 | 20.18899 | 0.01027 | 7.91e-13 | 11.579383 |
| REMUS | circle | 55 | 20.46058 | 162.70509 | 1.72e-12 | 29.269685 |
| REMUS | current | 35 | 23.73275 | -47.33268 | 6.22e-13 | — |
| REMUS | feedback | 70 | 21.99899 | 90.00000 | 9.44e-13 | — |
| Nautilus | coast | 58.42 | 18.25937 | -0.00001 | 7.92e-13 | 13.862646 |
| Nautilus | circle | 55 | 19.40289 | 51.50684 | 8.95e-13 | 67.635425 |
| Nautilus | current | 35 | 20.15139 | -15.10289 | 6.14e-13 | — |
| Nautilus | feedback | 70 | 21.35719 | 88.80475 | 7.32e-13 | — |

### Maximum absolute deviation by quantity

These values come from the local Node execution of the shared TypeScript implementation against the pinned NumPy results. Browser rounding varies slightly. The comparison uses a separate absolute tolerance of 10⁻⁶ in each row’s units. A fixed tolerance remains meaningful near zero. It allows rounding in saved samples, matrix solves, differences of adjacent states divided by 0.01 and browser math functions over thousands of iterations. It is small enough to detect a sign flip, a missed step or a material change of coefficients. It is a regression threshold, independent of field measurement accuracy and time discretisation error.

| Quantity | Maximum |
|---|---:|
| Position (m) | 5.0449e-13 |
| Depth (m) | 5.7554e-13 |
| Roll & pitch (rad) | 4.9935e-13 |
| Heading (rad) | 4.9799e-13 |
| Velocity (m/s) | 9.4413e-13 |
| Angular rates (rad/s) | 5.0843e-13 |
| Actual fins (rad) | 4.9950e-13 |
| Shaft (rpm) | 4.6811e-13 |
| Controller (rad) | 4.9974e-13 |
| Acceleration (m/s²) | 5.0334e-13 |
| Angular acceleration (rad/s²) | 4.9998e-13 |
| Stopping distance (m) | 1.0658e-14 |
| Turn radius (m) | 1.7231e-12 |

## Scope and failure modes

The reference comparison uses free water. The interactive simulation adds shallow-water boundaries with a 0.4 m clearance, inelastic vertical velocity removal, a vertical thruster up to 85 N, motor faults, hotel loads and noisy sampled instruments. The tests exercise those additions separately. Velocity relative to the current assumes a locally uniform horizontal flow. It ignores wave forcing, shear acceleration, wall effects, wake interference, propeller ventilation, cavitation, fin stall at extreme incidence and full contact mechanics. An Euler-angle guard stops the solver near vertical pitch. If it trips, reduce plane demand, lower speed and reset. The displayed reef and chart use synthetic environmental fields.

## A one-variable experiment in the published lab

The original actuator experiment combined a motor step with turning. To isolate thrust, three more trials changed only the value inside `setPropeller`. The public build at `694cc71` started each trial at 1.5 m/s, facing 75°, with the same initial motor state and engineering parameters. Set **Pause at mission second** to 4. Replace the heading file with this controller, run it, and repeat with 0.65 and 0.90.

```cpp
#include "vehicle.hpp"
void update(Vehicle& auv) {
  auv.setPropeller(0); // Change this fraction of maximum shaft speed.
  auv.setRudder(0);    // Suppress steering drag from a commanded turn.
  auv.setDivePlanes(0); // Keep the horizontal planes neutral.
}
```

| Motor fraction | Forward speed after 4 s | Mean change of speed per second | Heading |
|---:|---:|---:|---:|
| 0.00 | 0.82975 m/s | −0.16756 m/s² | 75.00033° |
| 0.65 | 1.50211 m/s | +0.00053 m/s² | 74.99999° |
| 0.90 | 2.04087 m/s | +0.13522 m/s² | 74.99590° |

All three programs completed 80 updates. Both requested and actual rudder were zero. In the last trial the average acceleration is (2.04087 − 1.5) / 4 ≈ 0.13522 m/s². The initial speed affects drag and the motor has inertia, so this average cannot predict speed after another four seconds. A small yaw response can occur without a rudder command because the engineering model couples the axes. For the underlying samples see [the motor trials](integration/propulsion.json).
