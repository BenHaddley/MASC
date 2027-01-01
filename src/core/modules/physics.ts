// Module 4, Physics and mathematics. Lessons 49 to 60.
import type { CoreLesson } from '../lessons.ts'
const cc = String.raw
export const physics: CoreLesson[] = [
  {
    id: 'masc-049',
    will: 'You’ll convert a speed in knots into metres per second and prove it on a case you already know.',
    matters: 'This matters because charts and crews use knots, while every Nautilus calculation uses metres per second.',
    minutes: '5–10',
    needs: ['masc-022', 'masc-031'],
    success: 'Speeds convert correctly ahead and astern, and one knot for an hour covers one nautical mile.',
    watch: 'Which unit does the forecast arrive in, and which unit does the ship use?',
    after: 'The video turns metres per second into knots, and the cut ends as the working starts. You’ll go the other way, into metres per second.',
    explain: [
      'SI units are the shared set used in science. For Nautilus the main ones are metres, seconds, kilograms and newtons. When every number is in SI units, the formulas work without extra factors.',
      'A knot is one nautical mile per hour. A nautical mile is exactly 1,852 m and an hour is 3,600 s. So one knot is 1,852 ÷ 3,600, about 0.514 m/s. Four knots is about 2.06 m/s.',
      'C++ cannot see units. If you multiply knots by 1.852 you get kilometres per hour. The code builds, runs and prints something that looks like a speed. It is 3.6 times too big.',
      'Two habits catch this. First, check the scale. A speed in m/s should be about half the number in knots. Second, test a case you know without the code. One knot for one hour must cover one nautical mile.',
      'Watch the time as well. A speed in metres per second has to be multiplied by seconds, not minutes.',
    ],
    equation: ['v=\\frac{1852}{3600}\\,k', 'Speed v in metres per second equals the speed k in knots times 1,852, divided by 3,600.'],
    predict: {
      ask: 'A chart shows a current of 2 knots. About how fast is that in metres per second?',
      choices: [
        { text: 'About 1 m/s', right: true, why: 'Yes. One knot is about 0.514 m/s, so the number roughly halves.' },
        { text: 'About 3.7 m/s', why: 'That is 2 × 1.852, which is the speed in kilometres per hour.' },
        { text: 'About 3.9 m/s', why: 'That divides by 0.514 instead of multiplying. It is the sum for turning m/s into knots.' },
      ],
    },
    steps: [
      'Press Run. Compare the last line with 1,852 m, the length of a nautical mile.',
      'Fix `toMetresPerSecond`, then run again. Check that 4 knots comes out a little over 2 m/s.',
      'The known case is still wrong. Look at the unit of time in `metresCovered` and fix it.',
      'Submit. It is tested with other speeds, including zero and going astern.',
    ],
    hints: [
      'Multiplying by 1.852 gives kilometres in an hour. You need metres in a second.',
      'Multiply by the metres in a nautical mile, then divide by the seconds in an hour. One minute is 60 seconds.',
      '`return knots * 1852 / 3600;` and `return toMetresPerSecond(knots) * minutes * 60;`',
    ],
    cause: { text: 'If every answer is 0, you divided two whole numbers, as in (1852 / 3600). Go back to', lesson: 'masc-022' },
    gained: 'Nautilus can now take a speed from a chart and use it safely.',
    task: {
      kind: 'code',
      file: 'knots.cpp',
      starter: cc`// One knot is one nautical mile, 1852 metres, in one hour, 3600 seconds.
// Speed in knots in, speed in metres per second out. Negative means astern.
double toMetresPerSecond(double knots) {
  return knots * 1.852;
}

// Distance covered at a steady speed, in metres.
double metresCovered(double knots, double minutes) {
  return toMetresPerSecond(knots) * minutes;
}
`,
      solution: cc`// One knot is one nautical mile, 1852 metres, in one hour, 3600 seconds.
// Speed in knots in, speed in metres per second out. Negative means astern.
double toMetresPerSecond(double knots) {
  return knots * 1852 / 3600;
}

// Distance covered at a steady speed, in metres.
double metresCovered(double knots, double minutes) {
  return toMetresPerSecond(knots) * minutes * 60;
}
`,
      harness: cc`#include "check.hpp"
#include "knots.cpp"

int main() {
  using namespace masc;
  std::cout << "4 knots is " << toMetresPerSecond(4) << " m/s\nKnown case: 1 knot for 60 minutes covers " << metresCovered(1, 60) << " m. A nautical mile is 1852 m.\n";
  if (!submitting()) return 0;
  expect("One knot", toMetresPerSecond(1), 0.514444, " m/s", "Use metres per second. Multiply by 1852 and divide by 3600.");
  expect("3.5 knots", toMetresPerSecond(3.5), 1.80056, " m/s", "Use the speed you were given, not a fixed number.");
  expect("Stopped", toMetresPerSecond(0), 0, " m/s", "No knots means no metres per second.");
  expect("2 knots astern", toMetresPerSecond(-2), -1.02889, " m/s", "A negative speed should stay negative.");
  auto covers = [](const std::string& name, double knots, double minutes, double want, const std::string& advice) {
    double got = metresCovered(knots, minutes);
    check(name, nearly(got, want, 2), text(got) + " m, expected " + text(want) + " m", advice);
  };
  covers("The known case, one knot for an hour", 1, 60, 1852, "This must be one nautical mile. Turn the minutes into seconds.");
  covers("4 knots for 10 minutes", 4, 10, 1234.67, "Speed in m/s times seconds gives metres.");
}
`,
    },
  },
  {
    id: 'f3',
    will: 'You’ll turn east and north offsets into a compass bearing and a velocity.',
    matters: 'This matters because Nautilus stores its position as offsets but steers by compass.',
    minutes: '10–15',
    needs: ['l2', 'masc-034', 'masc-049'],
    success: 'Bearings are right in every direction, from 0° up to 360°, and velocities are in metres per second.',
    watch: 'Where is the zero for a bearing, and which way does the first leg leave the port?',
    after: 'Start at north and rotate clockwise. The two coordinates in your chart are offsets in metres. Take the bearing from the start point, not the destination.',
    explain: [
      'A local chart puts a known point at the centre. Every other point is an offset, east and north in metres. West and south are negative. Over a few kilometres you can treat the sea as flat.',
      'A compass bearing starts at north, grows clockwise and runs from 0° up to 360°. East is 90°, south is 180° and west is 270°.',
      '`std::atan2` finds the angle for a pair of offsets. The order of its inputs decides where the angle starts. `std::atan2(east, north)` starts at north and grows clockwise, like a compass. Swap them and it starts at east and grows the other way, as in a maths book.',
      'The answer is in radians, which the next lesson explains. The constant in the starter turns it into degrees. It then runs from −180° to 180°, so anything to the west is negative. Add 360 to those. A point 50 m west gives −90°, and −90 + 360 is 270°.',
      'A velocity is a speed with a direction. Divide each offset by the seconds taken. Going 60 m east and 80 m south in 100 s is 0.6 m/s east and −0.8 m/s north. This assumes a steady speed in a straight line.',
    ],
    equation: ['\\theta=\\operatorname{atan2}(e,n)\\cdot\\frac{180}{\\pi}', 'Bearing theta in degrees is the two-input arctangent of east and north, times 180 over pi. Add 360 if it is negative.'],
    predict: {
      ask: 'The waypoint is 50 m due west. What is its compass bearing?',
      choices: [
        { text: '−90°', why: 'That is what atan2 returns. It is the right direction, but a compass bearing runs from 0° up to 360°.' },
        { text: '270°', right: true, why: 'Yes. West is three quarters of the way round, clockwise from north.' },
        { text: '180°', why: 'That measures from east, as a maths book does. On a compass, 180° is south.' },
      ],
    },
    steps: [
      'Press Run. Find the bearing of the point due north. It should be 0°.',
      'Change the order of the inputs to `std::atan2` and run again. North and east should now be right.',
      'The points to the west are still negative. Add 360 to those only.',
      'Fix the velocity so it is metres per second, then submit.',
    ],
    hints: [
      'The starter measures its angle from east. Look at which offset goes into `std::atan2` first.',
      'For the west, use an if that catches a bearing below 0. For the velocity, divide each offset by seconds.',
      '`double bearing = std::atan2(east, north) * degreesPerRadian;` then `if (bearing < 0) { bearing = bearing + 360; }` and `v.east = east / seconds;`',
    ],
    cause: { text: 'If only the western points fail, the negative angles are not being changed. For signed offsets, go back to', lesson: 'l2' },
    gained: 'Nautilus can now look at a point on the chart and know which way to steer.',
    task: {
      kind: 'code',
      file: 'bearing.cpp',
      starter: cc`#include <cmath>

// std::atan2 answers in radians. Multiply by this to get degrees.
const double degreesPerRadian = 57.29577951;

// Compass bearing to a point, from 0 up to 360 degrees, clockwise from north.
// east and north are offsets in metres. West and south are negative.
double bearingTo(double east, double north) {
  double bearing = std::atan2(north, east) * degreesPerRadian;
  return bearing;
}

// Velocity in metres per second.
struct Velocity {
  double east = 0;
  double north = 0;
};

// Velocity of a vehicle that moved by these offsets in this many seconds.
// It stays at zero if no time has passed.
Velocity velocityOver(double east, double north, double seconds) {
  Velocity v;
  if (seconds > 0) {
    v.east = east;
    v.north = north;
  }
  return v;
}
`,
      solution: cc`#include <cmath>

// std::atan2 answers in radians. Multiply by this to get degrees.
const double degreesPerRadian = 57.29577951;

// Compass bearing to a point, from 0 up to 360 degrees, clockwise from north.
// east and north are offsets in metres. West and south are negative.
double bearingTo(double east, double north) {
  double bearing = std::atan2(east, north) * degreesPerRadian;
  if (bearing < 0) {
    bearing = bearing + 360;
  }
  return bearing;
}

// Velocity in metres per second.
struct Velocity {
  double east = 0;
  double north = 0;
};

// Velocity of a vehicle that moved by these offsets in this many seconds.
// It stays at zero if no time has passed.
Velocity velocityOver(double east, double north, double seconds) {
  Velocity v;
  if (seconds > 0) {
    v.east = east / seconds;
    v.north = north / seconds;
  }
  return v;
}
`,
      harness: cc`#include "check.hpp"
#include "bearing.cpp"

static std::string tell(const Velocity& v) { return masc::text(v.east) + " m/s east, " + masc::text(v.north) + " m/s north"; }
int main() {
  using namespace masc;
  std::cout << "50 m north: " << bearingTo(0, 50) << " degrees\n50 m east: " << bearingTo(50, 0) << " degrees\n50 m west: " << bearingTo(-50, 0)
            << " degrees\n60 m east and 80 m south in 100 s: " << tell(velocityOver(60, -80, 100)) << '\n';
  if (!submitting()) return 0;
  auto points = [](const std::string& name, double east, double north, double want, const std::string& advice) {
    double got = bearingTo(east, north);
    bool ok = got >= 0 && got <= 360 && nearly(std::remainder(got - want, 360), 0);
    check(name, ok, text(got) + " degrees, expected " + text(want), advice);
  };
  points("Due north", 0, 50, 0, "The angle should start at north. Put east first in std::atan2.");
  points("30 m east, 40 m north", 30, 40, 36.8699, "Put east first in std::atan2.");
  points("Due east", 10, 0, 90, "East is 90 degrees on a compass. Put east first in std::atan2.");
  points("Due west", -25, 0, 270, "Add 360 when the answer is negative.");
  points("30 m west, 40 m north", -30, 40, 323.13, "Put east first, and add 360 when the answer is negative.");
  points("South west", -20, -20, 225, "Add 360 when the answer is negative.");
  Velocity v = velocityOver(60, -80, 100), none = velocityOver(5, 5, 0);
  check("Velocity in metres per second", nearly(v.east, 0.6) && nearly(v.north, -0.8), tell(v), "Divide each offset by the seconds. South stays negative.");
  check("No time gives no velocity", none.east == 0 && none.north == 0, tell(none), "Divide only when seconds is more than 0.");
}
`,
    },
  },
  {
    id: 'masc-051',
    will: 'You’ll fix a heading indicator whose needle points the wrong way.',
    matters: 'This matters because C++ trigonometry uses radians, and a heading in degrees gives a wrong answer with no warning.',
    minutes: '10–15',
    needs: ['masc-031', 'masc-034', 'f3'],
    success: 'The needle points the right way at six headings, including a negative one.',
    watch: 'How many radians describe the same turn as 360 degrees?',
    after: 'Half a turn is π radians. Change the units before passing the bearing to a C++ trigonometric function.',
    explain: [
      'A radian is another unit of angle. A full circle is 360°, or 2π radians, about 6.28. So one radian is about 57.3°. To go from degrees to radians, multiply by π and divide by 180.',
      '`std::sin` and `std::cos` expect radians. They accept any number, so `std::sin(90)` builds and runs. It reads 90 as radians, more than 14 full turns, and gives 0.894. The sine of 90° is 1.',
      'The needle starts at the centre of the dial. North is up and headings grow clockwise. So the tip is length × sin(heading) to the right and length × cos(heading) up. At 90° a needle 40 pixels long ends 40 pixels right and 0 up. Negative means left or down.',
      'Heading 0 looks right even with the fault, because zero degrees is also zero radians. One good test proves little. Try several directions.',
      'Keep headings in degrees, because people read them, and convert at the point where the trigonometry happens.',
    ],
    equation: ['r=d\\cdot\\frac{\\pi}{180}', 'The angle r in radians equals the angle d in degrees times pi, divided by 180.'],
    predict: {
      ask: 'The heading is 0° and the needle points straight up, as it should. Does that prove the indicator works?',
      choices: [
        { text: 'Yes, the formula is the same for every heading', why: 'The formula is the same, but 0 hides a unit mistake. Zero degrees and zero radians are the same angle.' },
        { text: 'No, 0 is the same in degrees and radians', right: true, why: 'Yes. The fault only shows at other headings, so test several.' },
        { text: 'No, the sine of 0 is never right', why: 'The sine of 0 is 0 in either unit, so the needle is correct here.' },
      ],
    },
    steps: [
      'Press Run. On the chart, compare your needle with the true one at heading 0 and at 90.',
      'Fix `toRadians`. Check that 180° gives about 3.14.',
      'Use `toRadians` on the heading before `std::sin` and `std::cos`.',
      'Submit. It is tested at other headings and with a different needle length.',
    ],
    hints: [
      'There are two faults. One is in the conversion, and the other is that nobody calls it.',
      '180° should become π, so π goes on top and 180 on the bottom.',
      '`return degrees * pi / 180;` then `double h = toRadians(heading);` and use h inside both functions.',
    ],
    cause: { text: 'If east and north are swapped, sine and cosine are the wrong way round. For compass angles, go back to', lesson: 'f3' },
    gained: 'Nautilus now has a heading indicator you can trust in every direction.',
    task: {
      kind: 'code',
      file: 'dial.cpp',
      plot: { x: 'Heading, °', y: 'Needle tip, pixels right of centre', lines: ['Your needle', 'True needle'] },
      starter: cc`#include <cmath>

const double pi = 3.14159265358979;

double toRadians(double degrees) {
  return degrees * 180 / pi;
}

// The tip of the needle, in pixels from the centre of the dial.
struct Tip {
  double right = 0;   // negative means left
  double up = 0;      // negative means down
};

// heading is in degrees, clockwise from north. North is straight up.
Tip needle(double heading, double length) {
  Tip tip;
  tip.right = length * std::sin(heading);
  tip.up = length * std::cos(heading);
  return tip;
}
`,
      solution: cc`#include <cmath>

const double pi = 3.14159265358979;

double toRadians(double degrees) {
  return degrees * pi / 180;
}

// The tip of the needle, in pixels from the centre of the dial.
struct Tip {
  double right = 0;   // negative means left
  double up = 0;      // negative means down
};

// heading is in degrees, clockwise from north. North is straight up.
Tip needle(double heading, double length) {
  Tip tip;
  double h = toRadians(heading);
  tip.right = length * std::sin(h);
  tip.up = length * std::cos(h);
  return tip;
}
`,
      harness: cc`#include "check.hpp"
#include "dial.cpp"

static double tenth(double v) { return std::round(v * 10) / 10 + 0.0; }
static std::string tell(const Tip& t) { return masc::text(tenth(t.right)) + " right, " + masc::text(tenth(t.up)) + " up"; }
int main() {
  using namespace masc;
  for (int h = 0; h <= 360; h += 5) row(h, needle(h, 40).right, 40 * std::sin(h * std::acos(-1.0) / 180));
  std::string words = "At heading 90 your needle tip is " + text(tenth(needle(90, 40).right)) + " pixels right of centre. It should be 40.";
  std::cout << "180 degrees is " << toRadians(180) << " radians\nHeading 0: " << tell(needle(0, 40)) << "\nHeading 90: " << tell(needle(90, 40)) << '\n';
  say(words);
  if (!submitting()) return 0;
  expect("68 degrees in radians", toRadians(68), 1.18682, "", "Multiply by pi and divide by 180.");
  auto points = [](const std::string& name, double heading, double length, double right, double up, const std::string& advice) {
    Tip t = needle(heading, length);
    check(name, nearly(t.right, right, 0.05) && nearly(t.up, up, 0.05), tell(t), advice);
  };
  points("North points up", 0, 40, 0, 40, "At heading 0 the needle is straight up. Use sine for right and cosine for up.");
  points("East points right", 90, 40, 40, 0, "std::sin and std::cos need radians. Convert the heading first.");
  points("South points down", 180, 40, 0, -40, "std::sin and std::cos need radians. Convert the heading first.");
  points("West points left", 270, 40, -40, 0, "std::sin and std::cos need radians. Convert the heading first.");
  points("Heading 30, needle of 100", 30, 100, 50, 86.6025, "Use the length you were given, and convert the heading.");
  points("Heading -45 points up and left", -45, 40, -28.2843, 28.2843, "A negative heading works in the same formula.");
}
`,
    },
  },
  {
    id: 'masc-052',
    will: 'You’ll make Nautilus take the short way round when a turn crosses north.',
    matters: 'This matters because a plain subtraction turns a 20° correction into a 340° spin.',
    minutes: '10–15',
    needs: ['masc-025', 'masc-031', 'f3'],
    success: 'Every turn is the short way round, in both directions, and every new heading is from 0° up to 360°.',
    watch: 'Which method does the presenter use to find the error angle, instead of subtracting two angles?',
    after: 'The video says that working with the angles directly brings difficulties, and leaves you to find them. You’ll meet one here and fix it.',
    explain: [
      'Headings run from 0° up to 360°, then start again. So 359° and 1° are two degrees apart, but subtracting them gives 358. The numbers jump at north. The vehicle does not.',
      'A turn has a size and a direction. Positive means starboard and negative means port. The shortest turn is never more than 180°.',
      'From 350° to 10°, the subtraction gives 10 − 350 = −340, a long turn to port. A full circle changes nothing, so add 360. You get +20, a short turn to starboard. From 10° to 350° it gives +340. Take away 360 and you get −20.',
      '`std::remainder(angle, 360)` does both. It removes whole turns and leaves a value from −180 to 180. Two ifs work as well. A half turn is a tie, so either sign is right.',
      'The new heading after a turn needs a different range. Add 360 if it is below 0, and take away 360 if it is 360 or more.',
      'Packet sequence numbers wrap round in the same way. The comparison stops there, because they only count up and a heading can go either way.',
    ],
    equation: ['\\Delta=\\operatorname{remainder}(h_{\\rm wanted}-h_{\\rm now},\\,360)', 'The turn delta is the wanted heading minus the present heading, with whole circles of 360 degrees removed.'],
    predict: {
      ask: 'Nautilus is heading 350° and wants 10°. The code uses wanted minus heading. What does it do?',
      choices: [
        { text: 'Turns 20° to starboard', why: 'That is the short way, and what you want. The subtraction gives −340, not 20.' },
        { text: 'Turns 340° to port', right: true, why: 'Yes. 10 − 350 is −340, so it goes almost all the way round.' },
        { text: 'Turns 20° to port', why: 'That would leave it on 330°. The sign is negative, but the size is 340.' },
      ],
    },
    steps: [
      'Press Run. The chart shows a turn from 350° to 10°. Read how far Nautilus turns and how long it takes.',
      'Fix `turnTo` so it never returns more than 180 either way. Check both turns across north in the output.',
      'Fix `headingAfter` so 350° plus 20° gives 10°, and 10° minus 20° gives 350°.',
      'Submit. It is tested across north, away from north and exactly on north.',
    ],
    hints: [
      'The subtraction is right. It needs one more step to remove a full circle.',
      'If the turn is over 180, take away 360. If it is under −180, add 360.',
      '`return std::remainder(wanted - heading, 360);` and, in the other function, `if (result >= 360) { result = result - 360; }` with a second if for below 0.',
    ],
    cause: { text: 'If only one direction across north works, you handled one end of the range. For compass bearings, go back to', lesson: 'f3' },
    gained: 'Nautilus can now turn across north without spinning round.',
    task: {
      kind: 'code',
      file: 'turn.cpp',
      plot: { x: 'Seconds', y: 'Degrees turned', lines: ['Nautilus', 'Shortest turn'] },
      starter: cc`#include <cmath>

// Shortest turn from heading to wanted, in degrees.
// Positive is to starboard, negative is to port. Never more than 180 either way.
double turnTo(double wanted, double heading) {
  return wanted - heading;
}

// The heading after a turn, from 0 up to but not including 360.
// turn is between -180 and 180.
double headingAfter(double heading, double turn) {
  double result = heading + turn;
  return result;
}
`,
      solution: cc`#include <cmath>

// Shortest turn from heading to wanted, in degrees.
// Positive is to starboard, negative is to port. Never more than 180 either way.
double turnTo(double wanted, double heading) {
  return std::remainder(wanted - heading, 360);
}

// The heading after a turn, from 0 up to but not including 360.
// turn is between -180 and 180.
double headingAfter(double heading, double turn) {
  double result = heading + turn;
  if (result >= 360) {
    result = result - 360;
  }
  if (result < 0) {
    result = result + 360;
  }
  return result;
}
`,
      harness: cc`#include "check.hpp"
#include "turn.cpp"

int main() {
  using namespace masc;
  // A simple teaching model. Nautilus turns at a steady 10 degrees per second.
  double turn = turnTo(10, 350), size = std::fabs(turn);
  for (int t = 0; t <= 40; ++t) row(t, std::copysign(std::min(size, 10.0 * t), turn), std::min(20.0, 10.0 * t));
  std::string words = "From 350 to 10 degrees Nautilus turns " + text(size) + " degrees to " + (turn < 0 ? "port" : "starboard") + " and takes " + text(size / 10) + " s.";
  std::cout << "350 to 10: turn " << turn << "\n10 to 350: turn " << turnTo(350, 10) << "\n350 plus 20: heading " << headingAfter(350, 20) << "\n10 minus 20: heading " << headingAfter(10, -20) << '\n';
  say(words);
  if (!submitting()) return 0;
  expect("350 to 10 goes to starboard", turnTo(10, 350), 20, " degrees", "A result below -180 needs 360 added.");
  expect("10 to 350 goes to port", turnTo(350, 10), -20, " degrees", "A result above 180 needs 360 taken away.");
  expect("359 to 1 is two degrees", turnTo(1, 359), 2, " degrees", "A result below -180 needs 360 added.");
  expect("90 to 70 is not changed", turnTo(70, 90), -20, " degrees", "This turn is already the short way. Leave it alone.");
  expect("200 to 10 crosses north", turnTo(10, 200), 170, " degrees", "-190 is more than half a circle, so go the other way.");
  expect("No turn", turnTo(123, 123), 0, " degrees", "The same heading needs no turn.");
  double half = turnTo(270, 90);
  check("A half turn can go either way", nearly(std::fabs(half), 180), text(half) + " degrees", "180 and -180 are both right here.");
  expect("350 plus 20 is heading 10", headingAfter(350, 20), 10, " degrees", "Take away 360 when the heading reaches 360.");
  expect("10 minus 20 is heading 350", headingAfter(10, -20), 350, " degrees", "Add 360 when the heading falls below 0.");
  expect("Exactly north is 0, not 360", headingAfter(345, 15), 0, " degrees", "Use >= so that 360 becomes 0.");
}
`,
    },
  },
  {
    id: 'masc-053',
    will: 'You’ll add a current to Nautilus’s velocity and predict where it really goes.',
    matters: 'This matters because Nautilus can hold a perfect heading and still miss the target by the distance the water moved.',
    minutes: '10–15',
    needs: ['l2', 'masc-034', 'f3'],
    success: 'The ground velocity includes the current, and the predicted position is right after any time.',
    watch: 'The boat needs to arrive directly opposite its start. Which way will it drift if it points straight across?',
    after: 'The boat moves through the water while the water moves over the ground. Add those two velocities. Keeping a straight ground track requires a component of velocity against the current.',
    explain: [
      'Nautilus moves through the water, and the water moves over the seabed. To find where it really goes, add the two velocities. Each is a vector, which has a size and a direction. Here that means an east part and a north part, in m/s.',
      'Add east to east and north to north. Do not add the speeds. Take 1.5 m/s north with a current of 0.5 m/s east. The result is 0.5 east and 1.5 north. Its speed is the long side of the triangle, 1.58 m/s, not 2.',
      'A current is named by where it flows to, so an eastward current has a positive east part. Winds are named the other way, by where they come from.',
      'The ground track is the path over the seabed. Multiply the ground velocity by the time, then add the start position. From the centre of the chart, 60 s takes Nautilus to 30 m east and 90 m north.',
      'If the current is faster than the vehicle, going full ahead can still take it backwards.',
      'This model uses a steady current that is the same everywhere. Real currents change with depth, place and tide.',
    ],
    equation: ['\\vec v_{\\rm ground}=\\vec v_{\\rm water}+\\vec v_{\\rm current}', 'Velocity over the ground equals velocity through the water plus the velocity of the current.'],
    predict: {
      ask: 'Nautilus goes north at 1.5 m/s. The current flows east at 0.5 m/s. Where is it after 60 s?',
      choices: [
        { text: '90 m north', why: 'That is where it would be in still water. The current has carried it sideways for the whole minute.' },
        { text: '30 m east and 90 m north', right: true, why: 'Yes. Each part is its own velocity times 60 s.' },
        { text: '120 m north', why: 'That adds the two speeds. The current flows east, so it cannot help Nautilus go north.' },
      ],
    },
    steps: [
      'Press Run. The chart shows how far Nautilus is from its planned line. Nautilus is in a current, so the line should not be flat.',
      'Add the current to both parts in `overGround`.',
      'Complete `positionAfter`, then compare the printed position with your prediction.',
      'Submit. It is tested with other currents, including one that is faster than Nautilus.',
    ],
    hints: [
      'The starter copies the velocity through the water and ignores the current.',
      'For the position, each part is start plus velocity times seconds.',
      '`ground.east = water.east + current.east;` and `p.east = start.east + ground.east * seconds;`, then the same for north.',
    ],
    cause: { text: 'If east is right and north is wrong, one line still uses the old value. For structs, go back to', lesson: 'masc-034' },
    gained: 'Nautilus can now predict its path over the seabed in a current.',
    task: {
      kind: 'code',
      file: 'track.cpp',
      plot: { x: 'Seconds', y: 'Metres east', lines: ['Nautilus', 'Planned line'] },
      starter: cc`// Metres per second.
struct Velocity {
  double east = 0;
  double north = 0;
};

// Metres from the centre of the chart.
struct Position {
  double east = 0;
  double north = 0;
};

// Velocity over the seabed.
Velocity overGround(Velocity water, Velocity current) {
  Velocity ground;
  ground.east = water.east;
  ground.north = water.north;
  return ground;
}

// Where Nautilus will be after this many seconds at a steady velocity.
Position positionAfter(Position start, Velocity ground, double seconds) {
  Position p = start;
  return p;
}
`,
      solution: cc`// Metres per second.
struct Velocity {
  double east = 0;
  double north = 0;
};

// Metres from the centre of the chart.
struct Position {
  double east = 0;
  double north = 0;
};

// Velocity over the seabed.
Velocity overGround(Velocity water, Velocity current) {
  Velocity ground;
  ground.east = water.east + current.east;
  ground.north = water.north + current.north;
  return ground;
}

// Where Nautilus will be after this many seconds at a steady velocity.
Position positionAfter(Position start, Velocity ground, double seconds) {
  Position p = start;
  p.east = start.east + ground.east * seconds;
  p.north = start.north + ground.north * seconds;
  return p;
}
`,
      harness: cc`#include "check.hpp"
#include "track.cpp"

static Velocity speed(double east, double north) {
  Velocity v;
  v.east = east;
  v.north = north;
  return v;
}
static Position at(double east, double north) {
  Position p;
  p.east = east;
  p.north = north;
  return p;
}
template <class T> static std::string tell(const T& v, const std::string& unit) { return masc::text(v.east) + unit + " east, " + masc::text(v.north) + unit + " north"; }
int main() {
  using namespace masc;
  Velocity ground = overGround(speed(0, 1.5), speed(0.5, 0));
  for (int t = 0; t <= 60; t += 5) row(t, positionAfter(at(0, 0), ground, t).east, 0);
  Position end = positionAfter(at(0, 0), ground, 60);
  std::string words = "After 60 s Nautilus is " + text(end.east) + " m from its planned line.";
  std::cout << "1.5 m/s north in a current of 0.5 m/s east\nOver the ground: " << tell(ground, " m/s") << "\nAfter 60 s: " << tell(end, " m") << '\n';
  say(words);
  if (!submitting()) return 0;
  auto adds = [](const std::string& name, Velocity water, Velocity current, double east, double north, const std::string& advice) {
    Velocity g = overGround(water, current);
    check(name, nearly(g.east, east) && nearly(g.north, north), tell(g, " m/s"), advice);
  };
  adds("A current from the side", speed(0, 1.5), speed(0.5, 0), 0.5, 1.5, "Add the east parts together and the north parts together.");
  adds("The river boat in the video", speed(4, 0), speed(0, -3), 4, -3, "South is negative. Add the north parts as well.");
  adds("A current faster than Nautilus", speed(0, 1.2), speed(0, -1.5), 0, -0.3, "Nautilus should go backwards. Keep the sign.");
  adds("Still water", speed(-0.7, 0.9), speed(0, 0), -0.7, 0.9, "With no current, nothing should change.");
  auto goes = [](const std::string& name, Position start, Velocity v, double seconds, double east, double north, const std::string& advice) {
    Position p = positionAfter(start, v, seconds);
    check(name, nearly(p.east, east) && nearly(p.north, north), tell(p, " m"), advice);
  };
  goes("Position after a minute", at(10, 20), speed(0.5, 1.5), 60, 40, 110, "Start plus velocity times seconds, for each part.");
  goes("Position going south west", at(0, 0), speed(-1, -0.4), 30, -30, -12, "Start plus velocity times seconds, for each part.");
  goes("No time has passed", at(-8, 3), speed(2, 2), 0, -8, 3, "After 0 s it is still at the start.");
}
`,
    },
  },
  {
    id: 'masc-054',
    will: 'You’ll turn Nautilus’s forward and sideways speed into north and east.',
    matters: 'This matters because its speed sensor turns with the hull, but the chart does not.',
    minutes: '10–15',
    needs: ['masc-051', 'masc-053'],
    success: 'Velocities are right at every heading, going ahead, going astern and slipping sideways.',
    watch: 'When you describe the same point using a different pair of axes, what actually moves?',
    after: 'The point stays put. Rotate the axes and its two numbers can change. A velocity rotates the same way, but its components describe a change in position per second.',
    explain: [
      'Nautilus measures speed along its own axes. Forward is positive towards the bow. Starboard is positive to the right. These are body coordinates, and they turn with the vehicle. The chart uses north and east, which never turn. These are world coordinates.',
      'The heading h links them. For a forward speed, the north part is forward × cos(h) and the east part is forward × sin(h). Check it in your head. At 0° the cosine is 1, so all of it goes north. At 90° the sine is 1, so all of it goes east.',
      'The starboard side points 90° further round. When Nautilus faces east, its right side faces south. So a starboard speed adds starboard × cos(h) to east and takes starboard × sin(h) from north.',
      'For example, take a heading of 30° and 2 m/s forward. North is 2 × 0.866 = 1.73 m/s and east is 2 × 0.5 = 1 m/s.',
      'A maths book measures angles from east, so its sine and cosine are the other way round. Copying that formula is a common mistake. This version is flat. It leaves out roll and pitch.',
    ],
    equation: ['\\begin{aligned}v_N&=u\\cos h-v\\sin h\\\\v_E&=u\\sin h+v\\cos h\\end{aligned}', 'North speed equals forward speed u times cosine of heading, minus starboard speed v times sine of heading. East speed equals u times sine plus v times cosine.'],
    predict: {
      ask: 'Nautilus heads 90°, due east, and a side thruster pushes it to starboard. Which way does it move?',
      choices: [
        { text: 'East', why: 'East is where the bow points. Starboard is to the right of that.' },
        { text: 'North', why: 'North is on its left when it faces east. That is port.' },
        { text: 'South', right: true, why: 'Yes. Facing east, the right side is towards the south, so the north part is negative.' },
      ],
    },
    steps: [
      'Press Run. The chart shows 2 m/s forward at every heading. At heading 0 all of it should be north.',
      'Swap the sine and cosine so a forward speed goes the right way.',
      'Add the starboard speed to both lines. Watch the signs.',
      'Submit. It is tested ahead, astern and sideways.',
    ],
    hints: [
      'At heading 0 the cosine is 1 and the sine is 0. Which of them should go with north?',
      'The starboard speed takes away from north and adds to east.',
      '`v.north = forward * std::cos(h) - starboard * std::sin(h);` and `v.east = forward * std::sin(h) + starboard * std::cos(h);`',
    ],
    cause: { text: 'If headings 0 and 90 are right but the others are not, check that h is in radians. Go back to', lesson: 'masc-051' },
    gained: 'Nautilus can now put its own speed sensor readings onto the chart.',
    task: {
      kind: 'code',
      file: 'world.cpp',
      plot: { x: 'Heading, °', y: 'Speed, m/s', lines: ['North', 'East'] },
      starter: cc`#include <cmath>

// Velocity on the chart, in metres per second.
struct World {
  double north = 0;
  double east = 0;
};

// forward is positive towards the bow. starboard is positive to the right.
// Both are in metres per second. heading is in degrees, clockwise from north.
World toWorld(double forward, double starboard, double heading) {
  double h = heading * 3.14159265358979 / 180;
  World v;
  v.north = forward * std::sin(h);
  v.east = forward * std::cos(h);
  return v;
}
`,
      solution: cc`#include <cmath>

// Velocity on the chart, in metres per second.
struct World {
  double north = 0;
  double east = 0;
};

// forward is positive towards the bow. starboard is positive to the right.
// Both are in metres per second. heading is in degrees, clockwise from north.
World toWorld(double forward, double starboard, double heading) {
  double h = heading * 3.14159265358979 / 180;
  World v;
  v.north = forward * std::cos(h) - starboard * std::sin(h);
  v.east = forward * std::sin(h) + starboard * std::cos(h);
  return v;
}
`,
      harness: cc`#include "check.hpp"
#include "world.cpp"

static std::string tell(const World& v) {
  auto two = [](double x) { return masc::text(std::round(x * 100) / 100 + 0.0); };
  return two(v.north) + " m/s north, " + two(v.east) + " m/s east";
}
int main() {
  using namespace masc;
  for (int h = 0; h <= 360; h += 5) {
    World v = toWorld(2, 0, h);
    row(h, v.north, v.east);
  }
  std::string words = "At heading 0, 2 m/s forward gives " + tell(toWorld(2, 0, 0)) + ".";
  std::cout << "2 m/s forward\nHeading 0: " << tell(toWorld(2, 0, 0)) << "\nHeading 90: " << tell(toWorld(2, 0, 90)) << "\nHeading 90, 0.5 m/s to starboard: " << tell(toWorld(0, 0.5, 90)) << '\n';
  say(words);
  if (!submitting()) return 0;
  auto test = [](const std::string& name, double forward, double starboard, double heading, double north, double east, const std::string& advice) {
    World v = toWorld(forward, starboard, heading);
    check(name, nearly(v.north, north) && nearly(v.east, east), tell(v), advice);
  };
  test("Forward at heading 0", 2, 0, 0, 2, 0, "All of it should go north. North uses the cosine.");
  test("Forward at heading 30", 2, 0, 30, 1.73205, 1, "North uses the cosine and east uses the sine.");
  test("Forward at heading 250", 1.5, 0, 250, -0.51303, -1.40954, "Both parts are negative between 180 and 270 degrees.");
  test("Astern at heading 60", -1, 0, 60, -0.5, -0.866025, "A negative forward speed goes the opposite way.");
  test("Sideways at heading 90", 0, 0.5, 90, -0.5, 0, "Facing east, starboard is south. Take starboard times sine from north.");
  test("Ahead and sideways at heading 30", 2, 0.5, 30, 1.48205, 1.43301, "Add the starboard part to both lines.");
  test("Drifting to port at heading 0", 0, -0.4, 0, 0, -0.4, "Facing north, port is west, so east should be negative.");
}
`,
    },
  },
  {
    id: 'masc-055',
    will: 'You’ll turn a pressure reading into a depth, and say which density you used.',
    matters: 'This matters because Nautilus measures pressure, and every depth it reports is worked out from that.',
    minutes: '10–15',
    needs: ['masc-031', 'masc-049'],
    success: 'Depth is 0 at the surface and right in both salt and fresh water, at any air pressure.',
    watch: 'Which ice cube has more water pressing down on it, and why?',
    after: 'The video explains why pressure grows with depth. You’ll run that backwards, from a pressure to a depth.',
    explain: [
      'Water presses on Nautilus because of the weight of the water above it. Pressure is force per square metre, measured in pascals. A kilopascal, kPa, is 1,000 of them.',
      'The sensor reads absolute pressure, which includes the air pressing down on the sea. At the surface that is already about 101.3 kPa. Take the air pressure away and you have gauge pressure, the part that comes from the water. At the surface it is 0.',
      'Depth is gauge pressure divided by density times gravity. The formula needs pascals. With 1,025 kg/m³ and 9.81 m/s², each metre of seawater adds about 10.06 kPa. So a gauge pressure of 100.6 kPa means about 10 m.',
      'Always state the density. Fresh water is about 1,000 kg/m³. There, the same 100.6 kPa means 10.25 m.',
      'This assumes one density all the way down. Real seawater is denser when it is colder, saltier or deeper, so deep dives need a better formula.',
    ],
    equation: ['d=\\frac{p_{\\rm gauge}}{\\rho g}', 'Depth d in metres equals gauge pressure in pascals divided by density rho times gravity g.'],
    predict: {
      ask: 'Nautilus is on deck. Its sensor reads 101.3 kPa absolute. The code forgets to take away the air pressure. What depth does it report?',
      choices: [
        { text: '0 m', why: 'That is the true depth. The code sees 101.3 kPa and thinks all of it is water.' },
        { text: 'About 10 m', right: true, why: 'Yes. 101.3 kPa is about the weight of 10 m of seawater.' },
        { text: 'About −10 m', why: 'The error adds pressure, so the vehicle seems deeper, not higher.' },
      ],
    },
    steps: [
      'Press Run. Nautilus is at the surface in the first line and 10 m down in the second. Both depths are wrong.',
      'Fix `gaugeFrom` so the surface gives 0.',
      'Fix `depthFrom`. Its pressure arrives in kilopascals, and the formula needs pascals.',
      'Submit. It is tested in salt water, in fresh water and on a mountain lake where the air is thinner.',
    ],
    hints: [
      'The first function returns what it was given. It should remove the part that comes from the air.',
      '1 kPa is 1,000 Pa. Multiply before you divide by density times gravity.',
      '`return absolute - air;` and `return gauge * 1000 / (density * gravity);`',
    ],
    cause: { text: 'If the depths are 1,000 times too small, the kilopascals were never converted. For units, go back to', lesson: 'masc-049' },
    gained: 'Nautilus now knows its own depth from a pressure sensor.',
    task: {
      kind: 'code',
      file: 'pressure.cpp',
      starter: cc`const double gravity = 9.81;   // metres per second squared

// Gauge pressure is the part that comes from the water alone.
// All pressures are in kilopascals.
double gaugeFrom(double absolute, double air) {
  return absolute;
}

// Depth in metres. gauge is in kilopascals, density in kilograms per cubic metre.
// Assumes the density is the same all the way down.
double depthFrom(double gauge, double density) {
  return gauge / (density * gravity);
}
`,
      solution: cc`const double gravity = 9.81;   // metres per second squared

// Gauge pressure is the part that comes from the water alone.
// All pressures are in kilopascals.
double gaugeFrom(double absolute, double air) {
  return absolute - air;
}

// Depth in metres. gauge is in kilopascals, density in kilograms per cubic metre.
// Assumes the density is the same all the way down.
double depthFrom(double gauge, double density) {
  return gauge * 1000 / (density * gravity);
}
`,
      harness: cc`#include "check.hpp"
#include "pressure.cpp"

int main() {
  using namespace masc;
  std::cout << "Density 1025 kg/m3, air 101.3 kPa\nSensor reads 101.3 kPa: depth " << depthFrom(gaugeFrom(101.3, 101.3), 1025) << " m\nSensor reads 201.9 kPa: depth " << depthFrom(gaugeFrom(201.9, 101.3), 1025) << " m\n";
  if (!submitting()) return 0;
  expect("The air is taken away", gaugeFrom(201.9, 101.3), 100.6, " kPa", "Gauge pressure is absolute pressure minus air pressure.");
  expect("A sensor just above the water", gaugeFrom(100.9, 101.3), -0.4, " kPa", "A small negative gauge pressure is allowed. Keep the sign.");
  expect("30 m of seawater", depthFrom(301.6575, 1025), 30, " m", "Turn kilopascals into pascals, then divide by density times gravity.");
  expect("10 m of fresh water", depthFrom(98.1, 1000), 10, " m", "Use the density you were given, not a fixed one.");
  expect("The surface is at 0 m", depthFrom(gaugeFrom(101.3, 101.3), 1025), 0, " m", "With the air taken away, there is no pressure left at the surface.");
  expect("10 m down in a mountain lake", depthFrom(gaugeFrom(178.1, 80), 1000), 10, " m", "The air is thinner there. Use the air pressure and density you were given.");
}
`,
    },
  },
  {
    id: 'masc-056',
    will: 'You’ll add up the forces on Nautilus and predict how quickly it speeds up.',
    matters: 'This matters because every simulator you build from here starts with this one calculation.',
    minutes: '10–15',
    needs: ['masc-028', 'masc-029', 'masc-031'],
    success: 'Acceleration is right for any list of forces and any mass, and a mass of zero is refused.',
    watch: 'With no net force, will the moving object stop? What about the one already at rest?',
    after: 'Zero net force preserves velocity. A nonzero net force changes it. Try doubling the net push on Nautilus with the mass fixed and compare the two accelerations.',
    explain: [
      'The net force is what is left when every force is added with its sign. Along the hull, positive pushes Nautilus forward and negative pushes it back. Thrust of 150 N with drag of −54 N leaves 96 N.',
      'Newton’s second law says acceleration is net force divided by mass. 96 N on 120 kg gives 0.8 m/s². Every second, the speed grows by 0.8 m/s.',
      'Acceleration is not speed. When thrust and drag are equal, the net force is zero and Nautilus keeps the speed it has. Cut the motor and only drag is left. The net force is negative, so it slows down.',
      'More mass means less acceleration for the same force. Carry 40 kg of extra equipment and the same 96 N gives only 0.6 m/s².',
      'One newton gives 1 kg an acceleration of 1 m/s². This model looks along one direction and holds the forces steady. It also leaves out the water that has to move with the hull. That comes in the next module.',
    ],
    equation: ['a=\\frac{\\sum F}{m}', 'Acceleration a equals the sum of the forces F divided by the mass m.'],
    predict: {
      ask: 'Thrust is 150 N, drag is −54 N and the mass is 120 kg. What is the acceleration?',
      choices: [
        { text: '1.7 m/s²', why: 'That adds 150 and 54. Drag points backwards, so it takes away from the thrust.' },
        { text: '1.25 m/s²', why: 'That is the thrust alone, 150 ÷ 120. It leaves out the drag.' },
        { text: '0.8 m/s²', right: true, why: 'Yes. 150 − 54 = 96, and 96 ÷ 120 = 0.8.' },
      ],
    },
    steps: [
      'Press Run. The chart has one line for 120 kg and one for 160 kg. They should not be the same.',
      'Fix `netForce` so a force pointing backwards takes away from the total.',
      'Fix `acceleration` so it uses the mass it was given, and returns 0 if the mass is not more than zero.',
      'Submit. It is tested with balanced forces, drag alone, no forces and a bad mass.',
    ],
    hints: [
      '`std::fabs` removes the sign, and the sign is the direction.',
      'Test the mass first with an if, then divide the net force by it.',
      '`total = total + forces[i];` and `if (mass <= 0) { return 0; }` followed by `return netForce(forces) / mass;`',
    ],
    cause: { text: 'If thrust alone passes and drag alone fails, the signs are being lost. For running totals in a loop, go back to', lesson: 'masc-028' },
    gained: 'Nautilus can now predict how it will speed up or slow down.',
    task: {
      kind: 'code',
      file: 'newton.cpp',
      plot: { x: 'Seconds', y: 'Speed, m/s', lines: ['120 kg', '160 kg'] },
      starter: cc`#include <cmath>
#include <vector>

// Forces along the hull, in newtons. Positive pushes forward, negative pushes back.
double netForce(std::vector<double> forces) {
  double total = 0;
  for (int i = 0; i < (int)forces.size(); i++) {
    total = total + std::fabs(forces[i]);
  }
  return total;
}

// Acceleration in metres per second squared. mass is in kilograms.
// Returns 0 if the mass is not more than zero.
double acceleration(std::vector<double> forces, double mass) {
  return netForce(forces) / 120;
}
`,
      solution: cc`#include <cmath>
#include <vector>

// Forces along the hull, in newtons. Positive pushes forward, negative pushes back.
double netForce(std::vector<double> forces) {
  double total = 0;
  for (int i = 0; i < (int)forces.size(); i++) {
    total = total + forces[i];
  }
  return total;
}

// Acceleration in metres per second squared. mass is in kilograms.
// Returns 0 if the mass is not more than zero.
double acceleration(std::vector<double> forces, double mass) {
  if (mass <= 0) {
    return 0;
  }
  return netForce(forces) / mass;
}
`,
      harness: cc`#include "check.hpp"
#include "newton.cpp"

int main() {
  using namespace masc;
  // A simple teaching model. The forces stay the same for all 5 seconds.
  double light = acceleration({150, -54}, 120), heavy = acceleration({150, -54}, 160);
  for (int t = 0; t <= 5; ++t) row(t, light * t, heavy * t);
  std::string words = "After 5 s the 120 kg vehicle is at " + text(light * 5) + " m/s and the 160 kg one is at " + text(heavy * 5) + " m/s.";
  std::cout << "Thrust 150 N, drag -54 N\nNet force " << netForce({150, -54}) << " N\n120 kg: " << light << " m/s2\n160 kg: " << heavy << " m/s2\n";
  say(words);
  if (!submitting()) return 0;
  expect("Net force of thrust and drag", netForce({150, -54}), 96, " N", "Drag is negative. Add it with its sign.");
  expect("Thrust alone", acceleration({150}, 120), 1.25, " m/s2", "Divide the net force by the mass.");
  expect("Thrust and drag", acceleration({150, -54}, 120), 0.8, " m/s2", "Add the forces with their signs, then divide by the mass.");
  expect("A heavier Nautilus", acceleration({150, -54}, 160), 0.6, " m/s2", "Use the mass you were given, not a fixed one.");
  expect("Balanced forces", acceleration({60, -60}, 120), 0, " m/s2", "Equal forces in opposite directions cancel.");
  expect("Drag alone slows it down", acceleration({-54}, 120), -0.45, " m/s2", "The answer should be negative. Keep the sign.");
  expect("Three forces", acceleration({150, -54, -6}, 100), 0.9, " m/s2", "Add every force in the list.");
  expect("No forces", acceleration({}, 120), 0, " m/s2", "An empty list adds up to 0.");
  expect("A mass of zero is refused", acceleration({150}, 0), 0, " m/s2", "Return 0 before you divide by zero.");
}
`,
    },
  },
  {
    id: 'masc-057',
    will: 'You’ll move Nautilus forward in small steps of time and measure how the step size changes the answer.',
    matters: 'This matters because every simulator makes this trade, and a step that is too big gives the wrong position.',
    minutes: '15–20',
    needs: ['masc-028', 'masc-056'],
    success: 'The simulated distance is close to the exact one, and a tenth of the step leaves about a tenth of the error.',
    watch: 'How does the video get the position at step one from the position at step zero?',
    after: 'The video simulates a spring. Nautilus has a steady acceleration, so there is an exact answer to compare with.',
    explain: [
      'A simulator moves time forward in steps. In each step it uses the speed it has now to find the next position, then uses the acceleration to find the next speed. This is called Euler’s method.',
      'Both updates need the step. Distance grows by speed × step, and speed grows by acceleration × step. Forget one of them and a run with 1 s steps still looks fine, because multiplying by 1 changes nothing.',
      'From rest, with a steady acceleration, the exact distance is half × acceleration × time squared. At 0.8 m/s² for 10 s that is 40 m. Now you can measure the error.',
      'With 1 s steps the method gives 36 m. In the first second it uses a speed of 0 and covers nothing, while the real vehicle covers 0.4 m. It falls behind in every step. With 0.1 s steps it gives 39.6 m, so a tenth of the step leaves a tenth of the error.',
      'Smaller steps cost more computing. Choose one that is small enough for the job. This model leaves out drag.',
    ],
    equation: ['x_{n+1}=x_n+v_n\\,\\Delta t,\\qquad v_{n+1}=v_n+a\\,\\Delta t', 'The next distance is this distance plus speed times the time step. The next speed is this speed plus acceleration times the time step.'],
    predict: {
      ask: 'With 1 s steps the answer is 4 m short. You change to 0.1 s steps. How big is the error now?',
      choices: [
        { text: 'Still 4 m', why: 'The error comes from treating the speed as constant inside each step. Shorter steps make that closer to the truth.' },
        { text: 'About 0.4 m', right: true, why: 'Yes. With Euler’s method the error shrinks in line with the step.' },
        { text: 'Nothing', why: 'It is smaller, but each step still uses a speed that is slightly out of date.' },
      ],
    },
    steps: [
      'Press Run. Compare the two distances. The run with smaller steps should be the better one, and it is far worse.',
      'Find the update in `simulate` that forgets the step, and fix it.',
      'Fix `exact`, then check that the two errors are about 4 m and 0.4 m.',
      'Submit. It is tested with other accelerations and steps, and with no time at all.',
    ],
    hints: [
      'One update multiplies by step and the other does not.',
      'Speed grows by acceleration for each second, so a tenth of a second adds a tenth of that.',
      '`speed = speed + acceleration * step;` and `return 0.5 * acceleration * seconds * seconds;`',
    ],
    cause: { text: 'If the 1 s run is right and the 0.1 s run is not, an update ignores the step. For what acceleration does to speed, go back to', lesson: 'masc-056' },
    gained: 'You can now simulate Nautilus and say how far to trust the answer.',
    task: {
      kind: 'code',
      file: 'steps.cpp',
      plot: { x: 'Seconds', y: 'Distance, m', lines: ['1 s steps', '0.1 s steps'] },
      starter: cc`#include <cmath>

// Distance covered from rest, in metres, worked out one step at a time.
// acceleration is in metres per second squared. seconds and step are in seconds.
double simulate(double acceleration, double seconds, double step) {
  double distance = 0;
  double speed = 0;
  int steps = (int)std::round(seconds / step);
  for (int i = 0; i < steps; i++) {
    distance = distance + speed * step;
    speed = speed + acceleration;
  }
  return distance;
}

// The exact distance from rest, from the formula.
double exact(double acceleration, double seconds) {
  return acceleration * seconds * seconds;
}
`,
      solution: cc`#include <cmath>

// Distance covered from rest, in metres, worked out one step at a time.
// acceleration is in metres per second squared. seconds and step are in seconds.
double simulate(double acceleration, double seconds, double step) {
  double distance = 0;
  double speed = 0;
  int steps = (int)std::round(seconds / step);
  for (int i = 0; i < steps; i++) {
    distance = distance + speed * step;
    speed = speed + acceleration * step;
  }
  return distance;
}

// The exact distance from rest, from the formula.
double exact(double acceleration, double seconds) {
  return 0.5 * acceleration * seconds * seconds;
}
`,
      harness: cc`#include "check.hpp"
#include "steps.cpp"

int main() {
  using namespace masc;
  // A simple teaching model with a steady acceleration and no drag.
  for (int t = 0; t <= 10; ++t) row(t, simulate(0.8, t, 1), simulate(0.8, t, 0.1));
  double big = simulate(0.8, 10, 1), small = simulate(0.8, 10, 0.1), want = exact(0.8, 10);
  std::cout << "0.8 m/s2 for 10 s\nYour formula: " << want << " m\n1 s steps: " << big << " m, error " << big - want << " m\n0.1 s steps: " << small << " m, error " << small - want << " m\n";
  say("After 10 s the run with 1 s steps is at " + text(big) + " m and the run with 0.1 s steps is at " + text(small) + " m.");
  if (!submitting()) return 0;
  expect("The exact formula", want, 40, " m", "Half times acceleration times time squared.");
  expect("The formula when slowing", exact(-0.5, 4), -4, " m", "Keep the sign of the acceleration.");
  auto close = [](const std::string& name, double a, double seconds, double step, double truth, const std::string& advice) {
    double got = simulate(a, seconds, step), allowed = std::fabs(0.5 * a * seconds * step) * 1.01 + 1e-6;
    check(name, nearly(got, truth, allowed), text(got) + " m, within " + text(std::round(allowed * 100) / 100) + " m of " + text(truth) + " m", advice);
  };
  close("1 s steps land near 40 m", 0.8, 10, 1, 40, "Add speed times step to the distance in every step.");
  close("0.1 s steps land nearer", 0.8, 10, 0.1, 40, "Speed should grow by acceleration times step.");
  close("Half second steps, going astern", -0.5, 6, 0.5, -9, "Speed should grow by acceleration times step.");
  double first = std::fabs(big - 40), second = std::fabs(small - 40);
  check("A tenth of the step, a tenth of the error", second <= 0.15 * first + 1e-6, text(first) + " m, then " + text(second) + " m", "If smaller steps make it worse, one of the updates ignores the step.");
  expect("No time, no distance", simulate(0.8, 0, 0.1), 0, " m", "With no steps the loop should not run.");
}
`,
    },
  },
  {
    id: 'masc-058',
    will: 'You’ll add up the energy in a changing power log and compare it with the battery meter.',
    matters: 'This matters because energy that nobody can explain is energy you cannot plan around.',
    minutes: '10–15',
    needs: ['masc-028', 'masc-029', 'masc-049'],
    success: 'The log adds up to the right number of watt hours, and the energy it cannot explain is reported.',
    watch: 'Which quantity is in watts, and which one is in watt-hours?',
    after: 'Ten watts for five hours costs fifty watt-hours. Your mission draws different power in different phases, so calculate the energy for each phase and add the results.',
    explain: [
      'Power is how fast energy is used. One watt is one joule per second. Energy is power × time. Batteries are rated in watt hours, Wh. One watt hour is one watt for 3,600 s, or 3,600 J.',
      'Nautilus does not draw a steady power. It uses 30 W to hover and 300 W in a sprint. So cut the mission into slices, one for each reading. Treat the power as steady inside a slice, multiply it by the length of the slice, and add them all up.',
      'Readings arrive every 60 s on this mission. A reading of 90 W for 60 s is 5,400 J, which is 1.5 Wh.',
      'Then compare the total with the battery meter. If the battery fell by 91 Wh and the log explains 85 Wh, 6 Wh is missing. A pump or a heater may not be in the log. A short burst may fall between two readings. The meter may be wrong.',
      'Report the difference with its sign. A negative one means the log claims more energy than the battery lost, and that needs explaining too.',
    ],
    equation: ['E=\\sum_i\\frac{P_i\\,\\Delta t}{3600}', 'Energy E in watt hours is the sum of each power reading in watts times the seconds it lasts, divided by 3,600.'],
    predict: {
      ask: 'In one hour Nautilus sprints at 300 W for 2 minutes and cruises at 30 W for 58 minutes. Which part uses more energy?',
      choices: [
        { text: 'The sprint', why: 'It has ten times the power but lasts only 2 minutes. 300 × 2 ÷ 60 is 10 Wh.' },
        { text: 'The cruise', right: true, why: 'Yes. 30 × 58 ÷ 60 is 29 Wh, against 10 Wh for the sprint.' },
        { text: 'They are the same', why: 'They would be if the cruise lasted 20 minutes. Energy depends on power and time together.' },
      ],
    },
    steps: [
      'Press Run. The battery holds 600 Wh. Compare that with the energy the starter says was used.',
      'Fix the last line of `energyUsed` so it gives watt hours.',
      'Complete `unexplained`. It is the fall in the battery minus the energy in the log.',
      'Submit. It is tested with an empty log and with a reading taken while charging.',
    ],
    hints: [
      'Watts times seconds gives joules. How many joules are in one watt hour?',
      'For `unexplained`, the battery fell by before minus after. Call `energyUsed` for the rest.',
      '`return total * seconds / 3600;` and `return (before - after) - energyUsed(watts, seconds);`',
    ],
    cause: { text: 'If the total is 60 times too big, you divided by the seconds in a minute. For converting units, go back to', lesson: 'masc-049' },
    gained: 'Nautilus can now account for its battery and show what is missing.',
    task: {
      kind: 'code',
      file: 'energy.cpp',
      plot: { x: 'Minutes', y: 'Power, W', lines: ['Power', 'Average from your total'] },
      starter: cc`#include <vector>

// Energy in a power log, in watt hours.
// Each reading is in watts and lasts for this many seconds. Negative means charging.
double energyUsed(std::vector<double> watts, double seconds) {
  double total = 0;
  for (int i = 0; i < (int)watts.size(); i++) {
    total = total + watts[i];
  }
  return total * seconds / 60;
}

// Energy that left the battery but is not in the log, in watt hours.
// before and after are the battery meter readings in watt hours.
double unexplained(double before, double after, std::vector<double> watts, double seconds) {
  return 0;
}
`,
      solution: cc`#include <vector>

// Energy in a power log, in watt hours.
// Each reading is in watts and lasts for this many seconds. Negative means charging.
double energyUsed(std::vector<double> watts, double seconds) {
  double total = 0;
  for (int i = 0; i < (int)watts.size(); i++) {
    total = total + watts[i];
  }
  return total * seconds / 3600;
}

// Energy that left the battery but is not in the log, in watt hours.
// before and after are the battery meter readings in watt hours.
double unexplained(double before, double after, std::vector<double> watts, double seconds) {
  return (before - after) - energyUsed(watts, seconds);
}
`,
      harness: cc`#include "check.hpp"
#include "energy.cpp"

int main() {
  using namespace masc;
  // A made-up mission hour: hover, transit, sprint, then sample.
  std::vector<double> log;
  for (int m = 0; m < 60; ++m) log.push_back(m < 10 ? 30 : m < 40 ? 90 : m < 45 ? 300 : 40);
  double used = energyUsed(log, 60), missing = unexplained(600, 509, log, 60);
  for (int m = 0; m < 60; ++m) row(m, log[m], used);
  std::cout << "Battery meter: 600 Wh before, 509 Wh after\nEnergy in the log: " << used << " Wh\nUnexplained: " << missing << " Wh\n";
  say("Your total is " + text(used) + " Wh in one hour, an average of " + text(used) + " W. The battery fell by 91 Wh.");
  if (!submitting()) return 0;
  expect("10 W for 5 hours, as in the video", energyUsed({10, 10, 10, 10, 10}, 3600), 50, " Wh", "Watts times seconds gives joules. Divide by 3600 for watt hours.");
  expect("The mission hour", used, 85, " Wh", "Add every reading, then multiply by its length in seconds and divide by 3600.");
  expect("Charging takes energy off the total", energyUsed({60, -30}, 1800), 15, " Wh", "Keep the sign of each reading.");
  expect("An empty log uses nothing", energyUsed({}, 60), 0, " Wh", "With no readings the total stays at 0.");
  expect("The mission has energy missing", missing, 6, " Wh", "Take the energy in the log away from the fall in the battery.");
  expect("A log that explains everything", unexplained(100, 95, {600}, 30), 0, " Wh", "600 W for 30 s is 5 Wh, which matches the battery.");
  expect("A log that claims too much", unexplained(100, 98, {3600}, 3), -1, " Wh", "The log says 3 Wh and the battery fell by 2 Wh. Keep the negative sign.");
}
`,
    },
  },
  {
    id: 'masc-059',
    will: 'You’ll move a sideways push along the hull and predict how far Nautilus turns.',
    matters: 'This matters because where a thruster or rudder sits decides which way it turns the vehicle.',
    minutes: '15–20',
    needs: ['masc-051', 'masc-056', 'masc-057'],
    success: 'The moment follows the place and direction of the push, and the heading change is right in degrees.',
    watch: 'Which motion would you look for to tell whether a force has turned the body?',
    after: 'A force can move Nautilus sideways and turn it at the same time. At the same force, increasing the perpendicular distance from the centre gives a larger turning moment.',
    explain: [
      'A moment, or torque, measures the turning effect of a force. Multiply the force by its lever arm, the perpendicular distance from the pivot to the line along which the force acts. The unit is the newton metre.',
      'Measure the arm from the centre of mass, positive towards the bow and negative towards the stern. A sideways force is positive to starboard. A positive moment swings the bow to starboard.',
      'Push 10 N to starboard, 0.8 m ahead of the centre. The moment is 8 N m. Move the push 0.8 m behind the centre and it is −8 N m, so the bow swings to port. Push at the centre and nothing turns.',
      'Moment of inertia does for turning what mass does for straight motion. Take 40 kg m² for Nautilus. Then 8 N m gives 0.2 radians per second squared. From rest, the angle is half × that × time squared. After 2 s it is 0.4 radians, about 23°.',
      'This model leaves out the water’s resistance to turning, so use it only for the first moments of a turn.',
    ],
    equation: ['N=xF,\\qquad \\theta=\\frac{1}{2}\\,\\frac{N}{I}\\,t^2', 'Moment N equals arm x times force F. The angle theta, in radians, is half of N over inertia I, times time squared.'],
    predict: {
      ask: 'You push the stern to starboard with 10 N. Which way does the bow go?',
      choices: [
        { text: 'To starboard', why: 'That happens when you push the bow. Behind the centre, the arm is negative.' },
        { text: 'To port', right: true, why: 'Yes. The stern swings to starboard, so the bow swings to port.' },
        { text: 'It goes straight', why: 'That happens only when the push is at the centre of mass.' },
      ],
    },
    steps: [
      'Press Run. The chart moves one 10 N push from stern to bow. A flat line means the place makes no difference.',
      'Fix `yawMoment` so it uses the distance it was given.',
      'Fix `headingChange`. Its answer is in radians, and it should be in degrees.',
      'Submit. It is tested at the bow, at the stern and at the centre.',
    ],
    hints: [
      'The starter uses a fixed arm of 0.8 m, wherever you push.',
      'Multiply the force by ahead, and keep its sign. To go from radians to degrees, multiply by 180 and divide by pi.',
      '`return force * ahead;` and `return radians * 180 / pi;`',
    ],
    cause: { text: 'If the heading change is about 57 times too small, it is still in radians. Go back to', lesson: 'masc-051' },
    gained: 'Nautilus can now tell which way a push will swing the bow.',
    task: {
      kind: 'code',
      file: 'moment.cpp',
      plot: { x: 'Push position, metres ahead of the centre', y: 'Heading change after 2 s, °', lines: ['10 N to starboard', 'No turn'] },
      starter: cc`const double pi = 3.14159265358979;

// Turning effect of a sideways force, in newton metres. Positive turns the bow to starboard.
// force is in newtons, positive to starboard.
// ahead is where it acts, in metres ahead of the centre of mass. Negative is towards the stern.
double yawMoment(double force, double ahead) {
  return force * 0.8;
}

// How far Nautilus turns from rest, in degrees.
// inertia is in kg m2. Leaves out the water's resistance to turning.
double headingChange(double moment, double inertia, double seconds) {
  double radians = 0.5 * moment / inertia * seconds * seconds;
  return radians;
}
`,
      solution: cc`const double pi = 3.14159265358979;

// Turning effect of a sideways force, in newton metres. Positive turns the bow to starboard.
// force is in newtons, positive to starboard.
// ahead is where it acts, in metres ahead of the centre of mass. Negative is towards the stern.
double yawMoment(double force, double ahead) {
  return force * ahead;
}

// How far Nautilus turns from rest, in degrees.
// inertia is in kg m2. Leaves out the water's resistance to turning.
double headingChange(double moment, double inertia, double seconds) {
  double radians = 0.5 * moment / inertia * seconds * seconds;
  return radians * 180 / pi;
}
`,
      harness: cc`#include "check.hpp"
#include "moment.cpp"

int main() {
  using namespace masc;
  auto turn = [](double ahead) { return headingChange(yawMoment(10, ahead), 40, 2); };
  auto tenth = [](double v) { return text(std::round(v * 10) / 10 + 0.0); };
  for (int i = -10; i <= 10; ++i) row(i / 10.0, turn(i / 10.0), 0);
  std::cout << "10 N to starboard for 2 s\n0.8 m ahead: moment " << yawMoment(10, 0.8) << " N m, turns " << tenth(turn(0.8)) << " degrees\n0.8 m behind: moment " << yawMoment(10, -0.8) << " N m, turns " << tenth(turn(-0.8)) << " degrees\n";
  say("Pushed 0.8 m ahead it turns " + tenth(turn(0.8)) + " degrees. Pushed 0.8 m behind it turns " + tenth(turn(-0.8)) + " degrees. Positive is to starboard.");
  if (!submitting()) return 0;
  expect("A push near the bow", yawMoment(10, 0.5), 5, " N m", "Multiply the force by the distance you were given.");
  expect("The same push near the stern", yawMoment(10, -0.9), -9, " N m", "Behind the centre the arm is negative. Keep its sign.");
  expect("A push at the centre", yawMoment(10, 0), 0, " N m", "With no arm there is no turning effect.");
  expect("The stern pushed to port", yawMoment(-10, -0.9), 9, " N m", "Two negatives give a turn to starboard. This is what a rudder does.");
  expect("Heading change in degrees", headingChange(8, 40, 2), 22.9183, " degrees", "0.4 radians is about 23 degrees. Multiply by 180 and divide by pi.");
  expect("A turn to port", headingChange(-8, 40, 1), -5.72958, " degrees", "Keep the sign of the moment.");
  expect("A vehicle that is harder to turn", headingChange(8, 80, 2), 11.4592, " degrees", "Divide by the inertia you were given.");
}
`,
    },
  },
  {
    id: 'masc-060',
    will: 'You’ll compare a simulation with an exact answer and work out where the error comes from.',
    matters: 'This matters because a simulator that is wrong for an unknown reason cannot be trusted to plan a dive.',
    minutes: '15–20',
    needs: ['masc-030', 'masc-057'],
    success: 'The largest error is right whichever way it goes, and its cause is named correctly.',
    watch: 'When would the team discover a problem if they only tested a finished prototype?',
    after: 'Verification checks the implementation against a rule. Validation compares its predictions with the real vehicle in the conditions of interest.',
    explain: [
      'Some models can be solved on paper. The formula gives an exact, or analytical, answer. A simulator of the same model should land close to it. The gap that is left is called the residual error.',
      'Take the gap at every time and keep its size, not its sign. Reading 0.08 m/s too high is as wrong as 0.08 m/s too low. `std::fabs` removes the sign. The largest gap is the worst case.',
      'Then ask what caused it. Run again with half the step. The error from Euler’s method shrinks with the step, so it should drop to about half. If it hardly changes, the step is not the cause. Look for a wrong number or a missing force.',
      'In this run Nautilus starts from rest with 90 N of thrust. Drag is 60 N for each m/s. That is a simplification, chosen because it has an exact solution. The speed settles at 1.5 m/s.',
      'Agreement with a formula does not show that the model matches the sea. Only measurements can do that.',
    ],
    equation: ['\\varepsilon=\\max_i\\left|v_{{\\rm exact},i}-v_{{\\rm sim},i}\\right|', 'The error epsilon is the largest size of the exact speed minus the simulated speed, over every sample i.'],
    predict: {
      ask: 'The largest error is 0.20 m/s. With half the step it is 0.19 m/s. What is the most likely cause?',
      choices: [
        { text: 'The step is too big', why: 'Then half the step would have left about 0.10 m/s. It hardly changed.' },
        { text: 'Something in the model is wrong', right: true, why: 'Yes. The error does not depend on the step, so look for a wrong number or a missing force.' },
        { text: 'The simulation is correct', why: 'An error of 0.19 m/s is large when the top speed is 1.5 m/s. It needs a reason.' },
      ],
    },
    steps: [
      'Press Run. The chart shows a gap between the two lines, but the starter reports an error of 0.',
      'Fix `largestError` so it counts a gap in either direction.',
      'Complete `cause`. Use the rule in the comment.',
      'Submit. It is tested with gaps above and below, and with errors that shrink, stay and grow.',
    ],
    hints: [
      'The simulation is above the exact line, so exact minus simulated is negative. The starter skips those.',
      'Put `std::fabs` around the subtraction. In `cause`, compare the second error with 0.75 times the first.',
      '`double gap = std::fabs(exact[i] - simulated[i]);` and `if (halfStepError < 0.75 * error) { return "step"; }` then `return "model";`',
    ],
    cause: { text: 'If only the gaps in one direction are counted, the sign is still there. For why smaller steps help, go back to', lesson: 'masc-057' },
    gained: 'You can now say how wrong a Nautilus simulation is, and why.',
    task: {
      kind: 'code',
      file: 'residual.cpp',
      plot: { x: 'Seconds', y: 'Speed, m/s', lines: ['Simulation, 0.5 s steps', 'Exact'] },
      starter: cc`#include <cmath>
#include <string>
#include <vector>

// Largest gap between two runs, in metres per second. It is never negative.
// Both lists have the same length and the same times.
double largestError(std::vector<double> exact, std::vector<double> simulated) {
  double worst = 0;
  for (int i = 0; i < (int)exact.size(); i++) {
    double gap = exact[i] - simulated[i];
    if (gap > worst) {
      worst = gap;
    }
  }
  return worst;
}

// Names the cause of an error after a second run with half the step.
// "step" if the error fell below three quarters of what it was.
// "model" if it did not.
std::string cause(double error, double halfStepError) {
  return "step";
}
`,
      solution: cc`#include <cmath>
#include <string>
#include <vector>

// Largest gap between two runs, in metres per second. It is never negative.
// Both lists have the same length and the same times.
double largestError(std::vector<double> exact, std::vector<double> simulated) {
  double worst = 0;
  for (int i = 0; i < (int)exact.size(); i++) {
    double gap = std::fabs(exact[i] - simulated[i]);
    if (gap > worst) {
      worst = gap;
    }
  }
  return worst;
}

// Names the cause of an error after a second run with half the step.
// "step" if the error fell below three quarters of what it was.
// "model" if it did not.
std::string cause(double error, double halfStepError) {
  if (halfStepError < 0.75 * error) {
    return "step";
  }
  return "model";
}
`,
      harness: cc`#include "check.hpp"
#include "residual.cpp"

// A simple teaching model. Thrust 90 N, drag 60 N for each m/s, from rest, for 10 s.
static std::vector<double> formula() {
  std::vector<double> v;
  for (int i = 0; i <= 20; ++i) v.push_back(1.5 * (1 - std::exp(-60 * (i * 0.5) / 120)));
  return v;
}
// Euler steps, saved every half second. parts is how many steps fit in half a second.
static std::vector<double> simulation(int parts, double mass) {
  std::vector<double> v;
  double speed = 0;
  for (int i = 0; i <= 20; ++i) {
    v.push_back(speed);
    for (int k = 0; k < parts; ++k) speed += 0.5 / parts * (90 - 60 * speed) / mass;
  }
  return v;
}
int main() {
  using namespace masc;
  auto exact = formula(), full = simulation(1, 120), half = simulation(2, 120), heavy = simulation(1, 150), heavyHalf = simulation(2, 150);
  for (int i = 0; i <= 20; ++i) row(i * 0.5, full[i], exact[i]);
  auto milli = [](double v) { return text(std::round(v * 1000) / 1000); };
  double a = largestError(exact, full), b = largestError(exact, half), c = largestError(exact, heavy), d = largestError(exact, heavyHalf);
  std::cout << "0.5 s steps: error " << milli(a) << " m/s. 0.25 s steps: " << milli(b) << " m/s. Cause: " << cause(a, b)
            << "\nAgain with the mass typed in as 150 kg instead of 120 kg\n0.5 s steps: error " << milli(c) << " m/s. 0.25 s steps: " << milli(d) << " m/s. Cause: " << cause(c, d) << '\n';
  say("Your largest error is " + milli(a) + " m/s with 0.5 s steps and " + milli(b) + " m/s with 0.25 s steps.");
  if (!submitting()) return 0;
  expect("A simulation that reads high", largestError({1, 2, 3}, {1.1, 2.4, 3.2}), 0.4, " m/s", "A gap above the exact value counts too. Remove the sign.");
  expect("A simulation that reads low", largestError({1, 2, 3}, {1, 1.5, 2.9}), 0.5, " m/s", "Keep the largest gap, not the last one.");
  expect("Going astern", largestError({-1, -2}, {-1.1, -1.7}), 0.3, " m/s", "Subtract first, then remove the sign.");
  expect("A perfect match", largestError({0, 0.5, 1}, {0, 0.5, 1}), 0, " m/s", "With no gap the error is 0.");
  check("The Nautilus run", nearly(a, 0.0772, 0.001), milli(a) + " m/s, expected 0.077 m/s", "The simulation sits above the exact line. Count gaps in both directions.");
  auto names = [](const std::string& name, double first, double second, const std::string& want, const std::string& advice) {
    std::string got = cause(first, second);
    check(name, got == want, "said " + got + ", expected " + want, advice);
  };
  names("An error that halves", 0.08, 0.04, "step", "It fell below three quarters of the first error, so the step caused it.");
  names("An error that stays", 0.2, 0.19, "model", "Half the step hardly changed it. Return model.");
  names("An error that grows", 0.1, 0.15, "model", "A smaller step made it worse, so the step is not the cause.");
}
`,
    },
  },
]
