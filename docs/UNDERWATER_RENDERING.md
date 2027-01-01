# Underwater rendering

[Open the live scene](https://benhaddley.github.io/MASC/#/lab/heading) · [Editable Blender vehicle](../assets/models/nautilus/MASC-01.blend) · [Blender generator](../scripts/nautilus.py) · [Camera and visual checks](VISUAL_COMPARISON.md)

The reference image shows a yellow and white AUV crossing a well-lit shallow reef, with its side profile readable against open water. The existing MASC model was retained. The standalone submarine modelling sheet was unavailable for this integration. The supplied interface image guided framing, livery and proportions. An exact sheet match cannot be verified.

## How a frame is produced

1. [The simulation worker](../src/laboratory/runtime.worker.ts) publishes physical position, attitude, shaft angle, fin positions and optical actuator state. [Scene.tsx](../src/laboratory/Scene.tsx) maps north, east, down to Three coordinates (north, −down, −east). The body rotates by yaw, pitch and roll in YZX order. Animations use realized actuator positions. Rotating the camera while paused leaves the simulated time and surface phase fixed.
2. [Reef.ts](../src/laboratory/Reef.ts) prepares an environment reflection map, directional key and rim lights and hemisphere fill. Sun colour and intensity decay with depth. The high presets also render a filtered shadow map. Geometry uses the glTF materials with additional normal and roughness textures on painted enamel, metal and the pale pressure housing.
3. [The water shaders](../src/laboratory/light.ts) refract a light direction through time-varying wave slopes using an air-to-water refractive-index ratio of 1/1.333. Three scales of directional noise modulate shafts. A distorted cell-edge function moves caustics over sediment and rocks. Red attenuates faster than green and blue. Visibility controls a distance-dependent blend towards the scattering colour. No depth texture or second postprocessing renderer is required.
4. A bathymetry function sets the floor and the altitude used by instruments. The bottom shader adds ridges, grain, warm rippled sand and a projected hull shadow whose blur and opacity depend on altitude. Instanced rocks and flexible blades recycle in spatial tiles. The current drives vegetation motion. Particle density varies from 500 to 5,200 points depending on preset.
5. The heading view has a 35° vertical field of view. Follow shifts its target forward by 0.419 m, leaving space for the waypoint. Orbit tracks the hull centre. The camera checks the local floor and constrains the polar angle as zoom changes. A final height check handles a change of terrain during a drag. The shallow exercise keeps 0.60 m of clearance in follow and orbit. The separate inspection viewer permits unrestricted underside examination.

## Animated parts

| Blender nodes | Input | Visual evidence |
|---|---|---|
| Propeller | Integrated rpm × π/30 rad/s | [Aft view](integration/clearance.png) |
| RudderUpper, RudderLower | Actual fraction × 30° about local Y | [18° demand](integration/actuators.png) |
| DivePlaneLeft, DivePlaneRight | Actual fraction × 25° about local Z | [Oblique view](integration/orbit.png) |
| Headlight, Survey lamp materials | Smoothed light level sets emissive intensity and two projected floor cones | [Instrument test](integration/actuators.png) |
| SensorDome | Slew-limited angular position | [Dome and casing](integration/orbit.png) |

The two vehicles share geometry and have independent lamp materials. Inspect, isolate and explode controls address 15 assemblies. Rebuild the high, medium and low glTF assets with `blender --background --factory-startup --python-exit-code 1 --python scripts/nautilus.py` from the repository root. The script creates the editable scene and regenerates the three exports. The structural tests verify moving pivots and mesh budgets.

| Detail | Vehicle triangles | GLB bytes |
|---|---:|---:|
| Low | 12,276 | 427,600 |
| Medium | 30,392 | 1,197,288 |
| High and Ultra | 54,452 | 2,231,792 |

## Limits

The surface and caustics are shader approximations. Light shafts have no full-volume occlusion, lamp cones use the selected boat’s pose and a planar projection, and suspended particles are decorative. Most seabed ripples are shading detail. The projected shadow is an approximation for the selected vehicle. The reef is synthetic. Bathymetry and optical clarity are unsuitable for navigation or scientific inference. The camera guard handles the terrain surface, with no general collision solver for every plant or structure. Auto can lower quality on slow devices. The chart remains available in 2D.

The [repository review](REPOSITORY_INTEGRATION.md) records the reference implementations and why the lit scene stays on Three 0.188.0. The [numerical validation](PHYSICS_VALIDATION.md) concerns dynamics. Visual checks are a separate test.
