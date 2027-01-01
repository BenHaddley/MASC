#pragma once
#include <cmath>
#include <algorithm>
struct Vehicle {
    double heading = 75, rate = 0, rudder = 0;
    double getHeading() const { return heading; }
    void setRudder(double command) {
        rudder = std::clamp(command, -30., 30.);
    }
    void step() {
        rate += (rudder - rate) * 0.05 / 2;
        heading = std::fmod(heading + rate*0.05 + 360,360);
    }
};
void update(Vehicle& auv);
