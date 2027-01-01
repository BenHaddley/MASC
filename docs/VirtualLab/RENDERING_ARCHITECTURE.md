# Browser rendering

The React workspace loads Three.js in a separate chunk. The controller worker emits sensor frames and truth states. The renderer reads the latest frame and applies the actual translation, attitude, propeller phase, rudder angle and planes. Water motion, sediment illumination, vegetation and suspended matter use mission time. Pausing leaves orbit controls available.

The 35° perspective camera tracks a point above the centreline and forward of the white equipment bay. Heading deltas rotate the follow offset while preserving the operator’s drag and zoom. Orbit maintains world orientation. Free permits panning and W A S D movement with the canvas focused. The vehicle camera omits its own shell. Engineering inspection ray-casts the articulated GLB and can isolate or explode assemblies.

A directional sun, blue rim, hemisphere fill and filtered environment map illuminate the physically based materials. Reflections use an environment probe. Paint and steel use seeded normal and roughness textures. A view-ray shader approximates the underside of the wave field, refraction, glints and light shafts. The bed samples the same seabed function as the instruments. Warped cell boundaries form the moving caustics. A soft projected footprint follows heading and altitude. Higher settings add shadow maps on the vehicle. Clouds, blades and rocks use seeded instancing or points. The visual reef has no collision model.

The compass is heading-up. A fixed bow marker indicates heading against a rotating cardinal ring. It reads the simulated orientation, which can differ from the noisy measured compass channel. The projected trail uses actual previous positions. Off-screen waypoints are bearing cues. Chart remains the metric view for distance and route placement. Vehicle B is selectable with a partner active. Detailed navigation overlays and the response plot belong to the primary vehicle.

The scene tears down its frame callback, ResizeObserver, controls, textures, shadow maps, geometries, materials and renderer when replaced. The presets select geometry, pixel ratio, shadow and shader options. Auto starts in High on larger hardware, selects Low on known software renderers and steps down after two consecutive 1.6-second windows below 27 frames per second. The reduction leaves controller timing unchanged. A platform without WebGL gets the shared 2D chart.

