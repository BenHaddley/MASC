#include "angle.hpp"
#include <cassert>
#include <iostream>
int main() {
    assert(elevation(1000,100,100,1480,0) == 0);
    assert(std::isnan(elevation(100000,100,100)));
    std::cout << elevation(1000,100,100) << " degrees\n";
}
