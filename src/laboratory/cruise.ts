export const controller = 'heading_controller.cpp'
export const example = `#include <cmath>
#include "vehicle.hpp"

// Hold a heading of 90 degrees
constexpr double target = 90.0;
constexpr double kp = 0.6;

void update(Vehicle& auv) {
  double heading = auv.getHeading();
  double error = std::remainder(
    target - heading, 360.0);

  // Proportional control
  double rudder = kp * error;
  auv.setRudder(rudder);
}`
export const coaching: [number, string, string][] = [
  [
    9,
    'Read the compass',
    'Heading runs clockwise from north. East is 90°. getHeading returns the last compass sample in degrees. Compare it with the true heading in Sensors. The 10 Hz compass can supply the same reading twice to a controller running at 20 Hz.',
  ],
  [
    10,
    'Choose the short turn',
    'Subtract measured heading from the request. From 75° to 90° that is +15°. From 359° to 1° the raw difference is −358°. std::remainder subtracts the closest whole multiple of 360°, leaving +2°. At exactly half a turn either direction works.',
  ],
  [
    14,
    'Convert error into a command',
    'Each degree of error requests kp degrees of rudder. At 0.6 gain, 15° gives 9° to starboard. Change kp to 0.25. Predict the rise time before you press Build & Run. Compare the measured peak and settling time in the graph.',
  ],
  [
    15,
    'Move the rudder',
    'setRudder takes degrees in this file. The servo clips the request at ±30°, then lags behind it. Water flowing over the fin turns the hull. Replace rudder with 0 and rebuild. If the heading stays flat, explain why the motor can still drive forward.',
  ],
  [
    5,
    'Run a sea trial',
    'Restore the rudder command. Set target to 180.0 and rebuild. The initial request is 63°, so expect saturation. Record a run, then try a lower gain. Assess checks the worst error in the last five seconds from two starts. Aim below 4°.',
  ],
  [
    11,
    'Accept waypoint commands',
    'To follow changing commands after this experiment, replace target - heading with auv.getTargetHeading() - heading. In this exercise main.cpp supplies target. Later navigation.cpp supplies the desired bearing before your controller runs. Build depth and speed control before the Alpha route.',
  ],
]
