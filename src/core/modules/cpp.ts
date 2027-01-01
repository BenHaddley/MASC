// Module 2, C++ for Nautilus. Lessons 19 to 38, apart from l2, which is in lessons.ts.
import type { CoreLesson } from '../lessons.ts'
const cc = String.raw
export const cpp: CoreLesson[] = [
  {
    id: 'masc-019',
    will: 'You’ll build a program that reports which vehicle it is running on.',
    matters: 'This matters because a log that does not name its vehicle is hard to trust later.',
    minutes: '5–10',
    needs: ['bench'],
    success: 'Your program builds and prints the vehicle ID and status on separate lines.',
    watch: 'Which line tells the processor to print, and which lines are only for people?',
    after: 'The video prints a greeting. Yours prints the ID painted on Nautilus.',
    explain: [
      'C++ is compiled. You write text, the compiler checks it and turns it into instructions, and only then does anything run. If the text breaks a rule, nothing runs and you get an error that names the file and line.',
      'Every program starts at main. The lines between its curly braces run from top to bottom. Most of them end with a semicolon.',
      '`std::cout` is the screen. The << arrows send something to it, such as words inside double quotes. The two characters \\n start a new line. Without them, the next output carries on along the same line.',
      'The line `#include <iostream>` brings in the tools for printing. Anything after // is a comment. The compiler skips it.',
      'You have seen this before with radios. A station gives its callsign first, so the listener knows whose message it is.',
    ],
    predict: {
      ask: 'You print "Vehicle" and then "Status", with no \\n in either. What appears?',
      choices: [
        { text: 'Two lines', why: 'Each cout line carries on from where the last one stopped. Only \\n starts a new line.' },
        { text: 'VehicleStatus on one line', right: true, why: 'Yes. Nothing told the screen to start a new line.' },
        { text: 'A compiler error', why: 'The code is valid. It builds, but the output is hard to read.' },
      ],
    },
    steps: [
      'Press Run and read the output.',
      'Change it to print Vehicle: MASC-01, then add a second line that prints Status: ready.',
      'Delete one semicolon and press Run. Find the line number in the error, then put it back.',
      'Submit.',
    ],
    hints: [
      'Copy the whole cout line, paste it underneath, then change the words in quotes.',
      'Each piece of text needs \\n just before the closing quote.',
      '`std::cout << "Status: ready\\n";` prints the second line.',
    ],
    cause: { text: 'If it will not build, read the first error only and look at the line above it too. For what the compiler and linker do, go back to', lesson: 'bench' },
    gained: 'Nautilus can now say who it is and whether it is ready.',
    task: {
      kind: 'code',
      file: 'hello.cpp',
      starter: cc`#include <iostream>

// Every C++ program starts at main.
int main() {
  std::cout << "Vehicle: unknown\n";
  return 0;
}
`,
      solution: cc`#include <iostream>

// Every C++ program starts at main.
int main() {
  std::cout << "Vehicle: MASC-01\n";
  std::cout << "Status: ready\n";
  return 0;
}
`,
      harness: cc`#include "check.hpp"
// Your main is renamed here so the checks can run it and read what it prints.
#define main studentMain
#include "hello.cpp"
#undef main

int main() {
  using namespace masc;
  std::string out = printed([] { studentMain(); });
  std::cout << out;
  if (!submitting()) return 0;
  std::istringstream lines(out);
  std::vector<std::string> all;
  for (std::string s; std::getline(lines, s);) if (!s.empty()) all.push_back(tidy(s));
  auto line = [&](const std::string& want) { for (auto& s : all) if (s == want) return true; return false; };
  check("Prints the vehicle ID", line("Vehicle: MASC-01"), all.empty() ? "nothing printed" : all[0], "It needs a line that reads exactly Vehicle: MASC-01.");
  check("Prints the status", line("Status: ready"), all.size() > 1 ? all[1] : "no second line", "It needs its own line that reads Status: ready. Check the \\n before it.");
}
`,
    },
  },
  {
    id: 'masc-020',
    will: 'You’ll store Nautilus’s depth without losing the half metre.',
    matters: 'This matters because a depth cut down to a whole number can hide a climb or a dive.',
    minutes: '5–10',
    needs: ['masc-019'],
    success: 'The stored depth is exactly 12.5 and the printed line includes metres.',
    watch: 'What two decisions does the programmer make when declaring x?',
    after: 'The name tells us which reading we have. Its type decides whether 12.5 metres keeps the half metre.',
    explain: [
      'A variable is a named place to keep a value. You give it a type, a name and a value, as in `int samples = 5`. The type decides what fits.',
      'An int holds whole numbers only. Put 12.5 in one and C++ keeps 12. It does not round, and it does not stop your program. Most compilers print a warning, which is easy to miss.',
      'A double holds numbers with a fraction. Use it for measurements such as depth, speed and temperature. Use int for things you count, such as samples or waypoints.',
      'C++ does not know about units. The number 12.5 could be metres, feet or volts. Put the unit in the output, and in a comment beside the variable, so nobody has to guess. On Nautilus depth is in metres and grows as you go down.',
    ],
    predict: {
      ask: 'You write `int depth = 12.5;` and print it. What do you see?',
      choices: [
        { text: '12', right: true, why: 'Yes. An int keeps the whole part and drops the rest.' },
        { text: '13', why: 'C++ does not round here. It cuts off everything after the decimal point.' },
        { text: '12.5', why: 'An int has nowhere to keep the .5. You need a double for that.' },
      ],
    },
    steps: [
      'Press Run. Compare the printed depth with the number in the code, and read the compiler’s warning.',
      'Change the type so the half metre survives.',
      'Add the unit, so the line ends with 12.5 m.',
      'Submit.',
    ],
    hints: [
      'The problem is the word before depth.',
      'Measurements with a fraction go in a double.',
      '`double depth = 12.5;` then `std::cout << "Depth " << depth << " m\\n";`',
    ],
    cause: { text: 'If the number is right but the unit check fails, look at what goes to the screen after depth. For printing, go back to', lesson: 'masc-019' },
    gained: 'Nautilus can now store a depth in full and report it with its unit.',
    task: {
      kind: 'code',
      file: 'depth.cpp',
      starter: cc`// These lines run inside main. Keep the name depth.
int depth = 12.5;
std::cout << "Depth " << depth << "\n";
`,
      solution: cc`// These lines run inside main. Keep the name depth.
double depth = 12.5;
std::cout << "Depth " << depth << " m\n";
`,
      harness: cc`#include "check.hpp"
#include <type_traits>

int main() {
  using namespace masc;
  double kept = 0;
  bool fraction = false;
  std::string out = printed([&] {
#include "depth.cpp"
    kept = depth;
    fraction = std::is_floating_point<decltype(depth)>::value;
  });
  std::cout << out;
  if (!submitting()) return 0;
  expect("Keeps the half metre", kept, 12.5, " m", "The type of depth cannot hold a fraction. Use double.");
  check("The type suits a measurement", fraction, fraction ? "holds fractions" : "whole numbers only", "Use double for anything you measure.");
  check("Prints the unit", has(out, "12.5 m"), out, "The output should read 12.5 m.");
}
`,
    },
  },
  {
    id: 'masc-021',
    will: 'You’ll lock the sample period so nothing can change it by accident.',
    matters: 'This matters because every rate you work out later divides by that period.',
    minutes: '5–10',
    needs: ['masc-020'],
    success: 'The period stays at 0.5 seconds, the compiler refuses to change it, and the reading still updates.',
    watch: 'Why would pi be a good candidate for a read-only value?',
    after: 'The compiler can guard a fixed quantity. Give your sample period a type, a name and the same protection.',
    explain: [
      'Some values should never change while a program runs. The time between samples is one. If a later line changes it from 0.5 to 5, nothing crashes. Every speed you work out from it is just ten times too small.',
      'Put const in front of the type and the compiler guards the value for you. A line that tries to change it will not build, so you find the mistake at your desk instead of in the data.',
      'A const needs its value straight away, because you cannot set it later.',
      'Other values have to change. A temperature reading is replaced each time the sensor is read, so leave it without const.',
      'Choose the type as well. Temperature has a fraction, so int is wrong for it even though it builds.',
    ],
    predict: {
      ask: 'period is const. A later line says `period = 5;` When do you find out?',
      choices: [
        { text: 'When the mission data looks odd', why: 'That is what happens without const. With it, the program never gets that far.' },
        { text: 'When the program reaches that line', why: 'The program never starts. The compiler checks every line first.' },
        { text: 'When you build it', right: true, why: 'Yes. The compiler stops and points at the line.' },
      ],
    },
    steps: [
      'Press Run. The period should be 0.5 seconds and the last reading 14.6 °C. Both are wrong.',
      'Add const in front of the period’s type and run again. Read the error.',
      'Delete the line it points to. Then give reading a type that keeps its fraction.',
      'Submit.',
    ],
    hints: [
      'There are two separate faults. One is a line that should not be there, the other is a type.',
      'const goes at the start, as in const double.',
      '`const double period = 0.5;` and `double reading = 14.2;` with the `period = 5;` line removed.',
    ],
    cause: { text: 'If the reading is 14 instead of 14.6, its type is dropping the fraction. Go back to', lesson: 'masc-020' },
    gained: 'Nautilus now has a sample period that later code cannot change.',
    task: {
      kind: 'code',
      file: 'sample.cpp',
      starter: cc`// These lines run inside main. Keep the names period and reading.
double period = 0.5;   // seconds between samples
int reading = 14.2;    // degrees Celsius
period = 5;
reading = 14.6;        // the next sample arrives
std::cout << "Every " << period << " s, latest " << reading << " C\n";
`,
      solution: cc`// These lines run inside main. Keep the names period and reading.
const double period = 0.5;   // seconds between samples
double reading = 14.2;       // degrees Celsius
reading = 14.6;              // the next sample arrives
std::cout << "Every " << period << " s, latest " << reading << " C\n";
`,
      harness: cc`#include "check.hpp"
#include <type_traits>

int main() {
  using namespace masc;
  double step = 0, last = 0;
  bool locked = false, open = false;
  std::cout << printed([&] {
#include "sample.cpp"
    step = period;
    last = reading;
    locked = std::is_const<decltype(period)>::value;
    open = !std::is_const<decltype(reading)>::value;
  });
  if (!submitting()) return 0;
  expect("The period is still half a second", step, 0.5, " s", "Something changes period after it is set. Remove that line.");
  check("The compiler protects the period", locked, locked ? "const" : "can be changed", "Put const in front of its type.");
  expect("The latest reading is kept in full", last, 14.6, " C", "reading needs a type that holds a fraction, and it must be updated to 14.6.");
  check("The reading can still change", open, open ? "can be changed" : "const", "A reading is replaced every sample, so it should not be const.");
}
`,
    },
  },
  {
    id: 'masc-022',
    will: 'You’ll fix a speed calculation that throws away its decimals.',
    matters: 'This matters because Nautilus covering 25 m in 10 s is doing 2.5 m/s, not 2.',
    minutes: '5–10',
    needs: ['masc-020'],
    success: 'The average speed is right for four different runs, including one slower than 1 m/s.',
    watch: 'Which part of 3.14 survives the conversion to an integer?',
    after: 'Converting the answer to double after integer division cannot bring the fraction back. Convert an operand first.',
    explain: [
      'Speed is distance divided by time. When both are int, C++ does whole-number division. 25 / 10 gives 2, and the half disappears.',
      'Storing the answer in a double does not help. The division happens first, using the types on each side of the slash. By the time the result reaches the double, it is already 2. You get 2.0 and it looks fine.',
      'The fix is to make one side a double before the division. Writing (double)metres makes a copy of metres with that type, and then C++ converts the other side to match. This is called a cast.',
      'Where you put it matters. `(double)(metres / seconds)` converts the answer after the damage is done.',
      'The error is worst at low speed. 30 m in 60 s should be 0.5 m/s. Whole-number division gives 0, so the vehicle seems to be standing still.',
    ],
    predict: {
      ask: 'metres is 30 and seconds is 60, both int. What is `double speed = metres / seconds;`?',
      choices: [
        { text: '0.5', why: 'That is the true speed. C++ divides two ints first, and the whole part of 0.5 is 0.' },
        { text: '0', right: true, why: 'Yes. The division gives 0, then the double stores it as 0.' },
        { text: '1', why: 'C++ does not round up. It drops everything after the decimal point.' },
      ],
    },
    steps: [
      'Press Run. Compare the printed speeds with the distances and times beside them.',
      'Change the calculation so the division keeps its decimals. Leave the types of metres and seconds alone.',
      'Move the cast outside the brackets to see it fail, then put it back.',
      'Submit.',
    ],
    hints: [
      'Look at the two values being divided, not at the variable that stores the answer.',
      'One of them has to become a double before the slash does its work.',
      '`double speed = (double)metres / seconds;`',
    ],
    cause: { text: 'If 20 m in 10 s passes and the others fail, the division is still using whole numbers. For int and double, go back to', lesson: 'masc-020' },
    gained: 'Nautilus can now work out its average speed, even when it is crawling.',
    task: {
      kind: 'code',
      file: 'speed.cpp',
      starter: cc`// metres and seconds are already set. Both are int.
double speed = metres / seconds;
`,
      solution: cc`// metres and seconds are already set. Both are int.
double speed = (double)metres / seconds;
`,
      harness: cc`#include "check.hpp"

static double student(int metres, int seconds) {
#include "speed.cpp"
  return speed;
}
int main() {
  using namespace masc;
  for (int m : {20, 25, 30}) std::cout << m << " m in " << (m == 30 ? 60 : 10) << " s is " << student(m, m == 30 ? 60 : 10) << " m/s\n";
  if (!submitting()) return 0;
  expect("20 m in 10 s", student(20, 10), 2, " m/s", "This is distance divided by time.");
  expect("25 m in 10 s", student(25, 10), 2.5, " m/s", "The half was lost. Make one side a double before dividing.");
  expect("30 m in 60 s", student(30, 60), 0.5, " m/s", "Slower than 1 m/s should not become 0.");
  expect("1,235 m in 600 s", student(1235, 600), 2.05833, " m/s", "Check you divide metres by seconds and nothing else.");
}
`,
    },
  },
  {
    id: 'masc-023',
    will: 'You’ll make a program that refuses a time it cannot use.',
    matters: 'This matters because dividing by zero gives a speed of infinity, and a controller may try to use it.',
    minutes: '10–15',
    needs: ['masc-020', 'masc-022'],
    success: 'Good times give a speed. Zero, negative times and words are refused.',
    watch: 'Which way do the brackets point for input compared with output?',
    after: 'The operator points towards the variable receiving a value. A successful read alone cannot guarantee a safe divisor.',
    explain: [
      '`std::cin` reads what someone types. The arrows point from the keyboard into your variable, as in `std::cin >> seconds`.',
      'Typed values can be wrong. Someone may enter 0, or -20 after mixing up the start and end times. Dividing a double by zero does not crash in C++. It gives inf, short for infinity, and the program carries on with it.',
      'So check before you divide. The starter has an if. When the condition in the brackets is true, the first block runs. Otherwise the block after else runs. You’ll write your own in a later lesson. Here you only need to change the condition.',
      'The signs you need are == for equal, < for less than and <= for less than or equal.',
      'If someone types words instead of a number, cin stores 0 in the variable. A good check for zero catches that too.',
    ],
    predict: {
      ask: 'metres is 100 and someone types -20. The code only checks for zero. What is printed?',
      choices: [
        { text: 'The error message', why: 'The check only looks for zero, and -20 is not zero, so it goes through.' },
        { text: 'Speed -5 m/s', right: true, why: 'Yes. 100 divided by -20 is -5. It looks like a real speed going backwards.' },
        { text: 'Nothing, the program stops', why: 'Dividing by a negative number is allowed, so nothing stops it.' },
      ],
    },
    steps: [
      'Press Run. The program is tried with 50, 0 and -20 typed in. Find the one it gets wrong.',
      'Change the condition so it refuses every time that is not more than zero.',
      'Run again and check that 50 still gives a speed.',
      'Submit. It is also tested with half a second and with a word.',
    ],
    hints: [
      'The message is right. The condition lets one kind of bad value through.',
      'You want to catch zero and everything below it.',
      '`if (seconds <= 0) {`',
    ],
    cause: { text: 'If half a second is refused, check seconds is still a double. For types, go back to', lesson: 'masc-020' },
    gained: 'Nautilus can now refuse a bad time before it turns into a bad speed.',
    task: {
      kind: 'code',
      file: 'ask.cpp',
      starter: cc`// These lines run inside main.
double metres = 100;
double seconds;
std::cout << "Seconds taken? ";
std::cin >> seconds;
if (seconds == 0) {
  std::cout << "Time must be more than zero\n";
} else {
  std::cout << "Speed " << metres / seconds << " m/s\n";
}
`,
      solution: cc`// These lines run inside main.
double metres = 100;
double seconds;
std::cout << "Seconds taken? ";
std::cin >> seconds;
if (seconds <= 0) {
  std::cout << "Time must be more than zero\n";
} else {
  std::cout << "Speed " << metres / seconds << " m/s\n";
}
`,
      harness: cc`#include "check.hpp"

static void student() {
#include "ask.cpp"
}
int main() {
  using namespace masc;
  bool real = submitting();
  for (const char* typed : {"50", "0", "-20"}) std::cout << "Typed " << typed << ": " << printed(student, typed);
  if (!real) return 0;
  auto refused = [](const std::string& typed) {
    std::string out = printed(student, typed);
    return has(out, "more than zero") && !has(out, "Speed");
  };
  auto shows = [](const std::string& typed, const std::string& want) { return has(printed(student, typed), want); };
  check("50 seconds gives a speed", shows("50", "Speed 2 m/s"), printed(student, "50"), "A good time should still be used.");
  check("Half a second is allowed", shows("0.5", "Speed 200 m/s"), printed(student, "0.5"), "Anything above zero is a real time.");
  check("Zero is refused", refused("0"), printed(student, "0"), "Dividing by zero gives inf.");
  check("A negative time is refused", refused("-20"), printed(student, "-20"), "Catch everything below zero as well. Try <=.");
  check("A word is refused", refused("ten"), printed(student, "ten"), "cin stores 0 when it cannot read a number.");
}
`,
    },
  },
  {
    id: 'masc-025',
    will: 'You’ll make Nautilus warn you when its battery reaches the reserve.',
    matters: 'This matters because the reserve is the energy it needs to get home.',
    minutes: '10–15',
    needs: ['masc-023'],
    success: 'The warning comes on at the reserve level, not one reading later, for any reserve you set.',
    watch: 'Will an age exactly equal to the limit enter the first branch?',
    after: 'Equality matters at a battery reserve too. Check a charge exactly on the threshold as well as either side.',
    explain: [
      'An if runs a block only when its condition is true. Add else for what to do when it is not.',
      'The sign you pick decides what happens exactly at the limit. With `battery < reserve`, a battery sitting on the reserve is still reported as OK. With `battery <= reserve`, it is LOW. For a warning you want the early answer.',
      'People often test a value well above the limit and another well below, and both work. The mistake only shows at the limit itself, so always test that value.',
      'Watch for = where you meant ==. One equals sign stores a value. Two compare. An if with one equals sign can build and then do the wrong thing every time.',
      'Use the name reserve in your condition, not a number. Then a longer mission can carry a bigger reserve without anyone editing this code.',
    ],
    predict: {
      ask: 'The reserve is 30%. The battery reads exactly 30%. The code says `if (battery < reserve)`. What is the status?',
      choices: [
        { text: 'LOW', why: '30 is not less than 30, so the block is skipped. You would need <=.' },
        { text: 'OK', right: true, why: 'Yes. The vehicle is already on its reserve and nobody has been told.' },
        { text: 'It will not build', why: 'The code is valid. That is what makes this mistake easy to miss.' },
      ],
    },
    steps: [
      'Press Run. The chart shows the battery falling. Read when the warning starts.',
      'Change the condition so the warning starts at the reserve, and so it uses reserve instead of a number.',
      'Run again and compare the time.',
      'Submit. It is tested above, at and below two different reserves.',
    ],
    hints: [
      'There are two faults in the condition. One is the sign, the other is the number.',
      'Less than or equal is written <=.',
      '`if (battery <= reserve) {`',
    ],
    cause: { text: 'If only the 40% reserve fails, a fixed number is still in the condition. For comparing values, go back to', lesson: 'masc-023' },
    gained: 'Nautilus can now tell you when it has only its recovery energy left.',
    task: {
      kind: 'code',
      file: 'battery.cpp',
      plot: { x: 'Minutes', y: 'Battery, %', lines: ['Battery', 'Reserve'] },
      starter: cc`// battery and reserve are already set, in percent.
std::string status = "OK";
if (battery < 30) {
  status = "LOW";
}
`,
      solution: cc`// battery and reserve are already set, in percent.
std::string status = "OK";
if (battery <= reserve) {
  status = "LOW";
}
`,
      harness: cc`#include "check.hpp"

static std::string student(double battery, double reserve) {
#include "battery.cpp"
  return status;
}
int main() {
  using namespace masc;
  int warned = -1;
  for (int minute = 0; minute <= 60; minute += 5) {
    double battery = 90 - minute * 1.5;
    row(minute, battery, 30);
    if (warned < 0 && student(battery, 30) != "OK") warned = minute;
  }
  std::string words = warned < 0 ? "No warning in the whole hour." : "The warning starts at " + text(warned) + " minutes, with " + text(90 - warned * 1.5) + "% left. The reserve is 30%.";
  std::cout << words << '\n';
  say(words);
  if (!submitting()) return 0;
  auto test = [](const std::string& name, double battery, double reserve, const std::string& want, const std::string& advice) {
    std::string got = student(battery, reserve);
    check(name, got == want, text(battery) + "% gives " + got, advice);
  };
  test("80% with a 30% reserve is OK", 80, 30, "OK", "There is plenty left, so no warning.");
  test("Exactly on a 30% reserve is LOW", 30, 30, "LOW", "Warn at the reserve, not after it. Use <=.");
  test("29% with a 30% reserve is LOW", 29, 30, "LOW", "This is below the reserve.");
  test("35% with a 40% reserve is LOW", 35, 40, "LOW", "Compare with reserve, not with a fixed number.");
  test("25% with a 20% reserve is OK", 25, 20, "OK", "Compare with reserve, not with a fixed number.");
}
`,
    },
  },
  {
    id: 'masc-026',
    will: 'You’ll accept a depth reading only when it is sensible and recent.',
    matters: 'This matters because steering on an old or impossible depth can drive Nautilus into the seabed.',
    minutes: '10–15',
    needs: ['masc-025'],
    success: 'Readings in range and no older than 2 seconds are used. Everything else is refused.',
    watch: 'Why does checking a range need two comparisons?',
    after: 'Combine both tests with AND. A sample can be in range yet too old for steering.',
    explain: [
      'A bool is a value that is either true or false. A comparison such as `depth >= 0` gives you one.',
      'Join tests with && when all of them have to be true, and with || when one is enough. To be inside a range, a depth must be at or above the bottom limit and at or below the top one. That is &&.',
      'Using || here accepts everything. Any number is either above 0 or below 50, and often both. The check looks busy and does nothing.',
      'In range is not enough. A sensor that has stopped can leave its last good depth in memory. The number still looks fine, but it describes where Nautilus was. So each reading carries an age, and you refuse old ones. You do the same with a cached network value.',
      'C++ cannot read `0 <= depth <= 50` the way maths does. It builds, and it is always true. Write two tests.',
    ],
    predict: {
      ask: 'The code says `depth >= 0 || depth <= 50`. Is a depth of 900 m accepted?',
      choices: [
        { text: 'Yes', right: true, why: 'Yes. 900 is above 0, and with || one true test is enough.' },
        { text: 'No, it is over 50', why: 'The second test is false, but the first is true. With || that is enough to accept it.' },
        { text: 'Only if it is fresh', why: 'The starter never looks at age, so that cannot matter yet.' },
      ],
    },
    steps: [
      'Press Run. Four readings are tried. Decide which should be accepted, then compare.',
      'Fix the range test. The working range is 0 to 50 m, and both ends count.',
      'Add the age test. A reading up to 2 seconds old is fresh.',
      'Submit. The edges of both limits are tested.',
    ],
    hints: [
      'Say it aloud first. Above the bottom and below the top and recent enough.',
      'You need two && signs to join three tests.',
      '`bool accept = depth >= 0 && depth <= 50 && age <= 2;`',
    ],
    cause: { text: 'If only the edge readings fail, you used < where you needed <=. Go back to', lesson: 'masc-025' },
    gained: 'Nautilus now ignores depth readings that are impossible or out of date.',
    task: {
      kind: 'code',
      file: 'accept.cpp',
      starter: cc`// depth is in metres, age is in seconds. Both are already set.
bool accept = depth >= 0 || depth <= 50;
`,
      solution: cc`// depth is in metres, age is in seconds. Both are already set.
bool accept = depth >= 0 && depth <= 50 && age <= 2;
`,
      harness: cc`#include "check.hpp"

static bool student(double depth, double age) {
#include "accept.cpp"
  (void)age;
  return accept;
}
int main() {
  using namespace masc;
  auto tell = [](double depth, double age) { return text(depth) + " m, " + text(age) + " s old: " + (student(depth, age) ? "accepted" : "refused"); };
  std::cout << tell(20, 0.5) << '\n' << tell(-3, 0.5) << '\n' << tell(900, 0.5) << '\n' << tell(20, 30) << '\n';
  if (!submitting()) return 0;
  auto test = [&](const std::string& name, double depth, double age, bool want, const std::string& advice) { check(name, student(depth, age) == want, tell(depth, age), advice); };
  test("A normal reading is used", 20, 0.5, true, "It is in range and fresh, so it should be accepted.");
  test("A depth above the surface is refused", -3, 0.5, false, "Depth grows downwards, so -3 m is in the air. Join the tests with &&.");
  test("A depth past the range is refused", 900, 0.5, false, "Both ends of the range have to hold. Join them with &&.");
  test("An old reading is refused", 20, 30, false, "Test age as well. Anything over 2 seconds is too old.");
  test("The deep edge counts", 50, 2, true, "50 m and 2 seconds are both allowed. Use <=.");
  test("The surface counts", 0, 0, true, "0 m is allowed. Use >=.");
}
`,
    },
  },
  {
    id: 'masc-027',
    will: 'You’ll write the switch that moves Nautilus from one mission phase to the next.',
    matters: 'This matters because a skipped phase could send it home before it has taken a sample.',
    minutes: '10–15',
    needs: ['masc-009', 'masc-025'],
    success: 'Each phase leads to the right one, and a phase that does not exist leads to Fault.',
    watch: 'Why does a chain of month comparisons get awkward?',
    after: 'A switch selects one named case for the current state. Write each transition once and leave the case before another transition can run.',
    explain: [
      'A switch compares one value with a list of cases and jumps to the one that matches. It is easier to read than a long chain of ifs.',
      'Each case should end with break. Without it, C++ carries on into the next case and runs that as well. This is called falling through. Here it would turn Launch straight into Sample.',
      'The phases are an enum, a type you define with a fixed list of names. `enum class Phase { Launch, Transit, Sample, Return, Recovery, Fault };` is already in the program. You write a value as `Phase::Transit`. Names are safer than numbers, because nobody has to remember that 3 means Return.',
      'Add default for anything that matches no case. A damaged message could hold a phase number that does not exist. Going to Fault makes the vehicle stop and tell you, instead of carrying on with a guess.',
    ],
    predict: {
      ask: 'The Launch case has no break and Transit comes next. now is Launch. What is next set to?',
      choices: [
        { text: 'Transit', why: 'It is set to Transit for a moment. Then, with no break, the following case runs and changes it.' },
        { text: 'Sample', right: true, why: 'Yes. It falls through into the Transit case, which sets Sample and then breaks.' },
        { text: 'It will not build', why: 'Falling through is allowed in C++, so the compiler may say nothing.' },
      ],
    },
    steps: [
      'Press Run. It prints the phases in the order your code visits them. Find what is skipped.',
      'Add the missing break.',
      'Add cases for Sample, Return and Recovery. Sample goes to Return, Return goes to Recovery, and Recovery stays at Recovery.',
      'Add a default that goes to Fault, then submit.',
    ],
    hints: [
      'Copy the whole Transit case, including its break, and change the two names.',
      '`default:` goes last and has no value after it.',
      '`case Phase::Sample: next = Phase::Return; break;` and at the end `default: next = Phase::Fault;`',
    ],
    cause: { text: 'If one phase is skipped, look for a case with no break. For the order of the phases, go back to', lesson: 'masc-009' },
    gained: 'Nautilus can now step through a whole mission and stop safely if its phase makes no sense.',
    task: {
      kind: 'code',
      file: 'phase.cpp',
      starter: cc`// now is the current phase. Set next to the one that follows it.
// Phases: Launch, Transit, Sample, Return, Recovery, Fault
Phase next = now;
switch (now) {
  case Phase::Launch:
    next = Phase::Transit;
  case Phase::Transit:
    next = Phase::Sample;
    break;
}
`,
      solution: cc`// now is the current phase. Set next to the one that follows it.
// Phases: Launch, Transit, Sample, Return, Recovery, Fault
Phase next = now;
switch (now) {
  case Phase::Launch:
    next = Phase::Transit;
    break;
  case Phase::Transit:
    next = Phase::Sample;
    break;
  case Phase::Sample:
    next = Phase::Return;
    break;
  case Phase::Return:
    next = Phase::Recovery;
    break;
  case Phase::Recovery:
    next = Phase::Recovery;
    break;
  default:
    next = Phase::Fault;
}
`,
      harness: cc`#include "check.hpp"

enum class Phase { Launch, Transit, Sample, Return, Recovery, Fault };

static Phase student(Phase now) {
#include "phase.cpp"
  return next;
}
static std::string name(Phase p) {
  const char* names[] = {"Launch", "Transit", "Sample", "Return", "Recovery", "Fault"};
  int i = (int)p;
  return i >= 0 && i < 6 ? names[i] : "phase " + masc::text(i);
}
int main() {
  using namespace masc;
  Phase p = Phase::Launch;
  std::cout << name(p);
  for (int i = 0; i < 4; ++i) std::cout << " > " << name(p = student(p));
  std::cout << '\n';
  if (!submitting()) return 0;
  auto test = [](Phase from, Phase want, const std::string& advice) {
    Phase got = student(from);
    check(name(from) + " leads to " + name(want), got == want, "went to " + name(got), advice);
  };
  test(Phase::Launch, Phase::Transit, "Check this case ends with break.");
  test(Phase::Transit, Phase::Sample, "The vehicle samples once it arrives.");
  test(Phase::Sample, Phase::Return, "Add a case for Sample.");
  test(Phase::Return, Phase::Recovery, "Add a case for Return.");
  test(Phase::Recovery, Phase::Recovery, "The mission is over, so it stays here.");
  test((Phase)42, Phase::Fault, "Add default: for a phase that is not in the list.");
}
`,
    },
  },
  {
    id: 'masc-028',
    will: 'You’ll take one batch of samples and stop at exactly the right number.',
    matters: 'This matters because one extra reading uses memory and energy, and puts a wrong number in your average.',
    minutes: '10–15',
    needs: ['masc-022', 'masc-025'],
    success: 'The loop takes exactly the batch size, in order, and an empty batch gives an average of 0.',
    watch: 'Where does the count start? Does the condition include the number three?',
    after: 'The example starts at one and includes three. Add i++ so the counter advances after each pass. Starting at zero instead means using i < 3 for the same three readings.',
    explain: [
      'A for loop repeats a block a set number of times. Its brackets hold a start, a test and a step. The loop keeps going while the test is true.',
      'Counting from 0 with `i < batch` runs batch times. For a batch of 5, i goes 0, 1, 2, 3, 4. With `i <= batch` it also runs for 5, which makes six. This is the off-by-one error, and almost everyone makes it.',
      'The line `total += sample(i)` means add this sample to what is already in total. Start total at 0 before the loop, not inside it.',
      'A loop also needs to end. If the test can never become false, Nautilus stops doing everything else. On this page a program is stopped after 5 seconds.',
      'Then think about an empty batch. Dividing 0 by 0 gives nan, which means not a number. Any sum that touches nan becomes nan too, so check before you divide.',
    ],
    predict: {
      ask: 'batch is 5 and the loop is `for (int i = 0; i <= batch; i++)`. How many samples does it take?',
      choices: [
        { text: '4', why: 'Count the values of i. It starts at 0 and still runs when i is 5.' },
        { text: '5', why: 'That would be `i < batch`. With <= it runs once more, when i is 5.' },
        { text: '6', right: true, why: 'Yes. i takes the values 0, 1, 2, 3, 4 and 5.' },
      ],
    },
    steps: [
      'Press Run. It asks for a batch of 5. Count the samples it really takes.',
      'Change the test so the loop takes exactly batch samples.',
      'Make mean 0 when batch is 0, and divide only when there is something to average.',
      'Submit. It is tested with batches of 5, 12, 1 and 0.',
    ],
    hints: [
      'Starting at 0 and stopping before 5 gives five samples.',
      'For the empty batch, set mean to 0 first, then change it inside an if.',
      '`double mean = 0;` then `if (batch > 0) { mean = total / batch; }`',
    ],
    cause: { text: 'If only the empty batch fails, you are dividing by zero. For if, go back to', lesson: 'masc-025' },
    gained: 'Nautilus can now take a batch of samples and average it without running over.',
    task: {
      kind: 'code',
      file: 'batch.cpp',
      starter: cc`// batch is how many samples to take.
// sample(i) takes sample number i and returns it. The first one is number 0.
double total = 0;
for (int i = 0; i <= batch; i++) {
  total += sample(i);
}
double mean = total / batch;
`,
      solution: cc`// batch is how many samples to take.
// sample(i) takes sample number i and returns it. The first one is number 0.
double total = 0;
for (int i = 0; i < batch; i++) {
  total += sample(i);
}
double mean = 0;
if (batch > 0) {
  mean = total / batch;
}
`,
      harness: cc`#include "check.hpp"

static std::vector<int> taken;
static double student(int batch) {
  taken.clear();
  auto sample = [](int i) { taken.push_back(i); return 14 + 0.5 * i; };
#include "batch.cpp"
  return mean;
}
int main() {
  using namespace masc;
  double mean = student(5);
  std::cout << "Asked for 5 samples, took " << taken.size() << ". Average " << mean << " C\n";
  if (!submitting()) return 0;
  for (int batch : {5, 12, 1}) {
    double got = student(batch);
    std::string size = text(batch) + (batch == 1 ? " sample" : " samples");
    bool order = (int)taken.size() == batch;
    for (size_t i = 0; i < taken.size(); ++i) order = order && taken[i] == (int)i;
    check("Takes exactly " + size, order, "took " + text(taken.size()), "Start at 0 and stop before i reaches batch.");
    expect("Averages " + size, got, 14 + 0.25 * (batch - 1), " C", "Add every sample once, then divide by batch.");
  }
  double none = student(0);
  check("An empty batch is safe", taken.empty() && none == 0, "took " + text(taken.size()) + ", average " + text(none), "Take nothing and leave mean at 0. Divide only if batch is more than 0.");
}
`,
    },
  },
  {
    id: 'masc-029',
    will: 'You’ll store a route as a list of legs and cope with a route that is empty.',
    matters: 'This matters because reading the first leg of an empty route gives you a made-up number.',
    minutes: '10–15',
    needs: ['masc-025', 'masc-028'],
    success: 'Routes of any length get a 25 m leg home. An empty route stays empty and is never read.',
    watch: 'How does an index let you choose one value when many share a name?',
    after: 'A single string holds one car name. An array can hold a sequence. Replace the names with route lengths and use an index to select a leg.',
    explain: [
      'A vector holds many values of one type in order. `std::vector<double> legs = {40, 60};` stores two legs. Counting starts at 0, so `legs[0]` is 40 and `legs[1]` is 60.',
      '`legs.push_back(25)` adds a value to the end. `legs.size()` tells you how many there are. `legs.empty()` is true when there are none.',
      'The last item is number `size() - 1`. Asking for `legs[2]` in a list of two is a mistake, but C++ does not check. It reads whatever is next in memory and hands it to you. Sometimes that looks like a real leg.',
      'An empty vector is the case people forget. There is no `legs[0]`. If no route has been loaded, Nautilus should stay where it is, so ask whether the list is empty before reading from it.',
      'Do not write the number of legs as a fixed number. Ask the vector, and the answer stays right when the route changes.',
    ],
    predict: {
      ask: 'A route is {40, 60}. What is the number of its last item?',
      choices: [
        { text: '2', why: 'There are two items, but counting starts at 0. Number 2 would be past the end.' },
        { text: '1', right: true, why: 'Yes. The items are number 0 and number 1.' },
        { text: '60', why: '60 is the value. Its place in the list is number 1.' },
      ],
    },
    steps: [
      'Press Run. Compare the result for a route of two legs with the result for an empty one.',
      'Add the 25 m leg home and read the first leg only if the route has something in it. When it is empty, first should be 0.',
      'Set legs from the vector instead of a fixed number.',
      'Submit.',
    ],
    hints: [
      'Set first to 0 at the top. Then put the two risky lines inside an if.',
      'An exclamation mark means not, so `!route.empty()` is true when there is something in the route.',
      '`double first = 0; if (!route.empty()) { route.push_back(25); first = route[0]; } int legs = route.size();`',
    ],
    cause: { text: 'If the count is wrong for some routes, it is still a fixed number. For if, go back to', lesson: 'masc-025' },
    gained: 'Nautilus can now hold a route of any length, including none at all.',
    task: {
      kind: 'code',
      file: 'route.cpp',
      starter: cc`// route is a vector of leg lengths in metres. It may be empty.
// Every real route gets a last leg of 25 m back to the boat.
route.push_back(25);
double first = route[0];
int legs = 3;
`,
      solution: cc`// route is a vector of leg lengths in metres. It may be empty.
// Every real route gets a last leg of 25 m back to the boat.
double first = 0;
if (!route.empty()) {
  route.push_back(25);
  first = route[0];
}
int legs = route.size();
`,
      harness: cc`#include "check.hpp"

struct Result { double first; int legs; std::vector<double> route; };
static Result student(std::vector<double> route) {
#include "route.cpp"
  return {first, legs, route};
}
static std::string tell(const Result& r) {
  return masc::text(r.legs) + (r.legs == 1 ? " leg" : " legs") + ", first " + masc::text(r.first) + " m";
}
int main() {
  using namespace masc;
  std::cout << "Route of 40 m and 60 m: " << tell(student({40, 60})) << "\nEmpty route: " << tell(student({})) << '\n';
  if (!submitting()) return 0;
  auto test = [](const std::string& name, std::vector<double> given, const std::string& advice) {
    Result r = student(given);
    std::vector<double> want = given;
    if (!want.empty()) want.push_back(25);
    check(name, r.route == want && r.legs == (int)want.size() && r.first == (given.empty() ? 0 : given[0]), tell(r), advice);
  };
  test("Two legs become three", {40, 60}, "Add the 25 m leg at the end and read the first leg.");
  test("One leg becomes two", {10}, "Use route.size() for the count.");
  test("Four legs become five", {5, 6, 7, 8}, "Use route.size() for the count.");
  test("An empty route stays empty", {}, "Check !route.empty() before adding or reading anything. first should be 0.");
}
`,
    },
  },
  {
    id: 'masc-030',
    will: 'You’ll find the first place on a transect where the water is too warm.',
    matters: 'This matters because the first crossing is the edge of the warm patch, and that is where you want to sample.',
    minutes: '10–15',
    needs: ['masc-028', 'masc-029'],
    success: 'You report the first reading over the limit, or -1 if there is none, for any number of readings.',
    watch: 'Which three pieces does the ordinary loop use to visit the names?',
    after: 'The index, condition and update let you choose where to start and stop. Reading every value with a range loop is convenient. To report a crossing you also need its position.',
    explain: [
      'A transect is a straight line you sample along. Here readings holds one temperature for each metre, so a reading’s place in the vector is also its distance.',
      'To visit each one, loop i from 0 while i is less than the number of readings. Take the number from `readings.size()`, so the loop follows the data. A fixed number either misses readings or runs past the end and compares whatever is in memory.',
      'You want the first match, not the last. break leaves the loop at once. Without it the loop carries on and replaces your answer each time it finds another warm reading.',
      'You also need an answer for not found. Place numbers are never negative, so -1 is free to mean that. Start with it, and change it only when you find something.',
      'size() gives a type that cannot be negative. Writing `(int)readings.size()` keeps the comparison simple and avoids a compiler warning.',
    ],
    predict: {
      ask: 'Readings 2, 5 and 6 are over the limit. The loop has no break. What does it report?',
      choices: [
        { text: '2', why: 'It finds 2 first, but it keeps going and replaces it.' },
        { text: '6', right: true, why: 'Yes. Each match replaces the last one, so you get the far side of the patch.' },
        { text: '13', why: 'found stores one place number. It does not add them up.' },
      ],
    },
    steps: [
      'Press Run. Find where the temperature first crosses the limit on the chart, then compare it with the answer.',
      'Make the loop follow the number of readings.',
      'Stop at the first match.',
      'Submit. It is tested with short, long and empty transects, and with one that never gets warm.',
    ],
    hints: [
      'The stopping number should come from readings.',
      'Put `break;` on its own line, straight after `found = i;`',
      '`for (int i = 0; i < (int)readings.size(); i++) {`',
    ],
    cause: { text: 'If only the empty or cool transect fails, the loop is reading past the end. Go back to', lesson: 'masc-029' },
    gained: 'Nautilus can now find where warm water begins.',
    task: {
      kind: 'code',
      file: 'transect.cpp',
      plot: { x: 'Metres along the transect', y: 'Temperature, °C', lines: ['Reading', 'Limit'] },
      starter: cc`// readings is a vector of temperatures, one per metre. limit is in the same units.
// Set found to the place of the first reading over limit, or -1 if there is none.
int found = -1;
for (int i = 0; i <= 11; i++) {
  if (readings[i] > limit) {
    found = i;
  }
}
`,
      solution: cc`// readings is a vector of temperatures, one per metre. limit is in the same units.
// Set found to the place of the first reading over limit, or -1 if there is none.
int found = -1;
for (int i = 0; i < (int)readings.size(); i++) {
  if (readings[i] > limit) {
    found = i;
    break;
  }
}
`,
      harness: cc`#include "check.hpp"

static int student(const std::vector<double>& readings, double limit) {
#include "transect.cpp"
  return found;
}
// Leaves warm values in memory after the end, so reading too far gives a wrong answer.
static std::vector<double> only(std::vector<double> v) {
  size_t n = v.size();
  v.resize(n + 40, 99);
  v.resize(n);
  return v;
}
int main() {
  using namespace masc;
  std::vector<double> water;
  for (int m = 0; m < 30; ++m) water.push_back(std::round((15 + 3 * std::exp(-std::pow((m - 17) / 5.0, 2))) * 100) / 100);
  for (int m = 0; m < 30; ++m) row(m, water[m], 16);
  int at = student(water, 16);
  std::string words = at < 0 || at > 29 ? "No reading was reported over the limit." : "Reported the first warm reading at " + text(at) + " m, where it is " + text(water[at]) + " C.";
  std::cout << words << '\n';
  say(words);
  if (!submitting()) return 0;
  auto test = [](const std::string& name, std::vector<double> v, int want, const std::string& advice) {
    int got = student(only(v), 16);
    check(name, got == want, "reported " + text(got) + ", expected " + text(want), advice);
  };
  check("Finds the edge in 30 readings", at == 12, "reported " + text(at) + ", expected 12", "Look at every reading, and stop at the first one over the limit.");
  test("Stops at the first of several", {15, 15, 17, 15, 15, 18, 19, 15, 15, 15, 15, 15}, 2, "Leave the loop with break once you find one.");
  test("The first reading can be the one", {17, 15, 15}, 0, "Start at 0.");
  test("Exactly on the limit is not over it", {16, 16, 15}, -1, "Use >, and do not read past the end.");
  test("A cool transect gives -1", {14, 15, 15}, -1, "Stop at readings.size(). There is other data after the end.");
  test("An empty transect gives -1", {}, -1, "With no readings, the loop should not run at all.");
}
`,
    },
  },
  {
    id: 'masc-031',
    will: 'You’ll write a distance function once and use it for a whole route.',
    matters: 'This matters because the same sum copied into five places has to be fixed in five places.',
    minutes: '10–15',
    needs: ['l2', 'masc-028'],
    success: 'Your function returns the right length for three triangles, and the route adds up two legs by calling it.',
    watch: 'If the input is a side of length five, what number should the caller get back?',
    after: 'An area comes back in square units. Your function returns a distance in metres that another function can add to the route.',
    explain: [
      'A function is a named piece of work. You give it values, called arguments, and it can give one back with return.',
      'In `double legLength(double east, double north)`, the first double is the type of the answer. The two in brackets are its inputs. A function that gives nothing back has the type void.',
      'Working out a result is not the same as returning it. If a function stores the answer in a variable and then returns 0, the caller gets 0. The answer disappears when the function ends.',
      'Once it works, call it wherever you need a length: `legLength(3, 4)`. Each call is separate, with its own inputs. You can add two calls together in one line.',
      'It is also easier to check. Use triangles you can do in your head, such as 3, 4 and 5. If those are right, the rest usually are. Then try a negative offset, because Nautilus can go west as well as east.',
    ],
    equation: ['L=\\sqrt{e_1^2+n_1^2}+\\sqrt{e_2^2+n_2^2}', 'Route length L equals the length of leg one plus the length of leg two. Each is the square root of east squared plus north squared.'],
    predict: {
      ask: '`legLength` works out result = 5 and then says `return 0;`. What does the caller get?',
      choices: [
        { text: '5', why: 'result is 5 inside the function, but the caller only sees what comes after return.' },
        { text: '0', right: true, why: 'Yes. The 5 is thrown away when the function ends.' },
        { text: 'Both', why: 'A function returns one value, and here it is 0.' },
      ],
    },
    steps: [
      'Press Run. Look at the three test triangles and the two-leg route.',
      'Make `legLength` return its result.',
      'Change `routeLength` so it calls `legLength` for both legs and adds the answers.',
      'Submit.',
    ],
    hints: [
      '`legLength` already has the right answer. It is returning something else.',
      'In `routeLength`, call `legLength` twice with a plus sign between.',
      '`return legLength(east1, north1) + legLength(east2, north2);`',
    ],
    cause: { text: 'If the triangles are wrong, the sum inside `legLength` has changed. For straight-line distance, go back to', lesson: 'l2' },
    gained: 'Nautilus can now measure a route with one function you have tested.',
    task: {
      kind: 'code',
      file: 'legs.cpp',
      starter: cc`#include <cmath>

// Straight-line length of one leg, in metres.
double legLength(double east, double north) {
  double result = std::hypot(east, north);
  return 0;
}

// Total length of a route with two legs, in metres.
double routeLength(double east1, double north1, double east2, double north2) {
  return legLength(east1, north1);
}
`,
      solution: cc`#include <cmath>

// Straight-line length of one leg, in metres.
double legLength(double east, double north) {
  return std::hypot(east, north);
}

// Total length of a route with two legs, in metres.
double routeLength(double east1, double north1, double east2, double north2) {
  return legLength(east1, north1) + legLength(east2, north2);
}
`,
      harness: cc`#include "check.hpp"
#include "legs.cpp"

int main() {
  using namespace masc;
  std::cout << "3 east, 4 north: " << legLength(3, 4) << " m\n5 east, 12 north: " << legLength(5, 12) << " m\n8 east, 15 north: " << legLength(8, 15)
            << " m\nBoth of the first two: " << routeLength(3, 4, 5, 12) << " m\n";
  if (!submitting()) return 0;
  expect("3, 4, 5 triangle", legLength(3, 4), 5, " m", "Return the result you worked out.");
  expect("5, 12, 13 triangle", legLength(5, 12), 13, " m", "Return the result you worked out.");
  expect("8, 15, 17 triangle with a west offset", legLength(-8, 15), 17, " m", "A negative offset should not change the length.");
  expect("A route of two legs", routeLength(3, 4, 5, 12), 18, " m", "Call legLength for each leg and add them.");
  expect("The second leg counts", routeLength(0, 0, 6, -8), 10, " m", "The second leg uses east2 and north2.");
}
`,
    },
  },
  {
    id: 'masc-032',
    will: 'You’ll stop two vehicles from sharing one running total.',
    matters: 'This matters because a shared total lets one vehicle’s error steer the other.',
    minutes: '10–15',
    needs: ['masc-031'],
    success: 'Each vehicle’s total depends only on its own errors, whichever one is updated first.',
    watch: 'Where is the variable that prints one declared?',
    after: 'If two controllers can see the same running total, a change aboard one affects the other. Decide who should own it.',
    explain: [
      'Scope is the part of a program where a name can be used. A variable made inside a function is local. It exists while the function runs, then it is gone. Two functions can use the same name without clashing.',
      'A variable made outside every function is global. There is only one, it lasts for the whole program, and every function can change it.',
      'That is risky in a controller. Say addError keeps its total in a global. Nautilus adds 2 and then 3, and gets 5. Now the survey boat uses the same function and adds 10. It should have 10, but it gets 15, because Nautilus’s errors were still in there.',
      'The fix is to pass the total in and return the new one. Each caller keeps its own. The function remembers nothing, so the order of calls cannot matter.',
      'Later you’ll put the total and the function together in a class. The idea is the same. Each vehicle owns its own state.',
    ],
    predict: {
      ask: 'Both vehicles share a global total. Nautilus adds 2 and 3. Then the boat adds 10. What does the boat get?',
      choices: [
        { text: '10', why: 'That is what it should get. The global still holds 5 from Nautilus.' },
        { text: '15', right: true, why: 'Yes. 2 + 3 + 10. The boat would steer on errors it never made.' },
        { text: '5', why: '5 is the total before the boat adds its own error.' },
      ],
    },
    steps: [
      'Press Run. Compare the boat’s total with its only error, which was 10.',
      'Change addError so it uses before, the total passed in, and returns the new total.',
      'Delete the global variable. If it still builds, nothing was using it.',
      'Submit. The two vehicles are updated in a different order.',
    ],
    hints: [
      'The function is given before but never looks at it.',
      'The new total is the old total for that vehicle, plus the new error.',
      '`return before + error;`',
    ],
    cause: { text: 'If the first test passes and later ones fail, something is still remembered between calls. For arguments and return, go back to', lesson: 'masc-031' },
    gained: 'Nautilus’s running total now belongs to Nautilus alone.',
    task: {
      kind: 'code',
      file: 'total.cpp',
      starter: cc`// Running total of heading error, in degrees.
double total = 0;

// before is this vehicle's total so far. Returns its new total.
double addError(double before, double error) {
  total = total + error;
  return total;
}
`,
      solution: cc`// before is this vehicle's total so far. Returns its new total.
double addError(double before, double error) {
  return before + error;
}
`,
      harness: cc`#include "check.hpp"
#include "total.cpp"

int main() {
  using namespace masc;
  double nautilus = 0, boat = 0;
  nautilus = addError(nautilus, 2);
  nautilus = addError(nautilus, 3);
  double first = nautilus;
  boat = addError(boat, 10);
  std::cout << "Nautilus errors 2 and 3, total " << nautilus << "\nBoat error 10, total " << boat << '\n';
  if (!submitting()) return 0;
  expect("Nautilus adds its own errors", first, 5, "", "Return the old total plus the new error.");
  expect("The boat starts from zero", boat, 10, "", "The boat has Nautilus's errors in its total. Use before instead of a shared variable.");
  boat = addError(boat, -4);
  nautilus = addError(nautilus, 1);
  expect("The boat carries on from its own total", boat, 6, "", "Start from before every time.");
  expect("Nautilus carries on from its own total", nautilus, 6, "", "Start from before every time.");
  expect("The same inputs give the same answer", addError(100, 1), 101, "", "Nothing should be remembered between calls.");
}
`,
    },
  },
  {
    id: 'masc-033',
    will: 'You’ll fix a dive command that never reaches Nautilus.',
    matters: 'This matters because the code looks right, builds cleanly and changes only a copy.',
    minutes: '10–15',
    needs: ['masc-031', 'masc-032'],
    success: 'The commanded depth really changes, stays within 40 m, and the value you asked for is left alone.',
    watch: 'Why is a third cup needed when swapping the contents of two cups?',
    after: 'Temporary storage protects an old value. You still need a reference if the change should reach the caller’s object.',
    explain: [
      'When you pass a variable to a function, C++ makes a copy. The function works on the copy. When it ends the copy is gone, and your original has not moved. This is called passing by value.',
      'Put & after the type, as in `double& commanded`, and the function works on the original. This is a reference. It is another name for the same variable, not a second one.',
      'Use a reference when the function’s job is to change something. Pass by value when it only needs to read. A reader who sees & on one input knows which one may change.',
      'Do not add & to everything. This function trims the requested depth to the 40 m limit. If wanted were a reference too, the caller’s own request would be changed without them knowing.',
      'Think of it like a file. You can email someone a copy, or give them access to the real one. Edits to the emailed copy never come back.',
    ],
    predict: {
      ask: 'commanded is 0. You call `setDepth(commanded, 12)`, and commanded has no &. What is commanded afterwards?',
      choices: [
        { text: '0', right: true, why: 'Yes. The function changed its own copy. Nautilus stays at the surface.' },
        { text: '12', why: 'Only the copy inside the function became 12. It was thrown away when the function ended.' },
        { text: 'It will not build', why: 'The code is valid C++, which is why this fault is hard to spot.' },
      ],
    },
    steps: [
      'Press Run. Nautilus is told to go to 12 m. Read where it thinks it should be.',
      'Change one input of `setDepth` so the function works on the original.',
      'Do the same for surface.',
      'Submit. It also checks that a request for 60 m is limited without changing the request itself.',
    ],
    hints: [
      'The sums are right. Look at the function’s inputs.',
      '& goes straight after the type of the input that should change.',
      '`void setDepth(double& commanded, double wanted) {`',
    ],
    cause: { text: 'If the request itself changed to 40, wanted has an & that it does not need. For inputs to a function, go back to', lesson: 'masc-031' },
    gained: 'Your dive and surface commands now reach Nautilus.',
    task: {
      kind: 'code',
      file: 'dive.cpp',
      starter: cc`// Sets the commanded depth in metres. Never deeper than 40 m.
void setDepth(double commanded, double wanted) {
  if (wanted > 40) {
    wanted = 40;
  }
  commanded = wanted;
}

// Sends Nautilus back to the surface.
void surface(double commanded) {
  commanded = 0;
}
`,
      solution: cc`// Sets the commanded depth in metres. Never deeper than 40 m.
void setDepth(double& commanded, double wanted) {
  if (wanted > 40) {
    wanted = 40;
  }
  commanded = wanted;
}

// Sends Nautilus back to the surface.
void surface(double& commanded) {
  commanded = 0;
}
`,
      harness: cc`#include "check.hpp"
#include "dive.cpp"

int main() {
  using namespace masc;
  double commanded = 0, wanted = 12;
  setDepth(commanded, wanted);
  std::cout << "Asked for 12 m. Nautilus is commanded to " << commanded << " m\n";
  if (!submitting()) return 0;
  expect("A 12 m command arrives", commanded, 12, " m", "The function changed a copy. Add & to commanded.");
  double deep = 60;
  setDepth(commanded, deep);
  expect("A 60 m request is limited", commanded, 40, " m", "Keep the 40 m limit and store the result in commanded.");
  expect("The request itself is unchanged", deep, 60, " m", "wanted should be a copy. Remove its &.");
  double other = 7, shallow = 9;
  setDepth(other, shallow);
  expect("Another vehicle is not affected", commanded, 40, " m", "Change only the variable you were given.");
  surface(other);
  expect("Surface sets the depth to zero", other, 0, " m", "surface needs a reference too.");
}
`,
    },
  },
  {
    id: 'masc-034',
    will: 'You’ll keep each temperature together with its time, place and unit.',
    matters: 'This matters because a temperature with no time or position cannot go on a map.',
    minutes: '10–15',
    needs: ['masc-020', 'masc-031'],
    success: 'A sample carries all five facts, and you can tell how old it is.',
    watch: 'Why can a single student record hold both a name and a numerical grade?',
    after: 'Apply that grouping to a floating-point temperature and its timestamp. Sorting whole records keeps each measurement with its time.',
    explain: [
      'A struct groups related values under one name. An array holds many values of the same type. A struct can mix them, so text and numbers can travel together.',
      'You define it once, and it becomes a type. `Sample s;` makes one. Reach inside with a dot, as in `s.value = 14.2`. Each Sample has its own members, so changing one does not touch another. The definition ends with a semicolon after the closing brace.',
      'For ocean data, the number alone is nearly useless. A reading of 14.2 needs a time, a position and a unit. If you keep them in separate variables, sooner or later one gets updated and another does not. Then a temperature ends up with the wrong place.',
      'The time is when the reading was taken, in seconds since launch. Its age is the time now minus that. Do not store the age, because it is out of date at once.',
      'You have met this already. A network packet carries a header with its data for the same reason.',
    ],
    predict: {
      ask: 'A sample was taken at 120 s. The time now is 150 s. How old is it?',
      choices: [
        { text: '30 s', right: true, why: 'Yes. 150 − 120. Age is now minus the time it was taken.' },
        { text: '150 s', why: 'That is how long since launch. The sample did not exist for the first 120 s.' },
        { text: '-30 s', why: 'That is the subtraction the wrong way round. Age should not be negative.' },
      ],
    },
    steps: [
      'Press Run. See which facts about the sample are missing.',
      'In temperatureAt, fill in every member. The unit is "C".',
      'Fix age so it gives seconds since the sample was taken.',
      'Submit. Two samples are made, and each has to keep its own facts.',
    ],
    hints: [
      'value already shows the pattern. The other members work the same way.',
      '`s.time = time;` stores the input time in the sample.',
      '`s.unit = "C";` for the unit, and `return now - s.time;` for the age.',
    ],
    cause: { text: 'If only the age is wrong, check which way round you subtract. For returning a value, go back to', lesson: 'masc-031' },
    gained: 'Every reading Nautilus takes can now be put on a map and a timeline.',
    task: {
      kind: 'code',
      file: 'sample.cpp',
      starter: cc`#include <string>

// One reading, with everything needed to use it later.
struct Sample {
  double time = 0;    // seconds since launch
  double east = 0;    // metres
  double north = 0;   // metres
  std::string unit;
  double value = 0;
};

// Makes a temperature sample in degrees Celsius.
Sample temperatureAt(double time, double east, double north, double value) {
  Sample s;
  s.value = value;
  return s;
}

// How old the sample is, in seconds.
double age(Sample s, double now) {
  return now;
}
`,
      solution: cc`#include <string>

// One reading, with everything needed to use it later.
struct Sample {
  double time = 0;    // seconds since launch
  double east = 0;    // metres
  double north = 0;   // metres
  std::string unit;
  double value = 0;
};

// Makes a temperature sample in degrees Celsius.
Sample temperatureAt(double time, double east, double north, double value) {
  Sample s;
  s.time = time;
  s.east = east;
  s.north = north;
  s.unit = "C";
  s.value = value;
  return s;
}

// How old the sample is, in seconds.
double age(Sample s, double now) {
  return now - s.time;
}
`,
      harness: cc`#include "check.hpp"
#include "sample.cpp"

static std::string tell(const Sample& s) {
  using masc::text;
  return text(s.value) + " " + (s.unit.empty() ? "(no unit)" : s.unit) + " at " + text(s.time) + " s, " + text(s.east) + " m east, " + text(s.north) + " m north";
}
int main() {
  using namespace masc;
  Sample a = temperatureAt(120, 30, 40, 14.2), b = temperatureAt(135, -12.5, 48, 15.1);
  std::cout << tell(a) << "\nAge at 150 s: " << age(a, 150) << " s\n";
  if (!submitting()) return 0;
  expect("Keeps the value", a.value, 14.2, " C", "Store value in s.value.");
  expect("Keeps the time", a.time, 120, " s", "Store time in s.time.");
  check("Keeps the position", nearly(a.east, 30) && nearly(a.north, 40), text(a.east) + " m east, " + text(a.north) + " m north", "Store east in s.east and north in s.north.");
  check("Keeps the unit", a.unit == "C", a.unit.empty() ? "no unit" : a.unit, "Set s.unit to \"C\".");
  check("A second sample is separate", nearly(b.time, 135) && nearly(b.east, -12.5) && nearly(b.north, 48) && nearly(b.value, 15.1), tell(b), "Use the inputs, not fixed numbers.");
  expect("Age counts from when it was taken", age(a, 150), 30, " s", "Subtract the sample's time from now.");
  expect("A new sample has no age", age(b, 135), 0, " s", "Subtract the sample's time from now.");
}
`,
    },
  },
  {
    id: 'masc-035',
    will: 'You’ll build two temperature sensors that each remember their own correction.',
    matters: 'This matters because two real sensors in the same water rarely read the same.',
    minutes: '10–15',
    needs: ['masc-032', 'masc-034'],
    success: 'Each sensor applies its own offset, and using one never changes the other.',
    watch: 'When does the constructor run relative to creating the object?',
    after: 'Give each sensor its own offset at construction. Check that building the second sensor leaves the first unchanged.',
    explain: [
      'A class is like a struct that also has functions. The functions inside it, called methods, can use its members directly.',
      'The constructor is a special method with the same name as the class. It runs once, when you make an object. `Sensor bow(0.3);` makes a sensor and hands 0.3 to the constructor. The constructor has to store it, or the value is lost.',
      'bow and stern are two objects of the same class. Each has its own offset in memory. That is what the two vehicles needed in the scope lesson.',
      'The offset corrects a sensor that is always wrong by the same amount. You dip it in water of a known temperature and note the difference. If the water is 14.3 °C and the sensor says 14.0 °C, the offset is +0.3. Add it to every later reading.',
      'The word `public:` means code outside the class may use what follows.',
    ],
    equation: ['T=T_{\\rm raw}+b', 'Corrected temperature T equals the raw reading plus the offset b, in degrees Celsius.'],
    predict: {
      ask: 'bow has an offset of +0.3 and stern has −1.2. Both read 14.0 raw. What should `stern.read(14.0)` give?',
      choices: [
        { text: '14.3', why: 'That is bow’s offset. Each object uses its own.' },
        { text: '12.8', right: true, why: 'Yes. 14.0 − 1.2 = 12.8.' },
        { text: '13.1', why: 'That adds both offsets. stern knows nothing about bow.' },
      ],
    },
    steps: [
      'Press Run. Both sensors give the raw reading.',
      'In the constructor, store the calibration in offset.',
      'In read, return the raw reading plus the offset.',
      'Submit. The sensors are read in turn to see whether they affect each other.',
    ],
    hints: [
      'There are two changes, one in each method.',
      'The constructor receives calibration and then ignores it.',
      '`offset = calibration;` and `return raw + offset;`',
    ],
    cause: { text: 'If both sensors give the same correction, they are sharing a variable. Go back to', lesson: 'masc-032' },
    gained: 'Nautilus can now carry several sensors, each with its own calibration.',
    task: {
      kind: 'code',
      file: 'sensor.cpp',
      starter: cc`// A temperature sensor that is always wrong by the same amount.
class Sensor {
 public:
  double offset;   // degrees Celsius, added to every reading

  // Runs once, when a sensor is made.
  Sensor(double calibration) {
    offset = 0;
  }

  // Raw reading in, corrected reading out.
  double read(double raw) {
    return raw;
  }
};
`,
      solution: cc`// A temperature sensor that is always wrong by the same amount.
class Sensor {
 public:
  double offset;   // degrees Celsius, added to every reading

  // Runs once, when a sensor is made.
  Sensor(double calibration) {
    offset = calibration;
  }

  // Raw reading in, corrected reading out.
  double read(double raw) {
    return raw + offset;
  }
};
`,
      harness: cc`#include "check.hpp"
#include "sensor.cpp"

int main() {
  using namespace masc;
  Sensor bow(0.3), stern(-1.2);
  std::cout << "Raw reading 14 C\nBow sensor, offset 0.3: " << bow.read(14) << " C\nStern sensor, offset -1.2: " << stern.read(14) << " C\n";
  if (!submitting()) return 0;
  expect("The constructor keeps the calibration", bow.offset, 0.3, " C", "Store calibration in offset.");
  expect("Bow adds its offset", bow.read(14), 14.3, " C", "Return raw plus offset.");
  expect("Stern uses its own offset", stern.read(14), 12.8, " C", "Each sensor keeps its own offset.");
  expect("Bow is the same after stern is used", bow.read(10), 10.3, " C", "Do not share a variable between sensors, and do not change offset in read.");
  expect("A perfect sensor changes nothing", Sensor(0).read(5.5), 5.5, " C", "An offset of 0 should leave the reading alone.");
}
`,
    },
  },
  {
    id: 'masc-036',
    will: 'You’ll split the heading controller into two files and repair the link between them.',
    matters: 'This matters because the same controller has to build into the simulator and into Nautilus.',
    minutes: '15–20',
    needs: ['bench', 'masc-031'],
    success: 'Both files build, they link into one program, and the controller gives the right rudder.',
    watch: 'What goes in the header file, and what goes in the other file?',
    after: 'The video splits a Shape class. You’ll split one function, which needs the same two kinds of file.',
    explain: [
      'A header, ending in .h, says what exists. A source file, ending in .cpp, says how it works. Other files include the header and never need to see the source.',
      'A line such as `double rudder(double commanded, double measured);` is a declaration. It is a promise that the function is somewhere. The version with a body is the definition.',
      'The build has two stages. First each .cpp is compiled by itself. Then the linker joins them and looks for everything that was promised. If the definition takes different inputs from the declaration, C++ treats them as two different functions. Each file compiles, and then the linker reports an undefined symbol.',
      'Two files can include the same header, bringing a definition into one compilation twice. Put `#pragma once` at the top of the header. Another common guard begins with `#ifndef` and `#define` using the same name and ends with `#endif`. The second time through, the compiler skips the guarded text.',
      'So read the message before you fix anything. Redefinition means the header. Undefined symbol means a promise nobody kept.',
    ],
    predict: {
      ask: 'The header promises rudder with two inputs. The source defines rudder with one. Which stage complains?',
      choices: [
        { text: 'Compiling controller.cpp', why: 'That file is valid on its own. It has simply defined a different function.' },
        { text: 'Compiling main.cpp', why: 'main.cpp trusts the header, so it compiles.' },
        { text: 'Linking', right: true, why: 'Yes. The linker looks for the two-input version and cannot find it.' },
      ],
    },
    steps: [
      'Press Run. Read the first error. It names gain and says it is defined twice.',
      'Open controller.h and put `#pragma once` on the first line. Run again. The error is different now.',
      'Open controller.cpp. Make rudder match the header, and work out the error inside it.',
      'Submit.',
    ],
    hints: [
      'Fix one message at a time. The second only appears after the first is gone.',
      'The two rudder lines must have the same inputs. The header ends with a semicolon and the source has a body.',
      '`double rudder(double commanded, double measured) { return gain * (commanded - measured); }`',
    ],
    cause: { text: 'If it says undefined symbol, the two rudder lines do not match. For compiling and linking, go back to', lesson: 'bench' },
    gained: 'Your controller is now a part that any Nautilus program can use.',
    task: {
      kind: 'code',
      file: 'controller.h',
      link: ['controller.cpp'],
      starter: cc`// What other files need to know about the controller.
const double gain = 0.02;   // rudder per degree of error

// Rudder from -1 (port) to 1 (starboard). Headings are in degrees.
double rudder(double commanded, double measured);
`,
      solution: cc`#pragma once
// What other files need to know about the controller.
const double gain = 0.02;   // rudder per degree of error

// Rudder from -1 (port) to 1 (starboard). Headings are in degrees.
double rudder(double commanded, double measured);
`,
      others: [
        {
          file: 'controller.cpp',
          starter: cc`#include "controller.h"

double rudder(double error) {
  return gain * error;
}
`,
          solution: cc`#include "controller.h"

double rudder(double commanded, double measured) {
  return gain * (commanded - measured);
}
`,
        },
      ],
      harness: cc`#include "check.hpp"
#include "controller.h"
// A second include, as happens when two parts of a mission both need the controller.
#include "controller.h"

int main() {
  using namespace masc;
  std::cout << "Built and linked.\nCommand 90, heading 70: rudder " << rudder(90, 70) << '\n';
  if (!submitting()) return 0;
  expect("Turns to starboard when it should", rudder(90, 70), 0.4, "", "Rudder is gain times commanded minus measured.");
  expect("Turns to port when it should", rudder(150, 180), -0.6, "", "A heading past the command needs a negative rudder.");
  expect("Centres on the heading", rudder(90, 90), 0, "", "No error means no rudder.");
}
`,
    },
  },
  {
    id: 'objects',
    will: 'You’ll trace a depth controller that forgets everything between updates.',
    matters: 'This matters because Nautilus floats up slightly, and only a controller with a memory can cancel that.',
    minutes: '15–20',
    needs: ['masc-032', 'masc-035'],
    success: 'The controller adds up its error, reset clears it, and Nautilus reaches 10 m instead of stopping short.',
    watch: 'When a program pauses at a breakpoint, what can you look at?',
    after: 'The browser has no breakpoints, so print the values instead. In Visual Studio Code you can pause on the same lines.',
    explain: [
      'This program builds, runs and gives believable numbers. The fault is in its state, which means the values it keeps from one update to the next. To find a fault like that, look at what the variables really hold. Do not guess.',
      'DepthHold should add each second’s error to total. Nautilus is slightly buoyant, so a small steady push is needed to stay down. While there is any error left, total grows and the push grows with it.',
      'Inside a method, a name on its own means the member of the object. But if you write a type in front, as in `double total = 0;`, you make a new local variable with the same name. The local one hides the member. This is called shadowing. You update the local, it disappears, and the member never moves.',
      'The compiler may warn about an unused variable. Read its warnings when something makes no sense.',
      'Print the value you suspect in every update. If it should grow and it does not, you have found the place.',
    ],
    equation: ['u=0.1\\,e+0.01\\sum e', 'The vertical thruster command u equals 0.1 times the present error plus 0.01 times the sum of every error so far.'],
    predict: {
      ask: 'The error is 2 m for three updates in a row. What should total be after the third?',
      choices: [
        { text: '2', why: 'That is one update. It means the earlier errors were forgotten.' },
        { text: '6', right: true, why: 'Yes. 2 + 2 + 2. The object has to remember between calls.' },
        { text: '0', why: 'It would only be 0 straight after a reset.' },
      ],
    },
    steps: [
      'Press Run. Nautilus should reach 10 m. See where it settles on the chart.',
      'Inside update, just before return, add `std::cout << "total " << total << "\\n";` and run. Watch whether it grows.',
      'Fix the line in update that makes a new variable. Then look for the same mistake in reset.',
      'Take out your print line and submit.',
    ],
    hints: [
      'Compare total at the top of the class with total inside update. They are two different variables.',
      'Remove the type, and the name means the member again.',
      'In update, delete `double total = 0;` and in reset write `total = 0;`',
    ],
    cause: { text: 'If only the reset test fails, the same hidden variable is in reset. For local variables, go back to', lesson: 'masc-032' },
    gained: 'Nautilus can now hold its depth even though it wants to float.',
    task: {
      kind: 'code',
      file: 'depth_hold.cpp',
      plot: { x: 'Seconds', y: 'Depth, m', lines: ['Nautilus', 'Target'] },
      starter: cc`#include <iostream>

// Holds a depth. update is called once a second.
class DepthHold {
 public:
  double wanted;      // metres
  double total = 0;   // sum of every error so far

  DepthHold(double depth) {
    wanted = depth;
  }

  // Returns the vertical thruster command. Positive pushes down.
  double update(double depth) {
    double error = wanted - depth;
    double total = 0;
    total = total + error;
    return 0.1 * error + 0.01 * total;
  }

  // Forgets the old errors before a new dive.
  void reset() {
    double total = 0;
  }
};
`,
      solution: cc`#include <iostream>

// Holds a depth. update is called once a second.
class DepthHold {
 public:
  double wanted;      // metres
  double total = 0;   // sum of every error so far

  DepthHold(double depth) {
    wanted = depth;
  }

  // Returns the vertical thruster command. Positive pushes down.
  double update(double depth) {
    double error = wanted - depth;
    total = total + error;
    return 0.1 * error + 0.01 * total;
  }

  // Forgets the old errors before a new dive.
  void reset() {
    total = 0;
  }
};
`,
      harness: cc`#include "check.hpp"
#include "depth_hold.cpp"

int main() {
  using namespace masc;
  // A simple teaching model. The command drives vertical speed, and buoyancy lifts at 0.4 m/s.
  DepthHold hold(10);
  double depth = 0;
  for (int t = 0; t <= 90; ++t) {
    row(t, depth, 10);
    depth = std::max(0.0, depth + 2 * hold.update(depth) - 0.4);
  }
  std::string words = nearly(depth, 10, 0.2) ? "Nautilus settles at " + text(std::round(depth * 10) / 10) + " m." : "Nautilus stops at " + text(std::round(depth * 10) / 10) + " m, short of 10 m.";
  std::cout << words << '\n';
  say(words);
  if (!submitting()) return 0;
  DepthHold a(10), b(5);
  double first = a.update(8);
  a.update(8);
  double third = a.update(8);
  expect("The first update", first, 0.22, "", "0.1 times the error of 2, plus 0.01 times the total of 2.");
  expect("The third update remembers the others", third, 0.26, "", "total should be 6 by now. Look for a second variable called total.");
  expect("Another controller has its own total", b.update(4), 0.11, "", "Keep total inside the class, not outside it.");
  a.reset();
  expect("Reset clears the total", a.update(8), 0.22, "", "reset should set the member, not a new variable.");
  check("Nautilus reaches 10 m", nearly(depth, 10, 0.2), text(std::round(depth * 10) / 10) + " m", "It stops short until the controller remembers its error.");
}
`,
    },
  },
  {
    id: 'masc-038',
    will: 'You’ll build a monitor that decides which samples to keep and reports their average.',
    matters: 'This matters because every later Nautilus mission needs clean data from noisy sensors.',
    minutes: '20–30',
    needs: ['masc-026', 'masc-030', 'masc-035'],
    success: 'The monitor keeps fresh readings in range, counts the rest as refused, and gives a safe average.',
    watch: 'Which operation can read a private attribute, and which can change it?',
    after: 'A setter can reject an impossible temperature before changing the object. A getter can expose the current result without giving a caller permission to rewrite it.',
    explain: [
      'This puts the module together. You have used comparisons, &&, classes, constructors and safe division. Here they work in one class that you can take to another program.',
      'Members after `private:` can only be changed by the class itself. Other code calls a method such as `accepted()` to read a count. Nobody outside can set it to a wrong number by mistake.',
      'A sample is kept when its value is inside the range and it is no older than the limit. The edges count as inside. A sample from the future has a negative age. Its clock is wrong, so refuse it.',
      'The average covers kept samples only. Before any are kept, return 0 so nothing divides by zero.',
      'Work in small steps. Make the constructor store its three inputs, then get add to answer true or false, then count, then average. Run after each one. When everything passes, download the file. It builds on your own computer with no changes.',
    ],
    predict: {
      ask: 'The range is 0 to 30 °C. The samples are 10, 20 and 99, all fresh. What is the average?',
      choices: [
        { text: '43', why: 'That includes 99, which should have been refused.' },
        { text: '15', right: true, why: 'Yes. Only 10 and 20 are kept, so 30 divided by 2.' },
        { text: '10', why: 'That divides 30 by all three samples. Divide by the number kept.' },
      ],
    },
    steps: [
      'Press Run to see what the empty monitor reports.',
      'Store the three limits in the constructor. Then make add return true only for a good sample.',
      'Count kept and refused samples, and add up the kept values.',
      'Make mean safe when nothing has been kept. Submit, then download your file.',
    ],
    hints: [
      'Age is `now - time`. A good sample passes four tests: value at or above low, at or below high, age at or above 0, and age at or below oldest.',
      'In add, when the sample is good, add 1 to kept, add value to sum and return true. Otherwise add 1 to refused and return false.',
      'In mean, write `if (kept == 0) { return 0; }` and then `return sum / kept;`',
    ],
    cause: { text: 'If only the edge tests fail, check for < where you need <=. Go back to', lesson: 'masc-026' },
    gained: 'You have a sample monitor of your own. Later missions will ask for it.',
    task: {
      kind: 'code',
      file: 'monitor.cpp',
      starter: cc`// Keeps good samples and counts the rest.
class SampleMonitor {
 public:
  // low and high are the allowed values. oldest is in seconds.
  SampleMonitor(double lowest, double highest, double oldestAge) {
  }

  // time is when the sample was taken. Both times are in seconds.
  // Returns true if the sample was kept.
  bool add(double value, double time, double now) {
    return false;
  }

  int accepted() { return kept; }
  int rejected() { return refused; }

  // Average of the kept samples, or 0 if there are none.
  double mean() {
    return 0;
  }

 private:
  double low = 0;
  double high = 0;
  double oldest = 0;
  int kept = 0;
  int refused = 0;
  double sum = 0;
};
`,
      solution: cc`// Keeps good samples and counts the rest.
class SampleMonitor {
 public:
  // low and high are the allowed values. oldest is in seconds.
  SampleMonitor(double lowest, double highest, double oldestAge) {
    low = lowest;
    high = highest;
    oldest = oldestAge;
  }

  // time is when the sample was taken. Both times are in seconds.
  // Returns true if the sample was kept.
  bool add(double value, double time, double now) {
    double age = now - time;
    if (value >= low && value <= high && age >= 0 && age <= oldest) {
      kept = kept + 1;
      sum = sum + value;
      return true;
    }
    refused = refused + 1;
    return false;
  }

  int accepted() { return kept; }
  int rejected() { return refused; }

  // Average of the kept samples, or 0 if there are none.
  double mean() {
    if (kept == 0) {
      return 0;
    }
    return sum / kept;
  }

 private:
  double low = 0;
  double high = 0;
  double oldest = 0;
  int kept = 0;
  int refused = 0;
  double sum = 0;
};
`,
      harness: cc`#include "check.hpp"
#include "monitor.cpp"
#include <limits>

int main() {
  using namespace masc;
  SampleMonitor m(0, 30, 2);
  m.add(10, 100, 100.5);
  m.add(20, 101, 101.5);
  m.add(99, 102, 102.5);
  m.add(15, 90, 103);
  std::cout << "Four samples: 10, 20, 99 (out of range) and 15 (13 seconds old)\nKept " << m.accepted() << ", refused " << m.rejected() << ", average " << m.mean() << " C\n";
  if (!submitting()) return 0;
  check("Counts kept and refused samples", m.accepted() == 2 && m.rejected() == 2, text(m.accepted()) + " kept, " + text(m.rejected()) + " refused", "Every call to add should raise one of the two counts.");
  expect("Averages the kept samples", m.mean(), 15, " C", "Use the sum and count of kept samples only.");
  SampleMonitor none(0, 30, 2);
  expect("No samples gives 0", none.mean(), 0, " C", "Check whether kept is 0 before you divide.");
  SampleMonitor edge(-2, 30, 2);
  bool low = edge.add(-2, 10, 10), high = edge.add(30, 10, 12);
  check("The edges are kept", low && high, std::string(low ? "low kept" : "low refused") + ", " + (high ? "high kept" : "high refused"), "Values on the limit, and samples exactly 2 seconds old, are good. Use >= and <=.");
  check("Just outside is refused", !edge.add(-2.01, 10, 10) && !edge.add(30.01, 10, 10) && !edge.add(5, 10, 12.01), text(edge.rejected()) + " refused", "Test the range and the age.");
  SampleMonitor clock(0, 30, 2);
  check("A sample from the future is refused", !clock.add(10, 50, 40), text(clock.rejected()) + " refused", "Its age is negative, so its clock is wrong.");
  check("A broken sensor is refused", !clock.add(std::numeric_limits<double>::quiet_NaN(), 40, 40), text(clock.accepted()) + " kept", "nan fails every comparison. Write tests that must be true for a good sample.");
  expect("Two monitors stay separate", m.mean(), 15, " C", "Keep the totals inside the class.");
}
`,
    },
  },
]
