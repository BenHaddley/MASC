# Educational dynamics

The [marine craft model](https://www.fossen.biz/html/marineCraftModel.html) motivates body velocities and earth-fixed coordinates. This simulator uses decoupled approximations with illustrative coefficients. These equations have no field calibration. See [hull and trim](VEHICLE_SPECIFICATION.md).

- Update at 0.05 s. A command c with time constant τ changes state by (c − state) Δt / τ. Motor, rudder, dive plane and tunnel thruster use 0.40, 0.18, 0.22 and 0.32 s. Reset removes controller memory. Pause advances no time.
- Forward acceleration equals (150 η motor − 24 u |u|) / (1.1 m). At 2.5 m/s drag is 150 N. With 120 kg, 60 N at rest gives 0.455 m/s² after motor spin-up. The added mass factor is illustrative.
- Yaw rate approaches 42 rudder A + 5 U cos ψ degrees/s in 0.78 s. A = min(1, u²/1.6). U is east current in m/s. The second term approximates a current moment. Radius is forward speed divided by absolute yaw rate in radians/s.
- Horizontal mode fixes depth, roll and pitch. Spatial mode evolves the other three translations and rotations with their rates. Sway acceleration is 0.035 rudder u − 0.9 sway. Pitch acceleration is 14 planes A − pitch − 1.6 pitchRate. Roll acceleration is −0.3 yawRate − roll − 1.8 rollRate. Angles use degrees for these empirical coefficients.
- Downward acceleration is (85 thrust − 9.81 trim − 88 w − 20 w |w|)/(1.35 m). Depth integrates w − u sin pitch. A hard surface and 0.4 m bottom clearance bound the hull centre. Dive planes and vertical thrust have opposite positive directions.
- East speed is u cos pitch sin ψ + sway cos ψ + U. North speed is u cos pitch cos ψ − sway sin ψ + V. U = current + tide sin(t/11 + north/13). V = 0.4 tide cos(east/12 + t/15). Coordinates use metres. Rotation uses radians internally.
- Power in W is 16 + active sensors + 450 motor^1.5 + 170 |thrust|^1.5 + 4 (|rudder| + |planes|) + 22 during transmission. Each step costs W × 0.05 / 3600 Wh. Battery display is starting percent minus 100 times used Wh divided by capacity.
- Propagation is range / 1500 seconds. Airtime is 8 times encoded bytes divided by bit rate. Each sender queues up to five seconds of future airtime. A seeded Bernoulli trial represents loss. This is an independent link model with no interference solver.
- The moving front centre is front + movement t + 1.5 sin(north/10 + t/40). Temperature adds an eastward gradient, a tanh jump across the centre and a depth-dependent thermocline. The truth pane evaluates the analytic field at the displayed time and depth. The reconstructed pane uses nearest samples inside the sensor footprint. Cells are counted once for coverage and again for repeat coverage.

The model omits full matrix coupling, Coriolis forces, cavitation, obstacle collisions, bottom-contact dynamics and measured hydrodynamic coefficients. The 3D scene is illustrative and independent of the integrator.
