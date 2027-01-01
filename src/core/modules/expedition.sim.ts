// The model behind the final expedition. It is in the download, so the project runs on any computer.
export const vehicle = String.raw`#pragma once
// Nautilus for the final expedition. A simple teaching model, not a real vehicle's figures.
// Yaw matches the heading lesson: 0.18 s rudder lag, up to 42 degrees per second, 0.78 s yaw lag.
// Speed is held at 1.5 m/s and the position is taken as known. Time moves in steps of 0.05 s.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <deque>
#include <functional>
#include <iomanip>
#include <iostream>
#include <limits>
#include <map>
#include <memory>
#include <numeric>
#include <sstream>
#include <string>
#include <utility>
#include <vector>
#include "revision.hpp"

// Your own code from earlier lessons. Each file has its own space, so names in one cannot clash with another.
namespace steering {
#include "steer.cpp"
}
namespace ranging {
#include "range.cpp"
}
namespace aiming {
#include "bearing.cpp"
}
namespace turning {
#include "turn.cpp"
}
using aiming::bearingTo;    // degrees from north to a point
using ranging::distanceTo;  // metres to a point
using steering::rudder;     // commanded and measured heading to a rudder command
using turning::turnTo;      // the short way round, from -180 to 180

struct Waypoint {
  double east;
  double north;
};
// What the thermometer gave. When valid is false, value means nothing.
struct Reading {
  bool valid;
  double value;
};
// The water as a function of position. Your code is never given this.
using Water = std::function<double(double, double)>;

class Vehicle {
 public:
  Vehicle(std::string name, Waypoint start, double heading, Water water, int seed)
      : name_(name), at_(start), heading_(heading), water_(water), noise_(seed) {}
  std::string name() const { return name_; }
  double time() const { return steps_ * dt; }
  double east() const { return at_.east; }
  double north() const { return at_.north; }
  double depth() const { return 5; }
  double heading() const { return heading_; }
  double energy() const { return 120 * time() / 3600; }  // watt-hours at 120 W
  // One step of 0.05 s with the rudder command held.
  void step(double command) {
    if (!std::isfinite(command)) command = 0;
    fin_ += dt * (std::clamp(command, -1.0, 1.0) - fin_) / 0.18;
    rate_ += dt * (42 * fin_ - rate_) / 0.78;
    heading_ = std::fmod(heading_ + dt * rate_ + 360, 360);
    const double angle = heading_ / 57.29577951;
    at_.east += dt * 1.5 * std::sin(angle);
    at_.north += dt * 1.5 * std::cos(angle);
    steps_++;
  }
  // Each reading has up to 0.15 degrees of error. Now and then the sensor gives nothing.
  Reading temperature() {
    noise_ = (noise_ * 48271LL) % 2147483647LL;
    asked_++;
    if (asked_ % 47 == 11 || asked_ % 47 == 12) return {false, 0};
    return {true, water_(at_.east, at_.north) + 0.3 * (noise_ / 2147483647.0 - 0.5)};
  }

 private:
  static constexpr double dt = 0.05;
  std::string name_;
  Waypoint at_;
  double heading_;
  Water water_;
  long long noise_;
  long steps_ = 0;
  int asked_ = 0;
  double fin_ = 0, rate_ = 0;
};
`
/** The water, the scoring and the log files. Included after the student's code, so their code cannot see the truth. */
export const judge = String.raw`#pragma once
#include "check.hpp"
#include "expedition.hpp"

namespace truth {
// The front runs roughly east to west. Warm water is south of it and cold water is north.
inline double front(double east) { return 150 + 42 * std::sin(east / 55) + 0.08 * (east - 200); }
inline double water(double east, double north) { return 13.5 - 1.5 * std::tanh((north - front(east)) / 9); }
}  // namespace truth

struct Point {
  double east;
  double north;
};
struct Line {
  std::string vehicle;
  double time, east, north, temperature;
  bool good;
};
inline std::vector<Line> lines(const std::string& log) {
  std::vector<Line> list;
  std::istringstream in(log);
  for (std::string row; std::getline(in, row);) {
    if (row.empty() || row[0] == '#' || row.rfind("vehicle", 0) == 0) continue;
    std::vector<std::string> cell;
    std::istringstream r(row);
    for (std::string c; std::getline(r, c, ',');) cell.push_back(c);
    while (cell.size() < 7) cell.push_back("");
    list.push_back({cell[0], std::atof(cell[1].c_str()), std::atof(cell[2].c_str()), std::atof(cell[3].c_str()), std::atof(cell[5].c_str()), cell[6] == "good" && !cell[5].empty()});
  }
  return list;
}
// Where the temperature passes 13.5 between one good sample and the next good one.
inline std::vector<Point> crossings(const std::vector<Line>& all) {
  std::vector<Point> found;
  std::vector<Line> list;
  for (const Line& l : all) if (l.good) list.push_back(l);
  for (std::size_t i = 1; i < list.size(); i++) {
    const Line &a = list[i - 1], &b = list[i];
    if (a.vehicle != b.vehicle || (a.temperature > 13.5) == (b.temperature > 13.5)) continue;  // exactly 13.5 counts as cold
    const double k = (13.5 - a.temperature) / (b.temperature - a.temperature);
    found.push_back({a.east + k * (b.east - a.east), a.north + k * (b.north - a.north)});
  }
  std::sort(found.begin(), found.end(), [](Point a, Point b) { return a.east < b.east; });
  return found;
}
inline double estimate(const std::vector<Point>& p, double east) {
  if (p.empty()) return 0;
  if (east <= p.front().east) return p.front().north;
  for (std::size_t i = 1; i < p.size(); i++)
    if (east <= p[i].east) return p[i - 1].north + (p[i].north - p[i - 1].north) * (east - p[i - 1].east) / std::max(1e-9, p[i].east - p[i - 1].east);
  return p.back().north;
}
// Mean distance between the estimated front and the real one, every 10 m from 20 to 380 m east.
inline double frontError(const std::vector<Point>& p) {
  double sum = 0;
  int n = 0;
  for (double e = 20; e <= 380; e += 10, n++) sum += std::fabs(estimate(p, e) - truth::front(e));
  return sum / n;
}
inline double widestGap(const std::vector<Point>& p) {
  double from = 20, most = 0;
  for (const Point& x : p) most = std::max(most, x.east - from), from = x.east;
  return std::max(most, 380 - from);
}
inline std::string header(const std::string& survey, int seed) {
  return std::string("# survey=") + survey + " revision=" + revision + " seed=" + std::to_string(seed) + "\nvehicle,time,east,north,depth,temperature,flag\n";
}
inline void keep(const std::string& name, const std::string& text) {
  std::istringstream in(text);
  for (std::string row; std::getline(in, row);) masc::notes.lines.push_back("@file|" + name + '|' + row);
}
inline std::string round1(double v) {
  std::ostringstream s;
  s << std::fixed << std::setprecision(1) << v;
  return s.str();
}
// Starts at the harbour, 20 m east and 20 m north, pointing north.
inline Vehicle nautilus(int seed) { return Vehicle("MASC-01", {20, 20}, 0, truth::water, seed); }
`
