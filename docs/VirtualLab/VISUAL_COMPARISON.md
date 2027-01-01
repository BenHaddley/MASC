# Workstation visual review

[Live workstation](https://benhaddley.github.io/MASC/#/lab/heading) · [Full-size running capture](evidence/workstation.png) · [Frozen at 30 s](evidence/1672x941.png) · [Browser observations](evidence/observations.json)

![Measured reference layout beside the implemented lab](evidence/dimensions.png)

The supplied application image was visible inline. The left frame above is a reconstruction of the specified dimensions and visible bounds. Neither a downloadable original nor a separate modelling sheet was available to the capture process. The original-to-browser pixel comparison and the sheet-specific geometry check therefore remain open. The [comparison viewer](compare.html) works locally from a checkout and accepts an original in the file input. It scales to 1672 × 941, offers overlay and absolute difference modes and keeps the input local.

## Layout measurements

All coordinates are rounded CSS pixels with the top left as origin. The left column includes the divider. Individual left-side content boxes end one pixel sooner. The console and graph boundaries, toolbar and status bar match the measured coordinates.

| Region | Target x, y | Browser x, y | Target size | Browser size |
|---|---|---|---|---|
| Toolbar | 0, 0 | 0, 0 | 1672 × 56 | 1672 × 56 |
| Activity bar | 0, 56 | 0, 56 | 58 × 834 | 58 × 834 |
| Editor with tabs | 58, 56 | 58, 56 | 544 × 612 | 544 × 612 including divider |
| Console | 58, 668 | 58, 668 | 544 × 222 | 543 × 222 inside divider |
| Simulation tabs | 602, 56 | 602, 56 | 1070 × 50 | 1070 × 50 |
| Camera | 602, 106 | 602, 106 | 1070 × 480 | 1070 × 480 |
| Telemetry | 602, 586 | 602, 586 | 1070 × 49 | 1070 × 49 |
| Graph | 602, 635 | 602, 635 | 1070 × 255 | 1070 × 255 |
| Status bar | 0, 890 | 0, 890 | 1672 × 51 | 1672 × 51 |
| Line 14 | ≈139, 519 | 138, 520 | ≈463 × 30 | 463 × 30 |

[Target edges over the browser](evidence/overlay.png) · [Early and revised browser captures](evidence/iterations.png) · [Interface difference between those builds](evidence/interface-difference.png) · [Earlier and revised 3D view](evidence/scene-comparison.png)

## Review by feature

| Criteria | Visual check and residual differences |
|---|---|
| 1–7 · composition, toolbar, source and viewport widths, console and graph heights, borders | The toolbar spans the viewport. Four tools occupy the left rail, and the code, console, camera, strip and graph share thin blue-grey edges. Panel measurements are above. |
| 8–10 · text size, type and syntax | The 21 px JetBrains Mono source fits all 16 lines at native size. The reference has slightly different glyph widths. Inter labels, pale cyan symbols, purple keywords, orange literals and green comments sit on the same dark ground. |
| 11–14 · icons, backgrounds, spacing and buttons | The close marks, active tab rules, compact camera selectors and bright Build & Run sit at the same visual level as the reference. The pause control changes to Play when stopped at a breakpoint. The application uses flat navy panels. |
| 15–19 · silhouette, dimensions, materials, position and lens | The estimated reference craft spans x 699–1402 and y 219–440. The revised live view is approximately x 700–1395 and y 220–437, about 65% of the 1070 px pane. A 35° perspective camera looks down along the flank with the bow pointing right. The shroud is at left. The casing has a white stencilled bay, segmented yellow enamel, dark joints and a transparent instrument dome. The shroud, lens and surface detail remain individually modelled interpretations. |
| 20–23 · water, surface illumination, bed and shadow | Sun shafts cross a blue water column. Rippled light reaches the sand, rocks, vegetation and projected hull shadow. The rendered shafts are more regular and the seabed and growth vary with mission position. |
| 24–25 · navigation and compass | Teal trail, yellow diamond and a circular ticked compass. The ring rotates under the fixed bow arrow, putting east at the top when moving east. Bearing cues change with the route. Inspection suppresses the route graphics. |
| 26–28 · strip, response and status | Four yellow measurements sit over a dark grid with a dashed target and measured teal response. The real noisy compass settles near 90° at 30 s. The supplied still reads 88.2°. The lower strip shows save state, source language and encoding. |

## Iterations and repeatability

1. [First browser capture](evidence/first.png) showed a simpler vehicle, incorrect code gutter alignment and a compiler warning. The revised tab and line metrics align the highlight and make room for the controller. The example builds without the unused variable.
2. A stale camera aspect produced a much smaller hull. Initial projection now uses the actual canvas container. Repeated captures set the forward offset, follow distance and angle to align the duct, nose, fins and sensor dome.
3. Projecting long letters onto a curved bay caused fragments of the stencil to vanish. Subdividing the lettering before projection preserved the identification in oblique views. Later passes adjusted the lighting, trajectory overlays, rocks and kelp.
4. The orbit-to-inspection transition exposed an old waypoint graphic and cut off separated parts. The inspection camera now widens for exploded geometry and hides mission overlays. Student checks also exposed sensor labels running into adjacent readings and excess precision in the chart depth key. The revised views separate names and values, wrap and round the scale.

Use `MASC_URL=https://benhaddley.github.io/MASC/ node --experimental-strip-types scripts/visual-lab.mjs` to collect images, dimensions, trial CSVs and performance samples. Use `node scripts/compare-lab.mjs` to render the comparison panels. The first image shows a running mission near 30 seconds. All size comparisons use the seeded starter, Follow camera and a 30.00 s breakpoint at device scale one. Optional camera captures use the same paused state. The before-and-after pair compares development stages with different mission times. No numeric similarity score is inferred from it.

[1280 × 720](evidence/1280x720.png) · [1366 × 768](evidence/1366x768.png) · [1440 × 900](evidence/1440x900.png) · [1512 × 982](evidence/1512x982.png) · [1672 × 941](evidence/1672x941.png) · [1920 × 1080](evidence/1920x1080.png) · [2560 × 1440](evidence/2560x1440.png) · [3840 × 2160](evidence/3840x2160.png)
