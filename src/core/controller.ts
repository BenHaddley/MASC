// The lab uses degrees of rudder. Course simulations use a normalised command.
// Keep the actual student source intact in the checkpoint and project export.
export const vehicleHeader = `#pragma once
struct Vehicle {
  double measured, commanded;
  double fin = 0;
  double getHeading() const { return measured; }
  double getTargetHeading() const { return commanded; }
  void setRudder(double degrees) {
    fin = degrees < -30 ? -30 : degrees > 30 ? 30 : degrees;
  }
};
`
export const controllerStarter = `#include <cmath>
#include "vehicle.hpp"

constexpr double target = 90.0;
constexpr double kp = 0.6;

void update(Vehicle& auv) {
  double heading = auv.getHeading();
  // Calculate the shortest heading error.
  // The test pilot starts at target, then changes the command.
  double commanded = auv.getTargetHeading();
  double error = 20.0; // Replace this fixed estimate.

  // Calculate the rudder command in degrees.
  // Send the command to the submarine.
  auv.setRudder(12.0); // Replace this fixed demand.
}
`
export const controllerSolution = controllerStarter
  .replace('20.0; // Replace this fixed estimate.', 'std::remainder(commanded - heading, 360.0);')
  .replace('  // Send the command', '  double rudder = kp * error;\n  // Send the command')
  .replace('12.0); // Replace this fixed demand.', 'rudder);')
export function adapter(source: string) {
  // Old saves implement rudder directly. Keep that interface working.
  if (!/void\s+update\s*\(/.test(source)) return source
  return `#include <cmath>
namespace courseHeading {
${vehicleHeader.replace('#pragma once', '')}
${source.replace(/^\s*#include\s*["<](?:vehicle\.hpp|cmath)[">]\s*$/gm, '')}
}
double rudder(double commanded, double measured) {
  courseHeading::Vehicle auv{measured, commanded};
  courseHeading::update(auv);
  return auv.fin / 30.0;
}
`
}
