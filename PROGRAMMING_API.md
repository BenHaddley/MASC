# Programming Nautilus

Start at [First program](https://benhaddley.github.io/MASC/#/lab/startup) after inspection. Every hook takes a Vehicle reference. Keep the supplied signature. All inputs below are double values. Flags use 1 or 0. Missing numeric subscriptions yield zero, so check the validity flags. Read-only vehicle.hpp in Files shows every method and its mapping. [Sensor timing and uncertainty](SENSOR_MODELS.md) describe what is actually measured. See [the physics](PHYSICS_MODELS.md) for the forces.

## A first motor test

```cpp
void propulsion(Vehicle& v) {
  double command = 0.4;        // Fraction of full thrust, dimensionless.
  v.setPropeller(command);     // Reissue on every call, 20 times each second.
}
```

At 40% the motor approaches 60 N. Square-root drag balance predicts about 1.58 m/s. A run starts at rest, so look for acceleration before the plateau. Calling the setter once in startup produces a pulse. Waiting in a loop prevents motion until the call returns.

## Read methods

Call each as v.method(). Values are latched between arrivals. The scheduler calls startup and sensors once and selected other hooks at 20 Hz. Inspect main.cpp for ordering. The compiler checks all files together, including earlier ones.

|Method|Channel and use|
|---|---|
|getHeading, getYawRate|NAV_HEADING in [0,360) degrees clockwise, GYRO in degrees/s|
|getPitch, getRoll, getAcceleration|PITCH and ROLL degrees, ACCEL forward m/s²|
|getDepth, getPressure, getVerticalSpeed|NAV_DEPTH positive down m, PRESSURE absolute kPa, VZ down m/s|
|getSpeed, getAltitude|NAV_SPEED m/s from bottom velocity or water log, ALTITUDE m above bottom|
|getEast, getNorth|NAV_X and NAV_Y local metres from the navigation estimate|
|getTemperature, getSalinity, getConductivity|TEMP °C, SALINITY practical salinity, CONDUCTIVITY S/m|
|getOxygen, getTurbidity|OXYGEN mg/L and TURBIDITY NTU|
|getBatteryLevel|BATTERY 0–100 percent of nominal Wh|
|getTargetHeading, getTargetDepth, getTargetSpeed|DESIRED_HEADING degrees, DESIRED_DEPTH m, DESIRED_SPEED m/s|
|time, dt, id, teamSize|Elapsed seconds, 0.05 s, zero-based vehicle ID and 1 or 2 vehicles|
|gain, integralGain, derivativeGain|PID coefficients per degree, per degree-second, seconds per degree|
|index, remaining, complete|Zero-based waypoint, count remaining and completion flag|
|range, bearing, home|Estimated metres to goal, compass degrees to goal, metres to launch|
|valid, gradient|CTD_OK and one-second filtered temperature change per metre|
|channelFree, inbox, received|Transmitter free flag, last numeric payload and received count|
|distanceToPeer, fault, returning|Estimated separation in m, peer failure flag and RETURN flag|

## Commands

All setters return void and accept one double unless noted. Requests are sampled every tick. A later writer can override the same channel.

|Call|Meaning|
|---|---|
|setPropeller(x)|MOTOR 0–1. Full drive is 150 N at nominal efficiency|
|setRudder(x), setDivePlanes(x), setVerticalThrust(x)|−1 to 1. Positive turns right, pitches up and drives down respectively|
|setHeading(x), setSpeed(x), setDepth(x)|Request degrees, m/s or m. Implement the controller in its own file|
|setIntegral(x), setPriority(x)|Publish the integral in degree seconds or a numeric behaviour priority for inspection|
|correctEast(x), correctNorth(x)|Replace that coordinate of the estimate in m. Avoid repeated corrections from a stale fix|
|advance()|Accept the next fix within 2.8 m estimated range. Aim inside 2.4 m|
|planSurvey(gap)|Request clipped lanes at 1–100 m spacing once. Use publish("DIVIDE",1) before planning to partition the area|
|sample(), estimate(x), classify(x)|Request a valid observation, post FILTER °C or CLASS flag|
|send(value, bytes)|Queue a numeric report. The optional int declares 4–512 encoded bytes, default 16|
|adapt(), takeOver(), recover()|Insert a contour station on a classification, reclaim failed peer legs or append the launch waypoint|
|print(text), print(number)|Send a const char* or double to the console|
|subscribe(key), publish(key,value)|Read double from or post to a const char* key. Use uppercase letters, digits and underscores. Subscribe to device flags or register the six primary inputs in MOOS|

Use wrap(target − measured) for the shortest signed turn. clamp(value,low,high) limits an output and magnitude(x) returns its absolute value. All three helpers return double. The 20 Hz controller reads an estimate. Truth is restricted to the visualisation, sensor models and independent scoring.

