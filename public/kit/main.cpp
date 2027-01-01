#include "vehicle.hpp"
#include <iostream>

int main() {
    Vehicle boat;
    std::cout << "time,heading,rudder\n";
    for (int i=0; i<600; ++i) {
        update(boat);
        boat.step();
        std::cout << (i+1)*0.05 << ","
                  << boat.heading << ","
                  << boat.rudder << "\n";
    }
}
