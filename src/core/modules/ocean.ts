// Module 14, Oceanographic sensing and decisions.
import type { CoreLesson } from '../lessons.ts'
const cc = String.raw
const py = String.raw
export const ocean: CoreLesson[] = [
  {
    id: 'masc-167',
    will: 'You’ll turn the three things a CTD measures into salinity and depth, and say which answers are lost when a sensor fails.',
    matters: 'This matters because salinity is worked out from three sensors, so a fault in any one of them spoils it.',
    minutes: '15–20',
    needs: ['masc-041', 'masc-055', 'masc-142'],
    success: 'Your salinity and depth match published check values, and a missing sensor removes only the answers that need it.',
    watch: 'What property of seawater does the CTD help determine? What changes for deeper deployments?',
    after: 'The manufacturer changes the housing with depth. The sensor readings still need a calculation before you can report salinity. Simulate a missing channel and see which outputs survive.',
    explain: [
      'CTD stands for conductivity, temperature and depth. The depth part is really a pressure sensor. So it measures three things: conductivity in siemens per metre, temperature in °C and pressure in decibars.',
      'Salinity and depth are derived, which means they are calculated from the measurements. They can be no better than the sensors they came from.',
      'Conductivity is how well water carries a current. Salt raises it, but so does warmth. Cool some water without changing its salt and its conductivity falls. That is why salinity needs all three measurements.',
      'The standard method is the Practical Salinity Scale of 1978. It starts from a ratio, your conductivity divided by 4.2914 S/m. That is the conductivity of standard seawater with salinity 35, at 15 °C and the surface. Practical salinity has no unit. The method is valid from −2 to 35 °C and for salinities from 2 to 42.',
      'Depth comes from pressure and latitude, because gravity changes a little with latitude. A pressure of 500 dbar at the equator is 496.65 m.',
      '`seawater.py` is a teaching copy of both published formulas. For research, people use a tested library such as GSW, which follows the newer TEOS-10 standard.',
    ],
    equation: ['R=\\frac{C}{4.2914}', 'The conductivity ratio R equals the measured conductivity C in siemens per metre, divided by 4.2914.'],
    predict: {
      ask: 'The temperature sensor stops. Conductivity and pressure still work. What can you still work out?',
      choices: [
        { text: 'Salinity and depth', why: 'Salinity needs temperature, because warm water conducts better than cold water with the same salt.' },
        { text: 'Depth only', right: true, why: 'Yes. Depth needs pressure and latitude. Salinity has lost one of its three inputs.' },
        { text: 'Salinity only', why: 'It is the other way round. Salinity needs temperature and depth does not.' },
      ],
    },
    steps: [
      'Press Run. The water has the same salt all the way down. See what the starter’s salinity does as it gets colder.',
      'Divide conductivity by 4.2914, then use `salinity(ratio, temperature, pressure)`.',
      'Use `depth(pressure, latitude)` for the depth.',
      'Leave an answer as None if any measurement it needs is None. Submit.',
    ],
    hints: [
      'Start both answers at None. Fill each one in only when everything it needs is there.',
      'Depth needs one measurement. Salinity needs three, so join three tests with and.',
      '`if conductivity is not None and temperature is not None and pressure is not None:` and then `answer["salinity"] = salinity(conductivity / 4.2914, temperature, pressure)`',
    ],
    cause: { text: 'If one missing sensor removes both answers, you are testing everything at once. For missing values, go back to', lesson: 'masc-041' },
    gained: 'You can now turn raw CTD data into salinity and depth, and know when not to.',
    task: {
      kind: 'code',
      file: 'ctd.py',
      plot: { x: 'Depth, m', y: 'Salinity, and conductivity in mS/cm', lines: ['Your salinity', 'Conductivity'] },
      extra: {
        'seawater.py': py`"""A teaching copy of two published formulas, from UNESCO Technical Papers in Marine Science 44 (1983).

For research, use a tested library such as GSW, which follows the newer TEOS-10 standard.
"""
import math


def salinity(ratio, temperature, pressure):
    """Practical salinity, PSS-78. It has no unit.

    ratio is conductivity divided by that of standard seawater, 4.2914 S/m.
    temperature is in C on today's ITS-90 scale. pressure is in dbar, 0 at the surface.
    Valid from -2 to 35 C and for salinities from 2 to 42.
    """
    t = 1.00024 * temperature   # PSS-78 was made for the older IPTS-68 scale
    rt = 0.6766097 + t * (2.00564e-2 + t * (1.104259e-4 + t * (-6.9698e-7 + t * 1.0031e-9)))
    rp = 1 + pressure * (2.070e-5 + pressure * (-6.370e-10 + pressure * 3.989e-15)) / (
        1 + t * (3.426e-2 + t * 4.464e-4) + ratio * (4.215e-1 - 3.107e-3 * t))
    root = math.sqrt(ratio / (rp * rt))
    a = (0.0080, -0.1692, 25.3851, 14.0941, -7.0261, 2.7081)
    b = (0.0005, -0.0056, -0.0066, -0.0375, 0.0636, -0.0144)
    change = (t - 15) / (1 + 0.0162 * (t - 15))
    return sum((a[i] + change * b[i]) * root ** i for i in range(6))


def depth(pressure, latitude):
    """Depth in metres. pressure is in dbar, 0 at the surface. latitude is in degrees.

    Assumes water of 0 C and salinity 35 all the way down. The error is about 2 m or less.
    """
    x = math.sin(math.radians(latitude)) ** 2
    gravity = 9.780318 * (1 + (5.2788e-3 + 2.36e-5 * x) * x) + 1.092e-6 * pressure
    return (((-1.82e-15 * pressure + 2.279e-10) * pressure - 2.2512e-5) * pressure + 9.72659) * pressure / gravity
`,
      },
      starter: py`from seawater import salinity, depth


def derive(conductivity, temperature, pressure, latitude):
    """Salinity and depth from one CTD reading. A failed sensor gives None.

    conductivity is in S/m, temperature in C, pressure in dbar and latitude in degrees.
    """
    answer = {"salinity": None, "depth": None}
    if conductivity is not None:
        answer["salinity"] = 10 * conductivity
    answer["depth"] = pressure
    return answer
`,
      solution: py`from seawater import salinity, depth


def derive(conductivity, temperature, pressure, latitude):
    """Salinity and depth from one CTD reading. A failed sensor gives None.

    conductivity is in S/m, temperature in C, pressure in dbar and latitude in degrees.
    """
    answer = {"salinity": None, "depth": None}
    if conductivity is not None and temperature is not None and pressure is not None:
        answer["salinity"] = salinity(conductivity / 4.2914, temperature, pressure)
    if pressure is not None:
        answer["depth"] = depth(pressure, latitude)
    return answer
`,
      harness: py`import math
import seawater
from check import *

derive = load('ctd.py')['derive']


def conductivity(salt, temperature, pressure):
    """What a good sensor would read, in S/m. Found by halving the gap 50 times."""
    low, high = 0.01, 2.0
    for _ in range(50):
        middle = (low + high) / 2
        if seawater.salinity(middle, temperature, pressure) < salt:
            low = middle
        else:
            high = middle
    return 4.2914 * low


# Made-up water with salinity 35 at every depth. It is 20 C at the top and 8 C at the bottom.
cast = []
for p in range(0, 201, 5):
    t = 14 - 6 * math.tanh((p - 90) / 30)
    cast.append((conductivity(35, t, p), t, p))
answers = [attempt(lambda: derive(c, t, p, -34)) for c, t, p in cast]
if all(isinstance(a, dict) and None not in a.values() for a in answers):
    for a, (c, t, p) in zip(answers, cast):
        row(a['depth'], a['salinity'], 10 * c)
    s = [a['salinity'] for a in answers]
    say(f'Conductivity falls from {10 * cast[0][0]:.1f} to {10 * cast[-1][0]:.1f} mS/cm. Your salinity runs from {min(s):.2f} to {max(s):.2f}. The water holds 35 all the way down.')
print('At the surface:', answers[0])
print('At 200 dbar:   ', answers[-1])
print('No temperature:', attempt(lambda: derive(3.9, None, 50, -34)))
if submitting():
    # Check values from the UNESCO paper. Its temperatures are on the IPTS-68 scale.
    def salt(ratio, t68, p):
        return attempt(lambda: derive(ratio * 4.2914, t68 / 1.00024, p, 0)['salinity'])

    def deep(p, latitude):
        return attempt(lambda: derive(4.0, 10.0, p, latitude)['depth'])

    expect('Standard seawater has salinity 35', salt(1, 15, 0), 35, 'Divide conductivity by 4.2914 and pass the ratio to salinity.')
    expect('Warm water at 2000 dbar', salt(1.2, 20, 2000), 37.2456, 'Pass the temperature and pressure of this reading, not fixed ones.')
    expect('Cold, fresher water at 1500 dbar', salt(0.65, 5, 1500), 27.9953, 'Use ratio, temperature, then pressure, in that order.')
    expect('Depth at 500 dbar on the equator', deep(500, 0), 496.65, 'A decibar is close to a metre but not equal to it. Use depth(pressure, latitude).', ' m')
    expect('Depth at 10000 dbar and 30 degrees', deep(10000, 30), 9712.65, 'Pass the latitude as well.', ' m')

    def lost(*reading):
        got = attempt(lambda: derive(*reading, 0))
        return sorted(k for k in got if got[k] is None) if isinstance(got, dict) else got

    expect('No conductivity loses salinity only', lost(None, 10.0, 100), ['salinity'], 'Depth does not use conductivity.')
    expect('No temperature loses salinity only', lost(4.0, None, 100), ['salinity'], 'Salinity needs temperature. Depth does not.')
    expect('No pressure loses both', lost(4.0, 10.0, None), ['depth', 'salinity'], 'Both answers use pressure.')
    expect('Zero is a real reading', lost(2.9, 0.0, 0), [], 'Test with "is not None". 0 C and 0 dbar are real measurements.')
`,
    },
  },
  {
    id: 'l19',
    will: 'You’ll make Nautilus find the steepest temperature change along its track.',
    matters: 'This matters because samples are not evenly spaced, and a big change over a long gap is not a front.',
    minutes: '15–20',
    needs: ['masc-030', 'masc-034', 'masc-045'],
    success: 'You report the middle and the gradient of the steepest step, whatever the spacing, and noise between two close samples does not fool you.',
    watch: 'Where can the glider measure water that a surface vehicle cannot reach?',
    after: 'The field team sampled both the surface and the water column. Now look for a front, a transition between water masses, using neighbouring measurements from the same depth.',
    explain: [
      'A front is a narrow zone between two bodies of water. Temperature changes slowly on each side and quickly across it. So look for the largest gradient, which is the change in temperature divided by the distance it took.',
      'Suppose one pair of samples is 1,500 m apart and differs by 1.2 °C. That is 0.8 °C per km. Another pair is 100 m apart and differs by 0.7 °C. That is 7 °C per km. The second pair has the front, although its change is smaller.',
      'The sign tells you which way the water changes. Negative means it gets colder along the track. A cold step is as much a front as a warm one, so compare sizes with `std::fabs`, and keep the sign in your answer.',
      'Very close samples cause trouble. Sensor noise of 0.05 °C over 2 m looks like 25 °C per km. If Nautilus stops, the distance is 0 and you would divide by zero. So skip any pair closer than closest metres.',
      'Report the middle of the pair as the position. The front is somewhere between the two samples, and you cannot know it more exactly than that.',
    ],
    equation: ['G=1000\\,\\frac{T_2-T_1}{x_2-x_1}', 'Gradient G in degrees Celsius per kilometre equals 1000 times the change in temperature, divided by the change in distance in metres.'],
    predict: {
      ask: 'Pair A changes by 1.2 °C over 1,500 m. Pair B changes by 0.7 °C over 100 m. Where is the front?',
      choices: [
        { text: 'Pair A, because the change is bigger', why: 'Slow warming over a long distance adds up. Per kilometre, A is only 0.8 °C.' },
        { text: 'Pair B', right: true, why: 'Yes. 0.7 °C in 100 m is 7 °C per km, almost nine times as steep.' },
        { text: 'Both are equal', why: 'Divide each change by its distance. 0.8 and 7 °C per km are far apart.' },
      ],
    },
    steps: [
      'Press Run. The dashed line steps where your code puts the front. Compare it with the steepest part of the curve.',
      'Divide each change by its distance and multiply by 1000.',
      'Skip pairs that are closer than closest.',
      'Submit. One track gets warmer, one gets colder and one has a repeated position.',
    ],
    hints: [
      'Inside the loop you have samples i − 1 and i. You need their distance apart as well as their difference.',
      'Put the sum inside `if (apart >= closest && apart > 0)`, so a repeated position is never divided.',
      '`double gradient = 1000 * (track[i].temperature - track[i - 1].temperature) / apart;`',
    ],
    cause: { text: 'If only the cooling track fails, you compared signed gradients instead of their sizes. For looping through pairs, go back to', lesson: 'masc-030' },
    gained: 'Nautilus can now find a front by itself, however unevenly it sampled.',
    task: {
      kind: 'code',
      file: 'front.cpp',
      plot: { x: 'Metres along the track', y: 'Temperature, °C', lines: ['Temperature', 'Step at your front'] },
      starter: cc`#include <cmath>
#include <vector>

struct Sample {
  double distance = 0;      // metres along the track
  double temperature = 0;   // degrees Celsius
};

struct Front {
  double distance = -1;   // middle of the steepest pair, in metres. -1 if there is none.
  double gradient = 0;    // degrees Celsius per kilometre
};

// Finds the steepest step. Pairs closer than closest metres are skipped.
Front findFront(std::vector<Sample> track, double closest) {
  Front best;
  for (int i = 1; i < (int)track.size(); i++) {
    double gradient = track[i].temperature - track[i - 1].temperature;
    if (std::fabs(gradient) > std::fabs(best.gradient)) {
      best.distance = (track[i].distance + track[i - 1].distance) / 2;
      best.gradient = gradient;
    }
  }
  return best;
}
`,
      solution: cc`#include <cmath>
#include <vector>

struct Sample {
  double distance = 0;      // metres along the track
  double temperature = 0;   // degrees Celsius
};

struct Front {
  double distance = -1;   // middle of the steepest pair, in metres. -1 if there is none.
  double gradient = 0;    // degrees Celsius per kilometre
};

// Finds the steepest step. Pairs closer than closest metres are skipped.
Front findFront(std::vector<Sample> track, double closest) {
  Front best;
  for (int i = 1; i < (int)track.size(); i++) {
    double apart = track[i].distance - track[i - 1].distance;
    if (apart >= closest && apart > 0) {
      double gradient = 1000 * (track[i].temperature - track[i - 1].temperature) / apart;
      if (std::fabs(gradient) > std::fabs(best.gradient)) {
        best.distance = (track[i].distance + track[i - 1].distance) / 2;
        best.gradient = gradient;
      }
    }
  }
  return best;
}
`,
      harness: cc`#include "check.hpp"
#include "front.cpp"

static std::vector<Sample> track(std::vector<std::pair<double, double>> points) {
  std::vector<Sample> all;
  for (auto& p : points) {
    Sample s;
    s.distance = p.first;
    s.temperature = p.second;
    all.push_back(s);
  }
  return all;
}
static std::string tell(const Front& f) {
  return f.distance == -1 ? "no front" : masc::text(f.distance) + " m, " + masc::text(std::round(f.gradient * 100) / 100) + " C per km";
}
int main() {
  using namespace masc;
  // Made-up water. It cools slowly for 3 km and has a front at 2,050 m. Nautilus samples unevenly.
  std::vector<std::pair<double, double>> points;
  for (double x : {0., 200., 400., 600., 1700., 1800., 1900., 1960., 2000., 2040., 2080., 2120., 2200., 2400., 2700., 3000.})
    points.push_back({x, std::round((17 - 0.0008 * x - 0.4 * std::tanh((x - 2050) / 50)) * 100) / 100});
  std::vector<Sample> sea = track(points);
  Front f = findFront(sea, 20);
  for (auto& s : sea) row(s.distance, s.temperature, f.distance == -1 || s.distance < f.distance ? sea.front().temperature : sea.back().temperature);
  std::cout << "Steepest step: " << tell(f) << '\n';
  say("Your front is at " + tell(f) + ". The water was made with its front at 2050 m.");
  if (!submitting()) return 0;
  auto test = [](const std::string& name, std::vector<std::pair<double, double>> p, double at, double gradient, const std::string& advice) {
    Front got = findFront(track(p), 20), want;
    want.distance = at;
    want.gradient = gradient;
    check(name, nearly(got.distance, at) && nearly(got.gradient, gradient), tell(got) + ", expected " + tell(want), advice);
  };
  check("Finds the front in the tank water", f.distance > 2000 && f.distance < 2100, tell(f), "Divide the change by the distance. A long gap is not a steep one.");
  test("A cooling front is negative", {{0, 16}, {500, 15.8}, {2000, 14.6}, {2100, 13.9}, {2600, 13.7}}, 2050, -7, "0.7 C in 100 m is steeper than 1.2 C in 1500 m. Keep the sign.");
  test("A warming front is positive", {{100, 9}, {300, 9.1}, {350, 9.6}, {950, 10.4}}, 325, 10, "0.5 C in 50 m is 10 C per km.");
  test("A cooling step can beat a warming one", {{0, 10}, {100, 11}, {200, 9}}, 150, -20, "Compare sizes with std::fabs, or a negative gradient never wins.");
  test("Noise between close samples is skipped", {{0, 12}, {1000, 12.1}, {1002, 12.15}, {1200, 12.75}}, 1101, 3.0303, "The pair 2 m apart is closer than closest, so leave it out.");
  test("A repeated position is skipped", {{0, 5}, {40, 5.2}, {40, 5.9}, {140, 6}}, 20, 5, "The distance is 0 there. Skip the pair before you divide.");
  test("A pair at exactly the limit counts", {{0, -1}, {20, -0.5}, {520, 0}}, 10, 25, "Pairs closer than 20 m are skipped. 20 m is allowed.");
  test("One sample has no front", {{300, 11}}, -1, 0, "With fewer than two samples, return a Front as it was made.");
}
`,
    },
  },
  {
    id: 'field',
    will: 'You’ll measure how fast a front is moving from two transects taken at different times.',
    matters: 'This matters because Nautilus takes 45 minutes to cross the area, and the front does not wait for it.',
    minutes: '20–25',
    needs: ['l19', 'masc-043', 'masc-053'],
    success: 'You find where and when each transect crossed the front, and use those to get its speed and predict where it will be.',
    watch: 'In the satellite picture, what do red and blue stand for, and how does the speaker recognise a front?',
    after: 'The satellite sees the whole area at once. Nautilus sees one place at a time, so the time of every sample matters.',
    explain: [
      'A transect is a straight run with samples along it. It looks like a picture of the water, but its two ends were measured at different times. A front that moves during the run has to be handled with care.',
      'Pick a level halfway between the two bodies of water. The front is where temperature passes that level. It usually falls between two samples, so draw a straight line between them. If temperature goes from 14 to 16 °C and the level is 14.5, the crossing is a quarter of the way along. The same quarter gives the time.',
      'Do this for both transects. Speed is the change in crossing position divided by the change in crossing time. Say the first crossing is at 1,000 m at 600 s and the second is at 1,300 m at 3,600 s. Then the speed is 300 ÷ 3,000 = 0.1 m/s.',
      'Do not use the start times of the transects. Nautilus may reach the front early in one and late in the other.',
      'This assumes the front keeps a steady speed between the two runs. It gives only the speed along the track. A front crossing at an angle would need a second track.',
    ],
    equation: ['c=\\frac{x_2-x_1}{t_2-t_1}', 'Front speed c in metres per second equals the change in crossing position divided by the change in crossing time.'],
    predict: {
      ask: 'Nautilus runs east along a line and comes straight back. It meets the front early in one run and late in the other. Which times do you use?',
      choices: [
        { text: 'The start time of each run', why: 'The front was met early in one run and late in the other. The start times miss that difference.' },
        { text: 'The time each run crossed the front', right: true, why: 'Yes. The position and the time must belong to the same moment.' },
        { text: 'The time halfway through each run', why: 'That is right only if the front was exactly halfway both times.' },
      ],
    },
    steps: [
      'Press Run. The two curves are the same front at different times. Compare your speed with the true one in the caption.',
      'In `crossing`, work out how far between samples a and b the level is. Use that share for both the distance and the time.',
      'Make `position_at` carry the front forward from the second crossing at the speed you found.',
      'Submit. It includes a front that does not move, one that goes back and one that was never crossed.',
    ],
    hints: [
      'The share is `(level - a["temperature"]) / (b["temperature"] - a["temperature"])`. It is between 0 and 1.',
      'A value part of the way from a to b is `a["time"] + part * (b["time"] - a["time"])`. Distance works the same way.',
      '`return second_crossing["distance"] + speed * (time - second_crossing["time"])`',
    ],
    cause: { text: 'If the speed is close but never right, the time still comes from the start of the run. For adding a movement to a position, go back to', lesson: 'masc-053' },
    gained: 'You can now say where a front will be by the time Nautilus gets back to it.',
    task: {
      kind: 'code',
      file: 'moving.py',
      plot: { x: 'Metres east', y: 'Temperature, °C', lines: ['First run', 'Second run'] },
      starter: py`# A row looks like {"distance": 1200, "time": 800, "temperature": 15.2}.
# distance is metres east along the line and time is in seconds.

def crossing(rows, level):
    """Where and when temperature passed level, or None if it never did."""
    for i in range(1, len(rows)):
        a = rows[i - 1]
        b = rows[i]
        low = min(a["temperature"], b["temperature"])
        high = max(a["temperature"], b["temperature"])
        if low <= level <= high and low < high:
            return {"distance": b["distance"], "time": rows[0]["time"]}
    return None


def front_speed(first, second, level):
    """Speed of the front in m/s, positive east. None if it cannot be found."""
    a = crossing(first, level)
    b = crossing(second, level)
    if a is None or b is None or a["time"] == b["time"]:
        return None
    return (b["distance"] - a["distance"]) / (b["time"] - a["time"])


def position_at(first, second, level, time):
    """Where the front should be at this time, in metres east."""
    speed = front_speed(first, second, level)
    if speed is None:
        return None
    second_crossing = crossing(second, level)
    return second_crossing["distance"]
`,
      solution: py`# A row looks like {"distance": 1200, "time": 800, "temperature": 15.2}.
# distance is metres east along the line and time is in seconds.

def crossing(rows, level):
    """Where and when temperature passed level, or None if it never did."""
    for i in range(1, len(rows)):
        a = rows[i - 1]
        b = rows[i]
        low = min(a["temperature"], b["temperature"])
        high = max(a["temperature"], b["temperature"])
        if low <= level <= high and low < high:
            part = (level - a["temperature"]) / (b["temperature"] - a["temperature"])
            return {
                "distance": a["distance"] + part * (b["distance"] - a["distance"]),
                "time": a["time"] + part * (b["time"] - a["time"]),
            }
    return None


def front_speed(first, second, level):
    """Speed of the front in m/s, positive east. None if it cannot be found."""
    a = crossing(first, level)
    b = crossing(second, level)
    if a is None or b is None or a["time"] == b["time"]:
        return None
    return (b["distance"] - a["distance"]) / (b["time"] - a["time"])


def position_at(first, second, level, time):
    """Where the front should be at this time, in metres east."""
    speed = front_speed(first, second, level)
    if speed is None:
        return None
    second_crossing = crossing(second, level)
    return second_crossing["distance"] + speed * (time - second_crossing["time"])
`,
      harness: py`import math
from check import *

mine = load('moving.py')
crossing, front_speed, position_at = mine['crossing'], mine['front_speed'], mine['position_at']


def water(distance, time, at, speed):
    """Made-up water. A front from 14 to 16 C that starts at a given place and moves steadily."""
    return 15 + math.tanh((distance - at - speed * time) / 150)


def run(start, east, at, speed, length=4000, step=50, pace=1.5):
    """One transect at a steady pace. It starts at 0 going east, or at the far end going west."""
    rows = []
    for i in range(length // step + 1):
        x = i * step if east else length - i * step
        t = start + i * step / pace
        rows.append({'distance': x, 'time': t, 'temperature': water(x, t, at, speed)})
    return rows


# East along the line, then straight back. The front starts at 1,200 m and moves east at 0.12 m/s.
first, second = run(0, True, 1200, 0.12), run(2700, False, 1200, 0.12)
for a, b in zip(first, reversed(second)):
    row(a['distance'], a['temperature'], b['temperature'])
got = attempt(lambda: front_speed(first, second, 15))
where = attempt(lambda: position_at(first, second, 15, 7200))
print('First crossing: ', attempt(lambda: crossing(first, 15)))
print('Second crossing:', attempt(lambda: crossing(second, 15)))
print('Speed:', got)
if isinstance(got, float) and isinstance(where, (int, float)):
    say(f'You measured {got:.3f} m/s and the true speed is 0.120 m/s. You put the front at {where:.0f} m after two hours. It will be at {1200 + 0.12 * 7200:.0f} m.')
if submitting():
    def near(name, got, want, by, advice, unit):
        ok = isinstance(got, (int, float)) and abs(got - want) <= by
        check(name, ok, f'{got:.3f}{unit}, expected {want}{unit}' if isinstance(got, (int, float)) else f'{got}, expected {want}{unit}', advice)

    def rows(*points):
        return [{'distance': d, 'time': t, 'temperature': v} for d, t, v in points]

    expect('A crossing between two samples', attempt(lambda: crossing(rows((0, 0, 14.0), (100, 50, 16.0)), 14.5)), {'distance': 25, 'time': 12.5}, 'The level is a quarter of the way, so take a quarter of the distance and of the time.')
    expect('A crossing where the water gets colder', attempt(lambda: crossing(rows((900, 10, 16.5), (800, 30, 16.0), (700, 50, 12.0)), 15)), {'distance': 775, 'time': 35}, 'The same share works when temperature falls and when distance falls.')
    near('Speed from a run out and a run back', got, 0.12, 0.002, 'Use the time of each crossing, not the start of the run.', ' m/s')
    near('A front moving west is negative', attempt(lambda: front_speed(run(500, True, 3000, -0.08), run(6000, True, 3000, -0.08), 15)), -0.08, 0.002, 'Later position minus earlier position, divided by the time between.', ' m/s')
    near('A still front has no speed', attempt(lambda: front_speed(run(0, True, 700, 0), run(2700, False, 700, 0), 15)), 0, 0.002, 'Both crossings are at 700 m. Interpolate so that the sample spacing does not matter.', ' m/s')
    near('Where the front will be', where, 2064, 15, 'Start from the second crossing and add speed times the time since then.', ' m')
    near('Where the front was', attempt(lambda: position_at(run(500, True, 3000, -0.08), run(6000, True, 3000, -0.08), 15, 0)), 3000, 15, 'An earlier time gives a negative step, which is fine.', ' m')
    flat = rows((0, 0, 14.0), (100, 60, 14.1), (200, 120, 14.0))
    expect('No crossing gives no speed', [attempt(lambda: crossing(flat, 15)), attempt(lambda: front_speed(first, flat, 15)), attempt(lambda: position_at(first, flat, 15, 100))], [None, None, None], 'If a run never passes the level, every answer is None.')
`,
    },
  },
  {
    id: 'l20',
    will: 'You’ll measure what smoothing does to the position of a front and to how well a model fits it.',
    matters: 'This matters because smoothing makes a fit look better without telling you any more about the water.',
    minutes: '20–25',
    needs: ['masc-046', 'field'],
    success: 'Your filter does not move the front, and your report gives the shift in metres and the error against the raw readings.',
    watch: 'Which variable is the response? What does a scatter plot let the analyst check before fitting a line?',
    after: 'Here temperature is the response and position is the input. A fit can follow a smoothed curve well and still move the estimated front. Use the raw readings as a separate check.',
    explain: [
      'To fit a model is to choose the numbers that make it match the data best. Here the model is a step. It is one temperature on the left, another on the right, with a boundary between them.',
      'The gap between a reading and the model is a residual. Least squares picks the boundary with the smallest sum of squared residuals. `fit_step` does this for you by trying every boundary.',
      'On the vehicle, a moving mean could use only past readings, so it was late. With 25 m between samples and a window of 15, being 7 samples late moves the front 175 m. Afterwards you have the whole log, so you can centre the window on each reading, with as many after it as before it. That removes the delay.',
      'Judge the fit with the root mean square error. Square the residuals, take their mean, then take the square root. The answer is in °C.',
      'Measure it against the raw readings. Against the smoothed values it usually looks smaller, because smoothing has removed the noise you are trying to measure. The sensor is no better than it was.',
      'A wide window also hides narrow features, so report the window you used.',
    ],
    equation: ['E=\\sqrt{\\frac{1}{n}\\sum_{i=1}^{n}(T_i-m_i)^2}', 'The error E is the square root of the mean of the squared gaps between each raw reading T and the model m.'],
    predict: {
      ask: 'You smooth the data, and the error between the model and the smoothed data halves. What does that tell you about the front?',
      choices: [
        { text: 'You know its position twice as well', why: 'The readings are the same as before. Only the noise you can see has gone.' },
        { text: 'Very little, because you removed the noise before measuring it', right: true, why: 'Yes. Compare the model with the raw readings to see how well it really fits.' },
        { text: 'The front is narrower', why: 'Smoothing makes a front look wider, because it mixes readings from both sides.' },
      ],
    },
    steps: [
      'Press Run. The smooth line is late, so the front is put in the wrong place. Read the shift and the error for each window.',
      'In `smooth`, centre the window. Use half before i and half after it, and as many as there are near the ends.',
      'In `report`, work out shift by fitting the raw readings as well.',
      'Measure error against raw. Submit.',
    ],
    hints: [
      'With a window of 5, half is 2. The slice runs from i − 2 to i + 2, and a slice stops before its second number.',
      '`half = window // 2` divides and drops the fraction. Use `values[max(0, i - half):i + half + 1]`.',
      '`shift = fit["at"] - fit_step(distance, raw)["at"]`, and in the error line use raw in place of values.',
    ],
    cause: { text: 'If the shift grows with the window, the window still looks only backwards. For moving means, go back to', lesson: 'masc-046' },
    gained: 'You can now say what your filter did to the answer, in metres and degrees.',
    task: {
      kind: 'code',
      file: 'fit.py',
      plot: { x: 'Metres along the track', y: 'Temperature, °C', lines: ['Smoothed', 'Raw'] },
      extra: {
        'stepfit.py': py`"""Fits a step to readings by least squares. A small teaching version."""


def fit_step(distance, values):
    """Tries a boundary in every gap and keeps the one with the smallest sum of squares.

    Returns {"at": metres, "left": mean before it, "right": mean after it}.
    """
    best = None
    for k in range(1, len(values)):
        left = sum(values[:k]) / k
        right = sum(values[k:]) / (len(values) - k)
        squares = sum((v - left) ** 2 for v in values[:k]) + sum((v - right) ** 2 for v in values[k:])
        if best is None or squares < best[0] - 1e-9:
            best = (squares, {"at": (distance[k - 1] + distance[k]) / 2, "left": left, "right": right})
    return best[1]
`,
      },
      starter: py`import math
from stepfit import fit_step


def smooth(values, window):
    """Moving mean. window is an odd number of readings."""
    result = []
    for i in range(len(values)):
        part = values[max(0, i - window + 1):i + 1]
        result.append(sum(part) / len(part))
    return result


def report(distance, raw, window):
    """Fits a step to the smoothed readings and says what smoothing changed."""
    values = smooth(raw, window)
    fit = fit_step(distance, values)
    model = [fit["left"] if d < fit["at"] else fit["right"] for d in distance]
    shift = 0
    error = math.sqrt(sum((v - m) ** 2 for v, m in zip(values, model)) / len(model))
    return {"at": fit["at"], "shift": shift, "error": error}
`,
      solution: py`import math
from stepfit import fit_step


def smooth(values, window):
    """Moving mean. window is an odd number of readings."""
    half = window // 2
    result = []
    for i in range(len(values)):
        part = values[max(0, i - half):i + half + 1]
        result.append(sum(part) / len(part))
    return result


def report(distance, raw, window):
    """Fits a step to the smoothed readings and says what smoothing changed."""
    values = smooth(raw, window)
    fit = fit_step(distance, values)
    model = [fit["left"] if d < fit["at"] else fit["right"] for d in distance]
    shift = fit["at"] - fit_step(distance, raw)["at"]
    error = math.sqrt(sum((v - m) ** 2 for v, m in zip(raw, model)) / len(model))
    return {"at": fit["at"], "shift": shift, "error": error}
`,
      harness: py`from check import *

mine = load('fit.py')
smooth, report = mine['smooth'], mine['report']


class Dice:
    """A small generator with a fixed seed, so every computer gets the same noise."""
    def __init__(self, seed):
        self.s = seed

    def next(self):
        self.s = (self.s * 1664525 + 1013904223) % 2 ** 32
        return (self.s >> 8) / 2 ** 24

    def noise(self, size):
        return size * (sum(self.next() for _ in range(12)) - 6)


# Made-up water. It is 14 C, then 16 C from 987.5 m, with sensor noise of 0.4 C.
dice = Dice(4)
distance = [25 * i for i in range(80)]
raw = [(14 if i < 40 else 16) + dice.noise(0.4) for i in range(80)]
results = {w: attempt(lambda: report(distance, raw, w)) for w in (1, 5, 15, 31)}
print('Window  Front at    Shift   Error')
for w, r in results.items():
    print(f'{w:6}  {r["at"]:6.1f} m  {r["shift"]:5.1f} m  {r["error"]:.3f} C' if isinstance(r, dict) else f'{w:6}  {r}')
line = attempt(lambda: smooth(raw, 15))
if isinstance(line, list) and len(line) == 80 and isinstance(results[15], dict):
    for d, s, v in zip(distance, line, raw):
        row(d, s, v)
    say(f'With a window of 15, your fit puts the front at {results[15]["at"]:.1f} m. The water was made with its front at 987.5 m.')
if submitting():
    def ask(d, values, window, key):
        return attempt(lambda: report(d, values, window)[key])
    expect('The window is centred', attempt(lambda: smooth([0, 0, 3, 0, 0], 3)), [0, 1, 1, 1, 0], 'The 3 should spread one place each way. Use half the window on each side.')
    expect('The ends use what there is', attempt(lambda: smooth([4, 8, 9, -1], 3)), [6, 7, 16 / 3, 4], 'Use max(0, i - half) so the slice does not start below 0.')
    expect('A window of 1 changes nothing', attempt(lambda: smooth([2, -5, 7], 1)), [2, -5, 7], 'Half of 1 is 0, so each slice holds one reading.')
    step = [10.0] * 20 + [13.0] * 20
    place = [50 * i for i in range(40)]
    expect('A wide window does not move a clean front', ask(place, step, 9, 'at'), 975, 'Readings from both sides should balance. Look at where the slice starts and ends.', ' m')
    # Four readings, worked by hand. With a window of 3 the smooth values are 11, 14, 18 and 21.
    hand = [10.0, 12.0, 20.0, 22.0]
    expect('Error with no smoothing', ask([0, 10, 20, 30], hand, 1, 'error'), 1, 'The model is 11 then 21, so every residual is 1.', ' C')
    expect('Error is measured against the raw readings', ask([0, 10, 20, 30], hand, 3, 'error'), 1.8028, 'The model is 12.5 then 19.5. Compare it with 10, 12, 20 and 22.', ' C')
    # One warm spike pulls the raw boundary. Smoothing spreads the spike and moves the boundary.
    spike = [0.0, 0.0, 0.0, 0.0, 0.0, 5.0, 0.0, 2.0, 2.0, 2.0]
    expect('Shift is smoothed minus raw', ask([10 * i for i in range(10)], spike, 3, 'shift'), -10, 'Fit the raw readings too, and take that position away.', ' m')
    expect('No smoothing gives no shift', ask(distance, raw, 1, 'shift'), 0, 'With a window of 1 the two fits are the same.', ' m')
`,
    },
  },
  {
    id: 'l14',
    will: 'You’ll make Nautilus flag unusual water first, and name it only when the evidence fits.',
    matters: 'This matters because noticing something and knowing what it is are two answers, and a wrong name can send the mission the wrong way.',
    minutes: '20–25',
    needs: ['masc-026', 'masc-027', 'masc-167'],
    success: 'Warm, cold, fresh and salty water are all flagged. Only two patterns get a name, the rest are Unknown, and all four results are counted.',
    watch: 'Which box of the table counts the patients who had heart disease but were told they did not?',
    after: 'The clip sorts patients. You’ll sort patches of water, and the same four boxes tell you how well the flag works.',
    explain: [
      'Detection asks whether this water differs from usual. Classification asks what it is. Do them in that order.',
      'The flag compares a reading with the usual water. It goes up if temperature differs by 0.5 °C or more, or salinity by 0.25 or more, in either direction. If usual is 15 °C and 35, then water at 14.4 °C and 35 is flagged.',
      'A name needs more evidence. In this made-up area, water that is at least 0.25 fresher is a river plume. Water that is at least 0.5 °C colder and at least 0.25 saltier is upwelling, which is deep water rising. Other seas need other rules.',
      'Anything else that was flagged is Unknown. That is a useful answer. It tells the scientist where to look again.',
      'If the salinity sensor fails, its reading is nan, which means not a number. Every comparison with nan is false. Cold water is still flagged by its temperature, but it has lost its second clue, so it stays Unknown.',
      'Later, water samples show what was really there. Count four results: found, missed, false alarms, and quiet when nothing was there.',
    ],
    predict: {
      ask: 'The water is 2 °C warmer than usual and the salinity is normal. What should Nautilus report?',
      choices: [
        { text: 'Nothing, because it matches no named feature', why: 'It is clearly unusual. If you drop it, nobody will know it was there.' },
        { text: 'Flagged, and Unknown', right: true, why: 'Yes. Something is there, and the evidence does not say what.' },
        { text: 'A river plume, because that is the most common', why: 'A plume is fresher and this water is not. A guess looks the same as a finding in the log.' },
      ],
    },
    steps: [
      'Press Run. Read the list of samples. Some unusual water is not flagged, and everything flagged gets the same name.',
      'Make `flag` notice a change in either direction, in temperature or salinity.',
      'In `identify`, return Nothing, RiverPlume, Upwelling or Unknown.',
      'Finish `score` so that every sample adds to one of the four counts. Submit.',
    ],
    hints: [
      '`std::fabs(now.temperature - usual.temperature) >= 0.5` is true for warmer and for colder water.',
      'In `identify`, deal with unflagged water first. Then test each pattern. Return Unknown on the last line.',
      'In `score`, there are four cases: flagged and real, real only, flagged only, and neither. Use if, else if and else.',
    ],
    cause: { text: 'If cold water is never flagged, the difference is negative and you have not used std::fabs. For joining tests, go back to', lesson: 'masc-026' },
    gained: 'Nautilus can now say that something is there without pretending to know what it is.',
    task: {
      kind: 'code',
      file: 'detect.cpp',
      starter: cc`#include <cmath>
#include <vector>

struct Water {
  double temperature = 0;   // degrees Celsius
  double salinity = 0;      // practical salinity, no unit
};

enum class Kind { Nothing, Unknown, RiverPlume, Upwelling };

// True if this water differs from usual by 0.5 C or more, or by 0.25 or more in salinity.
bool flag(Water now, Water usual) {
  return now.temperature - usual.temperature >= 0.5;
}

// What the water is. Unknown means flagged, but it fits no pattern.
Kind identify(Water now, Water usual) {
  if (flag(now, usual)) {
    return Kind::RiverPlume;
  }
  return Kind::Nothing;
}

struct Score {
  int found = 0;         // flagged, and really there
  int missed = 0;        // really there, but not flagged
  int falseAlarms = 0;   // flagged, but nothing there
  int quiet = 0;         // not flagged, and nothing there
};

// Both lists have one entry for each sample.
Score score(std::vector<bool> flagged, std::vector<bool> real) {
  Score s;
  for (int i = 0; i < (int)real.size(); i++) {
    if (flagged[i] && real[i]) {
      s.found = s.found + 1;
    } else {
      s.missed = s.missed + 1;
    }
  }
  return s;
}
`,
      solution: cc`#include <cmath>
#include <vector>

struct Water {
  double temperature = 0;   // degrees Celsius
  double salinity = 0;      // practical salinity, no unit
};

enum class Kind { Nothing, Unknown, RiverPlume, Upwelling };

// True if this water differs from usual by 0.5 C or more, or by 0.25 or more in salinity.
bool flag(Water now, Water usual) {
  return std::fabs(now.temperature - usual.temperature) >= 0.5 || std::fabs(now.salinity - usual.salinity) >= 0.25;
}

// What the water is. Unknown means flagged, but it fits no pattern.
Kind identify(Water now, Water usual) {
  if (!flag(now, usual)) {
    return Kind::Nothing;
  }
  if (usual.salinity - now.salinity >= 0.25) {
    return Kind::RiverPlume;
  }
  if (usual.temperature - now.temperature >= 0.5 && now.salinity - usual.salinity >= 0.25) {
    return Kind::Upwelling;
  }
  return Kind::Unknown;
}

struct Score {
  int found = 0;         // flagged, and really there
  int missed = 0;        // really there, but not flagged
  int falseAlarms = 0;   // flagged, but nothing there
  int quiet = 0;         // not flagged, and nothing there
};

// Both lists have one entry for each sample.
Score score(std::vector<bool> flagged, std::vector<bool> real) {
  Score s;
  for (int i = 0; i < (int)real.size(); i++) {
    if (flagged[i] && real[i]) {
      s.found = s.found + 1;
    } else if (real[i]) {
      s.missed = s.missed + 1;
    } else if (flagged[i]) {
      s.falseAlarms = s.falseAlarms + 1;
    } else {
      s.quiet = s.quiet + 1;
    }
  }
  return s;
}
`,
      harness: cc`#include "check.hpp"
#include "detect.cpp"
#include <limits>

static Water at(double temperature, double salinity) {
  Water w;
  w.temperature = temperature;
  w.salinity = salinity;
  return w;
}
static std::string word(Kind k) {
  return k == Kind::Nothing ? "Nothing" : k == Kind::Unknown ? "Unknown" : k == Kind::RiverPlume ? "RiverPlume" : "Upwelling";
}
static std::string tell(const Score& s) {
  using masc::text;
  return "found " + text(s.found) + ", missed " + text(s.missed) + ", false alarms " + text(s.falseAlarms) + ", quiet " + text(s.quiet);
}
int main() {
  using namespace masc;
  const double nan = std::numeric_limits<double>::quiet_NaN();
  const Water usual = at(15, 35);
  // Made-up samples. real says whether a later water sample found something there.
  struct Case { Water w; bool real; };
  std::vector<Case> log = {{at(15.1, 35), false}, {at(15.2, 33.5), true}, {at(13.8, 35.5), true}, {at(17, 35), true}, {at(14.9, 35.1), false}, {at(15.6, 35), false}, {at(14.7, 35.1), true}, {at(13.9, nan), true}};
  std::vector<bool> flagged, real;
  int named = 0, up = 0;
  for (auto& c : log) {
    bool f = flag(c.w, usual);
    Kind k = identify(c.w, usual);
    flagged.push_back(f);
    real.push_back(c.real);
    up += f;
    named += k == Kind::RiverPlume || k == Kind::Upwelling;
    std::cout << c.w.temperature << " C, salinity " << (std::isnan(c.w.salinity) ? "failed" : text(c.w.salinity)) << ": " << (f ? "flagged, " : "not flagged, ") << word(k) << '\n';
  }
  std::cout << up << " flagged, " << named << " named\nAgainst the water samples: " << tell(score(flagged, real)) << '\n';
  if (!submitting()) return 0;
  const Water sea = at(20, 34);
  auto flags = [&](const std::string& name, std::vector<Water> all, bool want, const std::string& advice) {
    int n = 0;
    for (auto& w : all) n += flag(w, sea);
    check(name, n == (want ? (int)all.size() : 0), text(n) + " of " + text(all.size()) + " flagged", advice);
  };
  flags("Warm and cold water are flagged", {at(21, 34), at(18, 34)}, true, "Colder water gives a negative difference. Use std::fabs.");
  flags("Fresh and salty water are flagged", {at(20, 33), at(20, 34.75)}, true, "Test salinity as well, in both directions.");
  flags("Exactly on the limit is flagged", {at(20.5, 34), at(19.5, 34), at(20, 34.25), at(20, 33.75)}, true, "0.5 or more means >=.");
  flags("Ordinary water is not flagged", {at(20, 34), at(20.4, 34.2), at(19.6, 33.8)}, false, "Small changes are normal. Keep both limits.");
  auto is = [&](const std::string& name, Water w, Kind want, const std::string& advice) {
    Kind got = identify(w, sea);
    check(name, got == want, word(got) + ", expected " + word(want), advice);
  };
  is("Fresher water is a river plume", at(20.1, 31), Kind::RiverPlume, "At least 0.25 fresher than usual.");
  is("Colder and saltier water is upwelling", at(17, 34.5), Kind::Upwelling, "Both clues must fit.");
  is("Warm water with normal salinity is unknown", at(23, 34), Kind::Unknown, "It is flagged and fits neither pattern.");
  is("Cold water with normal salinity is unknown", at(17, 34.1), Kind::Unknown, "Upwelling needs saltier water as well.");
  is("A failed salinity sensor leaves it unknown", at(17, nan), Kind::Unknown, "Temperature still raises the flag. Write each pattern as a test that must be true.");
  is("Ordinary water is nothing", at(20.2, 34.1), Kind::Nothing, "Return Nothing when the flag is down.");
  Score s = score({true, true, false, false, true, false, false, true, true}, {true, false, true, false, false, false, false, true, false});
  check("All four results are counted", s.found == 2 && s.missed == 1 && s.falseAlarms == 3 && s.quiet == 3, tell(s) + ", expected 2, 1, 3 and 3", "Each sample belongs in one box. A miss is real and not flagged.");
}
`,
    },
  },
  {
    id: 'queue',
    will: 'You’ll measure how long observations wait for a classifier when Nautilus starts sampling faster.',
    matters: 'This matters because a classifier that falls behind gives answers about water Nautilus has already left.',
    minutes: '15–20',
    needs: ['masc-029', 'masc-154', 'l14'],
    success: 'Your waiting times are right for steady, crowded and uneven arrivals, and you can say when the classifier cannot keep up.',
    watch: 'Which rate counts arrivals and which counts the work finished in a second?',
    after: 'Each new image is an arrival. If the classifier processes fewer per second than the camera produces, the backlog grows.',
    explain: [
      'The classifier needs a fixed time for each observation, here 30 s. It does one at a time, in order. An observation that arrives while it is busy has to wait.',
      'An observation starts when it has arrived and the classifier is free, whichever is later. Its wait is the start time minus the arrival time. The classifier is then busy until 30 s after that start.',
      'Say three arrive at 0, 10 and 20 s. The first starts at once. The second starts at 30 s, so it waits 20 s. The third starts at 60 s and waits 40 s.',
      'Utilisation is the share of time the classifier is busy. It is the arrival rate times the time for each one. One a minute at 30 s each is 0.5. Three a minute is 1.5, which is more work than there is time for. Above 1 the wait keeps growing for as long as the rate lasts.',
      'When the rate drops again the backlog does not vanish. It clears only as fast as the spare time allows.',
      'You know this from a router queue. The difference is that a router drops packets when its buffer is full. This queue has no limit, so nothing is lost and everything is late.',
    ],
    equation: ['\\rho=\\lambda s', 'Utilisation rho equals the arrival rate lambda times the service time s, in matching units of time.'],
    predict: {
      ask: 'Nautilus sends three observations a minute for ten minutes. Each takes 30 s. Then it drops to one a minute. When is the wait longest?',
      choices: [
        { text: 'In the middle of the busy ten minutes', why: 'The backlog is still growing then. Every minute adds more work than the classifier can do.' },
        { text: 'At the end of the busy ten minutes', right: true, why: 'Yes. The wait grows until the rate drops, then it starts to shrink.' },
        { text: 'It is always 30 s', why: 'That is the time to classify one. Waiting comes before it and depends on who is ahead.' },
      ],
    },
    steps: [
      'Press Run. The starter begins each one as soon as the last is done, even if it has not arrived yet. Look at what that does to the waiting time.',
      'In `waits`, start each one at the later of its arrival and the moment the classifier is ready.',
      'In `utilisation`, change the service time into minutes and multiply it by the rate.',
      'Submit. One test compares your average with a published formula.',
    ],
    hints: [
      'ready holds the time the classifier becomes free. That can be before the next observation arrives.',
      'Set start to the arrival. If ready is later, set start to ready.',
      '`double start = arrivals[i]; if (ready > start) { start = ready; }` goes before the push_back. The other one is `return perMinute * service / 60;`',
    ],
    cause: { text: 'If a quiet gap does not clear the wait, you start at ready even when it is in the past. For stepping through a list, go back to', lesson: 'masc-029' },
    gained: 'You can now tell how late the classifier will be before you raise the sampling rate.',
    task: {
      kind: 'code',
      file: 'backlog.cpp',
      plot: { x: 'Minutes', y: 'Wait, s', lines: ['Your waiting time', 'Time to classify one'] },
      starter: cc`#include <vector>

// How long each observation waits before the classifier starts on it.
// arrivals are in seconds, in order. service is the seconds needed for each one.
std::vector<double> waits(std::vector<double> arrivals, double service) {
  std::vector<double> all;
  double ready = 0;   // when the classifier is next free
  for (int i = 0; i < (int)arrivals.size(); i++) {
    double start = ready;
    all.push_back(start - arrivals[i]);
    ready = start + service;
  }
  return all;
}

// The share of time the classifier is busy. Above 1 it cannot keep up.
// perMinute is arrivals a minute. service is in seconds.
double utilisation(double perMinute, double service) {
  return perMinute / service;
}
`,
      solution: cc`#include <vector>

// How long each observation waits before the classifier starts on it.
// arrivals are in seconds, in order. service is the seconds needed for each one.
std::vector<double> waits(std::vector<double> arrivals, double service) {
  std::vector<double> all;
  double ready = 0;   // when the classifier is next free
  for (int i = 0; i < (int)arrivals.size(); i++) {
    double start = arrivals[i];
    if (ready > start) {
      start = ready;
    }
    all.push_back(start - arrivals[i]);
    ready = start + service;
  }
  return all;
}

// The share of time the classifier is busy. Above 1 it cannot keep up.
// perMinute is arrivals a minute. service is in seconds.
double utilisation(double perMinute, double service) {
  return perMinute * service / 60;
}
`,
      harness: cc`#include "check.hpp"
#include "backlog.cpp"

// A small generator with a fixed seed, so every computer gets the same arrivals.
struct Dice {
  unsigned s;
  double next() { s = s * 1664525u + 1013904223u; return (s >> 8) / 16777216.0; }
};
static std::string list(const std::vector<double>& v) {
  std::string s;
  for (double x : v) s += (s.empty() ? "" : ", ") + masc::text(x);
  return s.empty() ? "nothing" : s + " s";
}
// The average wait for arrivals at random moments, over a long run.
static double average(double perMinute, double service) {
  Dice dice{77};
  std::vector<double> arrivals;
  double t = 0;
  for (int i = 0; i < 40000; ++i) {
    t += -std::log(1 - dice.next()) * 60 / perMinute;
    arrivals.push_back(t);
  }
  double sum = 0;
  for (double w : waits(arrivals, service)) sum += w;
  return sum / 40000;
}
int main() {
  using namespace masc;
  // One a minute for 10 minutes, three a minute for 10, then one a minute for 20.
  std::vector<double> arrivals;
  for (int i = 0; i < 10; ++i) arrivals.push_back(60 * i);
  for (int i = 0; i < 30; ++i) arrivals.push_back(600 + 20 * i);
  for (int i = 0; i < 20; ++i) arrivals.push_back(1200 + 60 * i);
  std::vector<double> w = waits(arrivals, 30);
  double worst = 0, when = 0, least = 0;
  for (size_t i = 0; i < w.size() && i < arrivals.size(); ++i) {
    row(arrivals[i] / 60, w[i], 30);
    if (w[i] > worst) { worst = w[i]; when = arrivals[i] / 60; }
    least = std::min(least, w[i]);
  }
  std::cout << "Utilisation at one a minute: " << utilisation(1, 30) << "\nUtilisation at three a minute: " << utilisation(3, 30) << '\n';
  say(least < 0 ? "Some waits are negative, down to " + text(std::round(least)) + " s. Nothing can start before it arrives." : worst > 0 ? "The longest wait is " + text(std::round(worst)) + " s, for the observation at " + text(std::round(when * 10) / 10) + " minutes." : "Nothing ever waits, even when work arrives faster than it can be done.");
  if (!submitting()) return 0;
  auto test = [](const std::string& name, std::vector<double> in, double service, std::vector<double> want, const std::string& advice) {
    std::vector<double> got = waits(in, service);
    bool ok = got.size() == want.size();
    for (size_t i = 0; ok && i < got.size(); ++i) ok = nearly(got[i], want[i]);
    check(name, ok, list(got) + ", expected " + list(want), advice);
  };
  test("Widely spaced arrivals never wait", {5, 100, 200}, 30, {0, 0, 0}, "The classifier is free each time, so start at the arrival.");
  test("Close arrivals queue up", {0, 10, 20}, 30, {0, 20, 40}, "Each one starts when the one before it has finished.");
  test("Arrivals at the same moment", {50, 50, 50}, 12, {0, 12, 24}, "They are done one at a time, in order.");
  test("A quiet gap clears the wait", {0, 5, 100, 110}, 30, {0, 25, 0, 20}, "The classifier is free again before 100 s. Start at the later of arrival and ready.");
  test("No arrivals", {}, 30, {}, "An empty list should give an empty list.");
  expect("Utilisation at three a minute", utilisation(3, 30), 1.5, "", "30 s is half a minute. Multiply by the number that arrive each minute.");
  expect("Utilisation at two a minute", utilisation(2, 12), 0.4, "", "Change the service time to minutes, then multiply.");
  // Pollaczek-Khinchine formula for random arrivals and a fixed service time: wait = u s / (2 (1 - u)).
  double got = average(1.2, 30);
  check("Random arrivals agree with the published formula", std::fabs(got - 22.5) < 1.5, text(std::round(got * 10) / 10) + " s on average, the formula gives 22.5 s", "At 60% busy the average wait is 0.6 x 30 / (2 x 0.4) = 22.5 s. Check that ready carries on from one to the next.");
}
`,
    },
  },
  {
    id: 'roc',
    will: 'You’ll draw the trade-off between catching real features and raising false alarms.',
    matters: 'This matters because one threshold shows one result, and the whole curve shows what the detector can do.',
    minutes: '20–25',
    needs: ['l14', 'masc-040', 'masc-045'],
    success: 'Both rates use the right totals, the curve runs from 0, 0 to 1, 1, and it works for scores of any size.',
    watch: 'Is the curve describing a single threshold or the whole set of possible thresholds?',
    after: 'Move from screening to a front detector. Each threshold gives a different pair of rates. Measure how often the vehicle finds a real front and how often it diverts for an empty patch.',
    explain: [
      'A detector gives each patch of water a score. Patches that score at or above a threshold are flagged. A lower threshold catches more real features and more false ones.',
      'The detection rate is the share of real features that were flagged. Divide by how many real ones there are. The false alarm rate is the share of ordinary patches that were flagged. Divide by how many ordinary ones there are.',
      'Say there are 20 real features and 16 are flagged. The detection rate is 0.8. Of 80 ordinary patches 8 are flagged, so the false alarm rate is 0.1. Do not divide by the 24 flags. That answers a different question, which is how often a flag is wrong.',
      'Work out both rates at many thresholds and plot one against the other. This is an ROC curve. A threshold above every score flags nothing and gives 0, 0. The lowest score as a threshold flags everything and gives 1, 1.',
      'Guessing gives a diagonal line. The further the curve bends towards the top left, the better the detector.',
      'Use the scores themselves as thresholds, because the rates change only there. `sorted(set(scores), reverse=True)` gives each score once, highest first.',
    ],
    equation: ['P_D=\\frac{TP}{TP+FN},\\qquad P_{FA}=\\frac{FP}{FP+TN}', 'Detection rate equals true positives over all real features. False alarm rate equals false positives over everything that was not a feature.'],
    predict: {
      ask: 'There are 20 real features and 80 ordinary patches. The detector flags 16 real ones and 8 ordinary ones. What is the false alarm rate?',
      choices: [
        { text: '0.33', why: 'That is 8 out of 24 flags. It says how often a flag is wrong, and it changes when features are rarer.' },
        { text: '0.1', right: true, why: 'Yes. 8 of the 80 ordinary patches were flagged.' },
        { text: '0.08', why: 'That is 8 out of all 100 patches. The real features should not be counted here.' },
      ],
    },
    steps: [
      'Press Run. The curve has three points and does not reach the corners. Look at the largest false alarm rate.',
      'In `rates`, divide each count by its own total, and give None when that total is 0.',
      'In `curve`, use every score as a threshold, and begin with one above them all.',
      'Submit. Some tests use scores that are negative or above 1.',
    ],
    hints: [
      'zip(scores, real) gives each score together with its truth, which is True or False.',
      'There are two totals. `sum(real)` counts the real features and `len(real) - sum(real)` counts the rest.',
      '`thresholds = [max(scores) + 1] + sorted(set(scores), reverse=True)`',
    ],
    cause: { text: 'If only the uneven test fails, one rate is divided by the number of flags. For the four boxes, go back to', lesson: 'l14' },
    gained: 'You can now compare two detectors without arguing about one threshold.',
    task: {
      kind: 'code',
      file: 'roc.py',
      plot: { x: 'False alarm rate', y: 'Detection rate', lines: ['Your detector', 'Guessing'] },
      starter: py`# scores has one number for each patch of water. real has True where a feature was there.

def rates(scores, real, threshold):
    """False alarm rate and detection rate. A score at or above threshold is flagged."""
    hits = 0
    alarms = 0
    for score, there in zip(scores, real):
        if score >= threshold:
            if there:
                hits += 1
            else:
                alarms += 1
    flags = hits + alarms
    if flags == 0:
        return 0, 0
    return alarms / flags, hits / len(scores)


def curve(scores, real):
    """A list of (false alarm rate, detection rate), from the highest threshold down."""
    thresholds = [0.8, 0.5, 0.2]
    return [rates(scores, real, t) for t in thresholds]
`,
      solution: py`# scores has one number for each patch of water. real has True where a feature was there.

def rates(scores, real, threshold):
    """False alarm rate and detection rate. A score at or above threshold is flagged."""
    hits = 0
    alarms = 0
    for score, there in zip(scores, real):
        if score >= threshold:
            if there:
                hits += 1
            else:
                alarms += 1
    features = sum(real)
    ordinary = len(real) - features
    false_alarm = alarms / ordinary if ordinary else None
    detection = hits / features if features else None
    return false_alarm, detection


def curve(scores, real):
    """A list of (false alarm rate, detection rate), from the highest threshold down."""
    thresholds = [max(scores) + 1] + sorted(set(scores), reverse=True)
    return [rates(scores, real, t) for t in thresholds]
`,
      harness: py`from check import *

mine = load('roc.py')
rates, curve = mine['rates'], mine['curve']


class Dice:
    """A small generator with a fixed seed, so every computer gets the same scores."""
    def __init__(self, seed):
        self.s = seed

    def next(self):
        self.s = (self.s * 1664525 + 1013904223) % 2 ** 32
        return (self.s >> 8) / 2 ** 24

    def spread(self, middle, size):
        return middle + size * (sum(self.next() for _ in range(12)) - 6)


def area(points):
    """Area under a curve, adding strips."""
    return sum((b[0] - a[0]) * (a[1] + b[1]) / 2 for a, b in zip(points, points[1:]))


def ranked(scores, real):
    """The chance that a real feature scores above an ordinary patch. It should equal the area."""
    yes = [s for s, r in zip(scores, real) if r]
    no = [s for s, r in zip(scores, real) if not r]
    return sum((a > b) + 0.5 * (a == b) for a in yes for b in no) / (len(yes) * len(no))


# Made-up scores. 30 real features score higher than 120 ordinary patches, with a lot of overlap.
dice = Dice(8)
real = [i % 5 == 0 for i in range(150)]
scores = [round(dice.spread(0.62 if r else 0.42, 0.13), 3) for r in real]
points = attempt(lambda: curve(scores, real))
if isinstance(points, list):
    for f, d in points:
        row(f, d, f)
    print('Threshold 0.5 gives', attempt(lambda: rates(scores, real, 0.5)))
    print(len(points), 'points, from', points[0], 'to', points[-1])
    if tuple(points[0]) == (0, 0) and tuple(points[-1]) == (1, 1):
        say(f'The area under your curve is {area(points):.2f}. Guessing gives 0.5 and a perfect detector gives 1.')
    else:
        say(f'Your curve stops at a false alarm rate of {points[-1][0]:.2f} and a detection rate of {points[-1][1]:.2f}. It should reach 1 and 1.')
else:
    print(points)
if submitting():
    small = [0.9, 0.8, 0.7, 0.4, 0.3, 0.2, 0.1]
    truth = [True, True, False, True, False, False, False]
    expect('Rates at 0.5', attempt(lambda: rates(small, truth, 0.5)), (0.25, 0.6667), 'Two of the three real ones and one of the four ordinary ones are flagged.')
    expect('A score on the threshold is flagged', attempt(lambda: rates(small, truth, 0.4)), (0.25, 1), 'At or above means >=.')
    lots = [5.0] * 16 + [1.0] * 4 + [5.0] * 8 + [1.0] * 72
    expect('Uneven numbers of each kind', attempt(lambda: rates(lots, [True] * 20 + [False] * 80, 3)), (0.1, 0.8), 'Divide the 8 false alarms by the 80 ordinary patches and the 16 hits by the 20 real ones.')
    expect('No real features gives no detection rate', attempt(lambda: rates([0.9, 0.1], [False, False], 0.5)), (0.5, None), 'If a total is 0, that rate is None.')

    def ends(s, r):
        def work():
            p = curve(s, r)
            return [tuple(p[0]), tuple(p[-1])]
        return attempt(work)

    def under(s, r):
        return attempt(lambda: area(curve(s, r)))

    expect('The curve runs from corner to corner', ends(small, truth), [(0, 0), (1, 1)], 'Start with a threshold above every score and end with the lowest score.')
    expect('The area matches the ranking', under(small, truth), 11 / 12, 'Use every score as a threshold, so no step is skipped.')
    odd, kind = [-3.5, 12, 0, 7.5, -8, 2], [False, True, True, False, False, True]
    expect('Scores can be any size', [ends(odd, kind), under(odd, kind)], [[(0, 0), (1, 1)], 7 / 9], 'Take the thresholds from the scores. Do not assume they lie between 0 and 1.')
    expect('The large survey', under(scores, real), ranked(scores, real), 'The area should equal the chance that a real feature outscores an ordinary patch.')
`,
    },
  },
  {
    id: 'threshold',
    will: 'You’ll work out when a possible front is worth the trip, from what each outcome is worth.',
    matters: 'This matters because 0.5 is the right threshold only when a wasted trip costs as much as a missed front.',
    minutes: '15–20',
    needs: ['roc', 'masc-025', 'masc-031'],
    success: 'Your threshold comes from the stakes, both choices are worth the same exactly on it, and Nautilus goes when they are equal.',
    watch: 'Which mistake costs five times as much? Predict what lowering the threshold would do to it.',
    after: 'A false diversion costs energy. Missing a real front costs a scientific opportunity. Use the values for your mission when choosing the threshold.',
    explain: [
      'The detector says there is a 30% chance of a front to the east. Should Nautilus go? That depends on what each outcome is worth, in points that you choose before the mission.',
      'Here a front found earns hit, a wasted trip costs falseAlarm and a front left behind costs miss. All three are zero or more. Staying put when nothing is there earns nothing.',
      'The expected value is the average over many such choices. Multiply each result by its chance and add them. With hit 10, falseAlarm 25 and miss 50, going at a chance of 0.4 is worth 0.4 × 10 − 0.6 × 25 = −11. Staying is worth −0.4 × 50 = −20. Both are negative, and going is better.',
      'The threshold is the chance where the two are equal. Here it is 25 ÷ (25 + 10 + 50) = 0.294. Above it, go. Below it, stay.',
      'Exactly on the threshold neither is better, so you need a rule. In this mission Nautilus goes, because a trip always brings back data.',
      'This works only if the chances are honest. Of all the times the detector says 30%, about 30% should turn out to be fronts.',
    ],
    equation: ['p^*=\\frac{F}{F+H+M}', 'The threshold p star equals the false alarm cost F divided by the sum of F, the reward for a hit H and the cost of a miss M.'],
    predict: {
      ask: 'You raise the cost of a missed front and leave everything else alone. What happens to the threshold?',
      choices: [
        { text: 'It goes up', why: 'A higher threshold means fewer trips, and that misses more fronts.' },
        { text: 'It goes down', right: true, why: 'Yes. Missing is now worse, so a smaller chance is enough to go.' },
        { text: 'It stays at 0.5', why: 'It is 0.5 only if the cost of a wasted trip equals the reward and the cost of a miss added together.' },
      ],
    },
    steps: [
      'Press Run. The dashed line is what your threshold earns. Compare it with the top of the curve.',
      'In `expected`, take the cost of a wasted trip into account when going.',
      'Work out `threshold` from the three stakes.',
      'Make `investigate` say yes when the chance equals the threshold. Submit.',
    ],
    hints: [
      'When Nautilus goes, there are two outcomes. Their chances are chance and `1 - chance`.',
      'Set the value of going equal to the value of staying. Every term with the chance in it can be moved to one side.',
      '`return s.falseAlarm / (s.falseAlarm + s.hit + s.miss);` and `return chance >= threshold(s);`',
    ],
    cause: { text: 'If only the equal case fails, check > against >=. Go back to', lesson: 'masc-025' },
    gained: 'Nautilus can now decide whether a detection is worth its battery.',
    task: {
      kind: 'code',
      file: 'decide.cpp',
      plot: { x: 'Threshold', y: 'Average points for each detection', lines: ['Every threshold', 'Your threshold'] },
      starter: cc`// What each outcome is worth, in points. All are zero or more.
struct Stakes {
  double hit = 0;          // earned when a front is found
  double falseAlarm = 0;   // lost on a wasted trip
  double miss = 0;         // lost when a front is left behind
};

// Average points for one choice. chance is from 0 to 1. go is true if Nautilus goes.
double expected(double chance, bool go, Stakes s) {
  if (go) {
    return chance * s.hit;
  }
  return -chance * s.miss;
}

// The chance where going and staying are worth the same.
double threshold(Stakes s) {
  return 0.5;
}

// True if Nautilus should go. If both choices are equal, it goes.
bool investigate(double chance, Stakes s) {
  return chance > threshold(s);
}
`,
      solution: cc`// What each outcome is worth, in points. All are zero or more.
struct Stakes {
  double hit = 0;          // earned when a front is found
  double falseAlarm = 0;   // lost on a wasted trip
  double miss = 0;         // lost when a front is left behind
};

// Average points for one choice. chance is from 0 to 1. go is true if Nautilus goes.
double expected(double chance, bool go, Stakes s) {
  if (go) {
    return chance * s.hit - (1 - chance) * s.falseAlarm;
  }
  return -chance * s.miss;
}

// The chance where going and staying are worth the same.
double threshold(Stakes s) {
  return s.falseAlarm / (s.falseAlarm + s.hit + s.miss);
}

// True if Nautilus should go. If both choices are equal, it goes.
bool investigate(double chance, Stakes s) {
  return chance >= threshold(s);
}
`,
      harness: cc`#include "check.hpp"
#include "decide.cpp"

static Stakes stakes(double hit, double falseAlarm, double miss) {
  Stakes s;
  s.hit = hit;
  s.falseAlarm = falseAlarm;
  s.miss = miss;
  return s;
}
// Average points if Nautilus goes at or above level, for detections spread evenly from 0 to 1.
static double season(double level, double hit, double falseAlarm, double miss) {
  double sum = 0;
  for (int i = 0; i < 1000; ++i) {
    double p = (i + 0.5) / 1000;
    sum += p >= level ? p * hit - (1 - p) * falseAlarm : -p * miss;
  }
  return sum / 1000;
}
static double best(double hit, double falseAlarm, double miss) {
  double top = -1e9;
  for (int i = 0; i <= 1000; ++i) top = std::max(top, season(i / 1000.0, hit, falseAlarm, miss));
  return top;
}
static double two(double v) { return std::round(v * 100) / 100; }
int main() {
  using namespace masc;
  Stakes s = stakes(10, 25, 50);
  double level = threshold(s), mine = season(level, 10, 25, 50);
  for (int i = 0; i <= 50; ++i) row(i / 50.0, season(i / 50.0, 10, 25, 50), mine);
  std::cout << "A front found earns 10, a wasted trip costs 25, a missed front costs 50\nYour threshold: " << level << "\nAt a chance of 0.4, going is worth " << expected(0.4, true, s) << " and staying is worth " << expected(0.4, false, s) << "\nNautilus " << (investigate(0.4, s) ? "goes" : "stays") << '\n';
  say("Your threshold of " + text(two(level)) + " earns " + text(two(mine)) + " points for each detection. The best possible is " + text(two(best(10, 25, 50))) + ".");
  if (!submitting()) return 0;
  expect("Going can lose points", expected(0.25, true, stakes(20, 8, 5)), -1, " points", "0.25 x 20 earned, and 0.75 x 8 lost on wasted trips.");
  expect("Staying costs the missed fronts", expected(0.3, false, stakes(20, 8, 5)), -1.5, " points", "Staying loses miss when a front was there, and nothing otherwise.");
  expect("The threshold from the clip", threshold(stakes(0, 1, 4)), 0.2, "", "With no reward for a hit, divide the false alarm cost by the sum of both costs.");
  expect("The reward counts too", threshold(stakes(6, 3, 3)), 0.25, "", "3 divided by 3 + 6 + 3.");
  expect("Costly trips need a high chance", threshold(stakes(5, 90, 5)), 0.9, "", "A bigger false alarm cost should raise the threshold.");
  Stakes odd = stakes(7, 11, 4);
  double t = threshold(odd);
  check("Both choices are equal at the threshold", nearly(t, 0.5) && nearly(expected(t, true, odd), expected(t, false, odd)), "going " + text(two(expected(t, true, odd))) + ", staying " + text(two(expected(t, false, odd))), "For these stakes the threshold is 0.5 and each choice is worth -2 points.");
  check("Equal value means go", investigate(0.25, stakes(20, 10, 10)), investigate(0.25, stakes(20, 10, 10)) ? "goes at 0.25" : "stays at 0.25", "The threshold here is exactly 0.25. Use >=.");
  check("Below the threshold it stays", !investigate(0.2499, stakes(20, 10, 10)) && !investigate(0, stakes(20, 10, 10)), investigate(0.2499, stakes(20, 10, 10)) ? "goes at 0.2499" : "stays at 0.2499", "Only a chance at or above the threshold is worth the trip.");
  check("If trips are free it always goes", investigate(0, stakes(20, 0, 10)), investigate(0, stakes(20, 0, 10)) ? "goes" : "stays", "With no cost for a wasted trip the threshold is 0.");
  double got = season(threshold(stakes(30, 12, 18)), 30, 12, 18), top = best(30, 12, 18);
  check("No other threshold earns more", got >= top - 0.005, text(two(got)) + " points, the best is " + text(two(top)), "Find the chance where going and staying are worth the same.");
}
`,
    },
  },
  {
    id: 'l17',
    will: 'You’ll compare an unknown sonar object with labelled ones, so that no single feature decides the answer.',
    matters: 'This matters because a length in millimetres gives big numbers, and big numbers drown out everything else.',
    minutes: '20–25',
    needs: ['masc-041', 'l14', 'masc-118'],
    success: 'The nearest label is right whatever units you use, and an object unlike all the others is called unknown.',
    watch: 'What does the speaker call the shortest straight-line distance between two points, and why is it not always the right one?',
    after: 'The speaker warns about paths that cannot be followed. Here the straight line is fine once both features use the same scale.',
    explain: [
      'Each object has features, which are numbers that describe it. Here they are length in millimetres and echo in decibels. To guess what a new object is, find the labelled object most like it. This is called nearest neighbour.',
      'Like means close. Treat each feature as a direction and use the straight-line distance, as you did for waypoints.',
      'The units spoil it. Two lengths can differ by 300 mm, while the echo of a crab pot and a rock differ by 13 dB. The distance is then almost all length, although echo is what tells them apart. Write length in metres and the answer changes. It should not depend on your units.',
      'So divide each difference by the spread of that feature, its standard deviation over the labelled objects. If the spread is 250 mm, then 300 mm becomes 1.2. This is normalising, and the result has no unit.',
      '`statistics.pstdev(values)` gives the spread. If it is 0, every labelled object has the same value and the feature tells you nothing. Leave it out.',
      'There is always a nearest one, even when nothing is similar. If the distance is over a limit, answer unknown. Looking like a crab pot is not proof of being one.',
    ],
    equation: ['d=\\sqrt{\\sum_k\\left(\\frac{a_k-b_k}{s_k}\\right)^2}', 'Distance d is the square root of the sum, over each feature k, of the difference between a and b divided by the spread s, squared.'],
    predict: {
      ask: 'You change length from millimetres to metres in every record. With normalised features, what happens to the distances?',
      choices: [
        { text: 'They get smaller', why: 'The difference shrinks by 1,000 and so does the spread. Their ratio stays the same.' },
        { text: 'Nothing changes', right: true, why: 'Yes. The unit cancels when you divide by the spread.' },
        { text: 'Echo takes over', why: 'That happens without normalising. With it, each feature keeps its own share.' },
      ],
    },
    steps: [
      'Press Run. See how many of the 40 test objects get the right label.',
      'In `distance`, divide each difference by the spread of that feature. Skip a feature with no spread.',
      'In `nearest`, return "unknown" if even the best distance is over limit.',
      'Submit. One test changes the units and expects the same answer.',
    ],
    hints: [
      'You need the values of one feature from every labelled object: `[o[name] for o in objects]`.',
      'Work out the spread inside the loop over names, because each feature has its own.',
      '`spread = statistics.pstdev([o[name] for o in objects])` and then `if spread > 0: total += ((a[name] - b[name]) / spread) ** 2`',
    ],
    cause: { text: 'If changing the units changes the label, one feature is still in its own units. For spread, go back to', lesson: 'masc-118' },
    gained: 'You can now say what an object resembles, and admit when it resembles nothing.',
    task: {
      kind: 'code',
      file: 'alike.py',
      starter: py`import math
import statistics

# An object looks like {"label": "rock", "length": 950, "echo": -25}.

def distance(a, b, objects, names):
    """How different a and b are. objects are the labelled ones and names are the features to use."""
    total = 0
    for name in names:
        total += (a[name] - b[name]) ** 2
    return math.sqrt(total)


def nearest(objects, query, names, limit):
    """The label of the most similar object, or "unknown" if none is within limit."""
    best = None
    for o in objects:
        d = distance(o, query, objects, names)
        if best is None or d < best[0]:
            best = (d, o["label"])
    return best[1]
`,
      solution: py`import math
import statistics

# An object looks like {"label": "rock", "length": 950, "echo": -25}.

def distance(a, b, objects, names):
    """How different a and b are. objects are the labelled ones and names are the features to use."""
    total = 0
    for name in names:
        spread = statistics.pstdev([o[name] for o in objects])
        if spread > 0:
            total += ((a[name] - b[name]) / spread) ** 2
    return math.sqrt(total)


def nearest(objects, query, names, limit):
    """The label of the most similar object, or "unknown" if none is within limit."""
    best = None
    for o in objects:
        d = distance(o, query, objects, names)
        if best is None or d < best[0]:
            best = (d, o["label"])
    if best[0] > limit:
        return "unknown"
    return best[1]
`,
      harness: py`from check import *

mine = load('alike.py')
distance, nearest = mine['distance'], mine['nearest']
NAMES = ['length', 'echo']


class Dice:
    """A small generator with a fixed seed, so every computer gets the same objects."""
    def __init__(self, seed):
        self.s = seed

    def next(self):
        self.s = (self.s * 1664525 + 1013904223) % 2 ** 32
        return (self.s >> 8) / 2 ** 24

    def spread(self, middle, size):
        return middle + size * (sum(self.next() for _ in range(12)) - 6)


def made_up(seed, count):
    """Made-up survey objects. The lengths are alike and the echoes are not."""
    dice, things = Dice(seed), []
    for i in range(count):
        pot = i % 2 == 0
        things.append({
            'label': 'crab pot' if pot else 'rock',
            'length': round(dice.spread(900 if pot else 1000, 250)),
            'echo': round(dice.spread(-12 if pot else -25, 2.5), 1),
        })
    return things


def right(known, tests):
    return sum(nearest(known, t, NAMES, 9e9) == t['label'] for t in tests)


known, tests = made_up(3, 24), made_up(50, 40)
score = attempt(lambda: right(known, tests))
print('First labelled objects:')
for o in known[:4]:
    print('  ', o)
print('Right labels:', score, 'of 40')
print('A 9 m wreck looks most like:', attempt(lambda: nearest(known, {'length': 9000, 'echo': -5}, NAMES, 2)))
if submitting():
    # Worked by hand. Lengths 0 and 10 have a spread of 5. Echoes 0 and 2 have a spread of 1.
    two = [{'label': 'left', 'length': 0, 'echo': 0}, {'label': 'right', 'length': 10, 'echo': 2}]
    query = {'length': 5, 'echo': 0}
    expect('Distance to the first object', attempt(lambda: distance(two[0], query, two, NAMES)), 1, '5 divided by a spread of 5 is 1, and the echoes are equal.')
    expect('Distance to the second object', attempt(lambda: distance(two[1], query, two, NAMES)), 2.2361, 'Length gives 1 and echo gives 2, so the square root of 1 + 4.')
    expect('An object is no distance from itself', attempt(lambda: distance(two[1], two[1], two, NAMES)), 0, 'Every difference is zero.')
    check('Most test objects are labelled correctly', isinstance(score, int) and score >= 38, f'{score} of 40', 'Echo tells them apart. Length should not drown it out.')
    metres = [{**o, 'length': o['length'] / 1000} for o in known]
    a = attempt(lambda: [nearest(known, t, NAMES, 9e9) for t in tests])
    b = attempt(lambda: [nearest(metres, {**t, 'length': t['length'] / 1000}, NAMES, 9e9) for t in tests])
    changed = sum(x != y for x, y in zip(a, b)) if isinstance(a, list) and isinstance(b, list) else 'not known'
    expect('Changing mm to m changes nothing', changed, 0, 'Divide by the spread of the labelled objects, in the same units.', ' labels changed')
    flat = [{'label': 'rock', 'length': 800, 'echo': -20}, {'label': 'crab pot', 'length': 800, 'echo': -10}]
    expect('A feature with no spread is left out', attempt(lambda: nearest(flat, {'length': 900, 'echo': -12}, NAMES, 9)), 'crab pot', 'Both lengths are 800, so the spread is 0. Skip it before dividing.')
    expect('Nothing similar gives unknown', attempt(lambda: nearest(two, {'length': 60, 'echo': -9}, NAMES, 3)), 'unknown', 'Compare the best distance with limit before you return the label.')
    expect('Exactly at the limit still counts', attempt(lambda: nearest(two, {'length': -15, 'echo': 0}, NAMES, 3)), 'left', '15 divided by 5 is 3. Only more than limit is unknown.')
`,
    },
  },
  {
    id: 'fuse',
    will: 'You’ll merge sightings of the same object from two vehicles, and score the result against the truth.',
    matters: 'This matters because two reports of one object should become one better report, and a repeated report should add nothing.',
    minutes: '25–30',
    needs: ['masc-119', 'share', 'l17'],
    success: 'Sightings merge only when their uncertainty allows it, better sightings count for more, and repeated copies change nothing.',
    watch: 'When the car enters the tunnel, is its position known exactly? What else should travel with the estimated position?',
    after: 'Every sighting needs an uncertainty as well as a position. Use those uncertainties when you decide if two vehicles saw the same object and how much weight each report deserves.',
    explain: [
      'Each vehicle reports an object’s position with a standard deviation, sd, in metres. A small sd means a precise sighting. The errors are assumed to be independent and the same in every direction.',
      'First, are two sightings the same object? Their gap should be small compared with their combined uncertainty, which is the square root of the two sd values squared and added. With 3 m and 4 m that is 5 m. Accept a gap of up to three times this, here 15 m. Two precise sightings 4 m apart may be two objects. Two rough ones 12 m apart may be one.',
      'To combine them, weight each by 1 ÷ sd². A 1 m sighting counts four times as much as a 2 m one. The new sd is 1 ÷ √(sum of the weights), which is always smaller than either.',
      'That last part is a trap. If the same report arrives twice and you merge it with itself, the sd shrinks although nothing was learnt. So first drop any sighting whose source and number you have already used.',
      'Nautilus never sees the true positions. They are used here only afterwards, to score the answer. The score is the root mean square distance to the nearest true object.',
    ],
    equation: ['\\hat{x}=\\frac{x_1/\\sigma_1^2+x_2/\\sigma_2^2}{1/\\sigma_1^2+1/\\sigma_2^2}', 'The merged position equals each position divided by its variance, added together, then divided by the sum of one over each variance.'],
    predict: {
      ask: 'MASC-02 reports an object with an sd of 4 m. The same report arrives twice, and your code merges both copies. What sd do you get?',
      choices: [
        { text: '4 m', why: 'It should stay at 4 m. But the sum treats the copy as a second sighting and shrinks it.' },
        { text: 'About 2.8 m, which is wrong', right: true, why: 'Yes. 4 ÷ √2 is 2.8. You would trust the position more than it deserves.' },
        { text: '8 m', why: 'Merging never makes the sd larger. The danger is that it gets too small.' },
      ],
    },
    steps: [
      'Press Run. There are three real objects. See how many your list has and how far out it is.',
      'In `alike`, replace the fixed 5 m with three times the combined uncertainty.',
      'In `combine`, weight both positions by 1 ÷ sd² and work out the new sd.',
      'In `merge`, skip a sighting if the same source and number came earlier in the list. Submit.',
    ],
    hints: [
      'The combined uncertainty is `std::sqrt(a.sd * a.sd + b.sd * b.sd)`, or `std::hypot(a.sd, b.sd)`.',
      'In `combine`, work out `double wa = 1 / (a.sd * a.sd);` and wb in the same way. East is then `(wa * a.east + wb * b.east) / (wa + wb)`.',
      'To spot a copy, loop k from 0 up to i and compare all[k] with all[i]. Set `bool copy` to true if both source and number match, and do the rest only if it is false.',
    ],
    cause: { text: 'If the sd is too small, a copy is being counted as new. For weighting by variance, go back to', lesson: 'masc-119' },
    gained: 'Two vehicles can now give you one map, with honest uncertainty on every object.',
    task: {
      kind: 'code',
      file: 'fuse.cpp',
      starter: cc`#include <cmath>
#include <string>
#include <vector>

// One report of an object. source and number together identify the report.
struct Sighting {
  std::string source;
  int number = 0;
  double east = 0;    // metres
  double north = 0;   // metres
  double sd = 1;      // standard deviation of each coordinate, in metres
};

// True if two sightings could be the same object.
bool alike(Sighting a, Sighting b) {
  double gap = std::hypot(a.east - b.east, a.north - b.north);
  return gap <= 5;
}

// One better sighting from two.
Sighting combine(Sighting a, Sighting b) {
  Sighting c = a;
  c.east = (a.east + b.east) / 2;
  c.north = (a.north + b.north) / 2;
  return c;
}

// One sighting for each object. The same report may be in the list twice.
std::vector<Sighting> merge(std::vector<Sighting> all) {
  std::vector<Sighting> merged;
  for (int i = 0; i < (int)all.size(); i++) {
    int match = -1;
    for (int m = 0; m < (int)merged.size(); m++) {
      if (match < 0 && alike(merged[m], all[i])) {
        match = m;
      }
    }
    if (match >= 0) {
      merged[match] = combine(merged[match], all[i]);
    } else {
      merged.push_back(all[i]);
    }
  }
  return merged;
}
`,
      solution: cc`#include <cmath>
#include <string>
#include <vector>

// One report of an object. source and number together identify the report.
struct Sighting {
  std::string source;
  int number = 0;
  double east = 0;    // metres
  double north = 0;   // metres
  double sd = 1;      // standard deviation of each coordinate, in metres
};

// True if two sightings could be the same object.
bool alike(Sighting a, Sighting b) {
  double gap = std::hypot(a.east - b.east, a.north - b.north);
  return gap <= 3 * std::sqrt(a.sd * a.sd + b.sd * b.sd);
}

// One better sighting from two.
Sighting combine(Sighting a, Sighting b) {
  Sighting c = a;
  double wa = 1 / (a.sd * a.sd);
  double wb = 1 / (b.sd * b.sd);
  c.east = (wa * a.east + wb * b.east) / (wa + wb);
  c.north = (wa * a.north + wb * b.north) / (wa + wb);
  c.sd = 1 / std::sqrt(wa + wb);
  return c;
}

// One sighting for each object. The same report may be in the list twice.
std::vector<Sighting> merge(std::vector<Sighting> all) {
  std::vector<Sighting> merged;
  for (int i = 0; i < (int)all.size(); i++) {
    bool copy = false;
    for (int k = 0; k < i; k++) {
      if (all[k].source == all[i].source && all[k].number == all[i].number) {
        copy = true;
      }
    }
    if (!copy) {
      int match = -1;
      for (int m = 0; m < (int)merged.size(); m++) {
        if (match < 0 && alike(merged[m], all[i])) {
          match = m;
        }
      }
      if (match >= 0) {
        merged[match] = combine(merged[match], all[i]);
      } else {
        merged.push_back(all[i]);
      }
    }
  }
  return merged;
}
`,
      harness: cc`#include "check.hpp"
#include "fuse.cpp"

// A small generator with a fixed seed, so every computer gets the same errors.
struct Dice {
  unsigned s;
  double next() { s = s * 1664525u + 1013904223u; return (s >> 8) / 16777216.0; }
  double noise(double sd) {
    double sum = -6;
    for (int i = 0; i < 12; ++i) sum += next();
    return sd * sum;
  }
};
static Sighting saw(const std::string& source, int number, double east, double north, double sd) {
  Sighting s;
  s.source = source;
  s.number = number;
  s.east = east;
  s.north = north;
  s.sd = sd;
  return s;
}
static double one(double v) { return std::round(v * 10) / 10; }
static std::string tell(const Sighting& s) {
  return masc::text(one(s.east)) + " m east, " + masc::text(one(s.north)) + " m north, sd " + masc::text(std::round(s.sd * 100) / 100) + " m";
}
// Made-up objects, used only to make the reports and to score the answer.
static const double truth[3][2] = {{40, 20}, {-30, 65}, {75, -50}};
// Root mean square distance from each sighting to the nearest true object.
static double score(const std::vector<Sighting>& found) {
  double sum = 0;
  for (auto& f : found) {
    double near = 1e9;
    for (auto& t : truth) near = std::min(near, std::hypot(f.east - t[0], f.north - t[1]));
    sum += near * near;
  }
  return found.empty() ? 0 : std::sqrt(sum / found.size());
}
// Each vehicle sees every object twice. Nautilus is precise and MASC-02 is rough. Some reports arrive twice.
static std::vector<Sighting> survey(unsigned seed) {
  Dice dice{seed};
  std::vector<Sighting> all;
  int number = 0;
  for (int pass = 0; pass < 2; ++pass) for (auto& t : truth) {
    ++number;
    double a = t[0] + dice.noise(1.5), b = t[1] + dice.noise(1.5), c = t[0] + dice.noise(5), d = t[1] + dice.noise(5);
    all.push_back(saw("MASC-01", number, a, b, 1.5));
    all.push_back(saw("MASC-02", number, c, d, 5));
    if (number % 2) all.push_back(all.back());
  }
  return all;
}
int main() {
  using namespace masc;
  std::vector<Sighting> all = survey(9), found = merge(all);
  std::cout << all.size() << " reports of 3 objects, with a typical error of " << one(score(all)) << " m\nYour list has " << found.size() << (found.size() == 1 ? " object" : " objects") << ", " << "with a typical error of " << one(score(found)) << " m\n";
  for (auto& f : found) std::cout << "  " << tell(f) << '\n';
  if (!submitting()) return 0;
  Sighting c = combine(saw("A", 1, 0, 50, 1), saw("B", 1, 10, 40, 2));
  check("A precise sighting counts for more", nearly(c.east, 2) && nearly(c.north, 48), tell(c) + ", expected 2 m east, 48 m north", "The weights are 1 and 0.25. Divide the weighted sum by 1.25.");
  expect("The merged sd is smaller than both", c.sd, 0.8944, " m", "It is 1 divided by the square root of the sum of the weights.");
  Sighting e = combine(saw("A", 1, -6, 0, 3), saw("B", 1, 2, 4, 3));
  check("Equal sightings meet in the middle", nearly(e.east, -2) && nearly(e.north, 2) && nearly(e.sd, 2.1213), tell(e) + ", expected -2 m east, 2 m north, sd 2.12 m", "Equal sd values give equal weights.");
  check("Rough sightings 15 m apart can be one object", alike(saw("A", 1, 0, 0, 3), saw("B", 1, 9, -12, 4)), "gap 15 m, limit 15 m", "The combined uncertainty is 5 m, and three times that is 15 m. Use <=.");
  check("A little over the limit is two objects", !alike(saw("A", 1, 0, 0, 3), saw("B", 1, 15.1, 0, 4)), "gap 15.1 m, limit 15 m", "Compare the gap with three times the combined uncertainty.");
  check("Precise sightings 4 m apart are two objects", !alike(saw("A", 1, 0, 0, 0.5), saw("B", 1, 4, 0, 0.5)), "gap 4 m, limit 2.1 m", "The limit should shrink when both sightings are precise.");
  std::vector<Sighting> twice = merge({saw("A", 7, 10, 10, 4), saw("A", 7, 10, 10, 4), saw("A", 7, 10, 10, 4)});
  check("A repeated report adds nothing", twice.size() == 1 && nearly(twice[0].sd, 4), twice.empty() ? "no objects" : tell(twice[0]), "The sd should stay at 4 m. Skip a source and number you have already seen.");
  std::vector<Sighting> both = merge({saw("A", 7, 10, 10, 4), saw("B", 7, 10, 10, 4)});
  check("The same number from two vehicles is two reports", both.size() == 1 && nearly(both[0].sd, 2.8284), both.empty() ? "no objects" : tell(both[0]), "A copy has the same source and the same number. These have different sources.");
  std::vector<Sighting> sea = merge(survey(31));
  check("Three objects are found in new data", sea.size() == 3, text(sea.size()) + " objects", "Merge sightings that are alike and keep the others apart.");
  double before = score(survey(31)), after = score(sea);
  check("Merging makes the positions better", sea.size() == 3 && after < before / 2, text(one(after)) + " m out, single reports are " + text(one(before)) + " m out", "Weight by 1 / sd squared, so the rough sightings do not spoil the precise ones.");
  check("No sightings gives no objects", merge({}).empty(), "empty list", "An empty list should give an empty list.");
}
`,
    },
  },
]
