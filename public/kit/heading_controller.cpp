#include <cmath>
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
}
