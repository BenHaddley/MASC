# Measurements and estimates

Each device samples on the 20 Hz clock at a period of max(1, round(20 / requested Hz)) ticks. Each observed scalar adds bias + accuracy / 2 + drift × time + uniform random error between ±noise. These are educational error bounds, not manufacturer data. Default accuracy is half the listed noise, default bias and drift are zero. The queue delays delivery by round(latency × 20) ticks with a 30 s cap. A three-second stationary history primes ordinary instruments before the program starts. The same seed, program and schedule repeat the sequence.

|Device|Hz|Noise|Delay s|W|Operating condition and units|
|---|---:|---:|---:|---:|---|
|GPS|1|0.3|0.3|1|Within 0.15 m of surface. East and north m|
|Acoustic fix|0.5|0.15|0.4|3|Depth ≤ 200 m. East and north m|
|Compass|10|0.15|0.1|0.5|Roll within 180°. Clockwise degrees|
|Gyro|20|0.05|0|0.6|Yaw rate within ±180°/s|
|Accelerometer|20|0.01|0|0.2|Forward acceleration within ±10 m/s²|
|IMU|10|0.1|0.05|1|Pitch within ±90°. Pitch and roll degrees|
|Pressure|10|0.01|0.1|0.4|Depth ≤ 200 m. Depth m, down speed m/s, absolute pressure kPa|
|DVL|5|0.005|0.1|5|Altitude ≤ 40 m. East, north and forward components m/s|
|Speed log|5|0.015|0.1|0.8|Water-relative speed up to 3 m/s|
|Altimeter|2|0.08|0.2|2|Bottom clearance ≤ 60 m|
|CTD|2|0.025|0.2|3|Depth ≤ 200 m. Temperature °C, salinity and conductivity S/m|
|Water quality|1|0.05|0.3|2|Depth ≤ 100 m. Dissolved oxygen mg/L, turbidity NTU|
|Sonar|2|0.1|0.25|7|Bottom clearance ≤ 25 m. Slant-range proxy to a fixed reflector, clipped at 25 m. Habitat index 0–2|

Grouped channels share numerical error settings in their respective units. Pressure uses 101.325 + 10.05525 × depth kPa. Temperature and salinity are synthetic fields. Conductivity, oxygen and turbidity use empirical teaching relationships. CTD validity is separate from the number zero. On dropout the instrument stops reporting. Sampling and filtering must explicitly check v.valid().

## Calibration exercise

Use a stationary launch at 30°. Log the average of 50 new compass samples and subtract 30° to estimate bias. Repeat at 210°. A consistent signed deviation suggests an additive error. Change latency without changing bias, apply a turn and observe the difference between a delayed response and a constant offset. In Sensor calibration, change one parameter at a time.

GPS radio waves attenuate rapidly under water. The navigation process integrates measured DVL velocity. With no bottom lock it projects measured through-water speed using compass heading. An unobserved 0.1 m/s current produces about 6 m error per minute. A fresh acoustic observation pulls each estimate 35% toward the fix. GPS at the surface resets it. This fixed-gain update is a teaching estimator. It does not propagate covariance.

Disable Acoustic fix and GPS. Compare estimated and actual track on the chart, then restore acoustic fixes. For an extension, implement a moving average by maintaining ten readings and a rotating index. For scalar Kalman filtering predict variance P + Q, compute K = (P + Q)/(P + Q + R), apply estimate += K × innovation and set P = (1 − K)(P + Q). Use a new fix once per arrival. Increasing observation variance R should reduce the correction.
