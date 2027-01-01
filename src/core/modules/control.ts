// Module 8, Feedback and PID control. Lessons 98 to 108. Lesson 97, f4, is in lessons.ts.
import type { CoreLesson } from '../lessons.ts'
const cc = String.raw
// Shared by the heading lessons, so their results agree with f4 and with each other.
const yaw = cc`#include <algorithm>

// A simple teaching model of yaw at constant speed. Same rudder lag and turn rate as the Nautilus tank.
// It is stepped 20 times a second. push is a steady disturbance in degrees per second, positive to starboard.
struct Yaw {
  double heading;
  double rate = 0;
  double fin = 0;
  void step(double demand, double push = 0) {
    if (!std::isfinite(demand)) demand = 0;
    fin += 0.05 * (std::clamp(demand, -1.0, 1.0) - fin) / 0.18;
    rate += 0.05 * (42 * fin + push - rate) / 0.78;
    heading += 0.05 * rate;
  }
};
// past is how far the heading went beyond the setpoint. settled is when it last came within 2 degrees.
// late is the largest error in the last 10 seconds. end is the signed error at the finish.
struct Score { double past = 0, settled = 0, late = 0, end = 0; };
inline Score score(const std::vector<double>& headings, double setpoint) {
  Score s;
  double side = setpoint >= headings[0] ? 1 : -1;
  int n = (int)headings.size();
  for (int i = 0; i < n; ++i) {
    double error = setpoint - headings[i];
    s.past = std::max(s.past, -error * side);
    if (std::fabs(error) > 2) s.settled = (i + 1) * 0.05;
    if (i >= n - 200) s.late = std::max(s.late, std::fabs(error));
    s.end = error;
  }
  return s;
}
inline double one(double v) { return std::round(v * 10) / 10 + 0.0; }
`
export const control: CoreLesson[] = [
  {
    id: 'masc-098',
    will: 'You’ll give the heading error the right sign, and catch a rudder that would make it worse.',
    matters: 'This matters because an error with the wrong sign steers Nautilus away from its course.',
    minutes: '10–15',
    needs: ['f4', 'masc-052'],
    success: 'The error is right on both sides of north, Nautilus turns towards its setpoint, and your check catches a reversed rudder.',
    watch: 'What is the error when the robot is 47 cm from the wall, and when it is 21 cm away? What does the sign tell it?',
    after: 'The video takes current minus goal. Nautilus takes setpoint minus measured, so that positive means starboard. Either order works, as long as the actuator agrees with it.',
    explain: [
      'The setpoint is the value you want, such as a heading of 10°. The measured value is what the sensor says now. The error is the difference, and it has a size and a sign. The size says how far to go. The sign says which way.',
      'On Nautilus, positive rudder turns to starboard, which makes the heading grow. So a setpoint above the measured heading should give a positive error. That means setpoint minus measured. Swap the two and every correction pushes Nautilus further away.',
      'The same rule holds across north. With a setpoint of 10° and a compass reading of 350°, the short way is +20°, to starboard. Swap the headings and it is −20°, to port. `std::remainder` finds the short way, but it cannot repair a subtraction that is the wrong way round.',
      'A rudder corrects an error only when the two have the same sign. An error of −20° needs negative rudder. Multiply error by rudder, and a positive answer means they agree. This check is worth having on a real vehicle, where a fin can be connected backwards.',
      'Zero needs care. With an error and no rudder, nothing is being corrected. With no error, no rudder is exactly right.',
    ],
    equation: [
      'e=\\operatorname{remainder}(h_{\\rm set}-h_{\\rm measured},\\,360)',
      'Error e equals the setpoint heading minus the measured heading, taken the short way round.',
    ],
    predict: {
      ask: 'The setpoint is 10° and the compass reads 350°. What should the error be?',
      choices: [
        { text: '−340°', why: 'That is 10 − 350 before you take the short way round. It sends Nautilus the long way, to port.' },
        { text: '−20°', why: 'The size is right but the sign is not. Negative means port, and 10° is to starboard of 350°.' },
        { text: '+20°', right: true, why: 'Yes. From 350° it is 20° to starboard, through north, to 10°.' },
      ],
    },
    steps: [
      'Press Run. The dashed line is the setpoint. See which way Nautilus turns and where it ends up.',
      'Put the subtraction in the order Nautilus uses. Run again and check the four errors by hand.',
      'Fill in corrects. The output tries it with a good rudder and with a reversed one.',
      'Submit. Headings on both sides of north are tested, turning both ways.',
    ],
    hints: [
      'The sizes of the errors are right. Compare their signs with the way Nautilus should turn.',
      'If the setpoint is a little larger than the compass reading, Nautilus must turn to starboard, so the error must be positive.',
      '`return std::remainder(commanded - measured, 360);` and, in corrects, `if (error == 0) { return rudder == 0; }` then `return error * rudder > 0;`',
    ],
    cause: { text: 'If the sign is right away from north and wrong across it, the short way is missing. Go back to', lesson: 'masc-052' },
    gained: 'Nautilus now turns towards its setpoint, and can tell when its rudder is working against it.',
    task: {
      kind: 'code',
      file: 'error.cpp',
      uses: ['f4'],
      plot: { x: 'Seconds', y: 'Degrees from north, east positive', lines: ['Nautilus', 'Setpoint'] },
      starter: cc`#include <cmath>

// Both headings are in degrees, 0 to 360.
// Returns the heading error in degrees, the short way round.
// Positive means Nautilus should turn to starboard.
double headingError(double commanded, double measured) {
  return std::remainder(measured - commanded, 360);
}

// Returns true if this rudder makes the error smaller.
// Also true if there is no error and no rudder. Positive rudder turns to starboard.
bool corrects(double error, double rudder) {
  return true;
}
`,
      solution: cc`#include <cmath>

// Both headings are in degrees, 0 to 360.
// Returns the heading error in degrees, the short way round.
// Positive means Nautilus should turn to starboard.
double headingError(double commanded, double measured) {
  return std::remainder(commanded - measured, 360);
}

// Returns true if this rudder makes the error smaller.
// Also true if there is no error and no rudder. Positive rudder turns to starboard.
bool corrects(double error, double rudder) {
  if (error == 0) {
    return rudder == 0;
  }
  return error * rudder > 0;
}
`,
      harness: cc`#include "check.hpp"
#include "error.cpp"
#include "steer.cpp"
${yaw}
// Headings here are not wrapped, so a turn through north is one smooth line.
static std::vector<double> turn(double start, double setpoint) {
  Yaw boat{start};
  std::vector<double> path;
  for (int i = 0; i <= 600; ++i) {
    path.push_back(boat.heading);
    double compass = boat.heading - 360 * std::floor(boat.heading / 360);
    double goal = setpoint - 360 * std::floor(setpoint / 360);
    // The student's error supplies direction. Keep even a wrong long turn
    // signed, so the previous controller cannot silently wrap it a second time.
    const double e = std::clamp(headingError(goal, compass), -179.99, 179.99);
    boat.step(rudder(compass + e, compass));
  }
  return path;
}
int main() {
  using namespace masc;
  for (auto [commanded, measured] : {std::pair<double, double>{90, 70}, {70, 90}, {10, 350}, {350, 10}})
    std::cout << "Setpoint " << commanded << ", compass " << measured << ": error " << headingError(commanded, measured) << '\n';
  for (double rudder : {-0.4, 0.4})
    std::cout << "Error -20, rudder " << rudder << ": " << (corrects(-20, rudder) ? "corrects it" : "does not correct it") << '\n';
  std::vector<double> path = turn(-10, 10);
  for (size_t i = 0; i < path.size(); i += 4) row(i * 0.05, path[i], 10);
  double turned = path.back() + 10, off = std::fabs(std::remainder(path.back() - 10, 360));
  std::string words = "From 350 degrees, Nautilus ends " + text(one(std::fabs(turned))) + " degrees to " + (turned > 0 ? "starboard" : "port") + " of where it started, and " + text(one(off)) + " degrees from the setpoint.";
  std::cout << words << '\n';
  say(words);
  if (!submitting()) return 0;
  auto test = [](const std::string& name, double commanded, double measured, double want, const std::string& advice) {
    expect(name, headingError(commanded, measured), want, " degrees", advice);
  };
  test("Starboard turn away from north", 130, 95, 35, "Error is the setpoint minus the measured heading.");
  test("Port turn away from north", 200, 260, -60, "Error is the setpoint minus the measured heading.");
  test("Starboard across north", 5, 300, 65, "Setpoint minus measured, then the short way round.");
  test("Port across north", 315, 20, -65, "Setpoint minus measured, then the short way round.");
  test("On the setpoint", 0, 0, 0, "No difference means no error.");
  check("Turns to starboard through north", nearly(path.back(), 10, 2), text(one(turned)) + " degrees, expected 20", "Nautilus should go from 350 through north to 10.");
  double back = turn(25, -20).back();
  check("Turns to port through north", nearly(back, -20, 2), text(one(back - 25)) + " degrees, expected -45", "Nautilus should go from 25 through north to 340.");
  auto judge = [](const std::string& name, double error, double rudder, bool want, const std::string& advice) {
    check(name, corrects(error, rudder) == want, "error " + text(error) + ", rudder " + text(rudder) + ": " + (corrects(error, rudder) ? "true" : "false"), advice);
  };
  judge("Accepts a good rudder to starboard", 35, 0.7, true, "Both are positive, so the rudder turns towards the setpoint.");
  judge("Accepts a good rudder to port", -65, -0.2, true, "Both are negative, so the rudder turns towards the setpoint.");
  judge("Catches a reversed rudder to port", 35, -0.7, false, "The signs differ, so this makes the error grow.");
  judge("Catches a reversed rudder to starboard", -65, 0.2, false, "The signs differ, so this makes the error grow.");
  judge("An error with no rudder is not corrected", 12, 0, false, "Nothing is turning Nautilus back.");
  judge("No error and no rudder is right", 0, 0, true, "There is nothing to correct. Handle an error of 0 first.");
}
`,
    },
  },
  {
    id: 'masc-099',
    will: 'You’ll replace full swings of the rudder with a demand that shrinks as Nautilus gets close.',
    matters: 'This matters because a rudder that is always hard over can never settle on a course.',
    minutes: '10–15',
    needs: ['f4', 'masc-098'],
    success: 'Rudder demand is proportional to the error, and Nautilus is within 2° of the setpoint by 10 s, turning either way.',
    watch: 'What speed does the controller ask for with 10 km left, and with 5 km left?',
    after: 'The video’s car changes speed at once. Nautilus has a rudder that lags and a hull that keeps turning, so it can go a little past.',
    explain: [
      'A proportional controller multiplies the error by a fixed number called the gain. Twice the error gives twice the rudder. No error gives no rudder.',
      'The starter does something else. It gives half rudder towards the setpoint, whether the error is 30° or 0.3°. This is on-off control, the way a basic thermostat runs a heater. Nautilus is still turning fast when it reaches the setpoint, so it goes past, gets opposite rudder and swings back.',
      'Now try a gain of 0.02 per degree. An error of 30° asks for 0.6 rudder, 15° asks for 0.3 and 3° asks for 0.06. The push fades as Nautilus gets close, so the swings die away.',
      'The result of a good turn is called convergence. Here it means the heading comes within 2° of the setpoint and stays there. Passing through the setpoint does not count.',
      'A tiny gain converges too, but it takes a long time. A huge one reaches full rudder for a small error, and then it behaves like the on-off controller again.',
    ],
    equation: ['u=K_p\\,e', 'Rudder demand u equals the proportional gain K p times the heading error e. K p is in rudder per degree.'],
    predict: {
      ask: 'The gain is 0.02 per degree. The error falls from 30° to 15°. What happens to the rudder demand?',
      choices: [
        { text: 'It stays at 0.6', why: 'That is on-off thinking. Here the demand depends on how much error is left.' },
        { text: 'It falls from 0.6 to 0.3', right: true, why: 'Yes. Half the error gives half the rudder.' },
        { text: 'It falls to zero', why: 'There is still 15° to go. The demand reaches zero only when the error does.' },
      ],
    },
    steps: [
      'Press Run. Count how many times the heading crosses the setpoint, and see whether the swings get smaller.',
      'Make `rudderDemand` return the gain times the error. Run again and compare the trace.',
      'Try a gain of 0.003 and then 0.2. Predict each trace before you run it.',
      'Choose a gain that converges within 10 s, then submit. A turn to port is tested as well.',
    ],
    hints: [
      'The starter looks at the sign of the error and ignores its size.',
      'One multiplication replaces both ifs. A negative error gives a negative demand without any extra work.',
      '`return gain * error;` with a gain near 0.02.',
    ],
    cause: { text: 'If Nautilus turns away from the setpoint, the sign of the demand is wrong. For signed error, go back to', lesson: 'masc-098' },
    gained: 'Nautilus can now turn to a heading and settle there.',
    task: {
      kind: 'code',
      file: 'demand.cpp',
      plot: { x: 'Seconds', y: 'Heading, degrees', lines: ['Nautilus', 'Setpoint'] },
      starter: cc`// Rudder for each degree of heading error.
double gain = 0.02;

// error is setpoint minus heading, in degrees, already taken the short way round.
// Returns the rudder demand. Positive turns to starboard.
double rudderDemand(double error) {
  if (error > 0) {
    return 0.5;
  }
  if (error < 0) {
    return -0.5;
  }
  return 0;
}
`,
      solution: cc`// Rudder for each degree of heading error.
double gain = 0.02;

// error is setpoint minus heading, in degrees, already taken the short way round.
// Returns the rudder demand. Positive turns to starboard.
double rudderDemand(double error) {
  return gain * error;
}
`,
      harness: cc`#include "check.hpp"
#include "demand.cpp"
${yaw}
static std::vector<double> turn(double start, double setpoint) {
  Yaw boat{start};
  std::vector<double> path;
  for (int i = 0; i <= 800; ++i) {
    path.push_back(boat.heading);
    boat.step(rudderDemand(setpoint - boat.heading));
  }
  return path;
}
static std::string tell(const Score& s) {
  using masc::text;
  return s.late > 2 ? "still up to " + text(one(s.late)) + " degrees off in the last 10 s" : "within 2 degrees after " + text(one(s.settled)) + " s";
}
int main() {
  using namespace masc;
  for (double e : {30, 15, 3, -15}) std::cout << "Error " << e << " degrees: rudder demand " << rudderDemand(e) << '\n';
  std::vector<double> path = turn(60, 90);
  for (size_t i = 0; i < path.size(); i += 4) row(i * 0.05, path[i], 90);
  Score s = score(path, 90);
  std::string words = "Turning from 60 to 90 degrees, Nautilus is " + tell(s) + ". It went " + text(one(s.past)) + " degrees past.";
  std::cout << words << '\n';
  say(words);
  if (!submitting()) return 0;
  double small = rudderDemand(4), large = rudderDemand(8);
  check("Twice the error gives twice the rudder", small > 0 && nearly(large, 2 * small, 1e-6), text(small) + " at 4 degrees, " + text(large) + " at 8 degrees", "Multiply the error by the gain.");
  check("A negative error turns to port", rudderDemand(-8) < 0 && nearly(rudderDemand(-8), -large, 1e-6), text(rudderDemand(-8)) + " at -8 degrees", "The demand should have the same sign as the error.");
  expect("No error gives no rudder", rudderDemand(0), 0, "", "Gain times zero is zero.");
  check("Converges turning to starboard", s.settled < 10 && s.past < 25, tell(s), "If it swings, lower the gain. If it crawls, raise it.");
  Score port = score(turn(140, 95), 95);
  check("Converges turning to port", port.settled < 10 && port.past < 25, tell(port), "If it swings, lower the gain. If it crawls, raise it.");
}
`,
    },
  },
  {
    id: 'masc-100',
    will: 'You’ll run two gains from the same start and measure how far each one swings past the setpoint.',
    matters: 'This matters because you can only blame a gain for a swing if nothing else was different.',
    minutes: '15–20',
    needs: ['masc-030', 'masc-034', 'masc-099'],
    success: 'Both trials start from the same heading, and your second gain passes the setpoint by less than 6° and settles by 10 s.',
    watch: 'A motor moves a sliding rack. What number multiplies the distance still to travel?',
    after: 'That multiplier is the gain. Nautilus uses the signed angle left to turn. With 10° left, doubling the gain doubles the steering demand until the actuator reaches its limit. Keep the start fixed and look for a larger swing past the target.',
    explain: [
      'Overshoot is how far the heading goes past the setpoint before it turns back. Nautilus carries its turn rate with it, and the rudder takes a moment to move. With a high gain it arrives at the setpoint turning fast, so it overshoots further.',
      'To compare two gains, keep everything else the same. That means the same starting heading, the same turn rate and the same setpoint. These are the initial state. In the starter, one trial turns 30° and the other turns 5°. A small turn has a small overshoot with almost any gain, so that comparison says nothing about the gain.',
      'Overshoot depends on direction. Turning from 60° to 90°, a heading of 95° is 5° past. Turning from 120° to 90°, 95° has not arrived yet, and 84° is 6° past.',
      'A heading that never passes the setpoint has an overshoot of 0.',
      'Low overshoot is not the only goal. A tiny gain never overshoots, but it takes too long. Settling time is when the heading comes within 2° for the last time. Tuning means trading one against the other.',
    ],
    predict: {
      ask: 'A turn goes from 120° to a setpoint of 90°. The lowest heading reached is 84°. What is the overshoot?',
      choices: [
        { text: '30°', why: 'That is the size of the whole turn, from 120° down to 90°.' },
        { text: '6°', right: true, why: 'Yes. It went from 90° down to 84° before it turned back.' },
        { text: '0°, it never went above 90°', why: 'It started above 90° and was turning down. Past the setpoint means below it here.' },
      ],
    },
    steps: [
      'Press Run. Compare the two traces at 0 s, then compare the chart with the overshoot your function reports.',
      'Give both trials the same starting heading.',
      'Fill in overshoot. Find the largest distance past the setpoint, and handle turns to port as well as starboard.',
      'Lower the second gain until it overshoots by less than 6° and still settles by 10 s. Submit.',
    ],
    hints: [
      'Loop over every heading and keep the largest distance past the setpoint. Start with 0.',
      'For a turn to starboard the distance past is heading minus setpoint. For a turn to port it is setpoint minus heading. Compare start with setpoint to tell them apart.',
      'Inside the loop: `double past = headings[i] - setpoint; if (start > setpoint) { past = -past; } if (past > most) { most = past; }` A second gain near 0.02 works.',
    ],
    cause: { text: 'If overshoot works for one direction only, the sign is not being turned round. For looping over readings, go back to', lesson: 'masc-030' },
    gained: 'You can now compare two Nautilus controllers fairly and pick one with evidence.',
    task: {
      kind: 'code',
      file: 'trials.cpp',
      plot: { x: 'Seconds', y: 'Heading, degrees', lines: ['First gain', 'Second gain'] },
      starter: cc`#include <vector>

struct Trial {
  double gain;    // rudder per degree of error
  double start;   // heading at the start, in degrees
};

// Both trials begin at rest and turn to a setpoint of 90 degrees.
Trial first = {0.08, 60};
Trial second = {0.06, 85};

// headings holds one whole turn, 20 readings a second.
// Returns how far the heading went past the setpoint, in degrees.
// Returns 0 if it never went past.
double overshoot(std::vector<double> headings, double start, double setpoint) {
  return 0;
}
`,
      solution: cc`#include <vector>

struct Trial {
  double gain;    // rudder per degree of error
  double start;   // heading at the start, in degrees
};

// Both trials begin at rest and turn to a setpoint of 90 degrees.
Trial first = {0.08, 60};
Trial second = {0.02, 60};

// headings holds one whole turn, 20 readings a second.
// Returns how far the heading went past the setpoint, in degrees.
// Returns 0 if it never went past.
double overshoot(std::vector<double> headings, double start, double setpoint) {
  double most = 0;
  for (int i = 0; i < (int)headings.size(); i++) {
    double past = headings[i] - setpoint;
    if (start > setpoint) {
      past = -past;
    }
    if (past > most) {
      most = past;
    }
  }
  return most;
}
`,
      harness: cc`#include "check.hpp"
#include "trials.cpp"
${yaw}
static std::vector<double> turn(double gain, double start) {
  Yaw boat{start};
  std::vector<double> path;
  for (int i = 0; i <= 400; ++i) {
    path.push_back(boat.heading);
    boat.step(gain * (90 - boat.heading));
  }
  return path;
}
int main() {
  using namespace masc;
  std::vector<double> a = turn(first.gain, first.start), b = turn(second.gain, second.start);
  for (size_t i = 0; i < a.size(); i += 2) row(i * 0.05, a[i], b[i]);
  auto tell = [](const Trial& t, const std::vector<double>& path) {
    return "Gain " + text(t.gain) + " from " + text(t.start) + " degrees: your overshoot is " + text(one(overshoot(path, t.start, 90))) + " degrees.";
  };
  std::cout << tell(first, a) << '\n' << tell(second, b) << '\n';
  say(tell(first, a) + " " + tell(second, b));
  if (!submitting()) return 0;
  auto test = [](const std::string& name, const std::vector<double>& path, double want, const std::string& advice) {
    expect(name, overshoot(path, path[0], 90), want, " degrees", advice);
  };
  test("Overshoot of a turn to starboard", {60, 82, 97, 93, 88, 90}, 7, "Find the largest heading minus setpoint.");
  test("Overshoot of a turn to port", {120, 101, 86, 79, 92, 90}, 11, "Past the setpoint is below it when the turn began above it.");
  test("A turn that never passes has none", {60, 75, 84, 89}, 0, "Start from 0 and only replace it with something larger.");
  test("A port turn that never passes has none", {130, 110, 95, 91}, 0, "The distance still to go is not overshoot.");
  check("Both trials start the same", nearly(first.start, second.start) && std::fabs(first.start - 90) >= 20, text(first.start) + " and " + text(second.start) + " degrees", "Use the same starting heading for both, at least 20 degrees from the setpoint.");
  check("The second gain is the lower one", second.gain < first.gain, text(first.gain) + " then " + text(second.gain), "Keep a high gain in the first trial to compare with.");
  // Measured from a fixed start, with the model's own sums.
  Score s = score(turn(second.gain, 60), 90);
  check("The second gain overshoots by less than 6 degrees", s.past < 6, text(one(s.past)) + " degrees past on a 30 degree turn", "Lower the second gain.");
  check("The second gain settles by 10 s", s.settled < 10, s.settled < 10 ? text(one(s.settled)) + " s" : "more than 2 degrees off after 10 s", "If it crawls or runs away, the gain is too low or has the wrong sign.");
}
`,
    },
  },
  {
    id: 'masc-101',
    will: 'You’ll measure the heading error that a steady push leaves behind, then predict it with one line.',
    matters: 'This matters because a bent fin can hold Nautilus 5° off course for a whole survey, and the controller will not remove it.',
    minutes: '15–20',
    needs: ['masc-029', 'masc-030', 'masc-099'],
    success: 'Your measured error ignores the turn and the waves, and your prediction matches it for pushes to either side.',
    watch: 'A score changes throughout the match. Which number would you use if you wanted only the final result?',
    after: 'For heading, inspect what remains after the turn. If the error still fluctuates, estimate its average over a settled interval. A single last sample could catch the top of a wave.',
    explain: [
      'A disturbance is anything that moves the vehicle without being asked. A steady one is called a bias. Here a slightly bent fin turns Nautilus to port at 4.2° per second.',
      'To stop that turn, the rudder has to push back with the same strength. Full rudder turns Nautilus at 42° per second, so it needs 4.2 ÷ 42 = 0.1 rudder to starboard, all the time.',
      'A proportional controller only gives rudder when there is an error. With a gain of 0.02, a demand of 0.1 needs an error of 5°. So Nautilus settles 5° short and stays there. This leftover is the residual error, also called steady-state error.',
      'Twice the gain halves the residual to 2.5°, but never removes it. A very high gain brings back the swing you saw in the last lesson.',
      'Measure it after the turn has finished. The early readings belong to the turn, so leave them out. Waves also rock the compass by 1° every 2 seconds, so one reading is not enough. Average the last 10 seconds, which is 200 readings.',
      'Push and error have opposite signs. A push to port, which is negative, leaves a positive error.',
    ],
    equation: ['e=-\\frac{d}{42\\,K_p}', 'Residual error e equals minus the push d, in degrees per second, divided by 42 times the gain K p.'],
    predict: {
      ask: 'With a gain of 0.02 the residual is 5°. You double the gain to 0.04. What happens to the residual?',
      choices: [
        { text: 'It goes to zero', why: 'With no error there is no rudder, and the push would start turning Nautilus again.' },
        { text: 'It halves to 2.5°', right: true, why: 'Yes. The same 0.1 rudder now needs only half the error.' },
        { text: 'It doubles to 10°', why: 'More gain gives more rudder for each degree, so less error is needed.' },
      ],
    },
    steps: [
      'Press Run. See where the error settles on the chart, then compare it with the measured number.',
      'Change residual so it averages only the last count readings.',
      'Fill in predicted from the equation. The dashed line should run through the middle of the waves.',
      'Submit. It is tested with pushes to both sides, and with lists that are short or empty.',
    ],
    hints: [
      'The loop starts at reading 0, so the whole turn is in the average. Start it later.',
      'The first reading to use is number `errors.size() - count`. If that is below 0, start at 0. Divide by how many you added up.',
      '`return -push / (42 * gain);` for the prediction. In residual, return 0 when there is nothing to average.',
    ],
    cause: { text: 'If only the empty list fails, you are dividing by zero. For vectors, go back to', lesson: 'masc-029' },
    gained: 'You can now measure how far a steady push holds Nautilus off course, and say why.',
    task: {
      kind: 'code',
      file: 'residual.cpp',
      plot: { x: 'Seconds', y: 'Heading error, degrees', lines: ['Error', 'Your prediction'] },
      starter: cc`#include <vector>

// errors holds setpoint minus compass, in degrees, 20 readings a second.
// Returns the average of the last count readings.
// If there are fewer than count, use them all. If there are none, return 0.
double residual(std::vector<double> errors, int count) {
  double sum = 0;
  for (int i = 0; i < (int)errors.size(); i++) {
    sum += errors[i];
  }
  return sum / errors.size();
}

// The error a proportional controller needs to hold off a steady push.
// push is in degrees per second, positive to starboard. gain is rudder per degree.
// Full rudder turns Nautilus at 42 degrees per second.
double predicted(double push, double gain) {
  return 0;
}
`,
      solution: cc`#include <vector>

// errors holds setpoint minus compass, in degrees, 20 readings a second.
// Returns the average of the last count readings.
// If there are fewer than count, use them all. If there are none, return 0.
double residual(std::vector<double> errors, int count) {
  int size = errors.size();
  int begin = size - count;
  if (begin < 0) {
    begin = 0;
  }
  if (begin == size) {
    return 0;
  }
  double sum = 0;
  for (int i = begin; i < size; i++) {
    sum += errors[i];
  }
  return sum / (size - begin);
}

// The error a proportional controller needs to hold off a steady push.
// push is in degrees per second, positive to starboard. gain is rudder per degree.
// Full rudder turns Nautilus at 42 degrees per second.
double predicted(double push, double gain) {
  return -push / (42 * gain);
}
`,
      harness: cc`#include "check.hpp"
#include "residual.cpp"
${yaw}
// A turn from 60 to 90 degrees with a proportional controller. Waves rock the compass by 1 degree every 2 s.
static std::vector<double> trial(double push, double gain) {
  Yaw boat{60};
  std::vector<double> errors;
  for (int i = 0; i < 600; ++i) {
    double compass = boat.heading + std::sin(3.14159265358979 * i * 0.05);
    errors.push_back(90 - compass);
    boat.step(gain * errors.back(), push);
  }
  return errors;
}
static double two(double v) { return std::round(v * 100) / 100 + 0.0; }
int main() {
  using namespace masc;
  std::cout << "Push 4.2 degrees per second to port\n";
  for (double gain : {0.01, 0.02, 0.04})
    std::cout << "Gain " << gain << ": measured " << two(residual(trial(-4.2, gain), 200)) << " degrees, predicted " << two(predicted(-4.2, gain)) << " degrees\n";
  std::vector<double> errors = trial(-4.2, 0.02);
  for (size_t i = 0; i < errors.size(); i += 4) row(i * 0.05, errors[i], predicted(-4.2, 0.02));
  say("With a gain of 0.02 you measure " + text(two(residual(errors, 200))) + " degrees of residual error and predict " + text(two(predicted(-4.2, 0.02))) + " degrees.");
  if (!submitting()) return 0;
  auto test = [](const std::string& name, const std::vector<double>& list, int count, double want, const std::string& advice) {
    expect(name, residual(list, count), want, " degrees", advice);
  };
  test("Averages only the last readings", {30, 20, 10, 4, 6}, 2, 5, "Start at the size minus count, and divide by the number you added up.");
  test("Keeps the sign", {-40, -20, -3, -5, -4}, 3, -4, "Do not remove the minus. It shows which side Nautilus is on.");
  test("A short list uses every reading", {2, 4}, 10, 3, "If the size is below count, start at 0 and divide by the size.");
  test("An empty list gives 0", {}, 200, 0, "With no readings, return 0 before you divide.");
  double port = residual(trial(-6.3, 0.03), 200), starboard = residual(trial(8.4, 0.025), 200);
  check("Measures a push to port", nearly(port, 5, 0.15), text(two(port)) + " degrees, expected 5", "Leave out the turn and average the last readings.");
  check("Predicts a push to port", nearly(predicted(-6.3, 0.03), 5), text(two(predicted(-6.3, 0.03))) + " degrees, expected 5", "Minus the push, divided by 42 times the gain.");
  check("Predicts a push to starboard", nearly(predicted(8.4, 0.025), -8) && nearly(starboard, -8, 0.15), text(two(predicted(8.4, 0.025))) + " degrees predicted, " + text(two(starboard)) + " measured, expected -8", "A positive push leaves a negative error.");
  expect("No push leaves no error", predicted(0, 0.02) + 0.0, 0, " degrees", "With nothing to hold off, the error goes to zero.");
}
`,
    },
  },
  {
    id: 'masc-102',
    will: 'You’ll add a memory of past error that removes the leftover 5°, then see what it costs.',
    matters: 'This matters because Nautilus has to stay on its survey line even when something keeps pushing it off.',
    minutes: '15–20',
    needs: ['objects', 'masc-101'],
    success: 'The offset falls below 0.5° for pushes to either side, and the heading settles by 25 s.',
    watch: 'What does the integral add up, and which kind of error does it remove?',
    after: 'The video gives integral action in repeats per minute or minutes per repeat. Yours is a plain gain, so a bigger number means more of it.',
    explain: [
      'The integral is the running total of error multiplied by time. An error of 5° for 2 seconds adds 10 degree seconds. It is the area under the error trace.',
      'Multiply that total by its own gain and add the result to the proportional part. While any error remains, the total keeps growing and the rudder keeps moving. It stops growing only when the error is zero. By then the total is holding the 0.1 rudder that the push needs, with no error at all.',
      'Each update adds error × dt, where dt is the time step in seconds. Leave out dt and the total depends on how often the controller runs. At 20 updates a second it would grow 20 times too fast.',
      'There is a cost. A new behaviour appears in the early part of the run, called the transient. During the turn the error is large, so the total builds up more than it needs. Only an error of the opposite sign can bring it down again. So the heading goes past the setpoint, and the overshoot grows with the integral gain.',
      'Too small a gain takes minutes to remove the offset. Too large a gain swings back and forth.',
    ],
    equation: ['u=K_p\\,e+K_i\\sum e\\,\\Delta t', 'Rudder demand u equals K p times the error, plus K i times the sum of each error multiplied by the time step.'],
    predict: {
      ask: 'You add integral action and the 5° offset goes away. What else should change in the trace?',
      choices: [
        { text: 'Nothing else, the rest stays the same', why: 'The total builds up during the turn as well, not only at the end. That changes how Nautilus arrives.' },
        { text: 'The heading goes past the setpoint before it settles', right: true, why: 'Yes. The total is too large after the turn, and it takes some error the other way to unwind it.' },
        { text: 'Nautilus stops dead on 90° with no overshoot', why: 'The integral remembers the turn. It keeps pushing after the error has reached zero.' },
      ],
    },
    steps: [
      'Press Run. Both traces stop at 85°, because your controller is still proportional only.',
      'In update, add error × dt to total, then add ki × total to the answer. Nothing moves yet, because integralGain is 0.',
      'Set integralGain to 0.0005, then 0.004, then 0.02. For each one, note the offset and how far the heading goes past 90°.',
      'Keep a gain that settles by 25 s and submit. The push is tried from both sides.',
    ],
    hints: [
      'total already belongs to the class, so it lasts from one update to the next. Do not give it a type again.',
      '`total = total + error * dt;`',
      '`return kp * error + ki * total;` with integralGain near 0.004.',
    ],
    cause: { text: 'If the offset never shrinks, total may be a new local variable each time. Go back to', lesson: 'objects' },
    gained: 'Nautilus can now hold its heading against a steady push.',
    task: {
      kind: 'code',
      file: 'integral.cpp',
      plot: { x: 'Seconds', y: 'Heading, degrees', lines: ['With your integral', 'Proportional only'] },
      starter: cc`// Holds a heading. Each vehicle has its own.
class HeadingHold {
 public:
  double kp;          // rudder per degree
  double ki;          // rudder per degree second
  double total = 0;   // error added up over time, in degree seconds

  HeadingHold(double proportional, double integral) {
    kp = proportional;
    ki = integral;
  }

  // error is in degrees. dt is the time since the last update, in seconds.
  // Returns the rudder demand.
  double update(double error, double dt) {
    return kp * error;
  }
};

// Nautilus uses this with a proportional gain of 0.02.
double integralGain = 0;
`,
      solution: cc`// Holds a heading. Each vehicle has its own.
class HeadingHold {
 public:
  double kp;          // rudder per degree
  double ki;          // rudder per degree second
  double total = 0;   // error added up over time, in degree seconds

  HeadingHold(double proportional, double integral) {
    kp = proportional;
    ki = integral;
  }

  // error is in degrees. dt is the time since the last update, in seconds.
  // Returns the rudder demand.
  double update(double error, double dt) {
    total = total + error * dt;
    return kp * error + ki * total;
  }
};

// Nautilus uses this with a proportional gain of 0.02.
double integralGain = 0.004;
`,
      harness: cc`#include "check.hpp"
#include "integral.cpp"
${yaw}
static std::vector<double> turn(double ki, double start, double setpoint, double push) {
  Yaw boat{start};
  HeadingHold hold(0.02, ki);
  std::vector<double> path;
  for (int i = 0; i <= 1200; ++i) {
    path.push_back(boat.heading);
    boat.step(hold.update(setpoint - boat.heading, 0.05), push);
  }
  return path;
}
static std::string tell(const Score& s) {
  using masc::text;
  return s.late > 2 ? "still up to " + text(one(s.late)) + " degrees off in the last 10 s" : "within 2 degrees after " + text(one(s.settled)) + " s";
}
int main() {
  using namespace masc;
  std::vector<double> mine = turn(integralGain, 60, 90, -4.2), plain = turn(0, 60, 90, -4.2);
  for (size_t i = 0; i <= 800; i += 4) row(i * 0.05, mine[i], plain[i]);
  Score m = score(mine, 90), p = score(plain, 90);
  std::string words = "The setpoint is 90 degrees. Proportional only ends " + text(one(std::fabs(p.end))) + " degrees off. Your controller ends " + text(one(std::fabs(m.end))) + " degrees off and goes " + text(one(m.past)) + " degrees past on the way.";
  std::cout << words << '\n';
  say(words);
  if (!submitting()) return 0;
  // The answer may or may not include the newest error yet, so one step either way is accepted.
  auto area = [](double error, double dt, int steps) {
    HeadingHold h(0, 1);
    double out = 0;
    for (int i = 0; i < steps; ++i) out = h.update(error, dt);
    return out + 0.0;
  };
  double fast = area(3, 0.05, 40), slow = area(3, 0.2, 10), port = area(-4, 0.1, 30);
  check("Adds up error over time", nearly(fast, 6, 0.16), text(fast) + " degree seconds, expected 6", "3 degrees for 2 seconds is 6. Add error times dt at every update.");
  check("Does not depend on the update rate", nearly(slow, 6, 0.61), text(slow) + " degree seconds at 5 updates a second, expected 6", "The same 3 degrees for 2 seconds should give the same total. Multiply by dt.");
  check("A negative error brings the total down", nearly(port, -12, 0.41), text(port) + " degree seconds, expected -12", "Keep the sign of the error.");
  HeadingHold both(0.5, 0);
  expect("Keeps the proportional part", both.update(2, 0.05), 1, "", "The answer is kp times error plus ki times total.");
  check("Removes the offset from a push to port", std::fabs(m.end) < 0.5, text(one(m.end)) + " degrees left after 60 s", "The integral gain must be more than 0, and not so large that it swings.");
  Score other = score(turn(integralGain, 150, 110, 6.3), 110);
  check("Removes the offset from a push to starboard", std::fabs(other.end) < 0.5, text(one(other.end)) + " degrees left after 60 s", "The total must be able to go negative.");
  Score far = score(turn(integralGain, 60, 90, 6.3), 90);
  check("Settles by 25 s", m.settled < 25 && far.settled < 25, tell(m) + " with the push to port, " + tell(far) + " with it to starboard", "If it creeps in, raise the integral gain. If it swings, lower it.");
}
`,
    },
  },
  {
    id: 'masc-103',
    will: 'You’ll limit the rudder demand and stop the integral growing while the rudder is at its stop.',
    matters: 'This matters because a controller that is stuck for 15 seconds can spin Nautilus more than 100° past its course when it comes free.',
    minutes: '15–20',
    needs: ['masc-025', 'masc-102'],
    success: 'The demand stays between −1 and 1, Nautilus goes less than 35° past after being held, and it still cancels a steady push.',
    watch: 'Which term removes persistent error? Which physical part must actually deliver the correction?',
    after: 'An integral can keep accumulating error even when the rudder is hard over. Let the controller remember an error only when that memory will not push it further into the limit.',
    explain: [
      'An actuator is a part that moves the vehicle, such as the rudder. It has limits. The rudder runs from −1 to 1. A demand of 1.8 gets you 1, and the other 0.8 does nothing. The rudder is then saturated.',
      'The integral does not know that. In this trial the recovery line holds Nautilus 40° off course for 15 seconds. The total grows by 40 every second, to 600 degree seconds. With a gain of 0.004 that is 2.4 rudder, more than twice what the fin can give. This is integrator windup.',
      'When the line lets go, Nautilus turns at full rudder and passes the setpoint. The total is still large, so the rudder stays over. Only error on the far side brings it down.',
      'First clamp the demand, which means cut it off at the limit. Then protect the total. While the demand is beyond the limit, more integral cannot help, so do not add to it. As soon as the demand is back inside, add again.',
      'Another cure is a cap on the integral part. It must be low enough to recover and high enough to hold off a real push.',
    ],
    predict: {
      ask: 'Nautilus is held 40° off course for 15 s, then released. The total was never limited. What does it do?',
      choices: [
        { text: 'Turns to the setpoint and stops, as usual', why: 'The total holds 600 degree seconds from the wait. It pushes on after the error reaches zero.' },
        { text: 'Turns the wrong way first', why: 'The total and the error have the same sign, so both push towards the setpoint at first.' },
        { text: 'Swings far past the setpoint before it comes back', right: true, why: 'Yes. It needs a lot of error on the other side to cancel what built up while it was held.' },
      ],
    },
    steps: [
      'Press Run. Nautilus is held until 15 s. Read how far past 100° it goes after that.',
      'Fill in limit so the answer is never above 1 or below −1. Run again. The trace stays the same, because the fin could not go further anyway.',
      'In update, add to total only when the demand is inside the limits. Compare the demand before and after limit to find out.',
      'Submit. Nautilus is also held on the other side, and then given a steady push.',
    ],
    hints: [
      'Two ifs do the limiting. Put the same idea into update as a test before total changes.',
      'Work out the demand first and keep it in a variable. Pass it through limit. If the two are equal, the rudder was not at its stop.',
      '`double demand = kp * error + ki * total; double rudder = limit(demand); if (rudder == demand) { total = total + error * dt; } return rudder;`',
    ],
    cause: { text: 'If the steady push is no longer cancelled, the total is being stopped too early or not added at all. Go back to', lesson: 'masc-102' },
    gained: 'Nautilus now recovers quickly after something holds it off course.',
    task: {
      kind: 'code',
      file: 'windup.cpp',
      plot: { x: 'Seconds', y: 'Heading, degrees', lines: ['Nautilus', 'Setpoint'] },
      starter: cc`// Keeps a demand inside the rudder's travel, -1 to 1.
double limit(double demand) {
  return demand;
}

// Holds a heading. Each vehicle has its own.
class HeadingHold {
 public:
  double kp = 0.02;    // rudder per degree
  double ki = 0.004;   // rudder per degree second
  double total = 0;    // degree seconds

  // error is in degrees and dt is in seconds. Returns the rudder demand.
  double update(double error, double dt) {
    total = total + error * dt;
    return limit(kp * error + ki * total);
  }
};
`,
      solution: cc`// Keeps a demand inside the rudder's travel, -1 to 1.
double limit(double demand) {
  if (demand > 1) {
    return 1;
  }
  if (demand < -1) {
    return -1;
  }
  return demand;
}

// Holds a heading. Each vehicle has its own.
class HeadingHold {
 public:
  double kp = 0.02;    // rudder per degree
  double ki = 0.004;   // rudder per degree second
  double total = 0;    // degree seconds

  // error is in degrees and dt is in seconds. Returns the rudder demand.
  double update(double error, double dt) {
    double demand = kp * error + ki * total;
    double rudder = limit(demand);
    if (rudder == demand) {
      total = total + error * dt;
    }
    return rudder;
  }
};
`,
      harness: cc`#include "check.hpp"
#include "windup.cpp"
${yaw}
static double largest = 0;
// The line holds the heading still until held seconds have passed.
static std::vector<double> trial(double start, double setpoint, double held, double push) {
  Yaw boat{start};
  HeadingHold hold;
  std::vector<double> path;
  for (int i = 0; i <= 1600; ++i) {
    path.push_back(boat.heading);
    double demand = hold.update(setpoint - boat.heading, 0.05);
    largest = std::max(largest, std::fabs(demand));
    if (i * 0.05 >= held) boat.step(demand, push);
  }
  return path;
}
int main() {
  using namespace masc;
  std::vector<double> path = trial(60, 100, 15, 0);
  for (size_t i = 0; i <= 1200; i += 4) row(i * 0.05, path[i], 100);
  Score s = score(path, 100);
  double asked = largest;
  std::string words = "Held for 15 s, then released. The largest demand is " + text(one(asked)) + ". Nautilus goes " + text(one(s.past)) + " degrees past the setpoint and settles " + text(one(s.settled - 15)) + " s after release.";
  std::cout << words << '\n';
  say(words);
  if (!submitting()) return 0;
  expect("Limits a large demand", limit(1.8), 1, "", "Anything above 1 should come back as 1.");
  expect("Limits a large demand to port", limit(-3), -1, "", "Anything below -1 should come back as -1.");
  check("Leaves a normal demand alone", nearly(limit(0.4), 0.4, 1e-9) && nearly(limit(-0.7), -0.7, 1e-9) && nearly(limit(0), 0, 1e-9), "0.4 gives " + text(limit(0.4)) + ", -0.7 gives " + text(limit(-0.7)), "Inside the limits, return the demand unchanged.");
  check("The controller never asks for more than full rudder", asked <= 1, text(asked) + " at most", "Return the limited demand from update.");
  check("Recovers after being held", s.past < 35, text(one(s.past)) + " degrees past", "The total grew while the rudder was at its stop. Do not add to it then, or cap it lower.");
  Score port = score(trial(150, 105, 20, 0), 105);
  check("Recovers after being held on the other side", port.past < 35, text(one(port.past)) + " degrees past", "Protect the total when the demand is below -1 as well.");
  double left = score(trial(60, 90, 0, -6.3), 90).end;
  check("Still cancels a steady push", std::fabs(left) < 0.5, text(one(left)) + " degrees left", "Inside the limits, keep adding error times dt. A cap must leave room for the push.");
}
`,
    },
  },
  {
    id: 'masc-104',
    will: 'You’ll add a term that eases the rudder when Nautilus is already turning fast.',
    matters: 'This matters because damping lets Nautilus turn hard and still stop on its new course.',
    minutes: '15–20',
    needs: ['masc-052', 'masc-100'],
    success: 'With your derivative term the overshoot is under 5°, compared with more than 10° without it, and the turn settles by 7 s.',
    watch: 'What does the derivative term measure, and why is it not used often?',
    after: 'The video says derivative can make the response faster. Here the same term damps a swing. Your compass has no noise in this lesson, and it will in the next.',
    explain: [
      'A proportional controller looks at where Nautilus is. It does not see how fast it is turning. At 10° short of the setpoint it asks for the same rudder whether the hull is still or swinging at 20° per second.',
      'The derivative is the rate of change. Take the new heading minus the last one and divide by the time between them. From 80° to 81° in 0.05 s is 20° per second.',
      'Multiply that rate by a gain and take it away from the rudder. With a gain of 0.02, a turn of 20° per second removes 0.4 rudder. Near the setpoint this is more than the proportional part, so the rudder goes over the other way and slows the turn before Nautilus arrives. That is damping. It resists motion, and it vanishes when the turn stops.',
      'Two details cause trouble. On the first update there is no last heading, so the rate must be 0. Across north the plain difference is about 360°, so use the short way round.',
      'The derivative cannot remove a steady offset. When Nautilus is still, its rate is zero.',
    ],
    equation: [
      'u=K_p\\,e-K_d\\frac{h-h_{\\rm last}}{\\Delta t}',
      'Rudder demand u equals K p times the error, minus K d times the change in heading divided by the time step.',
    ],
    predict: {
      ask: 'Nautilus is 10° short of its setpoint and turning towards it quickly. What should the derivative term do?',
      choices: [
        { text: 'Add more rudder towards the setpoint', why: 'That speeds up a turn that is already fast, so the overshoot grows. It is what a wrong sign does.' },
        { text: 'Take rudder away', right: true, why: 'Yes. It opposes the motion, so Nautilus slows before it arrives.' },
        { text: 'Nothing until it passes the setpoint', why: 'The derivative responds to how fast the heading changes, and it is changing now.' },
      ],
    },
    steps: [
      'Press Run. Both traces swing past 90°, because the rate in your controller is always 0.',
      'In update, work out the rate from heading and last. Use `shortWay` for the difference. Save heading in last afterwards.',
      'Make the first update use a rate of 0. The member started is there for that.',
      'Raise damping from 0 in small steps until the overshoot is under 5°, then submit.',
    ],
    hints: [
      'The class remembers last and started between updates. Nothing sets them yet.',
      'Only work out a rate when started is true. After that, store the heading in last and set started to true.',
      '`if (started) { rate = shortWay(heading - last) / dt; } last = heading; started = true;` with damping near 0.03.',
    ],
    cause: { text: 'If only the test across north fails, the difference is not taken the short way. Go back to', lesson: 'masc-052' },
    gained: 'Nautilus can now make a hard turn without swinging past its course.',
    task: {
      kind: 'code',
      file: 'damping.cpp',
      plot: { x: 'Seconds', y: 'Heading, degrees', lines: ['With your derivative', 'Without it'] },
      starter: cc`// Brings a difference between two headings into the range -180 to 180.
double shortWay(double degrees) {
  if (degrees > 180) {
    return degrees - 360;
  }
  if (degrees < -180) {
    return degrees + 360;
  }
  return degrees;
}

// Holds a heading. Each vehicle has its own.
class HeadingHold {
 public:
  double kp;               // rudder per degree
  double kd;               // rudder per degree per second
  double last = 0;         // heading at the last update
  bool started = false;    // true once there has been an update

  HeadingHold(double proportional, double derivative) {
    kp = proportional;
    kd = derivative;
  }

  // error and heading are in degrees. dt is in seconds. Returns the rudder demand.
  double update(double error, double heading, double dt) {
    double rate = 0;   // degrees per second, positive to starboard
    return kp * error - kd * rate;
  }
};

// Nautilus uses this with a proportional gain of 0.06.
double damping = 0;
`,
      solution: cc`// Brings a difference between two headings into the range -180 to 180.
double shortWay(double degrees) {
  if (degrees > 180) {
    return degrees - 360;
  }
  if (degrees < -180) {
    return degrees + 360;
  }
  return degrees;
}

// Holds a heading. Each vehicle has its own.
class HeadingHold {
 public:
  double kp;               // rudder per degree
  double kd;               // rudder per degree per second
  double last = 0;         // heading at the last update
  bool started = false;    // true once there has been an update

  HeadingHold(double proportional, double derivative) {
    kp = proportional;
    kd = derivative;
  }

  // error and heading are in degrees. dt is in seconds. Returns the rudder demand.
  double update(double error, double heading, double dt) {
    double rate = 0;   // degrees per second, positive to starboard
    if (started) {
      rate = shortWay(heading - last) / dt;
    }
    last = heading;
    started = true;
    return kp * error - kd * rate;
  }
};

// Nautilus uses this with a proportional gain of 0.06.
double damping = 0.03;
`,
      harness: cc`#include "check.hpp"
#include "damping.cpp"
${yaw}
static std::vector<double> turn(double kd, double start, double setpoint) {
  Yaw boat{start};
  HeadingHold hold(0.06, kd);
  std::vector<double> path;
  for (int i = 0; i <= 400; ++i) {
    path.push_back(boat.heading);
    double compass = boat.heading - 360 * std::floor(boat.heading / 360);
    boat.step(hold.update(setpoint - boat.heading, compass, 0.05));
  }
  return path;
}
static std::string tell(const Score& s) {
  using masc::text;
  return s.late > 2 ? "still up to " + text(one(s.late)) + " degrees off in the last 10 s" : "within 2 degrees after " + text(one(s.settled)) + " s";
}
int main() {
  using namespace masc;
  std::vector<double> mine = turn(damping, 60, 90), plain = turn(0, 60, 90);
  for (size_t i = 0; i <= 240; i += 2) row(i * 0.05, mine[i], plain[i]);
  Score m = score(mine, 90), p = score(plain, 90);
  std::string words = "Turning from 60 to 90 degrees. Without the derivative Nautilus goes " + text(one(p.past)) + " degrees past. With yours it goes " + text(one(m.past)) + " degrees past and is " + tell(m) + ".";
  std::cout << words << '\n';
  say(words);
  if (!submitting()) return 0;
  // Gains of 0.05 and 0.01 are used here, whatever you chose for damping.
  HeadingHold a(0.05, 0.01), b(0.05, 0.01), c(0.05, 0.01);
  expect("The first update has no rate", a.update(10, 200, 0.05), 0.5, "", "There is no last heading yet, so the rate is 0.");
  expect("Turning towards the setpoint takes rudder away", a.update(10, 201, 0.05), 0.3, "", "1 degree in 0.05 s is 20 degrees per second. Take away kd times that.");
  expect("The rate uses the newest pair of headings", a.update(10, 201, 0.05), 0.5, "", "Save heading in last at every update.");
  b.update(10, 150, 0.1);
  expect("A turn to port is a negative rate", b.update(10, 148, 0.1), 0.7, "", "Heading minus last is negative here, so the rudder goes up.");
  c.update(10, 359.5, 0.05);
  expect("Crossing north is a small change", c.update(10, 0.5, 0.05), 0.3, "", "359.5 to 0.5 is 1 degree. Use shortWay on the difference.");
  check("Overshoot is under 5 degrees turning to starboard", m.past < 5, text(one(m.past)) + " degrees, and " + text(one(p.past)) + " without the derivative", "Raise damping. If the overshoot grew, check the sign.");
  Score port = score(turn(damping, 20, -20), -20);
  check("Overshoot is under 5 degrees turning to port across north", port.past < 5, text(one(port.past)) + " degrees", "Use shortWay, and take the damping away instead of adding it.");
  check("Settles by 7 s", m.settled < 7 && port.settled < 7, tell(m) + " to starboard, " + tell(port) + " to port", "Too much damping makes the turn slow. Lower it.");
}
`,
    },
  },
  {
    id: 'masc-105',
    will: 'You’ll smooth a noisy turn rate and measure how late the smooth version is.',
    matters: 'This matters because compass noise makes the derivative shake the rudder, and too much smoothing makes it act too late.',
    minutes: '15–20',
    needs: ['masc-029', 'masc-104'],
    success: 'The wobble is under 2° per second, the delay is under 0.5 s, and your function measures that delay correctly.',
    watch: 'Where can noise enter between the actual motion and the controller? Which branch is the speaker concerned about?',
    after: 'Differencing two angular measurements also differences their errors. Smoothing makes the result steadier but can make a turn look late. Measure both effects.',
    explain: [
      'Noise is a small random wobble on a measurement. This compass is wrong by up to 0.5° either way. That hardly matters to the proportional term. The derivative divides by the time step, and 0.05 s is small. A false jump of 0.5° looks like 0.5 ÷ 0.05 = 10° per second.',
      'A low-pass filter keeps slow changes and removes fast ones. You have used them in radio. This one does the same job as a resistor and a capacitor. Each update moves the filtered rate part of the way towards the new raw rate. The part is dt ÷ (smoothing + dt), where smoothing is a time in seconds.',
      'With smoothing of 0.3 s and dt of 0.05 s, the part is 0.05 ÷ 0.35, or about 0.14. One bad reading now moves the answer by only a seventh of its error.',
      'The filter cannot tell noise from a real turn until time has passed. So the smooth rate arrives late. Measure the delay as the time between the true rate reaching half its final value and the filtered rate reaching it.',
      'More smoothing means less wobble and more delay. A late derivative damps the swing badly, so use only what you need.',
    ],
    equation: [
      'r\\leftarrow r+\\frac{\\Delta t}{\\tau+\\Delta t}\\,(r_{\\rm raw}-r)',
      'The filtered rate r moves towards the raw rate by the time step divided by the smoothing time tau plus the time step.',
    ],
    predict: {
      ask: 'You double the smoothing time. What happens to the wobble and the delay?',
      choices: [
        { text: 'Less wobble and more delay', right: true, why: 'Yes. Each reading counts for less, so noise and real turns both take longer to show.' },
        { text: 'Less wobble and the same delay', why: 'The filter treats a real turn like any other change. It slows that down too.' },
        { text: 'Less wobble and less delay', why: 'Waiting for more readings takes time, so the answer cannot also come sooner.' },
      ],
    },
    steps: [
      'Press Run. Nautilus goes straight for 3 s, then turns at 10° per second. Try to see the turn in your trace.',
      'In update, move rate part of the way towards raw instead of copying it. Set smoothing to 0.3.',
      'Fill in delay. Count the readings where the true rate has reached level and the filtered rate has not, then multiply by dt.',
      'Try smoothing of 0.05 and then 2. Choose a value with little wobble and a short delay, then submit.',
    ],
    hints: [
      'rate already lasts between updates. The new value should be the old value plus part of the difference.',
      '`rate = rate + (raw - rate) * dt / (smoothing + dt);`',
      'In delay, loop over the readings with `if (actual[i] >= level && filtered[i] < level) { count = count + 1; }` and return `count * dt`.',
    ],
    cause: { text: 'If the filtered rate settles on the wrong value, the raw rate is wrong. For the derivative, go back to', lesson: 'masc-104' },
    gained: 'Nautilus can now use a derivative with a real, noisy compass.',
    task: {
      kind: 'code',
      file: 'filter.cpp',
      plot: { x: 'Seconds', y: 'Turn rate, degrees per second', lines: ['Your rate', 'True rate'] },
      starter: cc`#include <vector>

// Brings a difference between two headings into the range -180 to 180.
double shortWay(double degrees) {
  if (degrees > 180) {
    return degrees - 360;
  }
  if (degrees < -180) {
    return degrees + 360;
  }
  return degrees;
}

// Smoothing time in seconds. More is smoother and later.
double smoothing = 0;

// Works out a turn rate from a noisy compass.
class RateFilter {
 public:
  double last = 0;         // heading at the last update
  double rate = 0;         // degrees per second
  bool started = false;

  // heading is in degrees and dt is in seconds. Returns the turn rate.
  double update(double heading, double dt) {
    if (!started) {
      started = true;
      last = heading;
      return 0;
    }
    double raw = shortWay(heading - last) / dt;
    last = heading;
    rate = raw;
    return rate;
  }
};

// Both lists hold turn rates, one reading every dt seconds, and both rise through level.
// Returns how long after actual the filtered rate reaches level, in seconds.
double delay(std::vector<double> actual, std::vector<double> filtered, double level, double dt) {
  return 0;
}
`,
      solution: cc`#include <vector>

// Brings a difference between two headings into the range -180 to 180.
double shortWay(double degrees) {
  if (degrees > 180) {
    return degrees - 360;
  }
  if (degrees < -180) {
    return degrees + 360;
  }
  return degrees;
}

// Smoothing time in seconds. More is smoother and later.
double smoothing = 0.3;

// Works out a turn rate from a noisy compass.
class RateFilter {
 public:
  double last = 0;         // heading at the last update
  double rate = 0;         // degrees per second
  bool started = false;

  // heading is in degrees and dt is in seconds. Returns the turn rate.
  double update(double heading, double dt) {
    if (!started) {
      started = true;
      last = heading;
      return 0;
    }
    double raw = shortWay(heading - last) / dt;
    last = heading;
    rate = rate + (raw - rate) * dt / (smoothing + dt);
    return rate;
  }
};

// Both lists hold turn rates, one reading every dt seconds, and both rise through level.
// Returns how long after actual the filtered rate reaches level, in seconds.
double delay(std::vector<double> actual, std::vector<double> filtered, double level, double dt) {
  int count = 0;
  for (int i = 0; i < (int)actual.size(); i++) {
    if (actual[i] >= level && filtered[i] < level) {
      count = count + 1;
    }
  }
  return count * dt;
}
`,
      harness: cc`#include "check.hpp"
#include "filter.cpp"
#include <cstdint>

struct Run { std::vector<double> actual, filtered; };
// A simple teaching model. Nautilus runs straight for 3 s, then its turn rate rises to 10 degrees per second.
// The noise comes from a fixed seed, so every run is the same.
static Run fly(double noise, std::uint32_t seed) {
  Run run;
  RateFilter filter;
  double heading = 80, rate = 0;
  for (int i = 0; i < 240; ++i) {
    if (i > 60) rate += 0.05 * (10 - rate) / 0.78;
    heading += 0.05 * rate;
    seed = seed * 1664525u + 1013904223u;
    double wobble = noise * (2 * (seed / 4294967296.0) - 1);
    run.actual.push_back(rate);
    run.filtered.push_back(filter.update(heading + wobble, 0.05));
  }
  return run;
}
// The average size of the rate while Nautilus is really going straight.
static double wobble(const Run& run) {
  double sum = 0;
  for (int i = 10; i < 60; ++i) sum += std::fabs(run.filtered[i]);
  return sum / 50;
}
static int reaches(const std::vector<double>& list, double level) {
  for (size_t i = 0; i < list.size(); ++i) if (list[i] >= level) return (int)i;
  return -1;
}
static double two(double v) { return std::round(v * 100) / 100 + 0.0; }
int main() {
  using namespace masc;
  Run noisy = fly(0.5, 23), clean = fly(0, 23);
  for (size_t i = 0; i < noisy.actual.size(); i += 2) row(i * 0.05, noisy.filtered[i], noisy.actual[i]);
  // The delay is measured on the same turn without noise, so a stray reading cannot set it off early.
  double yours = delay(clean.actual, clean.filtered, 5, 0.05);
  std::string words = "While going straight, your rate wobbles by " + text(two(wobble(noisy))) + " degrees per second on average. Your delay function says it is " + text(two(yours)) + " s late.";
  std::cout << words << '\n';
  say(words);
  if (!submitting()) return 0;
  check("Little wobble on a straight run", wobble(noisy) < 2, text(two(wobble(noisy))) + " degrees per second", "Move rate part of the way towards raw, and raise smoothing.");
  double other = wobble(fly(0.5, 4711));
  check("Little wobble with different noise", other < 2, text(two(other)) + " degrees per second", "Move rate part of the way towards raw, and raise smoothing.");
  int from = reaches(clean.actual, 5), to = reaches(clean.filtered, 5);
  check("The filtered rate is less than 0.5 s late", to >= 0 && (to - from) * 0.05 < 0.5, to < 0 ? "never reaches 5 degrees per second" : text((to - from) * 0.05) + " s late", "Lower smoothing.");
  RateFilter steady;
  double rate = 0;
  for (int i = 0; i < 400; ++i) rate = steady.update(std::fmod(350 + 0.4 * i, 360), 0.05);
  check("Settles on the true rate", nearly(rate, 8, 0.05), text(two(rate)) + " degrees per second, expected 8", "The filter should add part of raw minus rate, so it stops when they are equal.");
  expect("Measures a delay of three readings", delay({0, 2, 6, 8, 9, 10, 10}, {0, 1, 2, 3, 4, 6, 8}, 5, 0.1), 0.3, " s", "Count the readings between the two crossings, then multiply by dt.");
  expect("No delay when both rise together", delay({0, 4, 8, 8}, {0, 3, 7, 8}, 5, 0.5), 0, " s", "Both reach level at the same reading.");
  expect("A reading on the level counts", delay({0, 5, 5, 5}, {0, 1, 5, 5}, 5, 0.2), 0.2, " s", "Use >= for reached and < for not reached.");
}
`,
    },
  },
  {
    id: 'masc-106',
    will: 'You’ll dive Nautilus to a requested depth with its planes, then hover there with its thruster.',
    matters: 'This matters because the stern planes do almost nothing when Nautilus slows down to take a sample.',
    minutes: '15–20',
    needs: ['masc-034', 'masc-068', 'masc-099'],
    success: 'Nautilus follows each requested depth to within 0.5 m, at cruising speed and at a crawl.',
    watch: 'Watch the submarine. When its depth changes, does it stop cleanly, or go past and come back?',
    after: 'We could not check the words in this clip, so go by the pictures. Its title says it is a Lego submarine with automatic depth control. Nautilus has two ways to change depth, and the right one depends on its speed.',
    explain: [
      'Depth is in metres and grows as you go down. Error is requested depth minus measured depth, so a positive error means go deeper.',
      'The stern planes tilt the hull. On Nautilus a positive plane command raises the nose, and a raised nose makes it climb. So to go deeper you need a negative command. The sign of an actuator is set by how it is built, and you have to look it up.',
      'With a gain of 0.3 per metre, an error of 2 m asks for −0.6 planes. Full planes tilt the nose about 14°.',
      'Planes need water flowing over them. Their force grows with the square of speed. At 0.3 m/s they have about 6% of the effect they have at 1.3 m/s. Nautilus is also slightly buoyant, so it floats up at about 2 cm per second while the planes do nothing.',
      'The vertical thruster works at any speed, and a positive command pushes down. It uses up to 170 W, so leave it off while the planes can do the job. Use it below 0.8 m/s.',
    ],
    equation: [
      'u_{\\rm planes}=-K\\,(z_{\\rm set}-z)',
      'The plane command equals minus the gain K times the requested depth minus the measured depth. K is in command per metre.',
    ],
    predict: {
      ask: 'Nautilus is at 5 m and the requested depth is 8 m. It is cruising at 1.6 m/s. Which command is right?',
      choices: [
        { text: 'Positive planes', why: 'The error is positive, but positive planes raise the nose. Nautilus would climb.' },
        { text: 'Negative planes', right: true, why: 'Yes. Negative planes lower the nose, and the speed carries Nautilus down.' },
        { text: 'The thruster, with planes at zero', why: 'It would work, but it can use up to 170 W. At this speed the planes do the job for almost nothing.' },
      ],
    },
    steps: [
      'Press Run. The request is 8 m. See where Nautilus goes.',
      'Correct the sign of the plane command. Run again and watch what happens after 160 s, when Nautilus slows to 0.3 m/s.',
      'Below 0.8 m/s, use the thruster with its own gain. Above that, leave it at 0.',
      'Submit. It is tested at other depths and speeds.',
    ],
    hints: [
      'There are two separate problems. One is a sign. The other is an actuator that is never used.',
      'The thruster pushes down when it is positive, so its sign is the opposite of the planes.',
      '`if (speed < 0.8) { out.thruster = 0.5 * error; } else { out.planes = -0.3 * error; }`',
    ],
    cause: { text: 'If it works at cruising speed and drifts up when slow, the planes have lost their effect. Go back to', lesson: 'masc-068' },
    gained: 'Nautilus can now reach a depth and stay there, even when it stops to take a sample.',
    task: {
      kind: 'code',
      file: 'depth_control.cpp',
      plot: { x: 'Seconds', y: 'Depth, m', lines: ['Nautilus', 'Requested'] },
      starter: cc`// Both commands run from -1 to 1. Larger values are cut off by the actuators.
struct DepthCommand {
  double planes = 0;     // positive raises the nose
  double thruster = 0;   // positive pushes Nautilus down
};

// error is requested depth minus measured depth, in metres. speed is in m/s.
// Leave the thruster at 0 when speed is 0.8 m/s or more.
DepthCommand depthDemand(double error, double speed) {
  DepthCommand out;
  out.planes = 0.3 * error;
  return out;
}
`,
      solution: cc`// Both commands run from -1 to 1. Larger values are cut off by the actuators.
struct DepthCommand {
  double planes = 0;     // positive raises the nose
  double thruster = 0;   // positive pushes Nautilus down
};

// error is requested depth minus measured depth, in metres. speed is in m/s.
// Leave the thruster at 0 when speed is 0.8 m/s or more.
DepthCommand depthDemand(double error, double speed) {
  DepthCommand out;
  if (speed < 0.8) {
    out.thruster = 0.5 * error;
  } else {
    out.planes = -0.3 * error;
  }
  return out;
}
`,
      harness: cc`#include "check.hpp"
#include "depth_control.cpp"
#include <algorithm>

static double one(double v) { return std::round(v * 10) / 10 + 0.0; }
static double safe(double v) { return std::isfinite(v) ? std::clamp(v, -1.0, 1.0) : 0; }
// A simple teaching model of depth and pitch, with the same numbers as the Nautilus tank. Speed is given.
struct Hull {
  double depth;
  double pitch = 0, swing = 0, sink = 0, planes = 0, thruster = 0;
  void step(DepthCommand u, double speed) {
    const double dt = 0.05;
    planes += dt * (safe(u.planes) - planes) / 0.22;
    thruster += dt * (safe(u.thruster) - thruster) / 0.32;
    double authority = std::min(1.0, speed * speed / 1.6);
    swing += dt * (14 * planes * authority - pitch - 1.6 * swing);
    pitch += dt * swing;
    sink += dt * (85 * thruster - 1.77 - 88 * sink - 20 * sink * std::fabs(sink)) / 162;
    depth += dt * (sink - speed * std::sin(pitch * 3.14159265358979 / 180));
    if (depth < 0) { depth = 0; sink = std::max(0.0, sink); }
  }
};
// Runs for the given time and returns the largest depth error in the last 20 seconds.
static double hold(Hull& hull, double wanted, double speed, double seconds) {
  double worst = 0;
  int steps = (int)(seconds * 20);
  for (int i = 0; i < steps; ++i) {
    hull.step(depthDemand(wanted - hull.depth, speed), speed);
    if (i >= steps - 400) worst = std::max(worst, std::fabs(wanted - hull.depth));
  }
  return worst;
}
int main() {
  using namespace masc;
  Hull hull{0};
  for (int i = 0; i <= 4800; ++i) {
    double t = i * 0.05, wanted = t < 80 ? 8 : 5, speed = t < 160 ? 1.6 : 0.3;
    if (i % 20 == 0) row(t, hull.depth, wanted);
    if (i == 1600) std::cout << "80 s: requested 8 m, depth " << one(hull.depth) << " m\n";
    if (i == 3200) std::cout << "160 s: requested 5 m, depth " << one(hull.depth) << " m. Slowing to 0.3 m/s\n";
    hull.step(depthDemand(wanted - hull.depth, speed), speed);
  }
  std::string words = "The last request is 5 m. After 80 s at 0.3 m/s, Nautilus is at " + text(one(hull.depth)) + " m.";
  std::cout << words << '\n';
  say(words);
  if (!submitting()) return 0;
  DepthCommand deeper = depthDemand(1, 1.6), up = depthDemand(-1, 1.6), still = depthDemand(0, 1.6), slow = depthDemand(1, 0.2);
  check("Deeper means nose down", deeper.planes < 0, text(deeper.planes) + " planes for 1 m deeper", "Positive planes raise the nose, so the command needs the opposite sign to the error.");
  check("Shallower means nose up", up.planes > 0, text(up.planes) + " planes for 1 m shallower", "Keep the sign of the error in the sum, so that it works both ways.");
  check("On depth, nothing moves", nearly(still.planes, 0) && nearly(still.thruster, 0), text(still.planes + 0.0) + " planes, " + text(still.thruster + 0.0) + " thruster", "No error should give no command.");
  check("The thruster rests at cruising speed", nearly(deeper.thruster, 0) && nearly(depthDemand(-3, 1).thruster, 0), text(deeper.thruster) + " at 1.6 m/s", "Use the thruster only when speed is below 0.8 m/s.");
  check("The thruster pushes down when slow", slow.thruster > 0, text(slow.thruster) + " at 0.2 m/s for 1 m deeper", "Below 0.8 m/s, set the thruster from the error.");
  Hull a{2};
  double dive = hold(a, 10, 1.4, 90), climb = hold(a, 4, 1.4, 90), hover = hold(a, 4, 0.2, 120);
  check("Dives to 10 m", dive < 0.5, text(one(dive)) + " m off", "Check the sign first. If it stops short, raise the plane gain.");
  check("Climbs to 4 m", climb < 0.5, text(one(climb)) + " m off", "If it stops short, raise the plane gain. If it bobs up and down, lower it.");
  check("Hovers at 4 m", hover < 0.5, text(one(hover)) + " m off", "Planes do almost nothing at 0.2 m/s. Use the thruster.");
  Hull b{6};
  double lower = hold(b, 7.5, 0.1, 120);
  check("Sinks to 7.5 m when nearly stopped", lower < 0.5, text(one(lower)) + " m off", "The thruster command should grow with the error.");
}
`,
    },
  },
  {
    id: 'masc-107',
    will: 'You’ll hold Nautilus at 1.5 m/s when its drag rises, without drawing more power than allowed.',
    matters: 'This matters because a speed controller with no power limit can empty the battery before Nautilus gets home.',
    minutes: '15–20',
    needs: ['masc-058', 'masc-065', 'masc-103'],
    success: 'Speed returns to 1.5 m/s after the drag rises, power never passes the limit, and Nautilus recovers cleanly afterwards.',
    watch: 'What happens when the load increases but the motor command stays fixed? What could prevent recovery?',
    after: 'An extra load slows the shaft. A controller can request more drive until it reaches the available limit. Use metres per second for Nautilus and watch the power as well as the speed.',
    explain: [
      'To hold a steady speed, thrust has to equal drag. Drag on Nautilus is 24 × speed², in newtons. At 1.5 m/s that is 54 N. Full throttle gives 150 N, so it needs 0.36 throttle, and the motor draws about 97 W.',
      'Now weed catches on the hull and drag rises by half, to 81 N. The same speed needs 0.54 throttle and about 179 W. Nobody tells the controller. It only sees the speed fall, and it has to find the new throttle.',
      'Proportional control alone cannot. It gives throttle only when there is an error, so Nautilus always runs slow. This is the residual error again. The integral removes it.',
      'Power has a limit, and throttle does not grow in step with it. `throttleFor` tells you the throttle that draws a given number of watts. Never return more than that, more than 1 or less than 0.',
      'Sometimes 1.5 m/s is not possible within the limit. Then Nautilus should run at the limit and go as fast as it can. The error stays, so protect the total from windup, or Nautilus will speed when the weed falls off.',
    ],
    equation: [
      '150\\,u=24\\,k\\,v^2',
      'At a steady speed, thrust of 150 newtons times throttle u equals drag, which is 24 times k times speed v squared. k is 1 for a clean hull and 1.5 with weed.',
    ],
    predict: {
      ask: 'Drag rises so far that 1.5 m/s would need 240 W. The limit is 140 W. What should the controller do?',
      choices: [
        { text: 'Hold 1.5 m/s and use 240 W', why: 'The limit protects the energy Nautilus needs to get home. Speed has to give way.' },
        { text: 'Hold 140 W and accept a lower speed', right: true, why: 'Yes. It goes as fast as the limit allows, and the error stays until drag falls.' },
        { text: 'Turn the motor off', why: 'Nautilus can still move at the limit. Without thrust it would lose its steering as well.' },
      ],
    },
    steps: [
      'Press Run. Compare the speed with 1.5 m/s, both before and after the weed arrives at 60 s.',
      'Add the integral to update and choose a value for ki. Run until both parts reach 1.5 m/s.',
      'Limit the throttle between 0 and the smaller of 1 and `throttleFor(limit)`.',
      'Add to total only when the throttle was not limited, then submit.',
    ],
    hints: [
      'This is the heading controller from the windup lesson with different limits.',
      'Work out the most you may use first. `double most = throttleFor(limit); if (most > 1) { most = 1; }`',
      'Work out `double demand = kp * error + ki * total;`, copy it to throttle and limit throttle with two ifs. If throttle is still equal to demand, add error × dt to total. A ki near 0.2 works.',
    ],
    cause: { text: 'If Nautilus speeds after the drag falls, the total grew while the throttle was at its limit. Go back to', lesson: 'masc-103' },
    gained: 'Nautilus can now keep its speed and its energy budget at the same time.',
    task: {
      kind: 'code',
      file: 'speed_hold.cpp',
      plot: { x: 'Seconds', y: 'Speed, m/s', lines: ['Nautilus', 'Setpoint'] },
      starter: cc`#include <cmath>

// The throttle that draws this many watts.
double throttleFor(double watts) {
  return std::pow(watts / 450, 2.0 / 3);
}

class SpeedHold {
 public:
  double kp = 0.8;    // throttle per m/s
  double ki = 0;      // throttle per metre
  double total = 0;   // speed error added up over time, in metres

  // error is setpoint minus speed, in m/s. limit is the most power allowed, in watts.
  // dt is in seconds. Returns the throttle, from 0 to 1.
  double update(double error, double limit, double dt) {
    return kp * error;
  }
};
`,
      solution: cc`#include <cmath>

// The throttle that draws this many watts.
double throttleFor(double watts) {
  return std::pow(watts / 450, 2.0 / 3);
}

class SpeedHold {
 public:
  double kp = 0.8;    // throttle per m/s
  double ki = 0.2;    // throttle per metre
  double total = 0;   // speed error added up over time, in metres

  // error is setpoint minus speed, in m/s. limit is the most power allowed, in watts.
  // dt is in seconds. Returns the throttle, from 0 to 1.
  double update(double error, double limit, double dt) {
    double most = throttleFor(limit);
    if (most > 1) {
      most = 1;
    }
    double demand = kp * error + ki * total;
    double throttle = demand;
    if (throttle > most) {
      throttle = most;
    }
    if (throttle < 0) {
      throttle = 0;
    }
    if (throttle == demand) {
      total = total + error * dt;
    }
    return throttle;
  }
};
`,
      harness: cc`#include "check.hpp"
#include "speed_hold.cpp"
#include <algorithm>

static double two(double v) { return std::round(v * 100) / 100 + 0.0; }
// A simple teaching model of speed with the same thrust, drag and motor lag as the Nautilus tank.
struct Cruise {
  double speed = 0, motor = 0, watts = 0, mostWatts = 0;
  SpeedHold hold;
  void step(double wanted, double drag, double limit) {
    const double dt = 0.05;
    double u = hold.update(wanted - speed, limit, dt);
    u = std::isfinite(u) ? std::clamp(u, 0.0, 1.0) : 0;
    watts = 450 * u * std::sqrt(u);
    mostWatts = std::max(mostWatts, watts);
    motor += dt * (u - motor) / 0.4;
    speed += dt * (150 * motor - 24 * drag * speed * std::fabs(speed)) / 132;
  }
  // Runs for some seconds and returns the highest speed reached.
  double run(double seconds, double wanted, double drag, double limit) {
    double top = 0;
    for (int i = 0; i < (int)(seconds * 20); ++i) { step(wanted, drag, limit); top = std::max(top, speed); }
    return top;
  }
};
int main() {
  using namespace masc;
  Cruise boat;
  double before = 0;
  for (int i = 0; i <= 2400; ++i) {
    if (i == 1200) before = boat.speed;
    if (i % 10 == 0) row(i * 0.05, boat.speed, 1.5);
    boat.step(1.5, i < 1200 ? 1 : 1.5, 220);
  }
  std::string words = "Nautilus reaches " + text(two(before)) + " m/s with a clean hull. With weed on it, it ends at " + text(two(boat.speed)) + " m/s and draws " + text(std::round(boat.watts)) + " W. The most it drew is " + text(std::round(boat.mostWatts)) + " W, and the limit is 220 W.";
  std::cout << words << '\n';
  say(words);
  if (!submitting()) return 0;
  check("Holds 1.5 m/s with a clean hull", nearly(before, 1.5, 0.05), text(two(before)) + " m/s", "The proportional part always leaves an error. Add the integral, and give ki a value.");
  check("Holds 1.5 m/s after the drag rises", nearly(boat.speed, 1.5, 0.05), text(two(boat.speed)) + " m/s", "The integral finds the new throttle. If it is slow, raise ki.");
  check("Stays within 220 W", boat.mostWatts <= 220.5, text(std::round(boat.mostWatts)) + " W at most", "Never return more than throttleFor(limit).");
  Cruise tight;
  tight.run(50, 1.4, 1, 130);
  tight.run(60, 1.4, 1.9, 130);
  double slow = tight.speed, most = tight.mostWatts;
  check("Runs at a lower limit when the drag is too high", most <= 130.5 && tight.watts > 120, text(std::round(most)) + " W at most, " + text(two(slow)) + " m/s", "At the limit, keep returning throttleFor(limit). Use the limit you are given.");
  double top = tight.run(50, 1.4, 1, 130);
  check("Does not speed when the drag falls again", top < 1.5, text(two(top)) + " m/s at most, and the setpoint is 1.4", "The total grew while the throttle was limited. Do not add to it then.");
  check("Returns to its setpoint", nearly(tight.speed, 1.4, 0.05), text(two(tight.speed)) + " m/s, expected 1.4", "Keep adding error times dt whenever the throttle is inside its limits.");
  SpeedHold fast, rich, back;
  double high = fast.update(5, 120, 0.05), full = rich.update(5, 2000, 0.05), low = back.update(-5, 220, 0.05);
  check("Throttle stays between 0 and 1", nearly(high, throttleFor(120), 0.001) && nearly(full, 1, 0.001) && nearly(low, 0, 0.001), text(two(high)) + " at 120 W, " + text(two(full)) + " at 2,000 W, " + text(two(low)) + " when too fast", "Use the smaller of 1 and throttleFor(limit) as the top, and 0 as the bottom.");
}
`,
    },
  },
  {
    id: 'masc-108',
    will: 'You’ll run heading, depth and speed control together and report how long Nautilus took and what it cost.',
    matters: 'This matters because a survey needs all three at once, and each one changes how well the others work.',
    minutes: '30–40',
    needs: ['masc-058', 'masc-098', 'masc-106', 'masc-107'],
    success: 'Nautilus holds all three setpoints on two missions within 60 s, and your report gives the right settling time and energy.',
    watch: 'Which thruster command changes in the terminal? What measurements would you need to prove the vehicle is holding course?',
    after: 'In the simulation a pilot can change port and starboard thrust separately. The terminal shows actuator commands. To check that heading, depth and speed stay on target, collect measured responses too. Nautilus uses a rudder and planes for steering.',
    explain: [
      'You have built each controller on its own. Here they share one vehicle. The rudder and planes work only when Nautilus moves, so a weak speed controller spoils the other two. Start with what you know works.',
      'Each setpoint has a tolerance: 2° of heading, 0.5 m of depth and 0.05 m/s of speed. Divide each error by its tolerance and take the largest. The program does this and calls it the worst error. At 1 or below, all three are good enough.',
      'Settling time is when the worst error comes down to 1 or below and stays there. The first good reading is not enough, because Nautilus can pass through and leave again. Find the last bad reading. Nautilus settled at the next one. If the last reading of all is bad, it never settled, so return −1.',
      'Energy is power added up over time. A motor drawing 120 W for 30 s uses 3,600 joules, which is 1 watt hour. Multiply each reading by dt, add them up and divide by 3,600.',
      'Report both numbers together. A controller can settle sooner by spending more, and one number alone hides that.',
    ],
    equation: ['E=\\frac{1}{3600}\\sum P\\,\\Delta t', 'Energy E in watt hours equals the sum of each power reading in watts times the time step in seconds, divided by 3,600.'],
    predict: {
      ask: 'The worst error, one reading a second from 0 s, is 4, 0.8, 1.6, 0.7, 0.3. When did Nautilus settle?',
      choices: [
        { text: 'At 1 s', why: 'That is the first good reading. At 2 s it was outside again.' },
        { text: 'At 3 s', right: true, why: 'Yes. The last bad reading is at 2 s, so it is settled from 3 s on.' },
        { text: 'At 4 s', why: 'That is the end of the log. It was already inside at 3 s and stayed there.' },
      ],
    },
    steps: [
      'Press Run. Only the rudder works, so see which of the three errors stay large.',
      'Add the throttle first, with an integral. Then add the planes, and check their sign. Run after each one.',
      'Fill in `settlingTime`, then energy. Compare your settling time with the chart.',
      'Submit. A second mission crosses north, climbs and slows down.',
    ],
    hints: [
      'For planes use the depth lesson, −0.3 times the depth error. For throttle use the speed lesson, with gains of 0.8 and 0.2. Nautilus stays above 0.8 m/s here, so leave the thruster out.',
      'In `settlingTime`, loop through every reading. Each time one is above 1, store i + 1. After the loop, if the stored number equals the size, return −1. Otherwise multiply it by dt.',
      '`double error = goal.speed - now.speed; total = total + error * dt; out.throttle = 0.8 * error + 0.2 * total; out.planes = -0.3 * (goal.depth - now.depth);`',
    ],
    cause: { text: 'If heading and speed hold but depth runs away, the planes have the wrong sign. Go back to', lesson: 'masc-106' },
    gained: 'Nautilus can now hold a course, a depth and a speed, and you can say how well it did.',
    task: {
      kind: 'code',
      file: 'autopilot.cpp',
      plot: { x: 'Seconds', y: 'Worst error, 1 is the limit', lines: ['Nautilus', 'Limit'] },
      starter: cc`#include <vector>

struct State {
  double heading;   // degrees, 0 to 360
  double depth;     // metres, positive down
  double speed;     // m/s
};

struct Command {
  double rudder = 0;     // -1 to 1, positive turns to starboard
  double planes = 0;     // -1 to 1, positive raises the nose
  double throttle = 0;   // 0 to 1
};

// Brings a difference between two headings into the range -180 to 180.
double shortWay(double degrees) {
  if (degrees > 180) {
    return degrees - 360;
  }
  if (degrees < -180) {
    return degrees + 360;
  }
  return degrees;
}

// Called 20 times a second. Values outside the travel of an actuator are cut off for you.
class Autopilot {
 public:
  double total = 0;   // speed error added up over time, in metres

  Command update(State goal, State now, double dt) {
    Command out;
    out.rudder = 0.02 * shortWay(goal.heading - now.heading);
    // Add the throttle and the planes here.
    return out;
  }
};

// worst holds the worst error, one reading every dt seconds. 1 or below is good.
// Returns the time of the first reading after which every one is good.
// Returns -1 if the last reading is still bad, or if there are none.
double settlingTime(std::vector<double> worst, double dt) {
  return 0;
}

// watts holds the power drawn, one reading every dt seconds.
// Returns the energy used, in watt hours.
double energy(std::vector<double> watts, double dt) {
  return 0;
}
`,
      solution: cc`#include <vector>

struct State {
  double heading;   // degrees, 0 to 360
  double depth;     // metres, positive down
  double speed;     // m/s
};

struct Command {
  double rudder = 0;     // -1 to 1, positive turns to starboard
  double planes = 0;     // -1 to 1, positive raises the nose
  double throttle = 0;   // 0 to 1
};

// Brings a difference between two headings into the range -180 to 180.
double shortWay(double degrees) {
  if (degrees > 180) {
    return degrees - 360;
  }
  if (degrees < -180) {
    return degrees + 360;
  }
  return degrees;
}

// Called 20 times a second. Values outside the travel of an actuator are cut off for you.
class Autopilot {
 public:
  double total = 0;   // speed error added up over time, in metres

  Command update(State goal, State now, double dt) {
    Command out;
    out.rudder = 0.02 * shortWay(goal.heading - now.heading);
    out.planes = -0.3 * (goal.depth - now.depth);
    double error = goal.speed - now.speed;
    double demand = 0.8 * error + 0.2 * total;
    if (demand > 0 && demand < 1) {
      total = total + error * dt;
    }
    out.throttle = demand;
    return out;
  }
};

// worst holds the worst error, one reading every dt seconds. 1 or below is good.
// Returns the time of the first reading after which every one is good.
// Returns -1 if the last reading is still bad, or if there are none.
double settlingTime(std::vector<double> worst, double dt) {
  int settled = 0;
  int size = worst.size();
  for (int i = 0; i < size; i++) {
    if (worst[i] > 1) {
      settled = i + 1;
    }
  }
  if (settled == size) {
    return -1;
  }
  return settled * dt;
}

// watts holds the power drawn, one reading every dt seconds.
// Returns the energy used, in watt hours.
double energy(std::vector<double> watts, double dt) {
  double joules = 0;
  for (int i = 0; i < (int)watts.size(); i++) {
    joules += watts[i] * dt;
  }
  return joules / 3600;
}
`,
      harness: cc`#include "check.hpp"
#include "autopilot.cpp"
#include <algorithm>

static double two(double v) { return std::round(v * 100) / 100 + 0.0; }
static double safe(double v, double low) { return std::isfinite(v) ? std::clamp(v, low, 1.0) : 0; }
struct Log { std::vector<double> worst, watts; State end; double turn, off, slow; };
// A simple teaching model with the same numbers as the Nautilus tank, without currents, roll or the thruster.
// Planes and rudder lose their effect as speed falls.
static Log mission(State at, State goal, double drag) {
  Log log;
  Autopilot pilot;
  const double dt = 0.05;
  double rate = 0, pitch = 0, swing = 0, sink = 0, rudder = 0, planes = 0, motor = 0;
  for (int i = 0; i < 2400; ++i) {
    log.turn = std::fabs(std::remainder(goal.heading - at.heading, 360));
    log.off = std::fabs(goal.depth - at.depth);
    log.slow = std::fabs(goal.speed - at.speed);
    log.worst.push_back(std::max({log.turn / 2, log.off / 0.5, log.slow / 0.05}));
    Command u = pilot.update(goal, at, dt);
    rudder += dt * (safe(u.rudder, -1) - rudder) / 0.18;
    planes += dt * (safe(u.planes, -1) - planes) / 0.22;
    motor += dt * (safe(u.throttle, 0) - motor) / 0.4;
    log.watts.push_back(16 + 450 * motor * std::sqrt(std::max(0.0, motor)) + 4 * (std::fabs(rudder) + std::fabs(planes)));
    at.speed += dt * (150 * motor - 24 * drag * at.speed * std::fabs(at.speed)) / 132;
    double authority = std::min(1.0, at.speed * at.speed / 1.6);
    rate += dt * (42 * rudder * authority - rate) / 0.78;
    at.heading += dt * rate;
    at.heading -= 360 * std::floor(at.heading / 360);
    swing += dt * (14 * planes * authority - pitch - 1.6 * swing);
    pitch += dt * swing;
    sink += dt * (-1.77 - 88 * sink - 20 * sink * std::fabs(sink)) / 162;
    at.depth += dt * (sink - at.speed * std::sin(pitch * 3.14159265358979 / 180));
    if (at.depth < 0) { at.depth = 0; sink = std::max(0.0, sink); }
  }
  log.end = at;
  return log;
}
// The checks use their own sums, so a mistake in your report cannot hide a mistake in your controller.
static double settled(const Log& log) {
  double at = 0;
  for (size_t i = 0; i < log.worst.size(); ++i) if (log.worst[i] > 1) at = (i + 1) * 0.05;
  return at;
}
int main() {
  using namespace masc;
  Log a = mission({60, 2, 1}, {100, 6, 1.6}, 1);
  for (size_t i = 0; i < a.worst.size(); i += 8) row(i * 0.05, a.worst[i], 1);
  std::cout << "Goal: 100 degrees, 6 m, 1.6 m/s\nAfter 120 s: " << two(a.end.heading) << " degrees, " << two(a.end.depth) << " m, " << two(a.end.speed) << " m/s\n";
  double time = settlingTime(a.worst, 0.05), used = energy(a.watts, 0.05);
  std::string words = (time < 0 ? std::string("Your report says Nautilus never settled") : "Your report says Nautilus settled at " + text(two(time)) + " s") + " and used " + text(two(used)) + " Wh.";
  std::cout << words << '\n';
  say(words);
  if (!submitting()) return 0;
  check("Holds its speed", a.slow < 0.05, text(two(a.end.speed)) + " m/s, expected 1.6", "Add the throttle, with an integral to remove the residual error.");
  check("Holds its depth", a.off < 0.5, text(two(a.end.depth)) + " m, expected 6", "Add the planes. A positive command raises the nose, so check the sign.");
  check("Holds its heading", a.turn < 2, text(two(a.end.heading)) + " degrees, expected 100", "The rudder needs speed to work. Get the throttle going first.");
  check("Settles by 60 s", settled(a) < 60, settled(a) >= 120 ? "never settled" : text(two(settled(a))) + " s", "Find which of the three errors is slow, and raise its gain a little.");
  Log b = mission({335, 9, 1.5}, {20, 4, 1.3}, 1.3);
  check("A second mission settles by 60 s", settled(b) < 60, text(two(b.end.heading)) + " degrees, " + text(two(b.end.depth)) + " m, " + text(two(b.end.speed)) + " m/s, expected 20, 4 and 1.3", "Use the goal you are given. This one crosses north, climbs and slows down, with more drag.");
  auto test = [](const std::string& name, const std::vector<double>& worst, double dt, double want, const std::string& advice) {
    expect(name, settlingTime(worst, dt), want, " s", advice);
  };
  test("Settling counts from the last bad reading", {9, 3, 0.9, 1.4, 1, 0.2}, 0.5, 2, "Nautilus left the limit again after its first good reading. Keep looking to the end.");
  test("Good from the start", {0.4, 0.2, 0.3}, 0.5, 0, "With no bad readings, the settling time is 0.");
  test("Never settled", {5, 0.5, 0.8, 1.2}, 0.5, -1, "If the last reading is above 1, return -1.");
  expect("Energy of a steady 120 W for 30 s", energy(std::vector<double>(300, 120), 0.1), 1, " Wh", "Watts times seconds gives joules. Divide by 3,600 for watt hours.");
  expect("Energy of a changing load", energy({100, 300, 0, 500}, 4), 1, " Wh", "Multiply every reading by dt and add them up.");
}
`,
    },
  },
]
