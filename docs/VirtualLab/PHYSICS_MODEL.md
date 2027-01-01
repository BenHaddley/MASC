# Deterministic marine dynamics

See [model.ts](../../src/laboratory/model.ts), [engine.ts](../../src/laboratory/engine.ts) and [course equations](../../PHYSICS_MODELS.md).

One tick is 0.05 s. The worker samples the instruments, delivers due measurements, calls steering software, clips the actuators, advances the hull and queues the next samples. Browser presentation speed determines how many ticks to request. The state integration and controller both run at 20 Hz. The pilot records a frame every two ticks. The other course histories retain their 4 Hz cadence for existing assessment windows. Real-time factor can fall if the browser cannot keep up.

* At nominal efficiency, thrust is 150 times the motor fraction in newtons. Drag is 24 u |u|. Effective surge mass is 1.1 times loaded mass. At 1.5 m/s, drag is 54 N. A 0.36 motor command balances it.
* In the guided pilot the launch is already trimmed at 6.4 m with 94% charge and 75° heading. The cruise fixture supplies nominal propulsion. The student can override it. The depth channel is held during this planar exercise. Spatial trials integrate heave, roll, pitch and lateral motion.
* The rudder command saturates at ±30°. The servo approaches the clipped fraction with a 0.18 s time constant. The motor, planes and vertical thruster use 0.40, 0.22 and 0.32 s respectively. Authority is the smaller of 1 and u²/1.6.
* The pilot’s yaw rate approaches 16 times actual rudder fraction times authority in degrees per second, with a 2.55 s lag. Other missions use a quicker 42°/s range and 0.78 s lag. East current adds a simplified 5 times current times cosine of heading to this request. Heading integrates yaw, then wraps to one turn.
* A 15° error with gain 0.6 requests 9°, or 0.3 full travel. Before sensor error, the first servo step from neutral reaches 0.0833 of travel. The resulting yaw rate is about 0.0261°/s. At 50 ms the true heading has changed by only 0.00131°. The compass cannot yet report that exact change.
* The energy account integrates watts times seconds divided by 3,600. The remaining percentage is initial charge less 100 times consumed watt-hours divided by capacity.

## Coordinates

The chart uses east x and north y in metres. Depth z is positive down. North-east-down order is (y, x, z). Heading is clockwise from north. The hull’s forward water velocity contributes u sin ψ east and u cos ψ north for level motion. Current adds ground drift. Blender uses forward +X and up +Z. After glTF conversion Three.js places the origin at (north, −depth, −east) with bow +X, up +Y and starboard −Z. Propeller rotation is about local X, rudder about Y, planes about Z.

The reduced-order terms deliberately separate axes. The training seabed and bathymetry are synthetic. The display does not establish hydrodynamic accuracy, safe manoeuvring or field suitability.

