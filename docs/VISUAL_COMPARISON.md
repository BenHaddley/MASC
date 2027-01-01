# Visual comparison and acceptance record

The reference was the supplied 1672 × 941 workstation screenshot. Its pixels were visible inline but unavailable as a file for automated image comparison. The separate modelling sheet was unavailable. Dimensions and internal assemblies are those of the original [MASC Blender design](VirtualLab/SUBMARINE_MODEL.md).

![Panel dimensions beside the live browser](integration/comparison.png)

The left frame shows the measured guide reconstructed from the supplied screenshot. The right frame shows the running Pages release. Open the [comparison viewer](VirtualLab/compare.html) in a local checkout for side-by-side, overlay and difference modes. It can also compare an original image file locally.

## Running workspace

![Live heading workspace](integration/workstation.png)

The reference gives the control law and plot equal importance. The lab opens directly into the same working arrangement with the tree, search, run and diagnostics controls on the rail. Dark blue backgrounds support white text, green build confirmation, cyan measurements and a dashed yellow target. The follow view keeps the yellow bow to the right of the white housing, with the shrouded propeller on the left.

| 1672 × 941 CSS pixels | Reference | Desktop measurement |
|---|---|---|
| Workstation toolbar | About 56 px | 56 px |
| Rail | About 58 px | 58 px |
| 3D area | Left 602, top 106, right 1672, bottom 586 | x 602, y 106, width 1070, height 480 |
| Start of console | About y 668 | y 668 |
| Start of graph | About y 635 | y 635 |
| Bottom status | About 51 px | 51 px |

[Workstation tests](../tests/heading.spec.ts) check the viewport, editor, live geometry, responsive controls, chart trail and camera changes. The [integration tests](../tests/integration.spec.ts) check measured motion against the actual mesh pivots. Splitters, zoom, camera selection and different viewport sizes change the framing. The default course editor and the engineering editor have slightly different gutters, wrapping and token colours.

## Engineering motion

[Running Monaco workspace with live samples](integration/live-engineering.png) · [Python comparison](PHYSICS_VALIDATION.md) · [Browser readings](integration/measurements.json)

![Monaco and the 30 second response](integration/engineering.png)

The reference curve overshoots 90°. Beginner mode reproduces this characteristic with a simulated yaw lag. The heavier engineering vehicle turns more slowly and has a different step response. The display uses the compass signal, with sample noise and delay. Student changes produce the measured curve. The target line, battery and clock come from the running mission.

| Same start, different controller | Result |
|---|---|
| [Lower gain](integration/low-gain.png) | Reducing the proportional gain to 0.1 leaves a larger error at 30 s |
| [Target south](integration/turn.png) | Changing the target to 180° produces a much longer turn |
| [Fixed control outputs](integration/actuators.png) | Visible steering and diving surfaces follow the actual servo positions. Clang also flags the unused computed rudder because this test deliberately bypasses it |

## Inspect the geometry

![Oblique orbit view](integration/orbit.png)

The first steep orbit experiment revealed that a camera could travel below the seabed and look through the rocks. A change in pixels alone had passed the automated check. The revised camera constrains the orbit by distance and local depth and the test now asserts minimum clearance. The [low-angle view](integration/clearance.png) shows the casing, plane pivot and fairing from behind. A separate orbit view frames the complete vehicle. In the inspection viewer, the user can isolate and explode individual components.

The water is rendered in real time. The sun, ripple patterns, vegetation placement and reflections differ from the reference artwork. The projected shadow, surface shape and lamp scattering are approximations. These screenshots support a visual comparison, with no claim of pixel identity or measured optical accuracy.

## Teaching evidence

[Printed sensor values](integration/console.png) · [Linked compiler error](integration/diagnostic.png) · [Terminated infinite loop](integration/watchdog.png) · [Eight reference trials](integration/reference.png) · [Rendering implementation](UNDERWATER_RENDERING.md)
