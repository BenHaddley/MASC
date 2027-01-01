// Module 9, Navigation and sensor fusion. Lessons 109 to 122.
import type { CoreLesson } from '../lessons.ts'
const cc = String.raw
const noise = cc`// A small repeatable noise source, so every computer gets the same numbers.
struct Noise {
  std::uint32_t s;
  double flat() {
    s ^= s << 13;
    s ^= s >> 17;
    s ^= s << 5;
    return s / 4294967296.0;
  }
  // Close to a bell curve with this spread.
  double bell(double spread) {
    double t = -6;
    for (int i = 0; i < 12; ++i) t += flat();
    return t * spread;
  }
};
`
export const navigation: CoreLesson[] = [
  {
    id: 'masc-109',
    will: 'You’ll turn satellite fixes into chart positions and check them against known marks.',
    matters: 'This matters because a fix in degrees has to become metres on the chart before Nautilus can steer by it.',
    minutes: '10–15',
    needs: ['masc-034', 'f3', 'masc-051'],
    success: 'Fixes on every side of the origin plot in the right place, and six known marks agree to within 5 m.',
    watch: 'What does the receiver time, and how does that time become a distance?',
    after: 'The video says a microsecond of timing error is about 30 m. At the speed of light it is about 300 m. Nautilus gets a finished latitude and longitude from its receiver, so your work starts there.',
    explain: [
      'Satellite radio signals fade out within centimetres of seawater, so Nautilus gets a fix only at the surface. A fix is a latitude and a longitude in degrees. The chart uses metres east and north of an origin.',
      'One degree of latitude is about 111,195 m, if you treat the Earth as a ball. Over a few kilometres that is good to better than 1%.',
      'Lines of longitude meet at the poles, so a degree of longitude gets shorter as you leave the equator. Multiply by the cosine of the latitude. At 38.1° south the cosine is 0.787, so 0.001° is 111 m going north but only 87.5 m going east.',
      '`std::cos` expects radians. Multiply degrees by pi and divide by 180 first.',
      'A fix has an error of its own, often a few metres. Compare it with a place you know before you trust it. A gap that stays near 2 m is the receiver. A gap that grows as you leave the origin is a fault in the conversion.',
    ],
    equation: [
      'x=(\\lambda-\\lambda_0)\\,k\\cos\\phi_0,\\quad y=(\\phi-\\phi_0)\\,k',
      'East x equals the change in longitude times k times the cosine of the origin latitude. North y equals the change in latitude times k. Here k is 111,195 metres per degree.',
    ],
    predict: {
      ask: 'At 60° north the cosine is 0.5. How far is 0.01° of longitude there?',
      choices: [
        { text: '1,112 m', why: 'That is 0.01° of latitude. Longitude lines are closer together this far north.' },
        { text: '556 m', right: true, why: 'Yes. 0.01 × 111,195 × 0.5 is about 556 m.' },
        { text: '2,224 m', why: 'That divides by the cosine. Lines of longitude get closer near the poles, so the distance shrinks.' },
      ],
    },
    steps: [
      'Press Run. The marks are on a surveyed line running east. Watch the gap grow as the marks get further from the origin.',
      'Fix the east line in `toChart`. Use the cosine of the origin latitude, in radians.',
      'Write `chartGap` so it gives the distance between two places.',
      'Submit. One test is at 60° north and west of Greenwich.',
    ],
    hints: [
      'North is right already. Only east depends on how far you are from the equator.',
      '`std::cos(originLatitude * pi / 180)` is the number east is missing.',
      'For the gap, `return std::hypot(fix.east - chart.east, fix.north - chart.north);`',
    ],
    cause: { text: 'If east is a strange size or has the wrong sign, the cosine was given degrees. Go back to', lesson: 'masc-051' },
    gained: 'Nautilus can now put a satellite fix on its own chart and say how far off it is.',
    task: {
      kind: 'code',
      file: 'fix.cpp',
      plot: { x: 'Metres east of the origin', y: 'Fix to mark, m', lines: ['Your fix', 'Allowed'] },
      starter: cc`#include <cmath>

// A position on the local chart, in metres from the origin.
struct Place {
  double east = 0;
  double north = 0;
};

const double metresPerDegree = 111195;   // of latitude
const double pi = 3.14159265358979;

// Turns a fix in degrees into metres from the chart origin.
// South and west are negative, in degrees and in metres.
Place toChart(double latitude, double longitude, double originLatitude, double originLongitude) {
  Place p;
  p.north = (latitude - originLatitude) * metresPerDegree;
  p.east = (longitude - originLongitude) * metresPerDegree;
  return p;
}

// Distance between where the chart says we are and where the fix says we are, in metres.
double chartGap(Place chart, Place fix) {
  return 0;
}
`,
      solution: cc`#include <cmath>

// A position on the local chart, in metres from the origin.
struct Place {
  double east = 0;
  double north = 0;
};

const double metresPerDegree = 111195;   // of latitude
const double pi = 3.14159265358979;

// Turns a fix in degrees into metres from the chart origin.
// South and west are negative, in degrees and in metres.
Place toChart(double latitude, double longitude, double originLatitude, double originLongitude) {
  Place p;
  p.north = (latitude - originLatitude) * metresPerDegree;
  p.east = (longitude - originLongitude) * metresPerDegree * std::cos(originLatitude * pi / 180);
  return p;
}

// Distance between where the chart says we are and where the fix says we are, in metres.
double chartGap(Place chart, Place fix) {
  return std::hypot(fix.east - chart.east, fix.north - chart.north);
}
`,
      harness: cc`#include "check.hpp"
#include <algorithm>
#include <cstdint>
#include "fix.cpp"

${noise}
static std::string tell(Place p) {
  return masc::text(std::round(p.east * 10) / 10) + " m east, " + masc::text(std::round(p.north * 10) / 10) + " m north";
}
int main() {
  using namespace masc;
  // Six marks on a surveyed line. The teaching receiver has an error of about 1.5 m in each direction.
  const double lat0 = -38.1, lon0 = 144.9, eastDegree = 87502.6;
  Noise error{7};
  double worst = 0;
  for (int i = 0; i <= 5; ++i) {
    double east = 200 * i, north = -20 * i;
    Place p = toChart(lat0 + (north + error.bell(1.5)) / 111195, lon0 + (east + error.bell(1.5)) / eastDegree, lat0, lon0);
    double gap = std::hypot(p.east - east, p.north - north);
    worst = std::max(worst, gap);
    row(east, gap, 5);
    std::cout << "Mark " << i << " at " << east << " m east. Fix plots at " << tell(p) << ". Your gap " << std::round(10 * chartGap({east, north}, p)) / 10 << " m\n";
  }
  say("The worst fix plots " + text(std::round(worst * 10) / 10) + " m from its mark." + (worst > 5 ? " The receiver is better than that." : " That is within the receiver's own error."));
  if (!submitting()) return 0;
  auto test = [](const std::string& name, Place got, double east, double north, const std::string& advice) {
    check(name, nearly(got.east, east, 1) && nearly(got.north, north, 1), tell(got) + ", expected " + tell({east, north}), advice);
  };
  test("The origin plots at zero", toChart(lat0, lon0, lat0, lon0), 0, 0, "Take the origin away from the fix first.");
  test("0.001 degrees north", toChart(lat0 + 0.001, lon0, lat0, lon0), 0, 111.2, "North is the change in latitude times metres per degree.");
  test("0.001 degrees east is shorter", toChart(lat0, lon0 + 0.001, lat0, lon0), 87.5, 0, "Multiply east by the cosine of the latitude, in radians.");
  test("South and west at 60 degrees north", toChart(59.98, -5.01, 60, -5), -556, -2223.9, "Keep the signs, and use the latitude you were given instead of a fixed cosine.");
  expect("The gap is a straight line", chartGap({100, -50}, {103, -46}), 5, " m", "3 m east and 4 m north make a gap of 5 m. Use hypot on the differences.");
  check("Six marks agree with their fixes", worst <= 5, "worst is " + text(std::round(worst * 10) / 10) + " m off", "If the gap grows with distance east, the conversion is wrong.");
}
`,
    },
  },
  {
    id: 'masc-110',
    will: 'You’ll find out how far a compass is off by pointing Nautilus at directions you already know.',
    matters: 'This matters because a compass that is 7° out puts Nautilus 12 m to one side for every 100 m it travels.',
    minutes: '15–20',
    needs: ['masc-028', 'masc-052'],
    success: 'You get the right offset from readings on both sides of north, and corrected headings stay from 0 up to 360.',
    watch: 'Why might the two headings disagree? Which correction depends on the direction of magnetic north at the test site?',
    after: 'Calibration addresses the instrument. Magnetic declination describes the angle between magnetic and true north at a place and time. Compare headings in one reference frame before estimating the sensor offset.',
    explain: [
      'Point Nautilus along known directions, such as the sides of a surveyed dock. At each one, take compass minus known. The average is the offset. To correct a later reading, subtract the offset.',
      'The catch is north. If the dock points to 0° and the compass says 353°, plain subtraction gives +353. The compass is really 7° low. One such reading ruins the average.',
      '`std::remainder(a, 360)` takes away whole turns and leaves the shortest angle, from −180 to 180. `std::remainder(353, 360)` is −7. Do this to each difference before you add it up.',
      'Correcting has the same problem. A reading of 356° with an offset of −7° gives 363°, which should be 3°. Add or remove a whole turn so the answer is from 0 up to 360.',
      'A single offset cannot fix everything. Magnets and steel in the hull cause an error that changes as the vehicle turns. Spread the known directions evenly around the circle so that part mostly cancels, then look at what is left over.',
    ],
    equation: ['b=\\frac{1}{N}\\sum{\\rm wrap}(c_i-k_i)', 'Offset b is the average, over N directions, of compass reading c minus known heading k, each wrapped to the shortest angle.'],
    predict: {
      ask: 'Known headings are 0° and 90°. The compass reads 356° and 86°. What is the offset?',
      choices: [
        { text: '176°', why: 'That averages +356 and −4. The first difference goes the long way round.' },
        { text: '−4°', right: true, why: 'Yes. Both readings are 4° low, once the first difference is wrapped.' },
        { text: '+4°', why: 'That is the correction, known minus compass. The offset here is compass minus known, so it is negative.' },
      ],
    },
    steps: [
      'Press Run. The offset should be near −7°. Look at which reading does the damage.',
      'Wrap each difference before you add it. Return 0 if there are no readings.',
      'Make `correct` return a heading from 0 up to 360.',
      'Submit. It is tested with a compass that reads high as well as one that reads low.',
    ],
    hints: [
      'Print each difference. One of them is hundreds of degrees.',
      '`total += std::remainder(compass[i] - known[i], 360);`',
      'In correct, `std::fmod(compass - offset + 360, 360)` gives a heading from 0 up to 360. fmod is the remainder after whole turns are taken out.',
    ],
    cause: { text: 'If only the directions near north fail, a difference has not been wrapped. Go back to', lesson: 'masc-052' },
    gained: 'Nautilus can now measure and remove a fixed compass error.',
    task: {
      kind: 'code',
      file: 'compass.cpp',
      plot: { x: 'Known heading, degrees', y: 'Compass error, degrees', lines: ['After your correction', 'Before'] },
      starter: cc`#include <cmath>
#include <vector>

// Average of compass minus known, in degrees. Negative means the compass reads low.
// Both lists have the same length. Returns 0 if they are empty.
double findOffset(std::vector<double> known, std::vector<double> compass) {
  double total = 0;
  for (int i = 0; i < (int)known.size(); i++) {
    total += compass[i] - known[i];
  }
  return total / known.size();
}

// Takes the offset out of a reading. The answer is from 0 up to 360.
double correct(double compass, double offset) {
  return compass - offset;
}
`,
      solution: cc`#include <cmath>
#include <vector>

// Average of compass minus known, in degrees. Negative means the compass reads low.
// Both lists have the same length. Returns 0 if they are empty.
double findOffset(std::vector<double> known, std::vector<double> compass) {
  if (known.empty()) {
    return 0;
  }
  double total = 0;
  for (int i = 0; i < (int)known.size(); i++) {
    total += std::remainder(compass[i] - known[i], 360);
  }
  return total / known.size();
}

// Takes the offset out of a reading. The answer is from 0 up to 360.
double correct(double compass, double offset) {
  return std::fmod(compass - offset + 360, 360);
}
`,
      harness: cc`#include "check.hpp"
#include <algorithm>
#include "compass.cpp"

int main() {
  using namespace masc;
  // A simple teaching compass. It reads 7 degrees low, plus a 1.5 degree wave from steel in the hull.
  std::vector<double> known, compass;
  for (int h = 0; h < 360; h += 30) {
    known.push_back(h);
    compass.push_back(std::fmod(h - 7 + 1.5 * std::sin(h * 3.14159265358979 / 180) + 360, 360));
  }
  double offset = findOffset(known, compass), before = 0, after = 0;
  for (size_t i = 0; i < known.size(); ++i) {
    double raw = std::remainder(compass[i] - known[i], 360), left = std::remainder(correct(compass[i], offset) - known[i], 360);
    row(known[i], left, raw);
    before = std::max(before, std::fabs(raw));
    after = std::max(after, std::fabs(left));
  }
  std::cout << "Known 0, compass " << compass[0] << "\nKnown 90, compass " << compass[3] << "\nYour offset from 12 directions: " << std::round(offset * 10) / 10 << " degrees\n";
  say("The largest error was " + text(std::round(before * 10) / 10) + " degrees and is now " + text(std::round(after * 10) / 10) + "." + (after < 2 ? " What is left is the wave, which an offset cannot remove." : ""));
  if (!submitting()) return 0;
  expect("Averages a compass that reads high", findOffset({90, 180, 270}, {95, 183, 274}), 4, " degrees", "Add up compass minus known, then divide by how many there are.");
  expect("A reading west of north", findOffset({0, 90, 180, 270}, {357, 85, 177, 265}), -4, " degrees", "357 is 3 degrees below 0. Wrap each difference before you add it.");
  expect("A reading east of north", findOffset({350, 355}, {2, 9}), 13, " degrees", "From 350 to 2 is +12 degrees. Wrap each difference before you add it.");
  double none = findOffset({}, {});
  check("No readings gives 0", none == 0, text(none), "Check for an empty list before you divide.");
  expect("Corrects an ordinary reading", correct(95, 4), 91, " degrees", "Subtract the offset from the reading.");
  expect("Corrects up through north", correct(356, -7), 3, " degrees", "363 is the same direction as 3. Take off a whole turn.");
  expect("Corrects down through north", correct(2, 6), 356, " degrees", "-4 is the same direction as 356. Add a whole turn.");
  check("Twelve directions are corrected", after < 2, "largest error " + text(std::round(after * 10) / 10) + " degrees", "Only the 1.5 degree wave should be left.");
}
`,
    },
  },
  {
    id: 'masc-111',
    will: 'You’ll work out a heading from a gyro and measure how far it drifts.',
    matters: 'This matters because a gyro still works beside a magnet that upsets the compass, but its small error keeps growing.',
    minutes: '15–20',
    needs: ['masc-028', 'masc-052', 'masc-057', 'masc-110'],
    success: 'You measure the bias while Nautilus is still, remove it, and keep the heading within 5° for two minutes.',
    watch: 'Which second measurement helps when the phone cannot tell its tilt reliably from acceleration alone?',
    after: 'The gyro measures a rate. Multiply it by elapsed time to estimate a change in angle. Even a tiny constant error accumulates during a long dive, so estimate it at rest first.',
    explain: [
      'A gyro measures angular rate, which is how fast something turns, in degrees per second. Positive means turning to starboard. It does not know which way north is. You start from a known heading and add rate × time at every step.',
      'A gyro also has a bias. It reports a small turn when nothing is moving. The error looks harmless, but you add it at every step. A bias of 0.5°/s becomes 30° of heading error in one minute and 60° in two. This growing error is called drift.',
      'You can measure the bias before the dive. Hold Nautilus still and average the readings. The true rate is zero, so the average is the bias. Then subtract it from every later reading.',
      'The bias changes slowly with temperature, and your average is never perfect, so some drift always comes back. That is why a vehicle also carries a compass.',
      'To report drift, take estimate minus reference and wrap it to the shortest angle. An estimate of 2° against a reference of 358° is 4° out.',
    ],
    equation: ['h_{k+1}=h_k+(\\omega_k-b)\\,\\Delta t', 'The next heading equals this heading plus the measured rate minus the bias, times the time step.'],
    predict: {
      ask: 'A gyro has a bias of 0.1°/s and nobody removes it. How far out is the heading after 10 minutes?',
      choices: [
        { text: '0.1°', why: 'That is the error in the rate. The heading collects that much again every second.' },
        { text: '1°', why: 'That multiplies by 10 minutes. The bias is per second, so use 600 s.' },
        { text: '60°', right: true, why: 'Yes. 0.1 × 600 s. The heading is useless, from a bias you could hardly see.' },
      ],
    },
    steps: [
      'Press Run. Both lines climb together because no bias is being removed.',
      'Write `gyroBias` so it averages the readings taken at rest. Then use the bias in `nextHeading`.',
      'Make `drift` give the shortest angle.',
      'Submit. It is tested with a second gyro that drifts the other way.',
    ],
    hints: [
      'Averaging a list is the batch lesson again. Return 0 for an empty list.',
      'In nextHeading, the vehicle really turned at `rate - bias`.',
      '`return std::remainder(estimate - reference, 360);` gives the drift.',
    ],
    cause: { text: 'If the steps are right and the drift jumps by 360, the difference has not been wrapped. Go back to', lesson: 'masc-052' },
    gained: 'Nautilus can now hold a heading estimate for two minutes without looking at its compass.',
    task: {
      kind: 'code',
      file: 'gyro.cpp',
      plot: { x: 'Seconds', y: 'Drift, degrees', lines: ['With your bias removed', 'Raw gyro'] },
      starter: cc`#include <cmath>
#include <vector>

// Average rate while Nautilus is held still, in degrees per second. 0 if there are no readings.
double gyroBias(std::vector<double> still) {
  return 0;
}

// The heading after one step of dt seconds.
// rate is the gyro reading and bias is its error, both in degrees per second.
double nextHeading(double heading, double rate, double bias, double dt) {
  double next = heading + rate * dt;
  return std::fmod(next + 360, 360);   // from 0 up to 360
}

// How far the estimate is from the reference, from -180 to 180 degrees.
double drift(double estimate, double reference) {
  return estimate - reference;
}
`,
      solution: cc`#include <cmath>
#include <vector>

// Average rate while Nautilus is held still, in degrees per second. 0 if there are no readings.
double gyroBias(std::vector<double> still) {
  if (still.empty()) {
    return 0;
  }
  double total = 0;
  for (int i = 0; i < (int)still.size(); i++) {
    total += still[i];
  }
  return total / still.size();
}

// The heading after one step of dt seconds.
// rate is the gyro reading and bias is its error, both in degrees per second.
double nextHeading(double heading, double rate, double bias, double dt) {
  double next = heading + (rate - bias) * dt;
  return std::fmod(next + 360, 360);   // from 0 up to 360
}

// How far the estimate is from the reference, from -180 to 180 degrees.
double drift(double estimate, double reference) {
  return std::remainder(estimate - reference, 360);
}
`,
      harness: cc`#include "check.hpp"
#include <algorithm>
#include <cstdint>
#include "gyro.cpp"

${noise}
// A simple teaching gyro: a fixed bias plus noise. Nautilus rests for 10 s, then turns twice in two minutes.
struct Result { double bias, end, raw; };
static Result trial(double bias, unsigned seed, bool show) {
  Noise error{seed};
  const double dt = 0.05;
  std::vector<double> still;
  for (int i = 0; i < 200; ++i) still.push_back(bias + error.bell(0.2));
  double found = gyroBias(still), truth = 350, mine = 350, raw = 350;
  for (int i = 0; i <= 2400; ++i) {
    double t = i * dt, rate = t >= 20 && t < 40 ? 6 : t >= 80 && t < 110 ? -4 : 0;
    if (show && i % 20 == 0) masc::row(t, drift(mine, truth), drift(raw, truth));
    double reading = rate + bias + error.bell(0.2);
    mine = nextHeading(mine, reading, found, dt);
    raw = nextHeading(raw, reading, 0, dt);
    truth = std::fmod(truth + rate * dt + 360, 360);
  }
  return {found, std::fabs(std::remainder(mine - truth, 360)), std::fabs(std::remainder(raw - truth, 360))};
}
static double tenth(double v) { return std::round(v * 10) / 10; }
int main() {
  using namespace masc;
  Result r = trial(0.5, 21, true);
  std::cout << "Bias measured at rest: " << std::round(r.bias * 1000) / 1000 << " degrees per second\nDrift after 120 s: " << tenth(r.end) << " degrees. Raw gyro: " << tenth(r.raw) << " degrees\n";
  say("After two minutes your heading is " + text(tenth(r.end)) + " degrees out. The raw gyro is " + text(tenth(r.raw)) + " degrees out.");
  if (!submitting()) return 0;
  expect("The bias is the average at rest", gyroBias({0.5, 0.75, 0.25, 0.9}), 0.6, " degrees per second", "Add the readings and divide by how many there are.");
  double none = gyroBias({});
  check("No readings means no bias", none == 0, text(none), "Check for an empty list before you divide.");
  expect("A turn to starboard", nextHeading(90, 10.5, 0.5, 0.5), 95, " degrees", "Take the bias off the rate, then multiply by dt.");
  expect("A turn to port across north", nextHeading(3, -20, 0, 0.5), 353, " degrees", "Keep the answer from 0 up to 360.");
  expect("Drift across north", drift(2, 358), 4, " degrees", "From 358 to 2 is 4 degrees, not -356. Wrap the difference.");
  expect("Drift the other way", drift(350, 10), -20, " degrees", "An estimate that is behind the reference has a negative drift. Wrap the difference.");
  check("Two minutes with little drift", r.end < 5, text(tenth(r.end)) + " degrees out", "The bias has to come off every reading.");
  Result other = trial(-0.8, 5, false);
  check("A gyro that drifts to port", other.end < 5, text(tenth(other.end)) + " degrees out", "Measure the bias. Do not use a fixed number.");
}
`,
    },
  },
  {
    id: 'masc-112',
    will: 'You’ll turn acceleration into distance and see what a tiny sensor error does to it.',
    matters: 'This matters because an error you cannot see in the reading can put Nautilus 72 m out in two minutes.',
    minutes: '10–15',
    needs: ['masc-034', 'masc-057', 'masc-111'],
    success: 'Your steps give the right speed and distance, and you can predict the error a bias causes at any time.',
    watch: 'We could not get captions for this clip. What can you see on the screen that an accelerometer responds to, apart from the sensor speeding up?',
    after: 'The clip looks at the sensor. You’ll look at what happens when you add up its readings for two minutes.',
    explain: [
      'An accelerometer measures how quickly speed changes, in m/s². Add acceleration × time and you have speed. Add speed × time and you have distance. Nautilus starts from rest, and every step adds to the last.',
      'Each of those sums collects errors. A bias is a small constant error in the reading. The first sum turns it into a speed error that grows steadily. The second turns that into a distance error that grows with the square of time.',
      'For a constant bias the distance error is half × bias × time². Take a bias of 0.01 m/s². After 60 s the error is 0.5 × 0.01 × 3,600, which is 18 m. After 120 s it is 72 m. Twice the time gives four times the error.',
      'The bias does not have to come from a poor sensor. Tilt the sensor by 0.06° and a little of gravity shows up as 0.01 m/s² of forward acceleration.',
      'A gyro bias is added up once and grows in a straight line. This one is added up twice. So accelerometers are good for a few seconds, and something else has to correct them.',
    ],
    equation: ['x_{\\rm error}=\\tfrac12\\,b\\,t^2', 'Distance error equals one half times the bias b times time t squared.'],
    predict: {
      ask: 'A bias causes 5 m of error in the first 30 s. How much is there after 60 s?',
      choices: [
        { text: '10 m', why: 'That would be right for something added up once. Acceleration is added up twice.' },
        { text: '20 m', right: true, why: 'Yes. Twice the time, squared, is four times the error.' },
        { text: '5 m', why: 'The bias stays the same, but its effect keeps being added.' },
      ],
    },
    steps: [
      'Press Run. Nautilus speeds up to 1.5 m/s and travels. Compare your distance with the true one.',
      'Fix `step` so the speed builds up instead of starting again each time.',
      'Write `biasError` so it predicts the distance error. Check it against the gap at 120 s.',
      'Submit. It is tested with negative biases and a vehicle that is already moving.',
    ],
    hints: [
      'Look at what happens to the old speed in step.',
      '`m.speed = m.speed + acceleration * dt;`',
      '`return 0.5 * bias * seconds * seconds;`',
    ],
    cause: { text: 'If the distance hardly moves, the speed is being replaced instead of added to. Go back to', lesson: 'masc-057' },
    gained: 'You can now say how long an accelerometer is worth trusting.',
    task: {
      kind: 'code',
      file: 'inertial.cpp',
      plot: { x: 'Seconds', y: 'Distance, m', lines: ['Your distance', 'True distance'] },
      starter: cc`// What we carry from one step to the next.
struct Motion {
  double speed = 0;      // m/s
  double distance = 0;   // metres
};

// Adds one accelerometer reading, in m/s2, that lasts dt seconds.
Motion step(Motion m, double acceleration, double dt) {
  m.speed = acceleration * dt;
  m.distance = m.distance + m.speed * dt;
  return m;
}

// Distance error caused by a constant bias in m/s2 after this many seconds.
double biasError(double bias, double seconds) {
  return bias * seconds;
}
`,
      solution: cc`// What we carry from one step to the next.
struct Motion {
  double speed = 0;      // m/s
  double distance = 0;   // metres
};

// Adds one accelerometer reading, in m/s2, that lasts dt seconds.
Motion step(Motion m, double acceleration, double dt) {
  m.speed = m.speed + acceleration * dt;
  m.distance = m.distance + m.speed * dt;
  return m;
}

// Distance error caused by a constant bias in m/s2 after this many seconds.
double biasError(double bias, double seconds) {
  return 0.5 * bias * seconds * seconds;
}
`,
      harness: cc`#include "check.hpp"
#include <algorithm>
#include "inertial.cpp"

static double tenth(double v) { return std::round(v * 10) / 10; }
int main() {
  using namespace masc;
  // A simple teaching run. Speeds up at 0.1 m/s2 for 15 s, then holds 1.5 m/s. The sensor has a bias of 0.01 m/s2.
  const double dt = 0.1;
  Motion m;
  double truth = 0;
  for (int i = 0; i <= 1200; ++i) {
    double t = i * dt;
    truth = t < 15 ? 0.05 * t * t : 11.25 + 1.5 * (t - 15);
    if (i % 20 == 0) row(t, m.distance, truth);
    if (i < 1200) m = step(m, (i < 150 ? 0.1 : 0) + 0.01, dt);
  }
  double off = m.distance - truth;
  std::cout << "After 120 s: your distance " << tenth(m.distance) << " m, true distance " << tenth(truth) << " m\nError " << tenth(off) << " m. You predicted " << tenth(biasError(0.01, 120)) << " m\n";
  say("After two minutes your distance is " + text(tenth(off)) + " m from the true one. The sensor has a bias of 0.01 m/s2.");
  if (!submitting()) return 0;
  Motion moving;
  moving.speed = 1.5;
  moving.distance = 20;
  Motion next = step(moving, 0, 2);
  check("Coasting keeps its speed", nearly(next.speed, 1.5) && nearly(next.distance, 23), text(next.speed) + " m/s, " + text(next.distance) + " m, expected 1.5 m/s, 23 m", "With no acceleration the speed stays and the distance grows by speed times dt.");
  next = step(moving, -0.5, 1);
  check("Braking lowers the speed", nearly(next.speed, 1), text(next.speed) + " m/s, expected 1", "Add acceleration times dt to the old speed.");
  Motion run;
  for (int i = 0; i < 100; ++i) run = step(run, 0.5, 0.1);
  check("Ten seconds at 0.5 m/s2", nearly(run.speed, 5) && nearly(run.distance, 25, 0.5), text(tenth(run.speed)) + " m/s, " + text(tenth(run.distance)) + " m, expected 5 m/s, 25 m", "Both sums have to carry on from the step before.");
  expect("Error after 60 s", biasError(0.02, 60), 36, " m", "Half times bias times time squared.");
  expect("Twice the time, four times the error", biasError(0.02, 120), 144, " m", "The error grows with the square of time.");
  expect("A negative bias puts you short", biasError(-0.01, 100), -50, " m", "Keep the sign of the bias.");
  check("The prediction matches the run", nearly(off, 72, 1.5) && nearly(off, biasError(0.01, 120), 1.5), "run " + text(tenth(off)) + " m, predicted " + text(tenth(biasError(0.01, 120))) + " m", "Both should be close to 72 m.");
}
`,
    },
  },
  {
    id: 'masc-113',
    will: 'You’ll zero a pressure sensor at the surface so Nautilus reads 0 m before it dives.',
    matters: 'This matters because ordinary changes in the weather can shift an uncorrected depth by 30 cm or more.',
    minutes: '10–15',
    needs: ['masc-028', 'masc-055'],
    success: 'Depth is 0 at the surface on any day, and right at depth in fresh water and in the sea.',
    watch: 'The output is a current measured in milliamps. What current represents zero pressure? Does the scale have to start at zero current?',
    after: 'This instrument uses 4 mA at zero gauge pressure and 20 mA at the upper endpoint. The water pressure exercise uses different units. In both cases, measure the baseline before interpreting changes.',
    explain: [
      'A pressure sensor on the hull feels the water and the air above it. At the surface it already reads about 101,325 pascals, and that is before any water is counted. Depth comes only from the extra pressure.',
      'The air pressure is not fixed. On a stormy day it can be 98,300 Pa. If the code always subtracts 101,325, Nautilus reads −0.3 m at the surface and stays 0.3 m wrong for the whole dive.',
      'So take readings at the surface and average them. Waves and noise partly cancel. This average also takes out any fixed error in the sensor itself. Engineers call this zeroing, or taring.',
      'Then divide the extra pressure by density × gravity. In seawater at 1,025 kg/m³ and 9.81 m/s², each metre adds 10,055 Pa. Fresh water is lighter, so each metre adds less.',
      'Zero it on every dive. An old value is no better than a guess. If you have no surface readings, 101,325 is the least bad choice.',
    ],
    equation: ['z=\\frac{p-p_0}{\\rho g}', 'Depth z equals the measured pressure minus the surface pressure, divided by density times gravity.'],
    predict: {
      ask: 'The air is at 98,300 Pa but the code assumes 101,325. What depth does it show at the surface?',
      choices: [
        { text: '0 m', why: 'Only if the code subtracts the pressure that is really there.' },
        { text: 'About −0.3 m', right: true, why: 'Yes. The difference is −3,025 Pa, and 10,055 Pa is one metre of seawater.' },
        { text: 'About +9.8 m', why: 'That counts all of the air as water. The code does subtract something, but the wrong amount.' },
      ],
    },
    steps: [
      'Press Run. This is a 2 m dive on a low-pressure day. Read the depth in the first few seconds, when Nautilus is still at the surface.',
      'Make `surfacePressure` average the readings. Keep 101,325 for an empty list.',
      'Use the measured surface pressure in `depthFrom`, and the density it is given.',
      'Submit. It is tested on a high-pressure day and in fresh water.',
    ],
    hints: [
      'The starter ignores two of its inputs. Find them.',
      'The extra pressure is `pressure - surface`.',
      '`return (pressure - surface) / (density * 9.81);`',
    ],
    cause: { text: 'If the surface is right and deeper readings are not, check the density. Go back to', lesson: 'masc-055' },
    gained: 'Nautilus now starts every dive from a true zero.',
    task: {
      kind: 'code',
      file: 'depth.cpp',
      plot: { x: 'Seconds', y: 'Depth, m', lines: ['Your depth', 'True depth'] },
      starter: cc`#include <vector>

// Average pressure at the surface before a dive, in pascals.
// With no readings, returns the standard 101325.
double surfacePressure(std::vector<double> readings) {
  return 101325;
}

// Depth in metres, positive down. Pressures are in pascals, density in kg/m3.
double depthFrom(double pressure, double surface, double density) {
  return (pressure - 101325) / (1025 * 9.81);
}
`,
      solution: cc`#include <vector>

// Average pressure at the surface before a dive, in pascals.
// With no readings, returns the standard 101325.
double surfacePressure(std::vector<double> readings) {
  if (readings.empty()) {
    return 101325;
  }
  double total = 0;
  for (int i = 0; i < (int)readings.size(); i++) {
    total += readings[i];
  }
  return total / readings.size();
}

// Depth in metres, positive down. Pressures are in pascals, density in kg/m3.
double depthFrom(double pressure, double surface, double density) {
  return (pressure - surface) / (density * 9.81);
}
`,
      harness: cc`#include "check.hpp"
#include <algorithm>
#include <cstdint>
#include "depth.cpp"

${noise}
int main() {
  using namespace masc;
  // A simple teaching dive in still seawater. The air is at 98,300 Pa and the sensor noise is about 60 Pa.
  Noise error{5};
  std::vector<double> still;
  for (int i = 0; i < 20; ++i) still.push_back(98300 + error.bell(60));
  double zero = surfacePressure(still), first = 0, worst = 0;
  for (int t = 0; t <= 60; ++t) {
    double truth = t < 10 ? 0 : t < 30 ? (t - 10) * 0.1 : t < 40 ? 2 : (60 - t) * 0.1;
    double got = depthFrom(98300 + 10055.25 * truth + error.bell(60), zero, 1025);
    if (t == 0) first = got;
    worst = std::max(worst, std::fabs(got - truth));
    row(t, got, truth);
  }
  std::cout << "Surface pressure used: " << std::round(zero) << " Pa\nDepth shown before the dive: " << std::round(first * 100) / 100 + 0.0 << " m\n";
  say("Your depth is never more than " + text(std::round(worst * 100) / 100) + " m from the true depth.");
  if (!submitting()) return 0;
  expect("Averages the surface readings", surfacePressure({98200, 98400, 98600}), 98400, " Pa", "Add the readings and divide by how many there are.");
  expect("No readings gives the standard value", surfacePressure({}), 101325, " Pa", "Check for an empty list first.");
  expect("The surface is 0 m on a high-pressure day", depthFrom(103500, 103500, 1025), 0, " m", "Subtract the surface pressure you were given, not 101325.");
  expect("10 m in the sea", depthFrom(100200 + 100552.5, 100200, 1025), 10, " m", "Divide the extra pressure by density times 9.81.");
  expect("5 m in fresh water", depthFrom(101000 + 48902.85, 101000, 997), 5, " m", "Use the density you were given.");
  check("The whole dive is right", worst < 0.05, "up to " + text(std::round(worst * 100) / 100) + " m out", "The same error at every depth means the surface value is wrong.");
}
`,
    },
  },
  {
    id: 'masc-114',
    will: 'You’ll find where a speed log lost sight of the seabed.',
    matters: 'This matters because the log says 0 m/s while Nautilus is still moving, and its position would stop with it.',
    minutes: '15–20',
    needs: ['masc-026', 'masc-030', 'masc-034'],
    success: 'You tell a good reading from a lost one, and report the longest dropout in any log.',
    watch: 'Which speed can the Doppler log measure that the electromagnetic log cannot?',
    after: 'The electromagnetic log measures motion through water. A Doppler log can also track the seabed. It measures speed over the ground only while the seabed is near enough. On an underwater vehicle that is called having bottom lock. You’ll work from a short simulated log, with one line for every half second.',
    explain: [
      'A Doppler velocity log, or DVL, sends four narrow sound beams at the seabed and listens to the echoes. Motion shifts the pitch of each echo, much like a police radar measures a car. The result is speed over the ground, in m/s.',
      'When enough echoes come back, the DVL has bottom lock. Three beams are enough to work out motion in three directions. With two or fewer it has to guess. Lock is lost when the seabed is too far away, too close, too steep or too soft.',
      'This log stores a speed of 0 when it sees nothing. That is not a measurement. A vehicle that has really stopped also reads 0, but with all four beams. So look at the beam count and never at the speed. Real instruments mark bad data in other ways, so read the manual.',
      'Next, measure how long it lasted. Remember the time of the first bad line, and leave it alone until lock returns. If lock goes at 24 s and returns at 36 s, the dropout is 12 s. At 1.5 m/s that is 18 m of travel with no measurement.',
    ],
    predict: {
      ask: 'One line says speed 0.0 m/s with 4 beams. What does it mean?',
      choices: [
        { text: 'Lock was lost', why: 'Four beams found the seabed, so this is a real measurement.' },
        { text: 'Nautilus is not moving over the ground', right: true, why: 'Yes. Zero is a real speed when the beams are there.' },
        { text: 'The sensor is broken', why: 'Zero alone does not show that. Look at the beam count.' },
      ],
    },
    steps: [
      'Press Run. Find the part of the chart where the logged speed drops to 0, then read the dropout your code reports.',
      'Fix `locked` so it needs three beams.',
      'In `longestDropout`, set since only when a dropout begins. At the moment every bad line resets it.',
      'Submit. It is tested with two dropouts, one that never ends, and an empty log.',
    ],
    hints: [
      'since should hold the time of the first bad line, and keep it.',
      'A value of −1 means there is lock. So since is set only if it is below 0 and this line has no lock.',
      '`if (since < 0 && !locked(log[i])) { since = log[i].time; }`',
    ],
    cause: { text: 'If the length is about half a second, the start time is being replaced on every line. For loops that find the first match, go back to', lesson: 'masc-030' },
    gained: 'Nautilus can now tell when its ground speed is real and when it is missing.',
    task: {
      kind: 'code',
      file: 'dvl.cpp',
      plot: { x: 'Seconds', y: 'Speed, m/s', lines: ['Speed you would use', 'Logged speed'] },
      starter: cc`#include <vector>

// One line of the speed log.
struct Ping {
  double time;    // seconds
  double speed;   // m/s over the ground, 0 when nothing was seen
  int beams;      // how many of the four beams found the seabed
};

// True if this line can be trusted.
bool locked(Ping p) {
  return p.beams > 0;
}

// Length of the longest dropout, in seconds. 0 if there was none.
// It runs from the first line without lock to the next line with lock,
// or to the end of the log.
double longestDropout(std::vector<Ping> log) {
  double longest = 0;
  double since = -1;   // when lock was lost, or -1 while there is lock
  for (int i = 0; i < (int)log.size(); i++) {
    if (!locked(log[i])) {
      since = log[i].time;
    }
    if (since >= 0 && log[i].time - since > longest) {
      longest = log[i].time - since;
    }
    if (locked(log[i])) {
      since = -1;
    }
  }
  return longest;
}
`,
      solution: cc`#include <vector>

// One line of the speed log.
struct Ping {
  double time;    // seconds
  double speed;   // m/s over the ground, 0 when nothing was seen
  int beams;      // how many of the four beams found the seabed
};

// True if this line can be trusted.
bool locked(Ping p) {
  return p.beams >= 3;
}

// Length of the longest dropout, in seconds. 0 if there was none.
// It runs from the first line without lock to the next line with lock,
// or to the end of the log.
double longestDropout(std::vector<Ping> log) {
  double longest = 0;
  double since = -1;   // when lock was lost, or -1 while there is lock
  for (int i = 0; i < (int)log.size(); i++) {
    if (since < 0 && !locked(log[i])) {
      since = log[i].time;
    }
    if (since >= 0 && log[i].time - since > longest) {
      longest = log[i].time - since;
    }
    if (locked(log[i])) {
      since = -1;
    }
  }
  return longest;
}
`,
      harness: cc`#include "check.hpp"
#include <algorithm>
#include <cstdint>
#include "dvl.cpp"

${noise}
int main() {
  using namespace masc;
  // A simple teaching log. Lock fades at 24 s over deep water and returns at 36 s, with a short loss at 50 s.
  Noise error{13};
  std::vector<Ping> log;
  for (int i = 0; i <= 120; ++i) {
    double t = i * 0.5;
    int beams = t >= 24 && t < 26 ? 2 : t >= 26 && t < 36 ? 0 : t >= 50 && t < 51 ? 1 : i % 7 == 3 ? 3 : 4;
    log.push_back({t, beams == 0 ? 0 : beams < 3 ? 0.4 + error.bell(0.2) : 1.5 + error.bell(0.03), beams});
  }
  double used = 0;
  for (const Ping& p : log) {
    if (locked(p)) used = p.speed;
    row(p.time, used, p.speed);
  }
  double gap = longestDropout(log);
  std::cout << "Longest dropout reported: " << gap << " s\n";
  say("You report a longest dropout of " + text(gap) + " s. At 1.5 m/s that is " + text(std::round(gap * 15) / 10) + " m of travel.");
  if (!submitting()) return 0;
  auto lock = [](const std::string& name, Ping p, bool want, const std::string& advice) {
    check(name, locked(p) == want, text(p.beams) + " beams at " + text(p.speed) + " m/s: " + (locked(p) ? "lock" : "no lock"), advice);
  };
  lock("Three beams are enough", {0, 1.5, 3}, true, "Use three or more.");
  lock("Two beams are not", {0, 0.4, 2}, false, "Two beams cannot give a full velocity.");
  lock("Stopped is not the same as lost", {0, 0, 4}, true, "All four beams are there. Use the beam count and ignore the speed.");
  auto length = [](const std::string& name, std::vector<Ping> v, double want, const std::string& advice) { expect(name, longestDropout(v), want, " s", advice); };
  length("The long dropout in the log", log, 12, "It starts at 24 s, when only two beams are left, and ends at 36 s. Keep the first time.");
  length("No dropout", {{0, 1, 4}, {1, 1, 3}, {2, 0, 4}}, 0, "With lock all the way through, the answer is 0.");
  length("The longer of two", {{0, 0, 0}, {1, 0, 0}, {2, 0, 1}, {5, 1, 4}, {6, 0, 0}, {8, 1, 4}}, 5, "Lock is missing from the first line until 5 s. Keep the largest gap you find.");
  length("Lock never comes back", {{10, 1, 4}, {11, 0, 2}, {12, 0, 0}, {19, 0, 0}}, 8, "Count up to the last line.");
  length("An empty log", {}, 0, "With no lines the loop should not run.");
}
`,
    },
  },
  {
    id: 'masc-115',
    will: 'You’ll turn the travel time of a sound pulse into a range, for two kinds of beacon.',
    matters: 'This matters because using the wrong sum puts a beacon at twice its real distance, or half of it.',
    minutes: '10–15',
    needs: ['masc-025', 'masc-031', 'masc-049'],
    success: 'Both kinds of beacon give the right range, and an impossible time gives −1.',
    watch: 'What does the transponder do when the pulse reaches it, and when does the timing stop?',
    after: 'The video’s ship finds a range and an angle. You’ll work out the range only, and also handle a beacon that sends without being asked.',
    explain: [
      'Sound travels at about 1,500 m/s in seawater. Time a pulse and you have a distance. First you have to know which trip you timed.',
      'A transponder answers when it hears you. You time from your pulse to its reply, so the sound has gone there and back. The transponder also waits a fixed time before it answers, called the turnaround. Take that off, then halve what is left.',
      'Say the reply comes after 0.9 s and the turnaround is 0.1 s. The sound was travelling for 0.8 s, and 0.4 s of that was one way. At 1,500 m/s the range is 600 m.',
      'A one-way beacon sends at times you both know. You compare when it sent with when you heard it, and there is nothing to halve. It only works if the two clocks agree. A clock that is 10 ms out gives a range that is 15 m out.',
      'A network ping is also a round trip with a delay at the far end. The difference is the speed. Sound is slow enough that Nautilus moves noticeably while it waits.',
    ],
    equation: ['r=\\frac{c\\,(t-t_{\\rm turn})}{2}', 'Range r equals sound speed c times the reply time minus the turnaround time, divided by two.'],
    predict: {
      ask: 'A reply arrives 1.2 s after your pulse. The turnaround is 0.2 s and sound moves at 1,500 m/s. What is the range?',
      choices: [
        { text: '1,500 m', why: 'That is the whole path, there and back. The beacon is half that far away.' },
        { text: '900 m', why: 'That halves the time but leaves the turnaround in. The beacon was waiting for 0.2 s, not listening to travelling sound.' },
        { text: '750 m', right: true, why: 'Yes. 1.0 s of travel is 0.5 s each way, and 0.5 × 1,500 is 750.' },
      ],
    },
    steps: [
      'Press Run. Nautilus passes a transponder that is 120 m away at the closest point. Compare the two lines.',
      'Fix `replyRange`. Take off the turnaround and count one direction only.',
      'Fix `oneWayRange`, which halves something it should not.',
      'Return −1 from both when the sound would have to arrive before it left. Then submit.',
    ],
    hints: [
      'For each function, say aloud how many times the sound crosses the gap.',
      'If the travel time is below 0, return −1 before you do anything else.',
      '`return (seconds - turnaround) * soundSpeed / 2;`',
    ],
    cause: { text: 'If one answer is exactly double or half, the trip has been counted wrongly. For returning early from a function, go back to', lesson: 'masc-031' },
    gained: 'Nautilus can now measure its distance from both kinds of beacon.',
    task: {
      kind: 'code',
      file: 'ranging.cpp',
      plot: { x: 'Seconds', y: 'Range, m', lines: ['Your range', 'True range'] },
      starter: cc`// Range to a transponder that answers our pulse, in metres.
// seconds is from our pulse to its reply. It waits turnaround seconds before it answers.
// Returns -1 if the time is impossible.
double replyRange(double seconds, double turnaround, double soundSpeed) {
  return seconds * soundSpeed;
}

// Range to a beacon whose clock matches ours, in metres.
// sent and heard are times in seconds. Returns -1 if it was heard before it was sent.
double oneWayRange(double sent, double heard, double soundSpeed) {
  return (heard - sent) * soundSpeed / 2;
}
`,
      solution: cc`// Range to a transponder that answers our pulse, in metres.
// seconds is from our pulse to its reply. It waits turnaround seconds before it answers.
// Returns -1 if the time is impossible.
double replyRange(double seconds, double turnaround, double soundSpeed) {
  double travel = seconds - turnaround;
  if (travel < 0) {
    return -1;
  }
  return travel * soundSpeed / 2;
}

// Range to a beacon whose clock matches ours, in metres.
// sent and heard are times in seconds. Returns -1 if it was heard before it was sent.
double oneWayRange(double sent, double heard, double soundSpeed) {
  double travel = heard - sent;
  if (travel < 0) {
    return -1;
  }
  return travel * soundSpeed;
}
`,
      harness: cc`#include "check.hpp"
#include <algorithm>
#include "ranging.cpp"

int main() {
  using namespace masc;
  // A simple teaching pass at 2 m/s. Nautilus is treated as still while each pulse travels.
  double worst = 0;
  for (int t = 0; t <= 300; t += 5) {
    double truth = std::hypot(2.0 * (t - 150), 120);
    double got = replyRange(2 * truth / 1500 + 0.1, 0.1, 1500);
    worst = std::max(worst, std::fabs(got - truth));
    row(t, got, truth);
  }
  std::cout << "Reply after 0.9 s, turnaround 0.1 s: " << replyRange(0.9, 0.1, 1500) << " m\nSent at 12.0 s, heard at 12.4 s: " << oneWayRange(12, 12.4, 1500) << " m\n";
  say("Your range is up to " + text(std::round(worst)) + " m from the true range during the pass.");
  if (!submitting()) return 0;
  expect("A reply after 0.9 s", replyRange(0.9, 0.1, 1500), 600, " m", "Take off the turnaround, then halve the travel time.");
  expect("A slower sound speed", replyRange(1.25, 0.25, 1480), 740, " m", "Use the sound speed you were given.");
  expect("Right beside the transponder", replyRange(0.1, 0.1, 1500), 0, " m", "When all of the time is turnaround, the range is 0.");
  expect("A reply that came too soon", replyRange(0.05, 0.1, 1500), -1, "", "Nothing can answer before its turnaround. Return -1.");
  expect("A one-way beacon", oneWayRange(12, 12.4, 1500), 600, " m", "The sound crossed once. Do not halve it.");
  expect("A one-way beacon later in the dive", oneWayRange(3600, 3600.8, 1500), 1200, " m", "Use heard minus sent.");
  expect("Heard before it was sent", oneWayRange(5, 4.9, 1500), -1, "", "The clocks disagree, so there is no range. Return -1.");
  check("The whole pass is right", worst < 0.5, "up to " + text(std::round(worst)) + " m out", "If the chart is about double, the trip is counted twice.");
}
`,
    },
  },
  {
    id: 'l21',
    will: 'You’ll track Nautilus through a dive by speed and heading, then compare the answer with the next fix.',
    matters: 'This matters because there is no satellite signal below the surface, and this is how Nautilus knows where it is.',
    minutes: '15–20',
    needs: ['masc-053', 'masc-054', 'masc-109'],
    success: 'Your track is right for every heading, and the gap at the next fix tells you the current.',
    watch: 'Where will the car be after an hour if the initial position is zero and its speed stays at 60 km/h?',
    after: 'That gives 60 km along one line. Resolve the speed of Nautilus into east and north components before updating both coordinates. A current can push the real track away from the prediction.',
    explain: [
      'Dead reckoning starts at the last known position and adds each bit of travel. In one step the distance is speed × time, and the heading says how much of it goes east and how much goes north.',
      'Heading is measured clockwise from north, so east uses sine and north uses cosine. In maths books the angle starts at the other axis, and the two are the other way round. Check with 90°. Sine is 1, so all the travel is east.',
      'The speed here is through the water. If the water itself moves, dead reckoning cannot see it. A current of 0.2 m/s for 300 s carries Nautilus 60 m away while the track looks perfect.',
      'The next fix shows the total error. Take fix minus estimate, then divide by the time since the last fix. A gap of 24 m east after 120 s means Nautilus drifted at 0.2 m/s east. Most of that is usually current, but speed and compass errors are mixed in too.',
      'The estimate is not the truth. Keep the two apart in your head and in your code.',
    ],
    equation: [
      '\\Delta x=v\\sin h\\,\\Delta t,\\quad\\Delta y=v\\cos h\\,\\Delta t',
      'The step east is speed times the sine of the heading times the time step. The step north uses the cosine.',
    ],
    predict: {
      ask: 'Nautilus heads 180° at 1.5 m/s for 10 s. Which way does it go?',
      choices: [
        { text: '15 m south', right: true, why: 'Yes. Cosine of 180° is −1 and sine is 0.' },
        { text: '15 m west', why: 'That swaps sine and cosine. West is a heading of 270°.' },
        { text: '15 m north', why: 'The sign was lost. Cosine of 180° is −1, so north goes down.' },
      ],
    },
    steps: [
      'Press Run. Nautilus dives, runs 225 m at 60°, then 225 m at 150°. Compare your position with the true one.',
      'Fix `advance` so a heading of 90° goes east.',
      'Write `driftRate`, which turns the gap at the fix into metres per second.',
      'Submit. Look at how much of the gap was current.',
    ],
    hints: [
      'Try a heading of 0 in your head. All the travel should be north.',
      'East goes with sin and north goes with cos.',
      'In driftRate, `d.east = (fix.east - estimate.east) / seconds;` and the same for north.',
    ],
    cause: { text: 'If 45° is right and 90° is not, sine and cosine are swapped. Go back to', lesson: 'masc-054' },
    gained: 'Nautilus can now keep track of itself under water and learn from each fix.',
    task: {
      kind: 'code',
      file: 'reckon.cpp',
      plot: { x: 'Seconds under water', y: 'East, m', lines: ['Your estimate', 'True position'] },
      starter: cc`#include <cmath>

const double pi = 3.14159265358979;

// Metres east and north, or metres per second east and north.
struct Place {
  double east = 0;
  double north = 0;
};

// The position after dt seconds. speed is through the water in m/s.
// heading is in degrees, clockwise from north.
Place advance(Place from, double speed, double heading, double dt) {
  double angle = heading * pi / 180;
  Place p;
  p.east = from.east + speed * std::cos(angle) * dt;
  p.north = from.north + speed * std::sin(angle) * dt;
  return p;
}

// Average drift since the last fix, in m/s east and north. seconds is more than 0.
Place driftRate(Place estimate, Place fix, double seconds) {
  Place d;
  return d;
}
`,
      solution: cc`#include <cmath>

const double pi = 3.14159265358979;

// Metres east and north, or metres per second east and north.
struct Place {
  double east = 0;
  double north = 0;
};

// The position after dt seconds. speed is through the water in m/s.
// heading is in degrees, clockwise from north.
Place advance(Place from, double speed, double heading, double dt) {
  double angle = heading * pi / 180;
  Place p;
  p.east = from.east + speed * std::sin(angle) * dt;
  p.north = from.north + speed * std::cos(angle) * dt;
  return p;
}

// Average drift since the last fix, in m/s east and north. seconds is more than 0.
Place driftRate(Place estimate, Place fix, double seconds) {
  Place d;
  d.east = (fix.east - estimate.east) / seconds;
  d.north = (fix.north - estimate.north) / seconds;
  return d;
}
`,
      harness: cc`#include "check.hpp"
#include <algorithm>
#include <cstdint>
#include "reckon.cpp"

${noise}
static std::string tell(Place p, const std::string& unit = " m") {
  double k = unit == " m" ? 10 : 1000;
  auto near = [k](double v) { return masc::text(std::round(v * k) / k + 0.0); };
  return near(p.east) + unit + " east, " + near(p.north) + unit + " north";
}
int main() {
  using namespace masc;
  // A simple teaching dive with a steady current. Your code is given speed and heading, never the true position.
  Place mine, truth;
  const double setEast = 0.2, setNorth = -0.05;
  for (int t = 0; t <= 300; ++t) {
    if (t % 5 == 0) row(t, mine.east, truth.east);
    if (t == 300) break;
    double heading = t < 150 ? 60 : 150, a = heading * 3.14159265358979 / 180;
    mine = advance(mine, 1.5, heading, 1);
    truth.east += 1.5 * std::sin(a) + setEast;
    truth.north += 1.5 * std::cos(a) + setNorth;
  }
  Noise error{31};
  Place fix{truth.east + error.bell(1.5), truth.north + error.bell(1.5)};
  Place d = driftRate(mine, fix, 300);
  double gap = std::hypot(fix.east - mine.east, fix.north - mine.north);
  std::cout << "Your estimate: " << tell(mine) << "\nSurface fix:   " << tell(fix) << "\nDrift: " << tell(d, " m/s") << '\n';
  say("The fix is " + text(std::round(gap)) + " m from your estimate after 300 s under water.");
  if (!submitting()) return 0;
  auto test = [](const std::string& name, Place got, double east, double north, double by, const std::string& unit, const std::string& advice) {
    check(name, nearly(got.east, east, by) && nearly(got.north, north, by), tell(got, unit) + ", expected " + tell({east, north}, unit), advice);
  };
  test("Heading north", advance({}, 2, 0, 10), 0, 20, 0.01, " m", "At 0 degrees all the travel is north. North uses cos.");
  test("Heading east", advance({}, 2, 90, 10), 20, 0, 0.01, " m", "At 90 degrees all the travel is east. East uses sin.");
  test("Heading south-west from a known place", advance({100, -40}, 1, 225, 10), 92.93, -47.07, 0.01, " m", "Add to the position you were given, and keep the signs.");
  test("Two legs add up", mine, 307.36, -82.36, 0.5, " m", "225 m at 60 degrees, then 225 m at 150 degrees.");
  test("The gap becomes a drift", driftRate({100, 50}, {124, 41}, 120), 0.2, -0.075, 0.001, " m/s", "Fix minus estimate, divided by the seconds between fixes.");
  test("The drift matches the current", d, setEast, setNorth, 0.03, " m/s", "The current was 0.2 m/s east and 0.05 m/s south.");
}
`,
    },
  },
  {
    id: 'masc-117',
    will: 'You’ll use a position that arrives four seconds late without pulling Nautilus backwards.',
    matters: 'This matters because at 2 m/s a fix that is 4 s old describes a place 8 m behind the vehicle.',
    minutes: '15–20',
    needs: ['masc-030', 'masc-034', 'masc-115', 'l21'],
    success: 'The fix is compared with the track at the moment it was measured, and the correction is added to the newest position.',
    watch: 'The position measurement arrives late. What do they know about it that lets them put it back in order?',
    after: 'The video deals with delays of about 60 ms. An acoustic position for Nautilus can take seconds, so the error is much larger.',
    explain: [
      'An acoustic fix takes time. The sound has to travel, the ship has to do the sums, and then the answer is sent down by sound. By then Nautilus has moved.',
      'Two times matter. One is when the fix was measured. The other is when it arrived. Each fix carries a timestamp for the first, and that is the one to use.',
      'Nautilus keeps a short history of its own track. Look up where the track was at the time of the fix and compare the two there. The difference is the error in the track. Then add that difference to where the track is now.',
      'Say the newest point is 100 m at 50 s, and a fix for 46 s says 102 m. The track was at 92 m then, so it was 10 m short. The best position now is 110 m. Using the fix as it came would give 102 m.',
      'The time often falls between two points. Take the share of the time that has passed and move the same share of the distance. This is called linear interpolation, and it assumes steady speed between the points.',
    ],
    equation: ['x(t)=x_1+\\frac{t-t_1}{t_2-t_1}(x_2-x_1)', 'Position at time t equals the first position plus the share of the time step that has passed, times the change in position.'],
    predict: {
      ask: 'The track was at 30 m at 10 s and 38 m at 14 s. Where was it at 11 s?',
      choices: [
        { text: '32 m', right: true, why: 'Yes. One of the four seconds has passed, so add a quarter of 8 m.' },
        { text: '34 m', why: 'That is halfway. 11 s is a quarter of the way from 10 s to 14 s.' },
        { text: '38 m', why: 'That is the next point. The track had not reached it yet.' },
      ],
    },
    steps: [
      'Press Run. Your position saws up and down, because each old fix is treated as new.',
      'Write `eastAt`. Loop over neighbouring pairs of points, find the pair around the time you want, and interpolate.',
      'Write `alignedEast`. Compare the fix with the track at the fix’s own time, then shift the newest point.',
      'Submit. The steps between points are uneven in one test.',
    ],
    hints: [
      'Deal with the ends first. Before the first point, return the first. After the last point, return the last.',
      'Inside the loop, i and i + 1 are a pair. Use them if the time is at or before the time of point i + 1.',
      'For the last part, `return track[track.size() - 1].east + fix.east - eastAt(track, fix.time);`',
    ],
    cause: { text: 'If the program stops or gives a huge number, the loop is reading past the last pair. Go back to', lesson: 'masc-030' },
    gained: 'Nautilus can now use late measurements without jumping backwards.',
    task: {
      kind: 'code',
      file: 'align.cpp',
      plot: { x: 'Seconds', y: 'Position error, m', lines: ['Your position', 'Late fix taken as new'] },
      starter: cc`#include <vector>

// A position east of the origin in metres, at a time in seconds.
struct Point {
  double time;
  double east;
};

// Where the track was at this time. The track has at least one point, oldest first.
// Outside the track, returns the nearest end.
double eastAt(std::vector<Point> track, double time) {
  return track[track.size() - 1].east;
}

// Best position now. fix.time is when the fix was measured, which is in the past.
double alignedEast(std::vector<Point> track, Point fix) {
  return fix.east;
}
`,
      solution: cc`#include <vector>

// A position east of the origin in metres, at a time in seconds.
struct Point {
  double time;
  double east;
};

// Where the track was at this time. The track has at least one point, oldest first.
// Outside the track, returns the nearest end.
double eastAt(std::vector<Point> track, double time) {
  if (time <= track[0].time) {
    return track[0].east;
  }
  for (int i = 0; i + 1 < (int)track.size(); i++) {
    Point a = track[i];
    Point b = track[i + 1];
    if (time <= b.time) {
      double share = (time - a.time) / (b.time - a.time);
      return a.east + share * (b.east - a.east);
    }
  }
  return track[track.size() - 1].east;
}

// Best position now. fix.time is when the fix was measured, which is in the past.
double alignedEast(std::vector<Point> track, Point fix) {
  double error = fix.east - eastAt(track, fix.time);
  return track[track.size() - 1].east + error;
}
`,
      harness: cc`#include "check.hpp"
#include <algorithm>
#include <cstdint>
#include "align.cpp"

${noise}
int main() {
  using namespace masc;
  // A simple teaching run at 2 m/s. The track falls behind by 0.15 m each second. Fixes are 4 s late.
  Noise error{9};
  std::vector<Point> track;
  Point fix{0, 0};
  double worst = 0, naive = 0;
  for (int t = 0; t <= 60; ++t) {
    double truth = 2 * t;
    track.push_back({(double)t, 1.85 * t});
    if (t >= 9 && (t - 4) % 5 == 0) fix = {(double)t - 4, 2.0 * (t - 4) + error.bell(0.4)};
    if (t < 9) continue;
    double off = alignedEast(track, fix) - truth;
    worst = std::max(worst, std::fabs(off));
    naive = std::max(naive, std::fabs(fix.east - truth));
    row(t, off, fix.east - truth);
  }
  std::cout << "Track at 30.5 s: " << eastAt(track, 30.5) << " m\nWorst error: " << std::round(worst * 10) / 10 << " m\n";
  say("Your position is never more than " + text(std::round(worst * 10) / 10) + " m out. Taking each fix as new is up to " + text(std::round(naive * 10) / 10) + " m out.");
  if (!submitting()) return 0;
  std::vector<Point> uneven = {{10, 30}, {14, 38}, {15, 41}, {20, 21}};
  expect("Exactly on a point", eastAt(uneven, 14), 38, " m", "At the time of a point, give that point.");
  expect("A quarter of the way along", eastAt(uneven, 11), 32, " m", "Use the share of the time that has passed between the two points.");
  expect("While heading west", eastAt(uneven, 17.5), 31, " m", "The track goes from 41 m to 21 m, so it comes down.");
  expect("Before the track starts", eastAt(uneven, 3), 30, " m", "Give the first point.");
  expect("After the track ends", eastAt(uneven, 99), 21, " m", "Give the last point, and do not read past it.");
  expect("A track with one point", eastAt({{5, 12}}, 6), 12, " m", "There is no pair to look at, so give the only point.");
  expect("A late fix moves the newest point", alignedEast({{46, 92}, {48, 96}, {50, 100}}, {46, 102}), 110, " m", "The track was 10 m short at 46 s, so move the newest point by 10 m.");
  expect("A fix behind the track", alignedEast({{0, 0}, {10, 20}}, {5, 7}), 17, " m", "The track was 3 m too far along at 5 s.");
  check("The whole run stays close", worst < 3, "up to " + text(std::round(worst * 10) / 10) + " m out", "Compare the fix with the track at fix.time, then shift the newest point.");
}
`,
    },
  },
  {
    id: 'masc-118',
    will: 'You’ll run the same dive 200 times with random errors and measure how far the answers spread.',
    matters: 'This matters because a position without an error size can send Nautilus into water you meant to avoid.',
    minutes: '15–20',
    needs: ['masc-028', 'masc-046', 'l21'],
    success: 'Your spread is right for any list of numbers, and about 95% of the tracks end within two spreads of the average.',
    watch: 'Which error is carried into the next calculation? What happens if you repeat that step many times?',
    after: 'Position predictions can drift. A new observation has its own error. Repeat the dive with different errors and measure how far the resulting positions spread.',
    explain: [
      'Each simulated track below has the same plan, but every second its speed is wrong by a small random amount. No track is the right one. What you can describe is how widely they scatter.',
      'The usual measure is the standard deviation, and we will call it the spread. Find the average. For each value, take how far it is from the average and square that. Average the squares, then take the square root.',
      'The squares matter. If you average the plain distances, those above and below the average cancel and you always get 0. The square root at the end brings the answer back to metres. Before the square root it is called the variance.',
      'Take the values 1, 1, 5 and 5. The average is 3, every value is 2 away, the squares are all 4, and the spread is 2.',
      'For errors that follow a bell curve, about 68% of values fall within one spread of the average and about 95% within two. Random errors partly cancel, so here the spread grows with the square root of time. Four times as long gives twice the spread.',
    ],
    equation: ['\\sigma=\\sqrt{\\frac{1}{N}\\sum(x_i-\\bar x)^2}', 'Spread sigma equals the square root of the average of the squared distances from the mean.'],
    predict: {
      ask: 'The spread is 3 m after 100 s of random error. What is it after 400 s?',
      choices: [
        { text: '12 m', why: 'That would be a steady error such as a bias. Random errors partly cancel.' },
        { text: '6 m', right: true, why: 'Yes. Four times as long, and the square root of 4 is 2.' },
        { text: '3 m', why: 'Later errors still add to the scatter, so it keeps growing.' },
      ],
    },
    steps: [
      'Press Run. The tracks really do scatter, but the starter reports a spread of 0. Work out why.',
      'Fix `spread`. Square each distance, average the squares, then take the square root.',
      'Write `shareWithin`, the share of values no further than limit from the average.',
      'Submit. It is tested with negative values, equal values and an empty list.',
    ],
    hints: [
      'Add up the distances for 1, 1, 5 and 5 by hand. They cancel.',
      '`total += away * away;` and at the end `return std::sqrt(total / values.size());`',
      'std::fabs gives the size of a number without its sign. Count with an int, then write `(double)inside / values.size()`.',
    ],
    cause: { text: 'If shareWithin gives only 0 or 1, two whole numbers are being divided. Go back to', lesson: 'masc-022' },
    gained: 'You can now say how sure Nautilus is about its position, in metres.',
    task: {
      kind: 'code',
      file: 'spread.cpp',
      plot: { x: 'Minutes under water', y: 'Metres', lines: ['Spread of 200 tracks', 'Average error'] },
      starter: cc`#include <cmath>
#include <vector>

// Average of the values, or 0 if there are none.
double average(std::vector<double> values) {
  if (values.empty()) {
    return 0;
  }
  double total = 0;
  for (int i = 0; i < (int)values.size(); i++) {
    total += values[i];
  }
  return total / values.size();
}

// Standard deviation, in the same units as the values. 0 if there are none.
double spread(std::vector<double> values) {
  if (values.empty()) {
    return 0;
  }
  double middle = average(values);
  double total = 0;
  for (int i = 0; i < (int)values.size(); i++) {
    double away = values[i] - middle;
    total += away;
  }
  return total / values.size();
}

// Share of the values, from 0 to 1, that are no further than limit from the average.
double shareWithin(std::vector<double> values, double limit) {
  return 0;
}
`,
      solution: cc`#include <cmath>
#include <vector>

// Average of the values, or 0 if there are none.
double average(std::vector<double> values) {
  if (values.empty()) {
    return 0;
  }
  double total = 0;
  for (int i = 0; i < (int)values.size(); i++) {
    total += values[i];
  }
  return total / values.size();
}

// Standard deviation, in the same units as the values. 0 if there are none.
double spread(std::vector<double> values) {
  if (values.empty()) {
    return 0;
  }
  double middle = average(values);
  double total = 0;
  for (int i = 0; i < (int)values.size(); i++) {
    double away = values[i] - middle;
    total += away * away;
  }
  return std::sqrt(total / values.size());
}

// Share of the values, from 0 to 1, that are no further than limit from the average.
double shareWithin(std::vector<double> values, double limit) {
  if (values.empty()) {
    return 0;
  }
  double middle = average(values);
  int inside = 0;
  for (int i = 0; i < (int)values.size(); i++) {
    if (std::fabs(values[i] - middle) <= limit) {
      inside = inside + 1;
    }
  }
  return (double)inside / values.size();
}
`,
      harness: cc`#include "check.hpp"
#include <algorithm>
#include <cstdint>
#include "spread.cpp"

${noise}
static double tenth(double v) { return std::round(v * 10) / 10 + 0.0; }
int main() {
  using namespace masc;
  // A simple teaching model. Each second every track is wrong by a random 0.3 m. In theory the spread is 0.3 times the square root of time.
  Noise error{2024};
  std::vector<double> tracks(200, 0.0);
  for (int t = 0; t <= 600; ++t) {
    if (t % 30 == 0) row(t / 60.0, spread(tracks), average(tracks));
    if (t < 600) for (double& x : tracks) x += error.bell(0.3);
  }
  double end = spread(tracks), inside = shareWithin(tracks, 2 * end);
  std::cout << "After 10 minutes: average error " << tenth(average(tracks)) << " m, spread " << tenth(end) << " m\nFirst five tracks: ";
  for (int i = 0; i < 5; ++i) std::cout << tenth(tracks[i]) << (i < 4 ? ", " : " m\n");
  std::cout << "Share within two spreads: " << std::round(inside * 100) << "%\n";
  say("After 10 minutes you report a spread of " + text(tenth(end)) + " m. The average error is " + text(tenth(average(tracks))) + " m.");
  if (!submitting()) return 0;
  auto test = [](const std::string& name, std::vector<double> v, double whole, double sample, const std::string& advice) {
    double got = spread(v);   // dividing by N or by N - 1 are both used in practice
    check(name, nearly(got, whole) || nearly(got, sample), text(got) + ", expected " + text(whole), advice);
  };
  test("The worked example", {1, 1, 5, 5}, 2, 2.3094, "Square each distance, average, then take the square root.");
  test("Negative values", {-4, -2, 0, 2, 4}, 2.82843, 3.16228, "Square the distance from the average, not the value.");
  test("Values far from zero", {1000, 1003, 1006}, 2.44949, 3, "Take the average away first.");
  test("Equal values have no spread", {7, 7, 7}, 0, 0, "Every value is on the average.");
  double none = spread({});
  check("An empty list is safe", none == 0 && shareWithin({}, 1) == 0, text(none), "Return 0 before you divide.");
  expect("Half the values are close", shareWithin({-10, -1, 1, 10}, 1), 0.5, "", "Count those no further than limit from the average, then divide as doubles.");
  check("The spread of 200 tracks", end > 6.2 && end < 8.5, text(tenth(end)) + " m", "Theory says about 7.3 m after 600 s.");
  check("Most tracks are within two spreads", inside > 0.9 && inside < 1, text(std::round(inside * 100)) + "%", "For a bell curve it is about 95%.");
}
`,
    },
  },
  {
    id: 'masc-119',
    will: 'You’ll combine two depth sensors so that the better one counts for more.',
    matters: 'This matters because a plain average lets a poor sensor spoil a good one.',
    minutes: '10–15',
    needs: ['masc-034', 'masc-113', 'masc-118'],
    success: 'The result leans towards the surer sensor, and its variance is smaller than either one alone.',
    watch: 'When the sensor is perfect, what does the gain become? What if the sensor is very noisy?',
    after: 'The video combines a prediction with a GPS reading. You’ll combine two depth sensors, and the sum is the same.',
    explain: [
      'Variance is the spread squared. A sensor with a spread of 2 m has a variance of 4 m². A small variance means you can trust it.',
      'Start from the first reading and move part of the way towards the second. The share to move is the first variance divided by the two variances added together. If the first is poor, its variance is large and you move a long way.',
      'Say the first sensor gives 100 with variance 4 and the second gives 106 with variance 12. The share is 4 ÷ 16, or a quarter. A quarter of 6 is 1.5, so the answer is 101.5.',
      'The result is surer than either input. Its variance is the two variances multiplied together, divided by their sum. Here 48 ÷ 16 gives 3, which is less than 4. Even a poor sensor helps a little.',
      'This is only true if the errors are independent, meaning one does not tell you about the other. Two pressure sensors zeroed with the same wrong surface value are both wrong together. The sum would claim you are sure when you are not.',
    ],
    equation: [
      'g=\\frac{\\sigma_1^2}{\\sigma_1^2+\\sigma_2^2},\\quad x=x_1+g(x_2-x_1)',
      'The share g is the first variance over the sum of both variances. The result is the first value plus g times the difference.',
    ],
    predict: {
      ask: 'One sensor says 20 m with variance 1. Another says 24 m with variance 3. What is the combined depth?',
      choices: [
        { text: '22 m', why: 'That is the plain average. It ignores that the first sensor is surer.' },
        { text: '21 m', right: true, why: 'Yes. The share is 1 ÷ 4, and a quarter of the 4 m gap is 1 m.' },
        { text: '23 m', why: 'That leans towards the worse sensor. The larger variance should pull less.' },
      ],
    },
    steps: [
      'Press Run. The curve shows the variance for every possible share. The flat line is the variance you report.',
      'Work out the share from the two variances and use it for the value.',
      'Return the combined variance. Your line should touch the lowest point of the curve.',
      'Submit. It is tested with equal sensors, a very good one and a very poor one.',
    ],
    hints: [
      'Both variances add up at the bottom of the fraction.',
      '`double share = a.variance / (a.variance + b.variance);`',
      '`r.value = a.value + share * (b.value - a.value);` and `r.variance = a.variance * b.variance / (a.variance + b.variance);`',
    ],
    cause: { text: 'If the answer leans the wrong way, the wrong variance is on top. For what variance means, go back to', lesson: 'masc-118' },
    gained: 'Nautilus can now combine two sensors and say how sure it is of the result.',
    task: {
      kind: 'code',
      file: 'fuse.cpp',
      plot: { x: 'Share given to the second sensor', y: 'Variance, m²', lines: ['Your reported variance', 'Variance for each share'] },
      starter: cc`// A measurement and how unsure it is.
struct Estimate {
  double value;      // metres
  double variance;   // metres squared, more than 0
};

// Combines two independent measurements of the same depth.
Estimate fuse(Estimate a, Estimate b) {
  Estimate r;
  r.value = (a.value + b.value) / 2;
  r.variance = (a.variance + b.variance) / 2;
  return r;
}
`,
      solution: cc`// A measurement and how unsure it is.
struct Estimate {
  double value;      // metres
  double variance;   // metres squared, more than 0
};

// Combines two independent measurements of the same depth.
Estimate fuse(Estimate a, Estimate b) {
  double share = a.variance / (a.variance + b.variance);
  Estimate r;
  r.value = a.value + share * (b.value - a.value);
  r.variance = a.variance * b.variance / (a.variance + b.variance);
  return r;
}
`,
      harness: cc`#include "check.hpp"
#include <algorithm>
#include <cstdint>
#include "fuse.cpp"

${noise}
static double hundredth(double v) { return std::round(v * 100) / 100; }
int main() {
  using namespace masc;
  Estimate r = fuse({20, 1}, {24, 3});
  // If a share g goes to the second sensor, the variance is (1 - g)^2 x 1 + g^2 x 3.
  for (int i = 0; i <= 40; ++i) {
    double g = i / 40.0;
    row(g, r.variance, (1 - g) * (1 - g) * 1 + g * g * 3);
  }
  double share = (r.value - 20) / 4;
  std::cout << "20 m with variance 1, and 24 m with variance 3\nCombined: " << hundredth(r.value) << " m with variance " << hundredth(r.variance) << '\n';
  say("You gave the second sensor " + text(std::round(share * 100)) + "% and report a variance of " + text(hundredth(r.variance)) + ". The curve is lowest at 25%.");
  if (!submitting()) return 0;
  auto test = [](const std::string& name, Estimate a, Estimate b, double value, double variance, const std::string& advice) {
    Estimate got = fuse(a, b);
    check(name, nearly(got.value, value, 0.01) && nearly(got.variance, variance, 0.01), text(got.value) + " m, variance " + text(got.variance) + ", expected " + text(value) + " m, variance " + text(variance), advice);
  };
  test("The video's example", {100, 4}, {106, 12}, 101.5, 3, "The share is 4 over 16. The new variance is 4 times 12 over 16.");
  test("The other way round", {106, 12}, {100, 4}, 101.5, 3, "The order of the sensors should not matter.");
  test("Two equal sensors", {10, 2}, {12, 2}, 11, 1, "Equal sensors meet in the middle and halve the variance.");
  test("Negative values", {-10, 1}, {-4, 2}, -8, 0.666667, "Keep the signs.");
  test("A nearly perfect second sensor", {50, 9}, {60, 0.000001}, 60, 0, "Almost all of the share goes to the surer sensor.");
  test("A hopeless second sensor", {50, 4}, {900, 100000000}, 50, 4, "A huge variance should count for almost nothing.");
  // 500 noisy pairs. The fused answer should beat the good sensor on its own.
  Noise error{99};
  double fused = 0, good = 0;
  for (int i = 0; i < 500; ++i) {
    double a = 15 + error.bell(1), b = 15 + error.bell(1.5), f = fuse({a, 1}, {b, 2.25}).value;
    fused += (f - 15) * (f - 15) / 500;
    good += (a - 15) * (a - 15) / 500;
  }
  check("Better than the good sensor alone", fused < 0.78 * good, "variance " + text(hundredth(fused)) + " against " + text(hundredth(good)), "Over 500 noisy readings the combined depth should be closer to the truth.");
}
`,
    },
  },
  {
    id: 'masc-120',
    will: 'You’ll build a Kalman filter for one position and watch how much it trusts each new fix.',
    matters: 'This matters because Nautilus has to blend its own track with noisy fixes every second, and the best blend keeps changing.',
    minutes: '15–20',
    needs: ['masc-035', 'l21', 'masc-119'],
    success: 'The variance grows when you predict and shrinks when you correct, and the gain settles at 0.25.',
    watch: 'How big is the surprise in the car example, and how much of it does the filter believe?',
    after: 'The video does one update for a car at 100 m. You’ll repeat it every second for Nautilus, and its numbers turn out to be where your filter settles.',
    explain: [
      'A Kalman filter does two things over and over. It predicts where Nautilus should be now, then corrects that with a measurement. It carries a position and the variance of that position.',
      'Predicting moves the position by speed × time. It also makes us less sure, because the speed is never exact, so the variance has to grow. The amount per second is called process noise. You choose it from how good the speed is.',
      'Correcting is the fusion you have already written. The gain is variance ÷ (variance + fix variance). Move that share of the way to the fix. Then multiply the variance by 1 − gain.',
      'Use a variance of 4, a fix variance of 12 and a difference of 6 m. The gain is 0.25, the position moves 1.5 m and the variance drops to 3. If one second of travel then adds 1, it is back to 4, and the next gain is 0.25 again. The filter has settled.',
      'If you forget to let the variance grow, the gain falls towards 0. The filter becomes sure of itself and stops listening to fixes.',
    ],
    equation: [
      'K=\\frac{P}{P+R},\\quad x\\leftarrow x+K(z-x),\\quad P\\leftarrow(1-K)P',
      'Gain K is the variance P over P plus the fix variance R. The position moves by K times the fix z minus x. Then P is multiplied by one minus K.',
    ],
    predict: {
      ask: 'Nautilus misses ten fixes in a row, so it only predicts. What is the gain at the next fix?',
      choices: [
        { text: 'Higher than usual', right: true, why: 'Yes. The variance grew ten times without a correction, so the fix is worth more.' },
        { text: 'The same as usual', why: 'The gain depends on the variance, and that has been growing.' },
        { text: 'Lower than usual', why: 'That would mean ignoring the fix exactly when it is needed most.' },
      ],
    },
    steps: [
      'Press Run. The gain is stuck at 0.5, whatever the variances are.',
      'In `correct`, work out the gain from the two variances. Run again and watch it fall towards 0.',
      'In `predict`, let the variance grow by growth for each second. Run again. The gain should now level out.',
      'Submit. Read the printed steps and check one of them by hand.',
    ],
    hints: [
      'The gain is the share from the last lesson. The prediction is the first sensor and the fix is the second.',
      '`gain = variance / (variance + fixVariance);`',
      '`variance = variance + growth * seconds;` belongs in predict.',
    ],
    cause: { text: 'If the gain sinks to nearly 0 after many steps, predict is not adding any variance. For how the share works, go back to', lesson: 'masc-119' },
    gained: 'Nautilus can now blend its own track with noisy fixes and knows how much to trust each one.',
    task: {
      kind: 'code',
      file: 'kalman.cpp',
      plot: { x: 'Seconds', y: 'Gain', lines: ['Your gain', 'Where it should settle'] },
      starter: cc`// Tracks one position with a Kalman filter. Keep these names, because later lessons use them.
class Filter {
 public:
  double position;   // metres
  double variance;   // metres squared
  double gain = 0;   // share of the last fix that was believed

  Filter(double start, double startVariance) {
    position = start;
    variance = startVariance;
  }

  // Moves on by this many seconds. growth is the variance added each second.
  void predict(double speed, double seconds, double growth) {
    position = position + speed * seconds;
  }

  // Blends in a measured position.
  void correct(double fix, double fixVariance) {
    gain = 0.5;
    position = position + gain * (fix - position);
    variance = (1 - gain) * variance;
  }
};
`,
      solution: cc`// Tracks one position with a Kalman filter. Keep these names, because later lessons use them.
class Filter {
 public:
  double position;   // metres
  double variance;   // metres squared
  double gain = 0;   // share of the last fix that was believed

  Filter(double start, double startVariance) {
    position = start;
    variance = startVariance;
  }

  // Moves on by this many seconds. growth is the variance added each second.
  void predict(double speed, double seconds, double growth) {
    position = position + speed * seconds;
    variance = variance + growth * seconds;
  }

  // Blends in a measured position.
  void correct(double fix, double fixVariance) {
    gain = variance / (variance + fixVariance);
    position = position + gain * (fix - position);
    variance = (1 - gain) * variance;
  }
};
`,
      harness: cc`#include "check.hpp"
#include <algorithm>
#include <cstdint>
#include "kalman.cpp"

${noise}
static double hundredth(double v) { return std::round(v * 100) / 100; }
int main() {
  using namespace masc;
  // A simple teaching run at 1.5 m/s. Real travel is wrong by about 1 m each second, and fixes by about 3.5 m.
  Noise error{17};
  Filter f(0, 100);
  double truth = 0, mine = 0, fixes = 0;
  for (int t = 1; t <= 120; ++t) {
    truth += 1.5 + error.bell(1);
    double fix = truth + error.bell(std::sqrt(12.0));
    f.predict(1.5, 1, 1);
    double before = f.position;
    f.correct(fix, 12);
    row(t, f.gain, 0.25);
    if (t <= 4 || t == 120) std::cout << t << " s: predicted " << hundredth(before) << ", fix " << hundredth(fix) << ", gain " << hundredth(f.gain) << ", now " << hundredth(f.position) << " m\n";
    mine += (f.position - truth) * (f.position - truth) / 120;
    fixes += (fix - truth) * (fix - truth) / 120;
  }
  say("The gain starts high and ends at " + text(hundredth(f.gain)) + ". Your typical error is " + text(hundredth(std::sqrt(mine))) + " m, and the fixes alone give " + text(hundredth(std::sqrt(fixes))) + " m.");
  if (!submitting()) return 0;
  Filter a(100, 4);
  a.correct(106, 12);
  check("The video's update", nearly(a.gain, 0.25) && nearly(a.position, 101.5) && nearly(a.variance, 3), "gain " + text(a.gain) + ", " + text(a.position) + " m, variance " + text(a.variance) + ", expected 0.25, 101.5 m, 3", "The gain is 4 over 16.");
  Filter b(50, 2);
  b.predict(-1.5, 4, 0.5);
  check("Predicting moves and adds doubt", nearly(b.position, 44) && nearly(b.variance, 4), text(b.position) + " m, variance " + text(b.variance) + ", expected 44 m, variance 4", "Move by speed times seconds, and add growth times seconds to the variance.");
  Filter c(0, 3);
  for (int i = 0; i < 10; ++i) c.predict(0, 1, 1);
  c.correct(-26, 12);
  check("Ten missed fixes raise the gain", nearly(c.gain, 0.52) && nearly(c.position, -13.52), "gain " + text(c.gain) + ", " + text(c.position) + " m, expected 0.52, -13.52 m", "The variance should be 13 by then, so the gain is 13 over 25.");
  check("The gain settles", nearly(f.gain, 0.25, 0.01), text(hundredth(f.gain)) + " after 120 s, expected 0.25", "It sinks to 0 if the variance never grows, and sticks if the gain is a fixed number.");
  check("Better than the fixes alone", mine < 0.6 * fixes, text(hundredth(std::sqrt(mine))) + " m against " + text(hundredth(std::sqrt(fixes))) + " m", "The filter should smooth the fixes without falling behind.");
}
`,
    },
  },
  {
    id: 'masc-121',
    will: 'You’ll make Nautilus refuse a fix that cannot be right, and still accept the next good one.',
    matters: 'This matters because one sound echo off a wall can move the position by 80 m in a second.',
    minutes: '15–20',
    needs: ['masc-033', 'masc-118', 'masc-120'],
    success: 'An 80 m jump is refused and changes nothing, and a good fix is accepted even after a long gap.',
    watch: 'Which two uncertainties affect the weight given to the next position fix?',
    after: 'A tight cluster of ordinary fixes does not rule out an occasional large error. Compare the disagreement with the expected spread before allowing a fix to move the estimate.',
    explain: [
      'An outlier is a measurement that does not fit what you know. In acoustic positioning the pulse may bounce off a wall and take a longer path. The fix looks normal, and the filter would pull Nautilus towards it.',
      'Before you correct, look at the surprise, which is fix minus predicted position. How large is too large? The prediction and the fix are both unsure, so a fair surprise has a variance of both added together.',
      'Refuse anything more than three spreads away. Square both sides and you avoid the square root. Refuse when surprise² is more than 9 × (variance + fix variance). This test is called a gate.',
      'With a variance of 4 and a fix variance of 12, the spread is 4 m and the gate is 12 m. An 80 m jump is refused.',
      'The gate must not be a fixed distance. After a minute without fixes the filter is less sure, its variance has grown, and a 24 m surprise may be true. A fixed 12 m gate would refuse every good fix from then on, and Nautilus would stay lost. Refusing a fix leaves the variance to keep growing, so this gate opens by itself.',
    ],
    equation: ['(z-x)^2\\le 9\\,(P+R)', 'Accept the fix z if its squared distance from the prediction x is no more than nine times the two variances added together.'],
    predict: {
      ask: 'A fix is 24 m from the prediction. The filter’s variance is 132 and the fix variance is 12. Should you use it?',
      choices: [
        { text: 'No, 24 m is a big jump', why: 'It is big for a filter that is sure. This one has a spread of 12 m, so 24 m is only two spreads.' },
        { text: 'Yes', right: true, why: 'Yes. 24² is 576, and 9 × 144 is 1,296.' },
        { text: 'Only half of it', why: 'The gain already decides how much to believe. The gate only decides whether to look at all.' },
      ],
    },
    steps: [
      'Press Run. One fix at 20 s is 80 m out. See what it does to the position and how long that lasts.',
      'In `useFix`, work out the surprise before you call correct.',
      'If it is outside the gate, return false and leave the filter alone.',
      'Submit. It is tested with jumps both ways and with a filter that has had no fixes for a while.',
    ],
    hints: [
      'You need three things: the fix, where the filter thinks it is, and both variances.',
      '`double surprise = fix - f.position;`',
      '`if (surprise * surprise > 9 * (f.variance + fixVariance)) { return false; }`',
    ],
    cause: { text: 'If good fixes are refused after a gap, the gate is a fixed distance. For how the variance grows, go back to', lesson: 'masc-120' },
    gained: 'Nautilus can now ignore an impossible fix without becoming deaf to good ones.',
    task: {
      kind: 'code',
      file: 'gate.cpp',
      uses: ['masc-120'],
      plot: { x: 'Seconds', y: 'Position error, m', lines: ['Your position', 'Latest fix'] },
      starter: cc`// Filter is your own, from the last lesson. It has position, variance and correct(fix, fixVariance).

// Uses a fix only if it is plausible. Returns true if it was used.
bool useFix(Filter& f, double fix, double fixVariance) {
  f.correct(fix, fixVariance);
  return true;
}
`,
      solution: cc`// Filter is your own, from the last lesson. It has position, variance and correct(fix, fixVariance).

// Uses a fix only if it is plausible. Returns true if it was used.
bool useFix(Filter& f, double fix, double fixVariance) {
  double surprise = fix - f.position;
  if (surprise * surprise > 9 * (f.variance + fixVariance)) {
    return false;
  }
  f.correct(fix, fixVariance);
  return true;
}
`,
      harness: cc`#include "check.hpp"
#include <algorithm>
#include <cstdint>
#include "kalman.cpp"
#include "gate.cpp"

${noise}
static double tenth(double v) { return std::round(v * 10) / 10; }
int main() {
  using namespace masc;
  // A simple teaching run at 1.5 m/s. The fix at 20 s is an echo, 80 m out. There are no fixes from 40 s to 70 s.
  Noise error{45};
  Filter f(0, 9);
  double truth = 0, worst = 0, last = 0;
  int refused = 0, late = 0;
  for (int t = 1; t <= 100; ++t) {
    truth += 1.5 + error.bell(1);
    double off = error.bell(std::sqrt(12.0)) + (t == 20 ? 80 : 0);
    f.predict(1.5, 1, 1);
    if (t < 40 || t > 70) {
      bool used = useFix(f, truth + off, 12);
      if (!used) ++refused;
      if (t > 70 && used) ++late;
      last = off;
    }
    row(t, f.position - truth, last);
    if (t >= 20 && t < 40) worst = std::max(worst, std::fabs(f.position - truth));
  }
  double end = std::fabs(f.position - truth);
  std::cout << "Fixes refused: " << refused << "\nWorst error after the bad fix: " << tenth(worst) << " m\nError at the end: " << tenth(end) << " m\n";
  say("The bad fix at 20 s is 80 m out. Your position is never more than " + text(tenth(worst)) + " m out after it.");
  if (!submitting()) return 0;
  Filter a(100, 4);
  bool used = useFix(a, 106, 12);
  check("An ordinary fix is used", used && nearly(a.position, 101.5), (used ? "used, " : "refused, ") + text(a.position) + " m", "6 m is 1.5 spreads here. Call correct and return true.");
  Filter b(100, 4);
  used = useFix(b, 180, 12);
  check("A jump of 80 m is refused", !used, used ? "used" : "refused", "80 m is 20 spreads. Return false before you correct.");
  check("A refused fix changes nothing", nearly(b.position, 100) && nearly(b.variance, 4), text(b.position) + " m, variance " + text(b.variance), "Do the test before you call correct.");
  Filter c(-50, 4);
  used = useFix(c, -130, 12);
  check("A jump the other way is refused", !used, used ? "used" : "refused", "The surprise is -80 m. Square it, or take its size.");
  Filter sure(0, 4), unsure(0, 132);
  bool near = useFix(sure, 24, 12), far = useFix(unsure, 24, 12);
  check("24 m is too far for a filter that is sure", !near, near ? "used" : "refused", "Here 24 m is 6 spreads.");
  check("24 m is fine for a filter that is not", far, far ? "used" : "refused", "Here 24 m is 2 spreads. The gate has to grow with the variance.");
  check("The bad fix does no harm", worst < 8, "up to " + text(tenth(worst)) + " m out", "Refuse the fix at 20 s.");
  check("Good fixes are used after the gap", late >= 27 && end < 8, text(late) + " of 30 used, " + text(tenth(end)) + " m out at the end", "If none are used, the gate is too small for a filter that has been waiting.");
}
`,
    },
  },
  {
    id: 'masc-122',
    will: 'You’ll run dead reckoning and your fused position side by side, then score both against the truth.',
    matters: 'This matters because you can only trust a navigator that has been tested against something it never saw.',
    minutes: '20–30',
    needs: ['l21', 'masc-118', 'masc-120', 'masc-121'],
    success: 'In two different trials the fused position is at least twice as good as dead reckoning, and the bad fix does no harm.',
    watch: 'What can go wrong if a measurement is wrong but believed with high confidence?',
    after: 'The video protects a centimetre-level system from a 19 cm slip. Nautilus works in metres, but it is protected in the same way, by refusing what does not fit.',
    explain: [
      'This puts the module together. Your dead reckoning, your Kalman filter and your gate all run in this program.',
      'Each second Nautilus gets a speed and a heading. Every 20 s it also gets an acoustic fix. The dead reckoning uses only speed and heading. The fused track uses the same speed and heading to predict, then the fix to correct. East and north each have their own filter.',
      'A filter needs speed along its own axis. East speed is speed × sine of the heading, and north speed uses cosine. At 1.5 m/s and 30° that is 0.75 m/s east and 1.30 m/s north.',
      'Ground truth is where the vehicle really was. Here the simulator knows it. In a real trial it may come from a survey-grade system on a boat. The navigator must never see it, or the test proves nothing. Your update function is not given it. The score is worked out afterwards.',
      'Score with the root mean square error, or RMS. Take the distance between estimate and truth at each moment, square it, average the squares and take the square root. It is in metres, and large errors count for more.',
    ],
    equation: ['{\\rm RMS}=\\sqrt{\\frac1N\\sum d_i^2}', 'RMS error equals the square root of the average of the squared distances d between estimate and truth.'],
    predict: {
      ask: 'The current is steady and nobody has told Nautilus about it. Which error keeps growing?',
      choices: [
        { text: 'Dead reckoning', right: true, why: 'Yes. Nothing ever pulls it back. The fused track is pulled back at each fix.' },
        { text: 'The fused position', why: 'It drifts between fixes, but each good fix removes most of the error.' },
        { text: 'Both, at the same rate', why: 'They predict in the same way, but only one of them listens to the fixes.' },
      ],
    },
    steps: [
      'Press Run. The two lines sit on top of each other, because the fused track never uses a fix.',
      'In `navigate`, pass each fix to `useFix` for east and for north. Use a fix variance of 9 m².',
      'Write `rmsError`. Use the worked example 3 m and 4 m to check it.',
      'Submit. The second trial has a different route, a different current and a jump of its own.',
    ],
    hints: [
      'A fix is only there when `now.hasFix` is true.',
      '`useFix(east, now.fix.east, 9);` and the same for north.',
      'For the RMS, add up east² + north² of the difference for every moment, divide by the count and take the square root.',
    ],
    cause: { text: 'If the fused track follows the bad fix, the gate is letting it through. Go back to', lesson: 'masc-121' },
    gained: 'Nautilus has a navigator, and you have measured how good it is.',
    task: {
      kind: 'code',
      file: 'trial.cpp',
      uses: ['l21', 'masc-120', 'masc-121'],
      plot: { x: 'Seconds', y: 'Distance from the truth, m', lines: ['Fused', 'Dead reckoning'] },
      starter: cc`#include <cmath>
#include <vector>

// From your earlier lessons: Place, advance, Filter and useFix.

// What Nautilus knows each second. It never includes the true position.
struct Reading {
  double speed;     // m/s through the water
  double heading;   // degrees, clockwise from north
  bool hasFix;      // true when a fix has arrived
  Place fix;        // metres, only when hasFix is true
};

// One second of navigation. dead uses speed and heading only.
// east and north are the fused position.
void navigate(Place& dead, Filter& east, Filter& north, Reading now) {
  double angle = now.heading * 3.14159265358979 / 180;
  dead = advance(dead, now.speed, now.heading, 1);
  east.predict(now.speed * std::sin(angle), 1, 0.5);
  north.predict(now.speed * std::cos(angle), 1, 0.5);
}

// Root mean square distance between two tracks of the same length, in metres.
// Returns 0 if they are empty.
double rmsError(std::vector<Place> estimate, std::vector<Place> truth) {
  return 0;
}
`,
      solution: cc`#include <cmath>
#include <vector>

// From your earlier lessons: Place, advance, Filter and useFix.

// What Nautilus knows each second. It never includes the true position.
struct Reading {
  double speed;     // m/s through the water
  double heading;   // degrees, clockwise from north
  bool hasFix;      // true when a fix has arrived
  Place fix;        // metres, only when hasFix is true
};

// One second of navigation. dead uses speed and heading only.
// east and north are the fused position.
void navigate(Place& dead, Filter& east, Filter& north, Reading now) {
  double angle = now.heading * 3.14159265358979 / 180;
  dead = advance(dead, now.speed, now.heading, 1);
  east.predict(now.speed * std::sin(angle), 1, 0.5);
  north.predict(now.speed * std::cos(angle), 1, 0.5);
  if (now.hasFix) {
    useFix(east, now.fix.east, 9);
    useFix(north, now.fix.north, 9);
  }
}

// Root mean square distance between two tracks of the same length, in metres.
// Returns 0 if they are empty.
double rmsError(std::vector<Place> estimate, std::vector<Place> truth) {
  if (estimate.empty()) {
    return 0;
  }
  double total = 0;
  for (int i = 0; i < (int)estimate.size(); i++) {
    double east = estimate[i].east - truth[i].east;
    double north = estimate[i].north - truth[i].north;
    total += east * east + north * north;
  }
  return std::sqrt(total / estimate.size());
}
`,
      harness: cc`#include "check.hpp"
#include <algorithm>
#include <cstdint>
#include <limits>
// Your earlier files. Each has its own space, so names inside them cannot clash with this lesson.
namespace lesson116 {
#include "reckon.cpp"
}
using lesson116::Place;
using lesson116::advance;
namespace lesson120 {
#include "kalman.cpp"
}
using lesson120::Filter;
namespace lesson121 {
#include "gate.cpp"
}
using lesson121::useFix;
#include "trial.cpp"

${noise}
// A simple teaching trial. The current, a compass error and a speed error are hidden from your code.
struct Plan { double legs[4]; double setEast, setNorth, compass; int badAt; double jump; unsigned seed; };
struct Score { double fused, dead, worst, blind; };
static Score trial(const Plan& p, bool show) {
  Noise error{p.seed};
  Place truth, dead, alone;   // alone is the harness doing its own dead reckoning
  Filter east(0, 4), north(0, 4);
  std::vector<Place> real, blind, mixed;
  double worst = 0, peek = 0;
  for (int t = 1; t <= 600; ++t) {
    double heading = p.legs[(t - 1) / 150], a = heading * 3.14159265358979 / 180;
    truth.east += 1.5 * std::sin(a) + p.setEast;
    truth.north += 1.5 * std::cos(a) + p.setNorth;
    Reading now{1.53 + error.bell(0.03), heading + p.compass + error.bell(0.5), t % 20 == 0, {}};
    if (now.hasFix) now.fix = {truth.east + error.bell(3) + (t == p.badAt ? p.jump : 0), truth.north + error.bell(3)};
    alone.east += now.speed * std::sin(now.heading * 3.14159265358979 / 180);
    alone.north += now.speed * std::cos(now.heading * 3.14159265358979 / 180);
    navigate(dead, east, north, now);
    Place mine;
    mine.east = east.position;
    mine.north = north.position;
    real.push_back(truth);
    blind.push_back(dead);
    mixed.push_back(mine);
    double off = std::hypot(mine.east - truth.east, mine.north - truth.north);
    worst = std::max(worst, off);
    peek = std::max(peek, std::hypot(dead.east - alone.east, dead.north - alone.north));
    if (show && t % 5 == 0) masc::row(t, off, std::hypot(dead.east - truth.east, dead.north - truth.north));
  }
  auto rms = [&](const std::vector<Place>& v) {
    double sum = 0;
    for (size_t i = 0; i < v.size(); ++i) sum += std::pow(v[i].east - real[i].east, 2) + std::pow(v[i].north - real[i].north, 2);
    return std::sqrt(sum / v.size());
  };
  if (show) std::cout << "Your scores: fused " << std::round(10 * rmsError(mixed, real)) / 10 << " m, dead reckoning " << std::round(10 * rmsError(blind, real)) / 10 << " m\n";
  return {rms(mixed), rms(blind), worst, peek};
}
static std::string metres(double v) { return masc::text(std::round(v * 10) / 10) + " m"; }
int main() {
  using namespace masc;
  Score a = trial({{30, 120, 210, 300}, 0.15, -0.05, 2, 300, 120, 61}, true);
  say("RMS error is " + metres(a.fused) + " for the fused position and " + metres(a.dead) + " for dead reckoning.");
  if (!submitting()) return 0;
  expect("RMS of a 3 m and 4 m error", rmsError({{3, 4}}, {{0, 0}}), 5, " m", "One point, 5 m away.");
  expect("RMS counts every moment", rmsError({{1, 0}, {0, -7}}, {{0, 0}, {0, 0}}), 5, " m", "The squares are 1 and 49. Their average is 25.");
  double none = rmsError({}, {});
  check("RMS of nothing is 0", none == 0, text(none), "Check for an empty track before you divide.");
  check("The fused position is good", a.fused < 8, metres(a.fused) + " RMS", "Pass every fix to useFix, for east and for north.");
  check("Fixes at least halve the error", a.fused < a.dead / 2, metres(a.fused) + " against " + metres(a.dead), "Dead reckoning should keep drifting, and the fused track should not.");
  check("The jump of 120 m does no harm", a.worst < 20, "never more than " + metres(a.worst) + " out", "Use useFix, which refuses it, instead of calling correct yourself.");
  check("Dead reckoning stays blind", a.blind < 1, metres(a.blind) + " from speed and heading alone", "dead should never see a fix, or there is nothing to compare with.");
  Score b = trial({{270, 0, 90, 45}, -0.1, 0.2, -3, 440, -90, 8}, false);
  check("A second trial", b.fused < 8 && b.fused < b.dead / 2 && b.worst < 20, metres(b.fused) + " fused, " + metres(b.dead) + " dead reckoning", "The same code should work with another route and another current.");
}
`,
    },
  },
]
