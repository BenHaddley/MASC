# MASC Virtual Robotics Laboratory

[Open Heading control](https://benhaddley.github.io/MASC/#/lab/heading) · [Start with vehicle inspection](https://benhaddley.github.io/MASC/#/lab/inspection) · [Return to the course](https://benhaddley.github.io/MASC/)

![C++ heading controller, Nautilus in the water and its measured response](evidence/workstation.png)

## First experiment

1. A new project compiles the example on first visit. Wait for **LIVE**. A saved project opens stopped. Choose **Build & Run** when ready. Select the exercise name for the guided steps, or **Listen** for narration.
2. Read the measured heading in yellow. North is 0° and east is 90°. The vehicle starts at 75°. A gain of 0.6 asks for 9° of rudder when the error is 15°. The measured line lags and then crosses the target as the hull keeps turning.
3. Use Run and debug to set **Pause at mission second** to 30. In `heading_controller.cpp` change `target = 90.0` to `target = 180.0`. Press **Build & Run**. The dashed line should move to 180°. A 105° error now asks for 63° of rudder. The steering gear can only reach 30°. Look for the effect of that limit in the first five seconds.
4. Return the target to 90° and run the original gain of 0.6 to the breakpoint. Change `kp = 0.6` to `kp = 0.25`. Predict which controller will overshoot less. Build, then click the graph title and select **Compare** to overlay both 90° responses. Record the result in Notebook. Clear the pause time for longer experiments.
5. For the next mission, read the last guided step. Navigation needs `auv.getTargetHeading()` so your controller can accept a succession of bearings. Save a named checkpoint before changing the feedback expression.

## Evidence and design

[Visual comparison](VISUAL_COMPARISON.md) · [Functional checks](FUNCTIONAL_TESTS.md) · [Performance](PERFORMANCE_RESULTS.md) · [Feature tracker](FEATURE_TRACKER.md) · [Limitations](KNOWN_LIMITATIONS.md)

| Hull and approach | Plan and assembly |
|---|---|
| ![Side elevation](evidence/side.png) | ![Overhead](evidence/above.png) |
| ![Orbit](evidence/orbit.png) | ![Exploded assembly](evidence/inspection.png) |
| [Navigation chart](evidence/chart.png) | [Sensor readings](evidence/sensors.png) |

[Reference analysis](REFERENCE_ANALYSIS.md) · [Interface](INTERFACE_SPECIFICATION.md) · [Model](SUBMARINE_MODEL.md) · [Renderer](RENDERING_ARCHITECTURE.md) · [Physics](PHYSICS_MODEL.md) · [C++ runtime](PROGRAMMING_RUNTIME.md) · [Vehicle API](VEHICLE_API.md) · [Course connections](COURSE_INTEGRATION.md)

Development images and test data are kept in [evidence](evidence). The web build loads the actual GLBs, shaders, editor and simulation.
