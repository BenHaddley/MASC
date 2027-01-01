# Student interface

The default file exports `void update(Vehicle& auv)`. Each call receives the same simulated instrument and command channels. The host supplies them through a new lightweight adapter each tick. Store state across ticks in a static variable or a module object.

| Method | Channel | Meaning |
|---|---|---|
| getHeading() | NAV_HEADING | Measured degrees clockwise from north, aged and noisy |
| getTargetHeading() | DESIRED_HEADING | Requested heading in degrees |
| setHeading(value) | DESIRED_HEADING | Publish a request for the steering loop |
| setRudder(value) in heading_controller.cpp | RUDDER | Rudder angle in degrees, positive starboard, limited to ±30° |
| setRudder(value) in the independent course files | RUDDER | Normalised fraction from −1 to +1 |
| getDepth(), getTargetDepth() | NAV_DEPTH, DESIRED_DEPTH | Pressure-derived depth and requested depth in metres, positive down |
| getSpeed(), getTargetSpeed() | NAV_SPEED, DESIRED_SPEED | Metres per second. Speed log backs up DVL. |
| setPropeller(value) | MOTOR | Forward fraction, 0 to 1 |
| setDivePlanes(value) | PLANES | Signed fraction, positive pitches up |
| setVerticalThrust(value) | THRUST | Signed fraction, positive down |
| bearing(), range(), advance() | BEARING, RANGE, ADVANCE | Compass bearing, estimated range in metres and waypoint capture request |
| time(), dt() | TIME, DT | Simulated seconds and step duration |
| getTemperature(), getSalinity(), valid() | TEMP, SALINITY, CTD_OK | Degrees Celsius, practical salinity and reading validity |

## From a fixed reference to a route

Keep the gain and actuator lines, then substitute the following for the fixed subtraction. Using the incoming request lets navigation change the course each tick.

```cpp
double error = std::remainder(
    auv.getTargetHeading() - heading, 360.0);
```

From 359° to 1°, the raw error is −358°. The nearest full turn is −360°. Removing it gives +2°, so a gain of 0.6 requests +1.2° or 0.04 of full travel. To diagnose a wrong turn, compare the requested angle, actual angle and yaw rate. A reversed servo can produce the right software command and the wrong physical sign.

See [full teaching API](../../PROGRAMMING_API.md) and [sensor assumptions](../../SENSOR_MODELS.md). The live vehicle.hpp tab shows the generic interface. The main.cpp tab shows the special steering adapter.

