#pragma once
#include <cmath>
#include <algorithm>

// Linear sound profile c(z) = c0 + g*z. Positive depth down, launch elevation up.
// Restrict this example to a forward, monotone-in-range, non-reflecting arc.
inline double elevation(double r, double z0, double z1,
                        double c0 = 1480, double g = 0.016, double bottom = 6000) {
    if (r <= 0 || std::min(z0,z1) <= 0 || std::max(z0,z1) >= bottom ||
        c0 <= 0 || c0 + g * bottom <= 0) return NAN;
    constexpr double degrees = 180.0 / 3.141592653589793;
    if (g == 0) return std::atan2(z0-z1, r)*degrees;
    const double v = z0 + c0/g;
    const double centre = (r*r + (z1-z0)*(z1+z0+2*c0/g))/(2*r);
    if (centre > 0 && centre < r) {
        const double extreme = std::copysign(std::hypot(centre, v),v) - c0/g;
        if (extreme <= 0 || extreme >= bottom) return NAN;
    }
    return -std::atan(centre/v)*degrees;
}
