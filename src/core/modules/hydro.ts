// Module 5, Submarine hydrodynamics. Lessons 61 to 72.
import type { CoreLesson } from '../lessons.ts'
const cc = String.raw
export const hydro: CoreLesson[] = [
  {
    id: 'masc-061',
    will: 'You’ll read four markers on the hull and separate the six ways Nautilus can move.',
    matters: 'This matters because a bow that drops because of tilting needs a different fix from a hull that is sinking.',
    minutes: '15–20',
    needs: ['masc-034', 'masc-051', 'masc-054'],
    success: 'Each of the six motions shows up alone when it happens alone, and all six are right when they happen together.',
    watch: 'Watch the bow during pitch. Which axis does the vessel roll around?',
    after: 'Both movements are rotations. A bow rising as the stern falls differs from the whole vehicle moving up.',
    explain: [
      'A body in water can move in six ways. Three are along straight lines. Surge is forward and back, sway is side to side and heave is up and down. Three are turns. Roll tilts it from side to side, pitch lifts or drops the bow, and yaw swings the bow left or right.',
      'The signs follow Nautilus’s axes. Surge is positive forward, sway to starboard and heave downwards, like depth. Roll is positive with the starboard side down, pitch with the bow up and yaw with the bow to starboard.',
      'Four markers are fixed to the hull, at the bow, the stern and each side. You know how far each one moved. If opposite markers move the same way, the hull moved in a line, so take the average. If they move in opposite ways, it turned, so take the difference.',
      'Say the bow rises 0.05 m and the stern sinks 0.05 m. The average is 0, so there is no heave. The difference is 0.1 m over a length of 2 m. That is 0.05 radians, or 2.9° of pitch.',
      'Dividing the difference by the length works only for small turns. Up to 5° it is right to within 0.01°.',
    ],
    equation: [
      'z=\\frac{d_{\\rm bow}+d_{\\rm stern}}{2},\\qquad \\theta=\\frac{d_{\\rm stern}-d_{\\rm bow}}{L}',
      'Heave z is the average of the bow and stern movement downwards. Pitch theta, in radians, is stern minus bow, divided by the length L between them.',
    ],
    predict: {
      ask: 'The bow marker and the stern marker both move 0.1 m down. Which motion is it?',
      choices: [
        { text: 'Pitch', why: 'Pitch moves the two ends in opposite directions. Here they move together.' },
        { text: 'Heave', right: true, why: 'Yes. Both ends went down by the same amount, so the whole hull went down.' },
        { text: 'Surge', why: 'Surge is movement forward or back. Nothing moved along the hull.' },
      ],
    },
    steps: [
      'Press Run. Six tests are shown, each with one motion. Find the three that come out as 0.',
      'Fill in heave. Use the same pattern as surge and sway.',
      'Fill in pitch and yaw. Use the same pattern as roll, with the bow and stern markers and the length between them.',
      'Submit. It is tested one motion at a time, then with all six together.',
    ],
    hints: [
      'Averages give the straight-line motions. Differences give the turns.',
      'Pitch is positive when the bow goes up, so the stern’s down value is the bigger one. Yaw is positive when the bow goes to starboard.',
      '`m.heave = (bow.down + stern.down) / 2;` and `m.pitch = (stern.down - bow.down) / length * degreesPerRadian;` and `m.yaw = (bow.across - stern.across) / length * degreesPerRadian;`',
    ],
    cause: { text: 'If a turn comes out about 57 times too small, it is still in radians. Go back to', lesson: 'masc-051' },
    gained: 'Nautilus can now tell sinking from tilting, and drifting from turning.',
    task: {
      kind: 'code',
      file: 'motions.cpp',
      starter: cc`const double length = 2.0;    // metres from the stern marker to the bow marker
const double width = 0.5;     // metres from the port marker to the starboard marker
const double degreesPerRadian = 57.29577951;

// How far one marker moved, in metres, along the axes of Nautilus.
struct Shift {
  double ahead = 0;    // positive towards the bow
  double across = 0;   // positive to starboard
  double down = 0;     // positive down
};

// Surge, sway and heave are in metres. Roll, pitch and yaw are in degrees.
struct Motion {
  double surge = 0;   // positive forward
  double sway = 0;    // positive to starboard
  double heave = 0;   // positive down
  double roll = 0;    // positive with the starboard side down
  double pitch = 0;   // positive with the bow up
  double yaw = 0;     // positive with the bow to starboard
};

// Works for small turns, up to about 5 degrees.
Motion separate(Shift bow, Shift stern, Shift port, Shift starboard) {
  Motion m;
  m.surge = (bow.ahead + stern.ahead) / 2;
  m.sway = (bow.across + stern.across) / 2;
  m.roll = (starboard.down - port.down) / width * degreesPerRadian;
  // Add heave, pitch and yaw here.
  return m;
}
`,
      solution: cc`const double length = 2.0;    // metres from the stern marker to the bow marker
const double width = 0.5;     // metres from the port marker to the starboard marker
const double degreesPerRadian = 57.29577951;

// How far one marker moved, in metres, along the axes of Nautilus.
struct Shift {
  double ahead = 0;    // positive towards the bow
  double across = 0;   // positive to starboard
  double down = 0;     // positive down
};

// Surge, sway and heave are in metres. Roll, pitch and yaw are in degrees.
struct Motion {
  double surge = 0;   // positive forward
  double sway = 0;    // positive to starboard
  double heave = 0;   // positive down
  double roll = 0;    // positive with the starboard side down
  double pitch = 0;   // positive with the bow up
  double yaw = 0;     // positive with the bow to starboard
};

// Works for small turns, up to about 5 degrees.
Motion separate(Shift bow, Shift stern, Shift port, Shift starboard) {
  Motion m;
  m.surge = (bow.ahead + stern.ahead) / 2;
  m.sway = (bow.across + stern.across) / 2;
  m.roll = (starboard.down - port.down) / width * degreesPerRadian;
  m.heave = (bow.down + stern.down) / 2;
  m.pitch = (stern.down - bow.down) / length * degreesPerRadian;
  m.yaw = (bow.across - stern.across) / length * degreesPerRadian;
  return m;
}
`,
      harness: cc`#include "check.hpp"
#include "motions.cpp"

// Moves the four markers the way a rigid hull would, for small turns.
static Motion measured(const Motion& m) {
  double roll = 0.25 * std::sin(m.roll / 57.29577951), pitch = std::sin(m.pitch / 57.29577951), yaw = std::sin(m.yaw / 57.29577951);
  Shift bow, stern, port, starboard;
  bow.ahead = stern.ahead = m.surge;
  port.ahead = m.surge + 0.25 * yaw;
  starboard.ahead = m.surge - 0.25 * yaw;
  bow.across = m.sway + yaw;
  stern.across = m.sway - yaw;
  port.across = starboard.across = m.sway;
  bow.down = m.heave - pitch;
  stern.down = m.heave + pitch;
  port.down = m.heave - roll;
  starboard.down = m.heave + roll;
  return separate(bow, stern, port, starboard);
}
static Motion make(double surge, double sway, double heave, double roll, double pitch, double yaw) {
  Motion m;
  m.surge = surge;
  m.sway = sway;
  m.heave = heave;
  m.roll = roll;
  m.pitch = pitch;
  m.yaw = yaw;
  return m;
}
static std::string tell(const Motion& m) {
  auto two = [](double v) { return masc::text(std::round(v * 100) / 100 + 0.0); };
  return "surge " + two(m.surge) + ", sway " + two(m.sway) + ", heave " + two(m.heave) + ", roll " + two(m.roll) + ", pitch " + two(m.pitch) + ", yaw " + two(m.yaw);
}
int main() {
  using namespace masc;
  const char* names[] = {"Surge", "Sway", "Heave", "Roll", "Pitch", "Yaw"};
  Motion tests[] = {make(0.3, 0, 0, 0, 0, 0), make(0, -0.2, 0, 0, 0, 0), make(0, 0, 0.4, 0, 0, 0), make(0, 0, 0, 5, 0, 0), make(0, 0, 0, 0, 4, 0), make(0, 0, 0, 0, 0, -3)};
  const char* advice[] = {"Average the ahead values of the bow and stern.", "Average the across values of the bow and stern.", "Average the down values of the bow and stern.",
                          "Starboard down minus port down, over the width, in degrees.", "Stern down minus bow down, over the length, in degrees.", "Bow across minus stern across, over the length, in degrees."};
  std::cout << "Metres for surge, sway and heave. Degrees for roll, pitch and yaw.\n";
  for (int i = 0; i < 6; ++i) std::cout << names[i] << " only: " << tell(measured(tests[i])) << '\n';
  if (!submitting()) return 0;
  auto same = [](const Motion& a, const Motion& b) {
    return nearly(a.surge, b.surge, 0.005) && nearly(a.sway, b.sway, 0.005) && nearly(a.heave, b.heave, 0.005) && nearly(a.roll, b.roll, 0.05) && nearly(a.pitch, b.pitch, 0.05) && nearly(a.yaw, b.yaw, 0.05);
  };
  for (int i = 0; i < 6; ++i) check(std::string(names[i]) + " alone", same(measured(tests[i]), tests[i]), tell(measured(tests[i])), advice[i]);
  Motion all = make(0.1, 0.05, -0.2, -2, -5, 3);
  check("All six together", same(measured(all), all), tell(measured(all)), "It should be " + tell(all) + ". Use both markers of a pair, so the other motions cancel.");
  check("No motion", same(measured(Motion()), Motion()), tell(measured(Motion())), "If no marker moved, every value is 0.");
}
`,
    },
  },
  {
    id: 'masc-062',
    will: 'You’ll work out how much ballast Nautilus needs before it goes into the water.',
    matters: 'This matters because a vehicle that is a little too heavy sinks, and it cannot tell you why.',
    minutes: '10–15',
    needs: ['masc-055', 'masc-056'],
    success: 'The ballast is right in salt and fresh water, and a negative answer tells you to take weight off.',
    watch: 'Compare the weight of the hull with the water it displaces. After the main tanks flood, what do the smaller trim tanks do?',
    after: 'The submarine in the video changes its weight during a dive. Nautilus has no tanks, so its ballast is set before launch.',
    explain: [
      'Water pushes up on Nautilus with a force equal to the weight of the water it displaces. That is the water its sealed volume pushes aside. Flooded spaces do not count, because water fills them.',
      'Gravity acts on both, so you can compare masses. Displaced mass is volume × density. In this model the sealed volume is 0.118 m³. In seawater at 1,025 kg/m³ it displaces 120.95 kg. Nautilus has a mass of 120 kg, so it would float.',
      'Ballast closes the gap. Leave 0.18 kg spare, so that Nautilus drifts up if everything stops. It needs 120.95 − 120 − 0.18 = 0.77 kg. Setting this fine balance is called trimming.',
      'In fresh water at 1,000 kg/m³, the same hull displaces only 118 kg. The answer comes out negative. You have to take weight off.',
      'The model keeps the volume and density fixed. A real hull shrinks a little under pressure, and real water changes with depth. It also ignores where the ballast sits, which the next lesson covers.',
    ],
    equation: ['m_{\\rm ballast}=\\rho V-m-m_{\\rm spare}', 'Ballast mass equals density rho times sealed volume V, minus the mass of the vehicle, minus the spare buoyancy in kilograms.'],
    predict: {
      ask: 'Nautilus is trimmed for the sea. You launch it in a freshwater lake without changing anything. What does it do?',
      choices: [
        { text: 'Sinks', right: true, why: 'Yes. Fresh water is less dense, so the same hull displaces less mass. It is now too heavy.' },
        { text: 'Floats higher', why: 'That happens when it goes from fresh to salt water. Less dense water holds it up less.' },
        { text: 'Hovers as before', why: 'Its volume and mass are the same, but the water it displaces is lighter.' },
      ],
    },
    steps: [
      'Press Run. The chart moves Nautilus through water of different density. The net lift should change, and it does not.',
      'Fix `displacedMass` so it uses the density it was given.',
      'Fix `ballastFor` so it leaves the spare buoyancy.',
      'Run again. Read the density at which the net lift crosses 0, then submit.',
    ],
    hints: [
      'One function uses a fixed density. The other leaves something out.',
      'The ballast, the vehicle and the spare together must equal the displaced mass.',
      '`return volume * density;` and `return displacedMass(volume, density) - mass - spare;`',
    ],
    cause: { text: 'If only fresh water works, the density is fixed at 1,000. For salt and fresh water, go back to', lesson: 'masc-055' },
    gained: 'Nautilus can now be trimmed for any water before launch.',
    task: {
      kind: 'code',
      file: 'trim.cpp',
      plot: { x: 'Water density, kg/m³', y: 'Net lift, N', lines: ['Nautilus', 'Neutral'] },
      starter: cc`// Training model of Nautilus.
// Mass 120 kg. Sealed volume 0.118 cubic metres. The rest of the hull floods and is not counted.
// The volume never changes, and the water has one density.

// Mass of the water pushed aside, in kilograms.
double displacedMass(double volume, double density) {
  return volume * 1000;
}

// Ballast to add, in kilograms, so Nautilus stays lighter than the water by spare kilograms.
// A negative answer means take weight off.
double ballastFor(double mass, double volume, double density, double spare) {
  return displacedMass(volume, density) - mass;
}

// Net lift in newtons. Positive is up.
double netLift(double mass, double volume, double density) {
  return (displacedMass(volume, density) - mass) * 9.81;
}
`,
      solution: cc`// Training model of Nautilus.
// Mass 120 kg. Sealed volume 0.118 cubic metres. The rest of the hull floods and is not counted.
// The volume never changes, and the water has one density.

// Mass of the water pushed aside, in kilograms.
double displacedMass(double volume, double density) {
  return volume * density;
}

// Ballast to add, in kilograms, so Nautilus stays lighter than the water by spare kilograms.
// A negative answer means take weight off.
double ballastFor(double mass, double volume, double density, double spare) {
  return displacedMass(volume, density) - mass - spare;
}

// Net lift in newtons. Positive is up.
double netLift(double mass, double volume, double density) {
  return (displacedMass(volume, density) - mass) * 9.81;
}
`,
      harness: cc`#include "check.hpp"
#include "trim.cpp"

int main() {
  using namespace masc;
  double ballast = ballastFor(120, 0.118, 1025, 0.18), total = 120 + ballast;
  auto tenth = [](double v) { return text(std::round(v * 10) / 10 + 0.0); };
  for (int density = 1000; density <= 1030; density += 2) row(density, netLift(total, 0.118, density), 0);
  double sea = netLift(total, 0.118, 1025), lake = netLift(total, 0.118, 1000);
  std::cout << "Seawater, 1025 kg/m3: displaces " << displacedMass(0.118, 1025) << " kg, ballast " << ballast << " kg\nFresh water, 1000 kg/m3: displaces " << displacedMass(0.118, 1000) << " kg, ballast " << ballastFor(120, 0.118, 1000, 0.18) << " kg\n";
  say("With " + text(ballast) + " kg of ballast the net lift is " + tenth(sea) + " N in seawater and " + tenth(lake) + " N in fresh water.");
  if (!submitting()) return 0;
  expect("Seawater displaced", displacedMass(0.118, 1025), 120.95, " kg", "Multiply the volume by the density you were given.");
  expect("A bigger hull in brackish water", displacedMass(0.2, 1010), 202, " kg", "Multiply the volume by the density you were given.");
  expect("Ballast for the sea", ballastFor(120, 0.118, 1025, 0.18), 0.77, " kg", "Displaced mass, minus the vehicle, minus the spare.");
  expect("Ballast for a lake", ballastFor(120, 0.118, 1000, 0.18), -2.18, " kg", "A negative answer is right here. Weight has to come off.");
  expect("A heavy battery fitted", ballastFor(123, 0.118, 1025, 0.18), -2.23, " kg", "Use the mass you were given.");
  expect("Exactly neutral", ballastFor(120, 0.118, 1025, 0), 0.95, " kg", "With no spare, the ballast fills the whole gap.");
  expect("The trimmed vehicle rises gently", sea, 1.7658, " N", "0.18 kg of spare buoyancy gives about 1.77 N upwards.");
}
`,
    },
  },
  {
    id: 'masc-063',
    will: 'You’ll move the centre of buoyancy and measure how long Nautilus takes to level out.',
    matters: 'This matters because a hull that rights itself needs no power to stay level.',
    minutes: '15–20',
    needs: ['masc-030', 'masc-059', 'masc-062'],
    success: 'The moment always turns Nautilus back to level, and the recovery time ignores a brief pass through zero.',
    watch: 'Which dot marks the centre of gravity? Why is this floating ship a surprising example?',
    after: 'As a surface ship heels, the shape of its submerged volume changes and its centre of buoyancy can shift sideways. Our completely submerged rigid hull keeps the same displaced shape. Test its balance by moving the weight.',
    explain: [
      'Weight pulls down through the centre of gravity. Buoyancy pushes up through the centre of buoyancy, the middle of the displaced water. When Nautilus is level they line up. When it pitches they move apart, and the pair makes a moment.',
      'With the centre of buoyancy on top, the moment turns the hull back to level. This is a righting moment. With it underneath, the moment tips the hull further over.',
      'The size is weight × height × sin(pitch). Height is how far the centre of buoyancy is above the centre of gravity. The minus sign in the formula means it works against the tilt. With 1,180 N, 0.02 m and 10° bow up, it is −4.1 N m. This takes buoyancy and weight as equal.',
      'More height gives a stronger moment and a faster recovery. Measure recovery as the time after which the pitch stays within 1° of level. Passing through level once does not count, because the hull may swing out on the other side.',
      'In this model Nautilus is not moving forward, and the water slows the swing in proportion to its rate.',
    ],
    equation: ['M=-W\\,h\\,\\sin\\theta', 'Righting moment M equals minus the weight W times the height h times the sine of the pitch angle theta.'],
    predict: {
      ask: 'The pitch readings are 12°, 0.5°, −4°, −2°, then 0.6° for good. When has Nautilus recovered?',
      choices: [
        { text: 'At 0.5°', why: 'It is near level there, but it is still swinging. The next reading is −4°.' },
        { text: 'At the last reading, 0.6°', right: true, why: 'Yes. From there on it stays within 1° of level.' },
        { text: 'At −2°', why: 'That is still 2° from level. The sign does not make it smaller.' },
      ],
    },
    steps: [
      'Press Run. Nautilus starts 15° bow up with its centre of buoyancy on top. It should level out. See where it ends.',
      'Fix the sign in `rightingMoment`, then run again.',
      'Fix `recoveryTime`. It should count swings in both directions and keep going to the last one.',
      'Change height to 0.01, then to 0.04, and compare the recovery times. Predict what −0.01 will do and try it. Put it back to 0.02 and submit.',
    ],
    hints: [
      'Bow up is positive pitch. To bring the bow down, the moment has to be negative.',
      'In `recoveryTime`, look for the last reading that is more than 1° from level in either direction. Recovery is the reading after it.',
      '`if (std::fabs(pitch[i]) > 1) { recovered = i + 1; }` inside the loop. After it, return −1 if recovered equals the size of the list, otherwise `recovered * step`.',
    ],
    cause: { text: 'If Nautilus ends upside down, the moment has the wrong sign. For the direction of a moment, go back to', lesson: 'masc-059' },
    gained: 'Nautilus can now level itself after a knock, without using any power.',
    task: {
      kind: 'code',
      file: 'righting.cpp',
      plot: { x: 'Seconds', y: 'Pitch, °', lines: ['Nautilus', 'Level'] },
      starter: cc`#include <cmath>
#include <vector>

const double weight = 1180;   // newtons

// How far the centre of buoyancy is above the centre of gravity, in metres.
// The chart uses this. Change it to see what it does.
double height = 0.02;

// Turning effect in newton metres. Positive turns the bow up.
// pitch is in degrees, positive with the bow up. up is a height like the one above.
double rightingMoment(double pitch, double up) {
  double radians = pitch * 3.14159265358979 / 180;
  return weight * up * std::sin(radians);
}

// Seconds until the pitch is within 1 degree of level and stays there.
// The list holds one pitch every step seconds, and the first is at time 0.
// Returns -1 if it has not recovered by the end of the list.
double recoveryTime(std::vector<double> pitch, double step) {
  for (int i = 0; i < (int)pitch.size(); i++) {
    if (pitch[i] <= 1) {
      return i * step;
    }
  }
  return -1;
}
`,
      solution: cc`#include <cmath>
#include <vector>

const double weight = 1180;   // newtons

// How far the centre of buoyancy is above the centre of gravity, in metres.
// The chart uses this. Change it to see what it does.
double height = 0.02;

// Turning effect in newton metres. Positive turns the bow up.
// pitch is in degrees, positive with the bow up. up is a height like the one above.
double rightingMoment(double pitch, double up) {
  double radians = pitch * 3.14159265358979 / 180;
  return -weight * up * std::sin(radians);
}

// Seconds until the pitch is within 1 degree of level and stays there.
// The list holds one pitch every step seconds, and the first is at time 0.
// Returns -1 if it has not recovered by the end of the list.
double recoveryTime(std::vector<double> pitch, double step) {
  int recovered = 0;
  for (int i = 0; i < (int)pitch.size(); i++) {
    if (std::fabs(pitch[i]) > 1) {
      recovered = i + 1;
    }
  }
  if (recovered == (int)pitch.size()) {
    return -1;
  }
  return recovered * step;
}
`,
      harness: cc`#include "check.hpp"
#include "righting.cpp"

// A simple teaching model. Pitch inertia is 40 kg m2, and the water slows the swing
// with 64 N m for each radian per second. Nautilus is released 15 degrees bow up.
static std::vector<double> swing(double up) {
  std::vector<double> log;
  double pitch = 15, rate = 0;
  for (int i = 0; i <= 600; ++i) {
    log.push_back(pitch);
    double moment = rightingMoment(pitch, up);
    if (!std::isfinite(moment)) moment = 0;
    rate += 0.05 * (moment * 57.29577951 - 64 * rate) / 40;
    pitch += 0.05 * rate;
  }
  return log;
}
int main() {
  using namespace masc;
  auto tenth = [](double v) { return text(std::round(v * 10) / 10 + 0.0); };
  std::vector<double> log = swing(height);
  for (int i = 0; i <= 600; i += 5) row(i * 0.05, log[i], 0);
  double end = log.back(), time = recoveryTime(log, 0.05);
  std::string words = "With the centre of buoyancy " + text(height) + " m up, Nautilus ends at " + tenth(end) + " degrees. ";
  words += time < 0 ? "Your timer says it has not recovered." : "Your timer says it recovers in " + tenth(time) + " s.";
  std::cout << "Moment at 10 degrees bow up: " << rightingMoment(10, 0.02) << " N m\n" << words << '\n';
  say(words);
  if (!submitting()) return 0;
  expect("Bow up is pushed down", rightingMoment(10, 0.02), -4.0981, " N m", "The moment should work against the tilt. It needs a minus sign.");
  expect("Bow down is pushed up", rightingMoment(-25, 0.03), 14.9607, " N m", "A negative pitch should give a positive moment.");
  expect("Centres in the same place", rightingMoment(20, 0) + 0.0, 0, " N m", "With no height there is no righting moment.");
  expect("Centre of buoyancy underneath", rightingMoment(10, -0.02), 4.0981, " N m", "A negative height tips it further. Keep the sign of the height.");
  expect("A smooth recovery", recoveryTime({15, 8, 3, 0.5, 0.2}, 1), 3, " s", "It is within 1 degree from the fourth reading, at 3 s.");
  expect("A swing past level", recoveryTime({12, 0.5, -4, -2, 0.6, 0.1}, 0.5), 2, " s", "It passes through level and swings out again. Count from the last reading outside 1 degree.");
  expect("Never recovers", recoveryTime({10, 20, 40}, 1), -1, " s", "Return -1 if the last reading is still outside 1 degree.");
  expect("Level from the start", recoveryTime({0.5, -0.3, 0.1}, 1), 0, " s", "It never leaves the 1 degree band, so the answer is 0.");
  check("Nautilus levels out", std::fabs(end) < 1, tenth(end) + " degrees after 30 s", "Keep height above 0, and make the moment work against the tilt.");
}
`,
    },
  },
  {
    id: 'masc-064',
    will: 'You’ll predict how quickly Nautilus starts to move, with and without the water it has to push.',
    matters: 'This matters because a prediction that ignores the water expects Nautilus to respond faster than it can.',
    minutes: '10–15',
    needs: ['masc-056', 'masc-062'],
    success: 'The first acceleration includes the added mass, and you can say what percentage it takes away.',
    watch: 'Which part of the water moves as the model moves? Watch where the surface crosses the yellow marking.',
    after: 'The test body moves water as well as its own structure. The changing waterline makes that interaction visible. A video alone cannot give the added mass. Compare two acceleration predictions with the same thrust.',
    explain: [
      'To speed up, Nautilus has to speed up some of the water around it too. That takes extra force, as if the vehicle had more mass. The extra is called added mass.',
      'So acceleration is net force divided by mass plus added mass. It is not real mass. It does not change the weight or the buoyancy. At a steady speed it has no effect, which makes it different from drag.',
      'Shape and direction matter. Going forwards, a slim hull moves little water aside. This model uses 12 kg, a tenth of its 120 kg. Going sideways, a long cylinder has an added mass about equal to the water it displaces, so use 120 kg.',
      'Push forwards with 60 N and the first acceleration is 60 ÷ 132 = 0.45 m/s². Without added mass you would predict 0.5. Push sideways with the same force and you get 0.25, half of what you would expect.',
      'This compares only the first moment from rest, when there is no drag yet. The added mass is an estimate and stays fixed.',
    ],
    equation: ['a=\\frac{F}{m+m_a}', 'The first acceleration a equals net force F divided by the sum of mass m and added mass m a.'],
    predict: {
      ask: 'Nautilus is 120 kg, and its added mass sideways is also 120 kg. How does added mass change its first acceleration sideways?',
      choices: [
        { text: 'It halves it', right: true, why: 'Yes. The same force now has to move twice the mass.' },
        { text: 'It stops it moving', why: 'Added mass makes it slower to start. Any net force still gives some acceleration.' },
        { text: 'It changes nothing', why: 'That is true at a steady speed. While the speed is changing, the water has to speed up too.' },
      ],
    },
    steps: [
      'Press Run. The chart shows a sideways push with and without added mass. The two lines should not be the same.',
      'Fix `firstAcceleration` so the added mass counts.',
      'Complete `percentLost`. Compare the acceleration without added mass and with it.',
      'Submit. It is tested forwards, sideways, slowing down and with no added mass.',
    ],
    hints: [
      'The force has to move the vehicle and the water together.',
      'The percentage lost is 100 times the added mass, divided by the mass and added mass together.',
      '`return force / (mass + added);` and `return 100 * added / (mass + added);`',
    ],
    cause: { text: 'If the answers are larger than the ones without added mass, check your brackets. For force and mass, go back to', lesson: 'masc-056' },
    gained: 'Nautilus can now predict its first response in water, not only in air.',
    task: {
      kind: 'code',
      file: 'added.cpp',
      plot: { x: 'Seconds', y: 'Sideways speed, m/s', lines: ['With added mass', 'Without'] },
      starter: cc`// Acceleration from rest, in metres per second squared, before drag builds up.
// force is the net force in newtons. mass and added are in kilograms.
double firstAcceleration(double force, double mass, double added) {
  return force / mass;
}

// How much of the acceleration the added mass takes away, in percent.
double percentLost(double mass, double added) {
  return 0;
}
`,
      solution: cc`// Acceleration from rest, in metres per second squared, before drag builds up.
// force is the net force in newtons. mass and added are in kilograms.
double firstAcceleration(double force, double mass, double added) {
  return force / (mass + added);
}

// How much of the acceleration the added mass takes away, in percent.
double percentLost(double mass, double added) {
  return 100 * added / (mass + added);
}
`,
      harness: cc`#include "check.hpp"
#include "added.cpp"

int main() {
  using namespace masc;
  // A simple teaching model of the first second from rest. There is no drag yet.
  double with = firstAcceleration(60, 120, 120), without = firstAcceleration(60, 120, 0);
  for (int i = 0; i <= 10; ++i) row(i / 10.0, with * i / 10, without * i / 10);
  std::cout << "60 N on 120 kg\nForwards, added mass 12 kg: " << firstAcceleration(60, 120, 12) << " m/s2, " << percentLost(120, 12) << "% lost\nSideways, added mass 120 kg: " << with << " m/s2, " << percentLost(120, 120) << "% lost\n";
  say("Pushed sideways for 1 s it reaches " + text(with) + " m/s with added mass and " + text(without) + " m/s without.");
  if (!submitting()) return 0;
  expect("Forwards", firstAcceleration(60, 120, 12), 0.454545, " m/s2", "Divide by the mass and the added mass together.");
  expect("Sideways", firstAcceleration(60, 120, 120), 0.25, " m/s2", "Divide by the mass and the added mass together.");
  expect("No added mass", firstAcceleration(60, 120, 0), 0.5, " m/s2", "With no added mass this is force divided by mass.");
  expect("Slowing down", firstAcceleration(-90, 120, 30), -0.6, " m/s2", "Added mass makes it harder to slow down too. Keep the sign.");
  expect("Percent lost forwards", percentLost(120, 12), 9.09091, "%", "The added mass as a share of the two masses together, times 100.");
  expect("Percent lost sideways", percentLost(120, 120), 50, "%", "Twice the mass gives half the acceleration.");
  expect("Percent lost by a heavier vehicle", percentLost(200, 50), 20, "%", "50 out of 250 kg is a fifth.");
  expect("Nothing lost without added mass", percentLost(120, 0), 0, "%", "With no added mass there is nothing to lose.");
}
`,
    },
  },
  {
    id: 'masc-065',
    will: 'You’ll write a drag force that works going ahead and astern, and predict what doubling the speed costs.',
    matters: 'This matters because drag decides the top speed of Nautilus and how long its battery lasts.',
    minutes: '10–15',
    needs: ['masc-031', 'masc-056'],
    success: 'Drag always points against the motion, and the ratio is right for any two speeds.',
    watch: 'Squaring the speed loses its sign. Which part of the drag expression gives the force a direction?',
    after: 'Drag points against motion relative to the water. In one dimension, multiplying velocity by its absolute value keeps the sign. Put a minus in front to oppose the motion.',
    explain: [
      'Drag is the force of the water against a moving hull. At the speeds Nautilus uses, it grows with the square of the speed. Twice the speed gives four times the drag. Three times the speed gives nine times.',
      'In this model the constant k is 24, in newtons for each (m/s)². At 1 m/s the drag is 24 N. At 2 m/s it is 24 × 2 × 2 = 96 N.',
      'Drag always points against the motion. Going ahead it is negative. Going astern it is positive. Squaring loses the sign of the speed, so −k × speed × speed is negative both ways. Astern, that would push Nautilus faster and faster.',
      'To fix it, multiply by the speed once with its sign and once without. In C++ that is `-k * speed * std::fabs(speed)`.',
      'Energy suffers even more. Power is force × speed, so twice the speed needs eight times the power to beat drag. This model uses one k in both directions. A real hull often has a different one going astern.',
    ],
    equation: ['F_{\\rm drag}=-k\\,v\\,|v|', 'Drag force equals minus k times the speed v times the size of v.'],
    predict: {
      ask: 'Drag is 24 N at 1 m/s. What is it at 2 m/s?',
      choices: [
        { text: '48 N', why: 'That would be right if drag grew in step with speed. It grows with the square.' },
        { text: '96 N', right: true, why: 'Yes. Twice the speed gives 2 × 2 = 4 times the drag.' },
        { text: '192 N', why: 'That is eight times as much. Power grows by eight, but the force grows by four.' },
      ],
    },
    steps: [
      'Press Run. Look at the left half of the chart, where Nautilus goes astern. The drag should be positive there.',
      'Fix `dragForce` so it points against the motion in both directions.',
      'Fix `dragRatio`. It should say how many times bigger the drag is after a change of speed.',
      'Submit. It is tested ahead, astern and at rest.',
    ],
    hints: [
      'Two negatives make a positive, so speed × speed never keeps its direction.',
      'Use `std::fabs` on one of the two speeds. The ratio of the drags is the square of the ratio of the speeds.',
      '`return -k * speed * std::fabs(speed);` and `double ratio = after / before; return ratio * ratio;`',
    ],
    cause: { text: 'If only the speeds astern fail, the sign was lost when you squared. For signed forces, go back to', lesson: 'masc-056' },
    gained: 'Nautilus can now work out what extra speed will cost.',
    task: {
      kind: 'code',
      file: 'drag.cpp',
      plot: { x: 'Speed, m/s', y: 'Force, N', lines: ['Your drag', 'If it grew in step with speed'] },
      starter: cc`#include <cmath>

// Drag along the hull, in newtons. It always points against the motion.
// speed is in metres per second, negative going astern. k is in newtons for each (m/s) squared.
double dragForce(double speed, double k) {
  return -k * speed * speed;
}

// How many times bigger the drag is after the speed changes from before to after.
// Both speeds are ahead. Returns 0 if before is 0.
double dragRatio(double before, double after) {
  if (before == 0) {
    return 0;
  }
  return after / before;
}
`,
      solution: cc`#include <cmath>

// Drag along the hull, in newtons. It always points against the motion.
// speed is in metres per second, negative going astern. k is in newtons for each (m/s) squared.
double dragForce(double speed, double k) {
  return -k * speed * std::fabs(speed);
}

// How many times bigger the drag is after the speed changes from before to after.
// Both speeds are ahead. Returns 0 if before is 0.
double dragRatio(double before, double after) {
  if (before == 0) {
    return 0;
  }
  double ratio = after / before;
  return ratio * ratio;
}
`,
      harness: cc`#include "check.hpp"
#include "drag.cpp"

int main() {
  using namespace masc;
  for (int i = -20; i <= 20; ++i) row(i / 10.0, dragForce(i / 10.0, 24), -2.4 * i);
  std::cout << "k is 24\n1 m/s ahead: " << dragForce(1, 24) << " N\n2 m/s ahead: " << dragForce(2, 24) << " N\n2 m/s astern: " << dragForce(-2, 24) << " N\nFrom 1 to 2 m/s the drag is " << dragRatio(1, 2) << " times as big\n";
  say("Your drag is " + text(dragForce(2, 24)) + " N at 2 m/s ahead and " + text(dragForce(-2, 24)) + " N at 2 m/s astern.");
  if (!submitting()) return 0;
  expect("1.5 m/s ahead", dragForce(1.5, 24), -54, " N", "Minus k times speed times speed.");
  expect("1.5 m/s astern", dragForce(-1.5, 24), 54, " N", "Going astern, drag pushes forward. Use std::fabs on one of the speeds.");
  expect("At rest", dragForce(0, 24) + 0.0, 0, " N", "With no speed there is no drag.");
  expect("A rougher hull", dragForce(-0.5, 40), 10, " N", "Use the k you were given, and keep the direction.");
  expect("Doubling the speed", dragRatio(1, 2), 4, " times", "Drag grows with the square of speed.");
  expect("Going half as fast", dragRatio(2, 1), 0.25, " times", "Half the speed gives a quarter of the drag.");
  expect("From 0.8 to 2 m/s", dragRatio(0.8, 2), 6.25, " times", "Square the ratio of the two speeds.");
  expect("Starting from rest", dragRatio(0, 2), 0, " times", "Return 0 when the first speed is 0.");
}
`,
    },
  },
  {
    id: 'masc-066',
    will: 'You’ll make the propeller shaft speed up gradually and time how long it takes.',
    matters: 'This matters because thrust arrives after the command, and a controller that forgets this will push too hard.',
    minutes: '10–15',
    needs: ['masc-030', 'masc-057'],
    success: 'The shaft follows its command with a lag, and the timer works when speeding up, slowing down and reversing.',
    watch: 'Which side of the blade has the higher pressure, and what does the axial thrust do to the ship?',
    after: 'The video explains how a turning blade makes thrust. It does not say how long the shaft takes to reach its speed. You’ll measure that.',
    explain: [
      'At a given speed through the water, a propeller gives more thrust only when its shaft turns faster. The motor, shaft and blades are heavy, and the water resists them. So the shaft follows a command with a delay.',
      'A simple model for this is the first-order lag. In each step the shaft closes part of the gap between its speed and the command. That part is the step divided by the lag. With a step of 0.05 s and a lag of 0.4 s, it closes one eighth of the gap each time.',
      'From rest, the shaft covers about 63% of the gap in one lag and about 95% in three. So this one needs about 1.2 s to get within 5% of its command.',
      'It gets closer and closer without ever being exactly equal. So do not test for equal. Call it there when it is within 5% of the command.',
      'A resistor and capacitor filter charges along the same curve. The comparison stops at big changes. A real motor has a current limit and a load on its blades, so it can take longer than this.',
    ],
    equation: ['n_{\\rm next}=n+\\frac{\\Delta t}{\\tau}\\,(n_{\\rm command}-n)', 'The next shaft speed is the present speed n plus the step over the lag tau, times the gap between the command and n.'],
    predict: {
      ask: 'The shaft is at rest and the command is 1,000 rpm. The lag is 0.4 s and the step is 0.05 s. What is its speed after one step?',
      choices: [
        { text: '1,000 rpm', why: 'That would need the shaft to jump. It closes only part of the gap in each step.' },
        { text: '125 rpm', right: true, why: 'Yes. 0.05 ÷ 0.4 is one eighth, and one eighth of 1,000 is 125.' },
        { text: '50 rpm', why: 'That multiplies the gap by the step and forgets to divide by the lag.' },
      ],
    },
    steps: [
      'Press Run. The shaft jumps to its command in one step. No real shaft can do that.',
      'Fix `nextSpeed` so the shaft closes only part of the gap. Run again and read what the timer says now.',
      'Fix the test in `timeToReach` so it accepts a speed within 5% of the command.',
      'Submit. It is tested speeding up, slowing down, in reverse and with a shaft that never gets there.',
    ],
    hints: [
      'The gap is commanded minus speed. Add a fraction of it to the speed.',
      'Within 5% means the size of the gap is at most 0.05 times the size of the command. Sizes need `std::fabs`.',
      '`return speed + step / lag * (commanded - speed);` and `if (std::fabs(rpm[i] - commanded) <= 0.05 * std::fabs(commanded)) {`',
    ],
    cause: { text: 'If the time is always −1, you are still waiting for an exact match. For updating a value in steps, go back to', lesson: 'masc-057' },
    gained: 'Nautilus can now allow for the time its propeller takes to respond.',
    task: {
      kind: 'code',
      file: 'shaft.cpp',
      plot: { x: 'Seconds', y: 'Shaft speed, rpm', lines: ['Shaft', 'Command'] },
      starter: cc`#include <cmath>
#include <vector>

const double lag = 0.4;   // seconds

// Shaft speed after one step, in rpm. step is in seconds. Negative is reverse.
double nextSpeed(double speed, double commanded, double step) {
  return commanded;
}

// Seconds until the shaft is first within 5% of the command.
// The list holds one speed every step seconds, and the first is at time 0.
// Returns -1 if it never gets there. The command is never 0.
double timeToReach(std::vector<double> rpm, double commanded, double step) {
  for (int i = 0; i < (int)rpm.size(); i++) {
    if (rpm[i] == commanded) {
      return i * step;
    }
  }
  return -1;
}
`,
      solution: cc`#include <cmath>
#include <vector>

const double lag = 0.4;   // seconds

// Shaft speed after one step, in rpm. step is in seconds. Negative is reverse.
double nextSpeed(double speed, double commanded, double step) {
  return speed + step / lag * (commanded - speed);
}

// Seconds until the shaft is first within 5% of the command.
// The list holds one speed every step seconds, and the first is at time 0.
// Returns -1 if it never gets there. The command is never 0.
double timeToReach(std::vector<double> rpm, double commanded, double step) {
  for (int i = 0; i < (int)rpm.size(); i++) {
    if (std::fabs(rpm[i] - commanded) <= 0.05 * std::fabs(commanded)) {
      return i * step;
    }
  }
  return -1;
}
`,
      harness: cc`#include "check.hpp"
#include "shaft.cpp"

int main() {
  using namespace masc;
  // A simple teaching model of the motor, with one lag and no current limit.
  std::vector<double> log = {0};
  for (int i = 0; i < 60; ++i) log.push_back(nextSpeed(log.back(), 1200, 0.05));
  for (int i = 0; i <= 60; ++i) row(i * 0.05, log[i], 1200);
  double time = timeToReach(log, 1200, 0.05);
  std::string words = time < 0 ? "Your timer says the shaft never reaches 1200 rpm." : "Your timer says the shaft reaches 1200 rpm, to within 5%, after " + text(time) + " s.";
  std::cout << "Command 1200 rpm from rest\nAfter 0.05 s: " << log[1] << " rpm\nAfter 1 s: " << std::round(log[20]) << " rpm\n" << words << '\n';
  say(words);
  if (!submitting()) return 0;
  // The exact exponential is a little slower than small steps, so both are accepted.
  auto moves = [](const std::string& name, double speed, double commanded, const std::string& advice) {
    double got = nextSpeed(speed, commanded, 0.05), part = (got - speed) / (commanded - speed);
    check(name, part > 0.117 && part < 0.126, text(got) + " rpm, expected " + text(speed + 0.125 * (commanded - speed)) + " rpm", advice);
  };
  moves("Speeding up", 0, 1000, "Add step divided by lag, times the gap.");
  moves("Slowing down", 1000, 400, "The gap is negative here, so the speed should fall.");
  moves("Going into reverse", 600, -600, "The gap is commanded minus speed, which is -1200.");
  expect("Already at the command", nextSpeed(800, 800, 0.05), 800, " rpm", "With no gap, the speed should not change.");
  expect("Time to speed up", timeToReach({0, 500, 900, 960, 990}, 1000, 0.1), 0.3, " s", "950 rpm is close enough. The first speed past that is at 0.3 s.");
  expect("Time to slow down", timeToReach({1000, 700, 450, 415}, 400, 0.1), 0.3, " s", "The shaft comes from above. Use the size of the gap.");
  expect("Time to reach reverse", timeToReach({0, -600, -940, -955}, -1000, 0.1), 0.3, " s", "The command is negative. Use its size when you take 5%.");
  expect("A shaft that never gets there", timeToReach({0, 300, 500}, 1000, 0.1), -1, " s", "Return -1 after the loop.");
  check("The full run", time > 1.1 && time < 1.25, text(time) + " s, expected about 1.2 s", "Three lags is about 1.2 s. Fix nextSpeed first, then the timer.");
}
`,
    },
  },
  {
    id: 'masc-067',
    will: 'You’ll plot how fast Nautilus turns at different speeds with the rudder held still.',
    matters: 'This matters because a rudder that works well in transit does almost nothing when Nautilus slows down.',
    minutes: '10–15',
    needs: ['masc-029', 'masc-059', 'masc-065'],
    success: 'The turn rate is zero at rest, grows with the square of speed, then levels off.',
    watch: 'Why can the rudder still feel moving water when the hull is barely moving?',
    after: 'A propeller can drive water past the rudder even at low boat speed. In the exercise, use the speed of the flow at the fin. Check the result when that speed is zero.',
    explain: [
      'A rudder does not push by itself. Water flowing past it makes a sideways force at the stern, and that force turns the hull. With no flow there is no force. At rest, full rudder does nothing.',
      'Like drag, the force grows with the square of speed. Twice the speed gives four times the force. How much the rudder can do at a given speed is called its authority. Here it runs from 0, no effect, to 1, full effect.',
      'In this model authority is speed² ÷ 1.6, and it never goes above 1. It gets there at about 1.3 m/s. Full rudder with full authority turns Nautilus at 42° per second.',
      'For example, take half rudder at 0.8 m/s. Authority is 0.64 ÷ 1.6 = 0.4. The turn rate is 42 × 0.5 × 0.4 = 8.4° per second. Negative rudder gives a negative rate, to port.',
      'The tank uses the same numbers. They are made up for teaching. A real vehicle levels off gradually, and at too large an angle the rudder stalls and loses its force. Speed here is never negative.',
    ],
    equation: ['r=42\\,\\delta\\,\\min\\left(1,\\frac{v^2}{1.6}\\right)', 'Turn rate r in degrees per second is 42 times the rudder command delta, times the smaller of 1 and speed squared over 1.6.'],
    predict: {
      ask: 'Nautilus turns at 2° per second at 0.4 m/s. You keep the rudder still and go to 0.8 m/s. What is the turn rate?',
      choices: [
        { text: '2° per second', why: 'The rudder has not moved, but the water now flows past it twice as fast.' },
        { text: '4° per second', why: 'That doubles with speed. The force grows with the square of speed.' },
        { text: '8° per second', right: true, why: 'Yes. Twice the speed gives four times the force, and it is still below the limit.' },
      ],
    },
    steps: [
      'Press Run. Both lines are flat, so the starter says Nautilus can turn while it is standing still.',
      'Complete `authority`, including its limit of 1, and use it in `turnRate`.',
      'In `sweep`, use each speed in the list instead of a fixed one.',
      'Run again. Find the speed where the lines level off, then submit.',
    ],
    hints: [
      'The starter’s `authority` always gives 1, and `turnRate` never calls it.',
      'Work out speed × speed ÷ 1.6 first. If that is over 1, use 1.',
      '`double a = speed * speed / 1.6; if (a > 1) { a = 1; } return a;` then `return 42 * rudder * authority(speed);` and `turnRate(speeds[i], rudder)`.',
    ],
    cause: { text: 'If 1 m/s is right and slower speeds are too high, the speed is not squared. Go back to', lesson: 'masc-065' },
    gained: 'Nautilus can now tell whether it is going fast enough to steer.',
    task: {
      kind: 'code',
      file: 'rudder.cpp',
      plot: { x: 'Speed, m/s', y: 'Turn rate, ° per second', lines: ['Rudder 0.5', 'Rudder 0.25'] },
      starter: cc`#include <vector>

// How much of its full effect the rudder has, from 0 to 1.
// It is speed squared over 1.6, but never more than 1. speed is in m/s and never negative.
double authority(double speed) {
  return 1;
}

// Steady turn rate in degrees per second. Positive is to starboard.
// rudder is from -1 to 1. Full rudder with full authority gives 42.
double turnRate(double speed, double rudder) {
  return 42 * rudder;
}

// The turn rate at each speed in the list, with the rudder held still.
std::vector<double> sweep(std::vector<double> speeds, double rudder) {
  std::vector<double> rates;
  for (int i = 0; i < (int)speeds.size(); i++) {
    rates.push_back(turnRate(1.5, rudder));
  }
  return rates;
}
`,
      solution: cc`#include <vector>

// How much of its full effect the rudder has, from 0 to 1.
// It is speed squared over 1.6, but never more than 1. speed is in m/s and never negative.
double authority(double speed) {
  double a = speed * speed / 1.6;
  if (a > 1) {
    a = 1;
  }
  return a;
}

// Steady turn rate in degrees per second. Positive is to starboard.
// rudder is from -1 to 1. Full rudder with full authority gives 42.
double turnRate(double speed, double rudder) {
  return 42 * rudder * authority(speed);
}

// The turn rate at each speed in the list, with the rudder held still.
std::vector<double> sweep(std::vector<double> speeds, double rudder) {
  std::vector<double> rates;
  for (int i = 0; i < (int)speeds.size(); i++) {
    rates.push_back(turnRate(speeds[i], rudder));
  }
  return rates;
}
`,
      harness: cc`#include "check.hpp"
#include "rudder.cpp"

static std::string list(const std::vector<double>& v) {
  std::string s;
  for (double x : v) s += (s.empty() ? "" : ", ") + masc::text(x);
  return s.empty() ? "an empty list" : s;
}
int main() {
  using namespace masc;
  std::vector<double> speeds;
  for (int i = 0; i <= 20; ++i) speeds.push_back(i / 10.0);
  std::vector<double> half = sweep(speeds, 0.5), quarter = sweep(speeds, 0.25);
  for (size_t i = 0; i < speeds.size() && i < half.size() && i < quarter.size(); ++i) row(speeds[i], half[i], quarter[i]);
  std::cout << "Half rudder\nAt rest: " << turnRate(0, 0.5) << " degrees per second\n0.8 m/s: " << turnRate(0.8, 0.5) << " degrees per second\n2 m/s: " << turnRate(2, 0.5) << " degrees per second\n";
  if (half.size() == speeds.size()) say("With half rudder your plot goes from " + text(half[0]) + " degrees per second at rest to " + text(half[20]) + " at 2 m/s.");
  if (!submitting()) return 0;
  expect("No effect at rest", turnRate(0, 1), 0, " degrees per second", "With no flow past it, the rudder can do nothing. Use authority.");
  expect("Half rudder at 0.8 m/s", turnRate(0.8, 0.5), 8.4, " degrees per second", "Authority is speed squared over 1.6, which is 0.4 here.");
  expect("Half rudder at 0.4 m/s", turnRate(0.4, 0.5), 2.1, " degrees per second", "Half the speed gives a quarter of the turn rate. Square the speed.");
  expect("Authority stops at 1", turnRate(2.5, 0.5), 21, " degrees per second", "Above about 1.3 m/s the authority stays at 1.");
  expect("Port rudder", turnRate(1, -0.8), -21, " degrees per second", "Negative rudder turns to port. Keep the sign.");
  expect("Rudder in the middle", turnRate(1, 0), 0, " degrees per second", "No rudder, no turn.");
  auto same = [](const std::vector<double>& a, const std::vector<double>& b) {
    if (a.size() != b.size()) return false;
    for (size_t i = 0; i < a.size(); ++i) if (!nearly(a[i], b[i])) return false;
    return true;
  };
  std::vector<double> three = sweep({0, 0.4, 1.2}, 1);
  check("The sweep follows its speeds", same(three, {0, 4.2, 37.8}), list(three), "It should be 0, 4.2, 37.8. Call turnRate with speeds[i].");
  check("An empty sweep", sweep({}, 1).empty(), list(sweep({}, 1)), "With no speeds there are no rates.");
}
`,
    },
  },
  {
    id: 'masc-068',
    will: 'You’ll hold the stern planes still and compare how fast Nautilus dives at two speeds.',
    matters: 'This matters because the same plane command can give a gentle drift or a steep dive.',
    minutes: '15–20',
    needs: ['masc-054', 'masc-063', 'masc-067'],
    success: 'Nose down makes the depth grow, and twice the speed dives about eight times as fast.',
    watch: 'What has to flow over the diving planes before they can lift or lower the submarine?',
    after: 'The video says the angle of the planes decides whether the submarine rises or descends. You’ll add the part that speed plays.',
    explain: [
      'Stern planes work like a rudder lying flat. Water flowing over them pushes the stern up or down, which tilts the hull. Nautilus then travels along its tilted nose. On Nautilus, positive planes raise the nose.',
      'The planes try to tilt the hull, and the righting moment tries to level it. They balance at a steady pitch. In this model full planes with full authority give 14°. Authority is the same as for the rudder, speed² ÷ 1.6, up to 1.',
      'The vertical part of the motion is speed × sin(pitch). Depth grows downwards, so nose up makes depth fall. That is where the minus sign comes from.',
      'Take planes at −0.5. At 0.6 m/s the pitch is −1.6° and Nautilus sinks at 0.016 m/s. At 1.2 m/s the pitch is −6.3° and it sinks at 0.13 m/s. Twice the speed gives four times the pitch, and it travels along that slope twice as fast. So it dives about eight times as fast.',
      'This model lets the pitch settle at once and leaves out spare buoyancy.',
    ],
    equation: ['\\theta=14\\,\\delta\\,A(v),\\qquad \\dot z=-v\\sin\\theta', 'Pitch theta in degrees is 14 times the plane command delta times the authority A at speed v. Depth rate equals minus v times the sine of theta.'],
    predict: {
      ask: 'The planes stay at −0.5. Nautilus goes from 0.6 to 1.2 m/s. How much faster does it dive?',
      choices: [
        { text: 'Twice as fast', why: 'That counts only the faster travel. The planes also tilt the hull more.' },
        { text: 'Four times as fast', why: 'That counts only the steeper pitch. It also moves along the slope twice as fast.' },
        { text: 'About eight times as fast', right: true, why: 'Yes. Four times the pitch and twice the speed along it.' },
      ],
    },
    steps: [
      'Press Run. The planes are set to push the nose down, so the depth should grow. See what it does.',
      'Use `authority` in `pitchFrom`, so the pitch depends on speed.',
      'Fix the sign in `depthRate`. Nose down should make the depth grow.',
      'Run again and compare the two depths after 60 s, then submit.',
    ],
    hints: [
      '`authority` is already written and correct. Nothing uses it.',
      'A negative pitch has a negative sine. Depth should grow, so the whole answer needs its sign changed.',
      '`return 14 * planes * authority(speed);` and `return -speed * std::sin(radians);`',
    ],
    cause: { text: 'If the two speeds differ by about two instead of eight, the pitch ignores speed. For authority, go back to', lesson: 'masc-067' },
    gained: 'Nautilus can now predict how steeply it will dive at any speed.',
    task: {
      kind: 'code',
      file: 'planes.cpp',
      plot: { x: 'Seconds', y: 'Depth, m', lines: ['1.2 m/s', '0.6 m/s'] },
      starter: cc`#include <cmath>

// How much of their full effect the planes have, from 0 to 1. speed is in m/s and never negative.
double authority(double speed) {
  double a = speed * speed / 1.6;
  if (a > 1) {
    a = 1;
  }
  return a;
}

// Steady pitch in degrees. Positive is nose up.
// planes is from -1 to 1. Positive raises the nose. Full planes with full authority give 14.
double pitchFrom(double speed, double planes) {
  return 14 * planes;
}

// How fast the depth changes, in m/s. Positive means going deeper. pitch is in degrees.
double depthRate(double speed, double pitch) {
  double radians = pitch * 3.14159265358979 / 180;
  return speed * std::sin(radians);
}

// Depth in metres after holding the planes still for this many seconds.
double depthAfter(double start, double speed, double planes, double seconds) {
  return start + depthRate(speed, pitchFrom(speed, planes)) * seconds;
}
`,
      solution: cc`#include <cmath>

// How much of their full effect the planes have, from 0 to 1. speed is in m/s and never negative.
double authority(double speed) {
  double a = speed * speed / 1.6;
  if (a > 1) {
    a = 1;
  }
  return a;
}

// Steady pitch in degrees. Positive is nose up.
// planes is from -1 to 1. Positive raises the nose. Full planes with full authority give 14.
double pitchFrom(double speed, double planes) {
  return 14 * planes * authority(speed);
}

// How fast the depth changes, in m/s. Positive means going deeper. pitch is in degrees.
double depthRate(double speed, double pitch) {
  double radians = pitch * 3.14159265358979 / 180;
  return -speed * std::sin(radians);
}

// Depth in metres after holding the planes still for this many seconds.
double depthAfter(double start, double speed, double planes, double seconds) {
  return start + depthRate(speed, pitchFrom(speed, planes)) * seconds;
}
`,
      harness: cc`#include "check.hpp"
#include "planes.cpp"

int main() {
  using namespace masc;
  // A simple teaching model. The pitch settles at once, and there is no spare buoyancy.
  for (int t = 0; t <= 60; t += 5) row(t, depthAfter(10, 1.2, -0.5, t), depthAfter(10, 0.6, -0.5, t));
  auto two = [](double v) { return text(std::round(v * 100) / 100 + 0.0); };
  double fast = depthAfter(10, 1.2, -0.5, 60), slow = depthAfter(10, 0.6, -0.5, 60);
  std::cout << "Planes at -0.5, which lowers the nose. Start at 10 m\n0.6 m/s: pitch " << two(pitchFrom(0.6, -0.5)) << " degrees, depth after 60 s " << two(slow) << " m\n1.2 m/s: pitch " << two(pitchFrom(1.2, -0.5)) << " degrees, depth after 60 s " << two(fast) << " m\n";
  say("After 60 s Nautilus is at " + two(slow) + " m at 0.6 m/s and at " + two(fast) + " m at 1.2 m/s. It started at 10 m.");
  if (!submitting()) return 0;
  expect("Pitch at 0.6 m/s", pitchFrom(0.6, -0.5), -1.575, " degrees", "Multiply by authority(speed). It is 0.225 here.");
  expect("Pitch at 1.2 m/s", pitchFrom(1.2, 0.4), 5.04, " degrees", "Multiply by authority(speed). Positive planes raise the nose.");
  expect("Planes do nothing at rest", pitchFrom(0, 1), 0, " degrees", "With no speed there is no authority.");
  // A tighter tolerance than expect uses, because these rates are small.
  auto rate = [&](const std::string& name, double speed, double pitch, double want, const std::string& advice) {
    double got = depthRate(speed, pitch);
    check(name, nearly(got, want, 0.0005), text(got + 0.0) + " m/s, expected " + text(want) + " m/s", advice);
  };
  rate("Nose down goes deeper", 1.2, -6.3, 0.131682, "Depth is positive down, so this should be positive. Change the sign.");
  rate("Nose up goes shallower", 2, 10, -0.347296, "Nose up should make the depth fall.");
  rate("Level keeps its depth", 1.5, 0, 0, "With no pitch the depth should not change.");
  double gentle = slow - 10, steep = fast - 10;
  check("Twice the speed dives about eight times as fast", gentle > 0 && steep / gentle > 7.5 && steep / gentle < 8.5, two(gentle) + " m and " + two(steep) + " m in 60 s", "Speed counts three times here. Twice in the pitch and once along the slope.");
}
`,
    },
  },
  {
    id: 'masc-069',
    will: 'You’ll work out the current from where Nautilus points and where it really goes.',
    matters: 'This matters because Nautilus gets no GPS fix under water, so it has to measure the current before it dives.',
    minutes: '10–15',
    needs: ['masc-052', 'masc-053', 'masc-054'],
    success: 'The current is right in both parts, and the drift angle is right when it crosses north.',
    watch: 'DR marks the position predicted from motion through the water. Which two properties of the tide move that mark to the estimated position?',
    after: 'Set is the direction the water moves towards. Drift is its speed. At 3 knots towards 110°, the tide moves a boat 1.5 nautical miles in half an hour. In the exercise, work backwards in metres per second. Subtract the through-water velocity from the ground velocity to find the current.',
    explain: [
      'Nautilus has two velocities. Its velocity through the water comes from its heading and its speed sensor. Its velocity over the ground is what GPS shows at the surface. In still water they are the same.',
      'The difference is the current. Take the water velocity away from the ground velocity, east from east and north from north. You have already added a current to a velocity. This is the same sum turned round.',
      'Suppose Nautilus heads 350° at 1.2 m/s. Through the water that is −0.21 m/s east and 1.18 north. GPS says 0.29 east and 1.18 north. The current is 0.5 m/s, flowing east.',
      'So it points to 350° and travels towards 14°. The angle between them is the drift angle, +24° here. Positive is to starboard. It crosses north, so wrap it.',
      'Dead reckoning uses only heading and speed. In this current it is wrong by 50 m after 100 s. Adding the current gives the estimated position.',
      'This assumes a steady current and good sensors. A compass error would look like a current too.',
    ],
    equation: ['\\vec v_{\\rm current}=\\vec v_{\\rm ground}-\\vec v_{\\rm water}', 'The current equals velocity over the ground minus velocity through the water.'],
    predict: {
      ask: 'Nautilus heads north at 1.5 m/s through the water. GPS shows it going north at 1.1 m/s. What is the current?',
      choices: [
        { text: '0.4 m/s towards the north', why: 'That current would help, and GPS would show 1.9 m/s.' },
        { text: '0.4 m/s towards the south', right: true, why: 'Yes. 1.1 − 1.5 is −0.4, and negative north is south.' },
        { text: '2.6 m/s towards the north', why: 'That adds the two velocities. You need the difference between them.' },
      ],
    },
    steps: [
      'Press Run. The current flows east, but the starter says it flows west. The estimated position ends up a long way from GPS.',
      'Fix the subtraction in `currentFrom`. The two lines on the chart should meet.',
      'The drift angle should be about 24°. Fix `driftAngle` so it takes the short way across north.',
      'Submit. It is tested with currents from several directions and in still water.',
    ],
    hints: [
      'Ask what you would add to the water velocity to get the ground velocity.',
      'You have wrapped an angle before, when Nautilus turned across north.',
      '`c.east = ground.east - water.east;` and `return std::remainder(course - heading, 360);`',
    ],
    cause: { text: 'If the drift angle is near −336, it went the long way round. Go back to', lesson: 'masc-052' },
    gained: 'Nautilus can now measure the current at the surface and use it under water.',
    task: {
      kind: 'code',
      file: 'drift.cpp',
      plot: { x: 'Seconds', y: 'Metres east', lines: ['Estimated position', 'GPS'] },
      starter: cc`#include <cmath>

// Metres per second.
struct Velocity {
  double east = 0;
  double north = 0;
};

// Velocity through the water, from the heading in degrees and the speed sensor in m/s.
Velocity throughWater(double heading, double speed) {
  double h = heading * 3.14159265358979 / 180;
  Velocity v;
  v.east = speed * std::sin(h);
  v.north = speed * std::cos(h);
  return v;
}

// The current, as the velocity of the water over the ground.
Velocity currentFrom(Velocity ground, Velocity water) {
  Velocity c;
  c.east = water.east - ground.east;
  c.north = water.north - ground.north;
  return c;
}

// Angle from where Nautilus points to where it goes, in degrees.
// From -180 to 180. Positive is to starboard.
double driftAngle(Velocity ground, double heading) {
  double course = std::atan2(ground.east, ground.north) * 180 / 3.14159265358979;
  return course - heading;
}
`,
      solution: cc`#include <cmath>

// Metres per second.
struct Velocity {
  double east = 0;
  double north = 0;
};

// Velocity through the water, from the heading in degrees and the speed sensor in m/s.
Velocity throughWater(double heading, double speed) {
  double h = heading * 3.14159265358979 / 180;
  Velocity v;
  v.east = speed * std::sin(h);
  v.north = speed * std::cos(h);
  return v;
}

// The current, as the velocity of the water over the ground.
Velocity currentFrom(Velocity ground, Velocity water) {
  Velocity c;
  c.east = ground.east - water.east;
  c.north = ground.north - water.north;
  return c;
}

// Angle from where Nautilus points to where it goes, in degrees.
// From -180 to 180. Positive is to starboard.
double driftAngle(Velocity ground, double heading) {
  double course = std::atan2(ground.east, ground.north) * 180 / 3.14159265358979;
  return std::remainder(course - heading, 360);
}
`,
      harness: cc`#include "check.hpp"
#include "drift.cpp"

static Velocity make(double east, double north) {
  Velocity v;
  v.east = east;
  v.north = north;
  return v;
}
static double two(double v) { return std::round(v * 100) / 100 + 0.0; }
static std::string tell(const Velocity& v) { return masc::text(two(v.east)) + " m/s east, " + masc::text(two(v.north)) + " m/s north"; }
int main() {
  using namespace masc;
  // Heading 350 at 1.2 m/s in a steady current of 0.5 m/s east.
  Velocity water = throughWater(350, 1.2), ground = make(0.291622, 1.181769), current = currentFrom(ground, water);
  for (int t = 0; t <= 100; t += 10) row(t, (water.east + current.east) * t, ground.east * t);
  double gap = 100 * std::hypot(water.east + current.east - ground.east, water.north + current.north - ground.north);
  std::cout << "Heading 350 at 1.2 m/s\nThrough the water: " << tell(water) << "\nGPS: " << tell(ground) << "\nCurrent: " << tell(current) << "\nDrift angle: " << two(driftAngle(ground, 350)) << " degrees\n";
  say("After 100 s your estimated position is " + text(std::round(gap * 10) / 10) + " m from the GPS position.");
  if (!submitting()) return 0;
  auto finds = [](const std::string& name, Velocity ground, double heading, double speed, double east, double north, const std::string& advice) {
    Velocity c = currentFrom(ground, throughWater(heading, speed));
    check(name, nearly(c.east, east) && nearly(c.north, north), tell(c), advice);
  };
  finds("A current from the side", make(0.291622, 1.181769), 350, 1.2, 0.5, 0, "Take the water velocity away from the ground velocity.");
  finds("A current against Nautilus", make(0, 1.1), 0, 1.5, 0, -0.4, "It should flow south. Ground minus water, for the north part too.");
  finds("A current towards the south west", make(1, -0.2), 90, 1.5, -0.5, -0.2, "Ground minus water, for both parts.");
  finds("Still water", make(-1, 0), 270, 1, 0, 0, "If the two velocities match, there is no current.");
  auto drifts = [](const std::string& name, Velocity ground, double heading, double want, const std::string& advice) {
    double got = driftAngle(ground, heading);
    check(name, nearly(got, want), text(two(got)) + " degrees, expected " + text(two(want)) + " degrees", advice);
  };
  drifts("Set to starboard across north", make(0.291622, 1.181769), 350, 23.8622, "Take the short way across north, as you did for turns.");
  drifts("Set to port across north", make(-0.5, 1.5), 10, -28.4349, "Take the short way across north, as you did for turns.");
  drifts("Set to port going south", make(-0.173648, -0.984808), 200, -10, "atan2 gives a negative angle to the west. Remove whole circles from the difference.");
  drifts("Set to port away from north", make(1.5, 0.5), 90, -18.4349, "Course minus heading. It goes north of east here, so this is to port.");
  drifts("No drift", make(0, -1.2), 180, 0, "It goes where it points, so the angle is 0.");
}
`,
    },
  },
  {
    id: 'masc-070',
    will: 'You’ll estimate the turning diameter of Nautilus from a recorded heading and speed.',
    matters: 'This matters because Nautilus needs to know how much room a turn takes before it goes near a wall.',
    minutes: '15–20',
    needs: ['masc-051', 'masc-052', 'masc-067'],
    success: 'The diameter is right for turns to port and starboard, across north and over more than one circle.',
    watch: 'How far has the heading changed when the tactical diameter is measured?',
    after: 'The video measures its diameters from positions. Nautilus has no GPS under water, so you’ll find the final diameter from heading and speed.',
    explain: [
      'Hold the rudder over and Nautilus settles into a circle. Its diameter tells you how much room a turn needs.',
      'In a steady turn the path is an arc. The length of an arc is radius × angle, with the angle in radians. So the radius is the distance divided by the angle, and the diameter is twice that.',
      'Distance is speed × time. At 1.5 m/s for 20 s, Nautilus covers 30 m. If the heading turned 300° in that time, which is 5.24 radians, the radius is 5.73 m and the diameter is 11.5 m.',
      'Add the turn up in pieces, from one reading to the next. Take each piece the short way round. Without that, a step from 355° to 10° counts as −345° instead of +15°. Each piece must be less than half a circle, so record often enough.',
      'A turn to port adds up to a negative angle. A diameter is a length, so remove the sign.',
      'This assumes a steady speed, and a log that starts after the turn has settled. It gives the circle through the water. A current would stretch the track over the seabed.',
    ],
    equation: ['D=\\frac{2\\,v\\,t}{|\\Delta\\psi|}', 'Diameter D equals twice the speed v times the time t, divided by the size of the heading change delta psi in radians.'],
    predict: {
      ask: 'Nautilus keeps the same speed but turns twice as fast. What happens to its turning diameter?',
      choices: [
        { text: 'It doubles', why: 'A faster turn closes the circle sooner, so it covers less distance on the way round.' },
        { text: 'It halves', right: true, why: 'Yes. It covers half the distance for the same angle.' },
        { text: 'It stays the same', why: 'That happens if speed and turn rate both double. Here only the turn rate changed.' },
      ],
    },
    steps: [
      'Press Run. The chart shows the track of a real circle in the model. Compare its width with the diameter from the starter.',
      'Fix the loop so each change of heading goes the short way round.',
      'Fix the last line. It should give a diameter, and it should never be negative.',
      'Submit. It is tested to port, over several circles and on a straight line.',
    ],
    hints: [
      'The log crosses north once, and that one step spoils the total.',
      'Use `std::remainder` with 360 on each difference. Then the diameter is twice the radius.',
      '`turned = turned + std::remainder(heading[i] - heading[i - 1], 360);` and `return 2 * distance / std::fabs(radians);`',
    ],
    cause: { text: 'If only logs that cross north fail, a step is going the long way round. Go back to', lesson: 'masc-052' },
    gained: 'Nautilus now knows how much room it needs to turn.',
    task: {
      kind: 'code',
      file: 'circle.cpp',
      plot: { x: 'Metres east', y: 'Metres north', lines: ['Track of Nautilus'] },
      starter: cc`#include <cmath>
#include <vector>

// Turning diameter in metres, from a log of a steady turn.
// heading is in degrees, one reading every step seconds. speed is in m/s and steady.
// Returns 0 if there are fewer than two readings, or if the heading never changes.
double turningDiameter(std::vector<double> heading, double speed, double step) {
  if (heading.size() < 2) {
    return 0;
  }
  double turned = 0;   // degrees
  for (int i = 1; i < (int)heading.size(); i++) {
    turned = turned + (heading[i] - heading[i - 1]);
  }
  if (turned == 0) {
    return 0;
  }
  double radians = turned * 3.14159265358979 / 180;
  double distance = speed * step * (heading.size() - 1);
  return distance / radians;
}
`,
      solution: cc`#include <cmath>
#include <vector>

// Turning diameter in metres, from a log of a steady turn.
// heading is in degrees, one reading every step seconds. speed is in m/s and steady.
// Returns 0 if there are fewer than two readings, or if the heading never changes.
double turningDiameter(std::vector<double> heading, double speed, double step) {
  if (heading.size() < 2) {
    return 0;
  }
  double turned = 0;   // degrees
  for (int i = 1; i < (int)heading.size(); i++) {
    turned = turned + std::remainder(heading[i] - heading[i - 1], 360);
  }
  if (turned == 0) {
    return 0;
  }
  double radians = turned * 3.14159265358979 / 180;
  double distance = speed * step * (heading.size() - 1);
  return 2 * distance / std::fabs(radians);
}
`,
      harness: cc`#include "check.hpp"
#include "circle.cpp"

// A simple teaching model of a settled turn. The turn rate is steady, in degrees per second.
static std::vector<double> turn(double start, double rate, int readings, double step) {
  std::vector<double> log;
  for (int i = 0; i < readings; ++i) {
    double h = std::fmod(start + rate * step * i, 360);
    log.push_back(h < 0 ? h + 360 : h);
  }
  return log;
}
int main() {
  using namespace masc;
  std::vector<double> log = turn(280, 15, 21, 1);
  double radius = 1.5 / (15 / 57.29577951), low = 1e9, high = -1e9;
  for (int i = 0; i <= 72; ++i) {
    double h = (280 + 5 * i) / 57.29577951, east = radius * (std::cos(280 / 57.29577951) - std::cos(h));
    double north = radius * (std::sin(h) - std::sin(280 / 57.29577951));
    row(east, north, north);
    low = std::min(low, east);
    high = std::max(high, east);
  }
  auto tenth = [](double v) { return text(std::round(v * 10) / 10 + 0.0); };
  double got = turningDiameter(log, 1.5, 1);
  std::cout << "1.5 m/s for 20 s. Heading from " << log.front() << " to " << log.back() << " degrees, to starboard, across north\nYour diameter: " << tenth(got) << " m\n";
  say("The track is " + tenth(high - low) + " m across and your estimate is " + tenth(got) + " m. The two axes have different scales, so the circle looks stretched.");
  if (!submitting()) return 0;
  auto test = [](const std::string& name, const std::vector<double>& log, double speed, double step, double want, const std::string& advice) {
    double d = turningDiameter(log, speed, step);
    check(name, nearly(d, want, 0.05), text(d) + " m, expected " + text(want) + " m", advice);
  };
  test("A turn to starboard across north", log, 1.5, 1, 11.4592, "Take each change of heading the short way round, then double the radius.");
  test("A turn that misses north", turn(20, 10, 16, 2), 1, 2, 11.4592, "The diameter is twice the radius.");
  test("A turn to port", turn(90, -10, 31, 0.5), 1.2, 0.5, 13.751, "The total is negative. A diameter is not, so use std::fabs.");
  test("Two and a half circles", turn(0, 30, 31, 1), 2, 1, 7.63944, "Add every piece. The first and last headings are not enough.");
  test("A straight line", {45, 45, 45, 45}, 1.5, 1, 0, "If the heading never changes, return 0.");
  test("One reading", {45}, 1.5, 1, 0, "One reading shows no turn, so return 0.");
}
`,
    },
  },
  {
    id: 'masc-071',
    will: 'You’ll stop the motor, log how Nautilus slows down and work out its drag from that.',
    matters: 'This matters because you can measure the drag of a real hull this way, with nothing but a speed log.',
    minutes: '15–20',
    needs: ['masc-057', 'masc-064', 'masc-065'],
    success: 'Your estimate of k is within 5% for different hulls and masses, and the drag coefficient follows from it.',
    watch: 'How does the car slow down when the engine stops driving it, and which force is treated as constant?',
    after: 'Tyre resistance is approximately constant in this model. Fluid drag changes with speed. In the tank you will estimate drag from the way Nautilus slows down after the thrust stops.',
    explain: [
      'In a coast-down test you reach a steady speed, cut the motor and log the speed. Only drag is left, so the slowing tells you how big the drag is.',
      'Newton’s second law gives the force. Drag equals mass × deceleration. Use the mass plus the added mass, 132 kg for Nautilus, because the water around it has to slow down too.',
      'Take two readings in a row. From 2.40 to 2.16 m/s in 0.25 s is a deceleration of 0.96 m/s². The drag is 132 × 0.96, about 127 N. The speed halfway is 2.28 m/s. Drag is k × speed², so k is 127 ÷ 2.28², about 24.',
      'Do this for every pair and average the answers. Leave out pairs slower than 0.2 m/s. The drag there is too small to measure, and at rest you would divide by zero.',
      'To compare hulls of different sizes, turn k into a drag coefficient. It is 2k divided by density × frontal area, and it has no unit.',
      'The log here is perfect. Real ones are noisy, so repeat the test in both directions.',
    ],
    equation: [
      'k=\\frac{m\\,(v_1-v_2)}{\\Delta t\\,\\bar v^2},\\qquad C_d=\\frac{2k}{\\rho A}',
      'k equals mass times the drop in speed, divided by the time step times the average speed squared. The drag coefficient equals two k over density rho times frontal area A.',
    ],
    predict: {
      ask: 'You cut the motor at 2 m/s. How does the speed fall?',
      choices: [
        { text: 'In a straight line to zero', why: 'That needs a constant force, such as the tyres in the video. Drag gets weaker as Nautilus slows.' },
        { text: 'Quickly at first, then more and more slowly', right: true, why: 'Yes. Drag falls with the square of speed, so the slowing fades.' },
        { text: 'Slowly at first, then quickly', why: 'Drag is strongest at the start, when the speed is highest.' },
      ],
    },
    steps: [
      'Press Run. The chart compares the log with a model that uses your k. The two lines should lie on top of each other.',
      'Fix the line in `dragFrom` that divides by the speed. Drag depends on the square of speed.',
      'Fix `dragCoefficient`, using the formula above.',
      'Submit. It is tested with other hulls, another mass and a vehicle that never moves.',
    ],
    hints: [
      'k is force divided by speed squared. The starter divides by speed once.',
      'Put brackets round middle × middle, so you divide by the whole of it.',
      '`total = total + mass * slowing / (middle * middle);` and `return 2 * k / (density * area);`',
    ],
    cause: { text: 'If k is close at 1 m/s and wrong at other speeds, the speed is not squared. Go back to', lesson: 'masc-065' },
    gained: 'Nautilus’s drag is now a number you measured, not one you were given.',
    task: {
      kind: 'code',
      file: 'coast.cpp',
      plot: { x: 'Seconds after the motor stops', y: 'Speed, m/s', lines: ['Model with your k', 'Log'] },
      starter: cc`#include <vector>

// Estimates k, where drag = k * speed * speed, from a log of a coast-down.
// speed is in m/s, one reading every step seconds. mass is in kg and includes the added mass.
// Returns 0 if no pair of readings is fast enough to use.
double dragFrom(std::vector<double> speed, double step, double mass) {
  double total = 0;
  int used = 0;
  for (int i = 1; i < (int)speed.size(); i++) {
    double slowing = (speed[i - 1] - speed[i]) / step;   // m/s in each second
    double middle = (speed[i - 1] + speed[i]) / 2;       // speed halfway
    if (middle > 0.2) {
      total = total + mass * slowing / middle;
      used = used + 1;
    }
  }
  if (used == 0) {
    return 0;
  }
  return total / used;
}

// Drag coefficient, which has no unit. density is in kg per cubic metre, area in square metres.
double dragCoefficient(double k, double density, double area) {
  return k / (density * area);
}
`,
      solution: cc`#include <vector>

// Estimates k, where drag = k * speed * speed, from a log of a coast-down.
// speed is in m/s, one reading every step seconds. mass is in kg and includes the added mass.
// Returns 0 if no pair of readings is fast enough to use.
double dragFrom(std::vector<double> speed, double step, double mass) {
  double total = 0;
  int used = 0;
  for (int i = 1; i < (int)speed.size(); i++) {
    double slowing = (speed[i - 1] - speed[i]) / step;   // m/s in each second
    double middle = (speed[i - 1] + speed[i]) / 2;       // speed halfway
    if (middle > 0.2) {
      total = total + mass * slowing / (middle * middle);
      used = used + 1;
    }
  }
  if (used == 0) {
    return 0;
  }
  return total / used;
}

// Drag coefficient, which has no unit. density is in kg per cubic metre, area in square metres.
double dragCoefficient(double k, double density, double area) {
  return 2 * k / (density * area);
}
`,
      harness: cc`#include "check.hpp"
#include "coast.cpp"

// A simple teaching model. Drag is the only force, so the speed has an exact formula.
static double coast(double start, double k, double mass, double t) { return start / (1 + k * start * t / mass); }
static std::vector<double> record(double start, double k, double mass, double seconds) {
  std::vector<double> log;
  for (int i = 0; i * 0.25 <= seconds; ++i) log.push_back(coast(start, k, mass, i * 0.25));
  return log;
}
int main() {
  using namespace masc;
  std::vector<double> log = record(2.4, 24, 132, 5);
  double k = dragFrom(log, 0.25, 132), gap = 0;
  for (size_t i = 0; i < log.size(); ++i) {
    double model = coast(2.4, k, 132, i * 0.25);
    row(i * 0.25, model, log[i]);
    gap = std::max(gap, std::fabs(model - log[i]));
  }
  auto two = [](double v) { return text(std::round(v * 100) / 100); };
  std::cout << "Mass with added mass: 132 kg. Frontal area 0.0707 m2\nSpeed from " << two(log.front()) << " to " << two(log.back()) << " m/s in 5 s\nYour k: " << two(k) << "\nYour drag coefficient: " << two(dragCoefficient(k, 1025, 0.0707)) << '\n';
  say("With your k of " + two(k) + " the model is at most " + two(gap) + " m/s away from the log.");
  if (!submitting()) return 0;
  auto test = [](const std::string& name, const std::vector<double>& log, double mass, double want, const std::string& advice) {
    double got = dragFrom(log, 0.25, mass);
    check(name, nearly(got, want, 0.05 * want + 1e-9), text(got) + ", expected about " + text(want), advice);
  };
  test("The Nautilus log", log, 132, 24, "Divide by the speed squared, with brackets round it.");
  test("A hull with more drag", record(2, 40, 132, 2), 132, 40, "Divide by the speed squared, with brackets round it.");
  test("A heavier vehicle", record(2.5, 30, 200, 5), 200, 30, "Use the mass you were given.");
  test("A vehicle that never moves", {0, 0, 0, 0}, 132, 0, "Keep the test for slow pairs, so nothing divides by zero.");
  test("One reading", {2}, 132, 0, "One reading has no pair, so return 0.");
  expect("Drag coefficient of Nautilus", dragCoefficient(24, 1025, 0.0707), 0.662367, "", "Twice k, divided by density times area.");
  expect("Drag coefficient in fresh water", dragCoefficient(40, 1000, 0.1), 0.8, "", "Use the density and area you were given.");
}
`,
    },
  },
  {
    id: 'masc-072',
    will: 'You’ll match your model to a reference run, then say how good the match is and where it stops being valid.',
    matters: 'This matters because a model is useful only if you know its error and the range it was tested in.',
    minutes: '20–30',
    needs: ['masc-060', 'masc-066', 'masc-071'],
    success: 'You find the drag that fits best, report the error in m/s, and refuse speeds the run never tested.',
    watch: 'This clip has no captions, so nobody has checked what is said in it. What can you see the simulated vehicle do, and what would you log to compare it with Nautilus?',
    after: 'The clip’s title names a simulator for underwater vehicles. You do not need it for the task. Your reference run comes from a slightly more detailed model of Nautilus, not from a real vehicle.',
    explain: [
      'Nautilus now carries a camera frame, so its drag has changed. You have a reference run of its speed from rest with 120 N of thrust. Find the k that makes your model match it.',
      'First you need one number for the whole run. Square each gap between model and reference, average the squares, then take the square root. This is the root mean square error, or RMS. It is in m/s. Gaps of 0.3, −0.4 and 0 give 0.29. A plain average gives −0.03, because high and low cancel.',
      'Then try every k from 10 to 60 and keep the one with the smallest RMS. This is a parameter search.',
      'The best fit still leaves an error. The reference includes the lag of the propeller shaft, and your model does not. No value of k can make up for that, and the search raises k a little to hide it.',
      'State the limits with the result. This run tested speeds from 0 to about 2 m/s, going ahead in a straight line, with one thrust. It says nothing about going astern, turning or currents. So the last function refuses any speed outside the run.',
    ],
    equation: ['{\\rm RMS}=\\sqrt{\\frac{1}{n}\\sum_{i=1}^{n}\\left(v_{{\\rm model},i}-v_{{\\rm ref},i}\\right)^2}', 'RMS error is the square root of the average of the squared differences between model and reference.'],
    predict: {
      ask: 'A model reads 0.3 m/s too high for half the run and 0.3 m/s too low for the other half. What does the plain average of the gaps say?',
      choices: [
        { text: '0.3 m/s', why: 'That is the RMS. The plain average adds +0.3 and −0.3, and they cancel.' },
        { text: '0 m/s', right: true, why: 'Yes. It looks perfect although the model is always wrong. That is why you square the gaps.' },
        { text: '0.6 m/s', why: 'That is the distance between the two gaps. An average cannot be larger than both of them.' },
      ],
    },
    steps: [
      'Press Run. The chart compares the reference with your best match. The starter never searches, so k stays at 10.',
      'Fix `rmsError`. Square each gap, then take the square root of the average.',
      'Complete `bestDrag` with a loop over k. Call `run` and `rmsError` for each value and keep the best.',
      'Complete `insideTest`, then submit. Write down k, the error and two things the run did not test.',
    ],
    hints: [
      'Start with `rmsError`. The search cannot work until the error does.',
      'For the search, keep two variables, the smallest error so far and the k that gave it. Start them with k = 10. For `insideTest`, find the slowest and fastest reference speeds first.',
      '`for (int k = 11; k <= 60; k++) { double error = rmsError(reference, run(thrust, mass, k, (int)reference.size(), step)); if (error < smallest) { smallest = error; best = k; } }`',
    ],
    cause: { text: 'If the search always picks the largest k, negative gaps are still cancelling or counting as small. Go back to', lesson: 'masc-060' },
    gained: 'You have a Nautilus model with a measured error and stated limits. The control lessons build on it.',
    task: {
      kind: 'code',
      file: 'match.cpp',
      plot: { x: 'Seconds', y: 'Speed, m/s', lines: ['Your best match', 'Reference'] },
      starter: cc`#include <cmath>
#include <vector>

// Your model. Speed from rest in m/s, one value every step seconds.
// thrust is in newtons, mass in kg with added mass, k in newtons for each (m/s) squared.
std::vector<double> run(double thrust, double mass, double k, int count, double step) {
  std::vector<double> speeds;
  double speed = 0;
  for (int i = 0; i < count; i++) {
    speeds.push_back(speed);
    speed = speed + step * (thrust - k * speed * std::fabs(speed)) / mass;
  }
  return speeds;
}

// Root mean square error in m/s. Both lists have the same length and are not empty.
double rmsError(std::vector<double> reference, std::vector<double> model) {
  double total = 0;
  for (int i = 0; i < (int)reference.size(); i++) {
    double gap = model[i] - reference[i];
    total = total + gap;
  }
  return total / reference.size();
}

// The whole number k, from 10 to 60, that gives the smallest error.
double bestDrag(std::vector<double> reference, double thrust, double mass, double step) {
  int best = 10;
  return best;
}

// True if the reference run covered this speed, from its slowest to its fastest.
bool insideTest(double speed, std::vector<double> reference) {
  return true;
}
`,
      solution: cc`#include <cmath>
#include <vector>

// Your model. Speed from rest in m/s, one value every step seconds.
// thrust is in newtons, mass in kg with added mass, k in newtons for each (m/s) squared.
std::vector<double> run(double thrust, double mass, double k, int count, double step) {
  std::vector<double> speeds;
  double speed = 0;
  for (int i = 0; i < count; i++) {
    speeds.push_back(speed);
    speed = speed + step * (thrust - k * speed * std::fabs(speed)) / mass;
  }
  return speeds;
}

// Root mean square error in m/s. Both lists have the same length and are not empty.
double rmsError(std::vector<double> reference, std::vector<double> model) {
  double total = 0;
  for (int i = 0; i < (int)reference.size(); i++) {
    double gap = model[i] - reference[i];
    total = total + gap * gap;
  }
  return std::sqrt(total / reference.size());
}

// The whole number k, from 10 to 60, that gives the smallest error.
double bestDrag(std::vector<double> reference, double thrust, double mass, double step) {
  int count = (int)reference.size();
  int best = 10;
  double smallest = rmsError(reference, run(thrust, mass, 10, count, step));
  for (int k = 11; k <= 60; k++) {
    double error = rmsError(reference, run(thrust, mass, k, count, step));
    if (error < smallest) {
      smallest = error;
      best = k;
    }
  }
  return best;
}

// True if the reference run covered this speed, from its slowest to its fastest.
bool insideTest(double speed, std::vector<double> reference) {
  double slowest = reference[0];
  double fastest = reference[0];
  for (int i = 1; i < (int)reference.size(); i++) {
    if (reference[i] < slowest) {
      slowest = reference[i];
    }
    if (reference[i] > fastest) {
      fastest = reference[i];
    }
  }
  return speed >= slowest && speed <= fastest;
}
`,
      harness: cc`#include "check.hpp"
#include "match.cpp"

// The reference is a simple teaching model too, not a real vehicle. It has small steps and a 0.4 s shaft lag,
// which the student's model leaves out.
static std::vector<double> recorded(double k) {
  std::vector<double> log;
  double speed = 0, thrust = 0;
  for (int i = 0; i <= 60; ++i) {
    log.push_back(speed);
    for (int j = 0; j < 25; ++j) {
      thrust += 0.01 * (120 - thrust) / 0.4;
      speed += 0.01 * (thrust - k * speed * std::fabs(speed)) / 132;
    }
  }
  return log;
}
// A run of the student's model with a known k, made here so the answer is certain.
static std::vector<double> clean(double thrust, double k) {
  std::vector<double> log;
  double speed = 0;
  for (int i = 0; i < 60; ++i) {
    log.push_back(speed);
    speed += 0.25 * (thrust - k * speed * std::fabs(speed)) / 132;
  }
  return log;
}
int main() {
  using namespace masc;
  std::vector<double> reference = recorded(31);
  double k = bestDrag(reference, 120, 132, 0.25);
  std::vector<double> match = run(120, 132, k, (int)reference.size(), 0.25);
  for (size_t i = 0; i < reference.size() && i < match.size(); ++i) row(i * 0.25, match[i], reference[i]);
  auto milli = [](double v) { return text(std::round(v * 1000) / 1000); };
  double error = rmsError(reference, match);
  std::cout << "Best k: " << k << "\nRMS error: " << milli(error) << " m/s\nTested from " << milli(reference.front()) << " to " << milli(reference.back()) << " m/s, ahead only, at one thrust\n3 m/s covered by the test: " << (insideTest(3, reference) ? "yes" : "no") << '\n';
  say("Your best k is " + text(k) + " and your error is " + milli(error) + " m/s.");
  if (!submitting()) return 0;
  expect("RMS of mixed gaps", rmsError({1, 2, 3}, {1.3, 1.6, 3}), 0.288675, " m/s", "Square each gap before you add it, then take the square root of the average.");
  expect("RMS when the model reads low", rmsError({2, 2}, {1.5, 1.5}), 0.5, " m/s", "An error is never negative. Square the gaps.");
  expect("RMS of a perfect match", rmsError({0, 1}, {0, 1}), 0, " m/s", "With no gaps the error is 0.");
  auto finds = [](const std::string& name, double thrust, double want) {
    double got = bestDrag(clean(thrust, want), thrust, 132, 0.25);
    expect(name, got, want, "", "Try every whole k from 10 to 60 and keep the one with the smallest error.");
  };
  finds("Finds a k of 18", 80, 18);
  finds("Finds a k of 45", 150, 45);
  finds("Finds the last k, 60", 100, 60);
  check("Matches the reference run", nearly(k, 32, 1), "k is " + text(k) + ", expected 31 to 33", "Keep the k with the smallest error. Check rmsError first.");
  check("A speed in the tested range", insideTest(1, reference) && insideTest(0, reference), insideTest(1, reference) ? "1 m/s is covered" : "1 m/s is refused", "The run goes from 0 to about 2 m/s, and both ends count.");
  check("Faster than the run", !insideTest(3, reference), insideTest(3, reference) ? "3 m/s is covered" : "3 m/s is refused", "The run never reached 3 m/s, so it cannot support a claim about it.");
  check("Going astern", !insideTest(-0.5, reference), insideTest(-0.5, reference) ? "-0.5 m/s is covered" : "-0.5 m/s is refused", "The run only went ahead. Test the slowest speed as well.");
  check("A run that slows down", insideTest(1.5, {2, 1.6, 1.2}) && !insideTest(1, {2, 1.6, 1.2}), insideTest(1.5, {2, 1.6, 1.2}) ? "1.5 m/s is covered" : "1.5 m/s is refused", "The fastest speed may come first. Look through the whole list.");
}
`,
    },
  },
]
