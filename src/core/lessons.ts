import { adapter, controllerStarter, controllerSolution } from './controller.ts'
// Authored lessons for the 190-lesson path. Only finished lessons belong here.
import { rows } from './catalogue.ts'
import type { Check } from './report.ts'
import type { ShellTask } from './shell.ts'
import { tank } from './modules/tank.ts'
import { tools } from './modules/tools.ts'
import { helper } from './modules/check.ts'
import { pyHelper } from './modules/check.py.ts'
import { data } from './modules/data.ts'
import { cpp } from './modules/cpp.ts'
import { physics } from './modules/physics.ts'
import { hydro } from './modules/hydro.ts'
import { control } from './modules/control.ts'
import { acoustics } from './modules/acoustics.ts'
import { comms } from './modules/comms.ts'
import { moos } from './modules/moos.ts'
import { ros } from './modules/ros.ts'
import { navigation } from './modules/navigation.ts'
import { behaviours } from './modules/behaviours.ts'
import { fleet } from './modules/fleet.ts'
import { ocean } from './modules/ocean.ts'
import { adaptive } from './modules/adaptive.ts'
import { expedition } from './modules/expedition.ts'
export type Choice = { text: string; right?: true; why: string }
export type Graph = { x: string; y: string; lines: string[] }
export type CodeTask = {
  kind: 'code'
  file: string
  starter: string
  harness: string
  solution: string
  plot?: 'chart' | 'heading' | Graph
  /** More files the student edits. */
  others?: { file: string; starter: string; solution: string }[]
  /** Source files built separately and linked with main.cpp. */
  link?: string[]
  /** Read-only files the harness or the student includes. */
  extra?: Files
  /** Earlier lessons whose passed files are built into this one. */
  uses?: string[]
  /** Lessons whose code is stamped with one revision, in revision.hpp. */
  freeze?: string[]
  /** Files a passing run leaves for later lessons, here from the worked solution. */
  made?: Files
}
export type LinkTask = { kind: 'link' }
/** A setting the student changes before a run, or an answer they give before submitting. */
export type Control =
  | { id: string; label: string; min: number; max: number; step: number; value: number; unit?: string }
  | { id: string; label: string; options: string[]; value: string }
  | { id: string; label: string; number: true; unit?: string }
export type Settings = Record<string, number | string>
export type Trial = { rows?: number[][]; axes?: [string, string]; say: string; facts?: [string, string][] }
export type RigTask = {
  kind: 'rig'
  controls: Control[]
  plot?: Graph
  run: (s: Settings) => Trial
  /** Questions change with each attempt, so a remembered answer does not pass. */
  ask: (attempt: number) => { text: string; items: Control[] }
  judge: (runs: Settings[], answers: Settings, attempt: number) => Check[]
  /** Used by the tests: runs and answers that should pass. */
  worked: (attempt: number) => { runs: Settings[]; answers: Settings }
}
export type PartsTask = { kind: 'parts' }
export type PilotTask = { kind: 'pilot' }
export type DefenceTask = { kind: 'defence' }
export type CoreLesson = {
  id: string
  will: string
  matters: string
  minutes: string
  needs: string[]
  success: string
  watch: string
  after: string
  explain: string[]
  equation?: [string, string]
  predict: { ask: string; choices: Choice[] }
  steps: string[]
  hints: string[]
  /** The first lesson has no earlier one to go back to. */
  cause: { text: string; lesson?: string }
  gained: string
  task: CodeTask | LinkTask | RigTask | PartsTask | PilotTask | DefenceTask | ShellTask
}
const range: CoreLesson = {
  id: 'l2',
  will: 'You’ll calculate how far Nautilus is from its next waypoint.',
  matters: 'This matters because Nautilus must decide when to advance. Adding the lengths of the east and north legs overstates the direct distance.',
  minutes: '10–15',
  needs: ['masc-022', 'masc-023'],
  success: 'Your function gives the right range for five offsets, and a 50 m range counts as arrived.',
  watch: 'Which two measurements become the short sides of the triangle?',
  after: 'The video asks for sides a and b. On Nautilus they are the east and north offsets to the waypoint.',
  explain: [
    'The chart puts Nautilus at the centre. A waypoint is a pair of offsets in metres, one east and one north. West and south are negative.',
    'The two offsets meet at a right angle, so the straight line to the waypoint is the long side of a triangle. Square each offset, add them, then take the square root. In C++ the cmath library does this in one call, std::hypot(east, north).',
    'Adding the absolute values of the offsets gives the length of a dog-leg route, along one side and then the other. That is always at least as long as the direct line, so the vehicle would believe it is further away than it is.',
    'Squaring removes the sign. A waypoint 30 m west is as far away as one 30 m east. The bearing does change, because bearing depends on which side the waypoint is on.',
    'The arrival radius is a circle around the waypoint. Inside it, the vehicle counts the waypoint as reached and moves to the next one. A radius smaller than the position error can leave a vehicle circling a point it has already passed.',
  ],
  equation: [
    'r=\\sqrt{e^2+n^2}',
    'Range r in metres equals the square root of the east offset squared plus the north offset squared.',
  ],
  predict: {
    ask: 'The waypoint is 30 m east and 40 m north. What is the straight-line range?',
    choices: [
      { text: '70 m', why: 'That is 30 + 40, the length of the dog-leg along both sides. The direct line is shorter.' },
      { text: '50 m', right: true, why: 'Yes. 900 + 1,600 = 2,500, and the square root of 2,500 is 50.' },
      { text: '10 m', why: 'That is the difference between the offsets. It would mean the waypoint is closer than either offset alone.' },
    ],
  },
  steps: [
    'Press Run. The starter adds the two offsets. Compare the dashed range with the real position of the waypoint.',
    'Change distanceTo so it returns the straight-line range. Run again. Verify (30, 40), (−30, 40) and (0, 0) return 50 m, 50 m and 0 m. Why does reversing east change the bearing but leave the range unchanged?',
    'Nautilus is 50 m away and the arrival radius is 45 m. Predict what a 55 m radius changes, then set it and run.',
    'Submit. Your function is tested with offsets you have not seen, including negative ones and zero.',
  ],
  hints: [
    'The function has both offsets already. It is only combining them the wrong way.',
    'Use the cmath library. std::sqrt takes a square root and east * east squares a number.',
    'return std::hypot(east, north); gives the long side of the triangle directly.',
  ],
  cause: { text: 'If only the negative offsets fail, check you squared each offset before adding. For number types, go back to', lesson: 'masc-022' },
  gained: 'Nautilus can now measure its range to a waypoint and decide when it has arrived.',
  task: {
    kind: 'code',
    file: 'range.cpp',
    plot: 'chart',
    starter: `#include <cmath>

// Straight-line range from Nautilus to a waypoint, in metres.
// east and north are offsets in metres. West and south are negative.
double distanceTo(double east, double north) {
  return east + north;
}

// The waypoint counts as reached inside this distance, in metres.
double arrivalRadius = 45;
`,
    solution: `#include <cmath>

// Straight-line range from Nautilus to a waypoint, in metres.
// east and north are offsets in metres. West and south are negative.
double distanceTo(double east, double north) {
  return std::hypot(east, north);
}

// The waypoint counts as reached inside this distance, in metres.
double arrivalRadius = 55;
`,
    harness: `#include <cmath>
#include <iostream>
#include <string>
#include "range.cpp"

// Native build: c++ -std=c++17 main.cpp -o range && echo submit | ./range
static void check(const char* name, double east, double north, double want, const char* advice) {
  double got = distanceTo(east, north);
  bool ok = std::fabs(got - want) < 0.01;
  std::cout << "@check|" << name << '|' << ok << '|' << got << " m, expected " << want << " m|" << advice << '\\n';
}
int main() {
  std::string mode;
  std::cin >> mode;
  double range = distanceTo(30, 40);
  bool arrived = range <= arrivalRadius;
  std::cout << "@value|range|" << range << "\\n@value|radius|" << arrivalRadius << '\\n';
  std::cout << "Waypoint 30 m east, 40 m north\\nRange " << range << " m, arrival radius " << arrivalRadius << " m\\n";
  std::cout << (arrived ? "Arrived. Moving to the next waypoint.\\n" : "Not there yet. Keep steering.\\n");
  if (mode != "submit") {
    std::cout << "Range (−30, 40) = " << distanceTo(-30,40) << " m\\nRange (0, 0) = " << distanceTo(0,0) << " m\\n";
    return 0;
  }
  check("30 m east, 40 m north", 30, 40, 50, "The answer should be the direct line, not both sides added.");
  check("30 m west, 40 m north", -30, 40, 50, "A negative offset should not change the range. Square it first.");
  check("Already at the waypoint", 0, 0, 0, "Zero offsets should give zero.");
  check("5 m west, 12 m south", -5, -12, 13, "Both offsets are negative here. Range is never negative.");
  check("Long transit", 600, -2500, 2570.992, "Use double, not int, and avoid fixed answers.");
  bool sensible = arrivalRadius >= 50 && arrivalRadius <= 60;
  std::cout << "@check|50 m away counts as arrived|" << sensible << "|radius " << arrivalRadius << " m, expected 50 to 60 m|Set arrivalRadius to 55.\\n";
}
`,
  },
}
const feedback: CoreLesson = {
  id: 'f4',
  will: 'You’ll make Nautilus steer from its latest compass reading.',
  matters: 'This matters because a command based on an old reading keeps turning the vehicle after it should stop.',
  minutes: '10',
  needs: ['masc-031', 'masc-052'],
  success: 'Nautilus settles within 2° of the heading, from either side, and follows a new target.',
  watch: 'Watch how a controller compares where a system is with where it should be.',
  after: 'The setpoint is the heading we want. The compass supplies the measurement. When the rudder turns Nautilus, the next measurement changes. We will use only the proportional part of PID here.',
  explain: [
    'A controller compares what you asked for with what the sensor says. The difference is the error. On Nautilus, error is commanded heading minus measured heading, in degrees. Positive error means turn to starboard, the right.',
    'Say the command is 90° and the compass reads 70°. The error is 20°. A moment later the compass reads 84°. The error is now 6°, so the rudder should ease off. This only works if the controller reads the compass again each time.',
    'A loop that sends a command without checking the result is open. It can be right by luck on a calm day. A current, a slow rudder or a different speed will push it off and nothing corrects it.',
    'A compass wraps at north. With a target of 10° and a reading of 350°, raw subtraction gives −340°. `std::remainder(commanded - heading, 360.0)` returns the short turn of +20°. Each degree of error requests 0.6° of rudder. A 20° error requests 12°. The servo limits travel to ±30°.',
    'Gain sets how hard the rudder responds to each degree of error. Zero gain ignores the error completely. Too much gain swings the vehicle past the target.',
  ],
  equation: [
    'u=K(h_{\\rm command}-h_{\\rm measured})',
    'Rudder command u equals gain K times the commanded heading minus the measured heading.',
  ],
  predict: {
    ask: 'Nautilus is facing 60° and its target is 90°. What is the heading error?',
    choices: [
      {text:'15°',why:'That halves the difference. Calculate the full error before multiplying by a gain.'},
      {text:'30°',right:true,why:'90° − 60° = 30°. Positive means a starboard turn. At a gain of 0.6 that calls for 18° of rudder.'},
      {text:'60°',why:'That is the measured heading. The error is how far the measurement is from the command.'},
      {text:'150°',why:'Adding the readings gives 150°. Subtract the measured heading from the target.'},
    ],
  },
  steps: [
    'Run the fixed command. Watch the trace pass 90° because the starter keeps requesting 12° of rudder.',
    'In update, subtract the measured heading from the new command. Wrap that difference onto the shortest turn. Keep the reference in Vehicle& so changes reach the simulated submarine.',
    'Multiply error by kp. Pass the result in degrees to auv.setRudder. Run again and watch the rudder ease as the heading settles.',
    'Submit to test both directions, a changed target, crossing north and actuator limits. Open the full laboratory to fly the saved controller.',
  ],
  hints: [
    'The measured value changes 20 times a second. Read it inside update. The trial starts with a 90° command and also asks for other headings.',
    'Use std::remainder(commanded - heading, 360.0) for signed error. Positive rudder should increase the compass reading.',
    'double rudder = kp * error; followed by auv.setRudder(rudder); passes degrees to the servo. It limits the command to ±30°.',
  ],
  cause: { text: 'If it turns away from the target, the subtraction is the wrong way round. For turns across north, go back to', lesson: 'masc-052' },
  gained: 'You have implemented your first autonomous heading controller.',
  task: {
    kind: 'code',
    file: 'steer.cpp',
    plot: 'heading',
    starter: controllerStarter,
    solution: controllerSolution,
    harness: `#include <algorithm>
#include <cmath>
#include <iostream>
#include <string>
#include "steer.cpp"

// Native build: c++ -std=c++17 main.cpp -o steer && echo submit | ./steer
struct Result { double end, before, peak, moved; };
// Training model of yaw at constant speed. Same rudder lag and turn rate as the Nautilus tank.
static Result trial(double start, double target, double later, bool show) {
  double heading = start, yaw = 0, fin = 0, moved = 0, peak = 0, before = 0;
  const double dt = 0.05;
  for (int i = 0; i <= 800; ++i) {
    double want = i < 400 ? target : later;
    double u = rudder(want, heading);
    if (!std::isfinite(u)) u = 0;
    u = std::clamp(u, -1.0, 1.0);
    if (show && i % 4 == 0) std::cout << "@row|" << i * dt << '|' << want << '|' << heading << '|' << u << '\\n';
    if (i == 399) before = std::fabs(heading - target);
    fin += dt * (u - fin) / 0.18;
    yaw += dt * (42 * fin - yaw) / 0.78;
    heading += dt * yaw;
    moved = std::max(moved, std::fabs(heading - start));
    if (i < 400) peak = std::max(peak, (heading - target) * (target > start ? 1 : -1));
  }
  return {std::fabs(heading - later), before, peak, moved};
}
static void check(const char* name, bool ok, double got, const char* unit, const char* advice) {
  std::cout << "@check|" << name << '|' << ok << '|' << std::round(got * 10) / 10 << unit << '|' << advice << '\\n';
}
int main() {
  std::string mode;
  std::cin >> mode;
  Result r = trial(70, 90, 90, true);
  std::cout << "Command 90 degrees, start 70 degrees\\nError after 40 s: " << std::round(r.end * 10) / 10 << " degrees\\n";
  double first = rudder(90, 70), next = rudder(90, 84);
  std::cout << "@value|at70|" << first*30 << '\\n' << "@value|at84|" << next*30 << '\\n';
  std::cout << "At 70 and 84 degrees your rudder requests " << first*30 << " and " << next*30 << " degrees. Expected 12 and 3.6.\\n";
  if (mode != "submit") return 0;
  check("The rudder moves the vehicle", r.moved > 5, r.moved, " degrees turned", "The heading never changed. Check the gain is not zero.");
  check("A fresh reading eases the rudder", std::fabs(next) < std::fabs(first) && first > 0, next, " rudder at 84 degrees", "The command should shrink as the error falls from 20 to 6 degrees. Use measured in the error.");
  check("Turns right and settles on 90", r.end < 2, r.end, " degrees off", "Error is commanded minus measured. If it swings, lower the gain.");
  const double right = rudder(10, 350), port = rudder(350, 10);
  check("Cross north by the short turn", std::fabs(right - 0.4) < .01 && std::fabs(port + 0.4) < .01, right * 30, " degrees, expected +12 and -12 in reverse", "Wrap the difference with std::remainder before multiplying by 0.6.");
  const double hard = rudder(170, 10);
  check("Actuator limit", std::isfinite(hard) && hard > 0 && hard <= 1 && std::fabs(rudder(10,170)) <= 1, hard*30, " degrees, expected positive up to 30", "Use setRudder in degrees. A 96 degree request saturates at 30.");
  check("Signed correction", std::fabs(first-.4)<.01 && std::fabs(next-.12)<.01, first*30, " degrees at 70, expected 12", "With gain 0.6, errors of 20 and 6 request 12 and 3.6 degrees.");
  Result left = trial(200, 150, 150, false);
  check("Turns left and settles on 150", left.end < 2, left.end, " degrees off", "A negative error should turn to port.");
  Result moved = trial(100, 130, 95, false);
  check("Follows a new target", moved.before < 2 && moved.end < 2, moved.end, " degrees off", "Use commanded in the error instead of a fixed number.");
}
`,
  },
}
const link: CoreLesson = {
  id: 'l12',
  will: 'You’ll calculate when a reply can arrive.',
  matters: 'This matters because a short timeout can trigger a retry while the first reply is still travelling.',
  minutes: '10–15',
  needs: ['masc-135', 'masc-136'],
  success: 'You choose a timeout that waits for the reply without wasting more than a quarter of that time, on two different links.',
  watch: 'Listen for the difference between transmitting bits and a signal travelling. What changes when that signal is sound in water?',
  after: 'Divide the packet length in bits by the bit rate to find airtime. Divide the range by the signal speed to find travel time. Across 3 km a radio signal in air takes about 10 microseconds. Sound at 1,500 m/s in seawater takes 2 seconds each way.',
  explain: [
    'Two separate delays add up on any link. Airtime is how long the modem takes to send the bits, packet size divided by data rate. Propagation is how long the signal takes to cross the gap, distance divided by wave speed.',
    'On a radio link you can usually ignore propagation. Light crosses 3 km in about 10 microseconds. Sound in seawater takes 2 seconds for the same 3 km, about 200,000 times longer.',
    'A reply has to come all the way back. Even an instant answer with no data needs two crossings. At 3 km and 1,500 m/s that is 4 seconds, whatever the data rate.',
    'Real exchanges add more. Both packets take airtime and the far modem needs time to process. Your timeout has to cover the whole sum.',
    'Radio habits cause trouble here. A 1 second retry timer is generous on Wi-Fi. Underwater it fires before the first reply can arrive, and the extra packet can collide with the one you were waiting for.',
  ],
  equation: [
    't_{\\rm reply}=\\frac{2d}{c}+\\frac{2\\cdot 8B}{R}+t_{\\rm process}',
    'Reply time equals twice the distance over sound speed, plus airtime for two packets of B bytes at R bits per second, plus processing time.',
  ],
  predict: {
    ask: 'Two modems are 3 km apart. Sound travels at 1,500 m/s. Is a 3 second timeout long enough for an immediate reply?',
    choices: [
      { text: 'Yes, the signal arrives in 2 seconds', why: 'It reaches the far modem in 2 seconds, but the reply still has to travel back. That is another 2 seconds.' },
      { text: 'No, the reply needs at least 4 seconds', right: true, why: 'Yes. 3,000 ÷ 1,500 is 2 seconds each way, so 4 seconds before any airtime or processing.' },
      { text: 'Yes, 3 km is almost instant', why: 'That is true for radio. Sound in water is about 200,000 times slower than light in air.' },
    ],
  },
  steps: [
    'Leave packet size and processing at zero. Set a 3 second timeout and watch where it falls on the timeline.',
    'Move the timeout until the reply arrives first. Then double the distance and predict the new reply time.',
    'Add a 125 byte packet at 1,000 bits per second, then half a second of processing. See which part of the timeline grows.',
    'Submit a timeout for each of the two links shown. Work them out before you check.',
  ],
  hints: [
    'Work out one crossing first. Distance divided by sound speed gives seconds.',
    'Double the crossing time. Then add the airtime of both packets. One byte is 8 bits.',
    'For 3,000 m, 1,500 m/s, 125 bytes at 1,000 bits per second and 0.5 s processing: 4 + 2 + 0.5 = 6.5 seconds.',
  ],
  cause: { text: 'If your answer is about half the right one, you counted only one crossing. For sound speed in water, go back to', lesson: 'masc-135' },
  gained: 'Nautilus can now wait the right amount of time for an acoustic reply.',
  task: { kind: 'link' },
}
const place = (id: string) => rows.findIndex((r) => r.id === id)
export const authored: CoreLesson[] = [range, feedback, link, ...tank, ...tools, ...cpp, ...data, ...physics, ...hydro, ...control, ...acoustics, ...comms, ...moos, ...ros, ...navigation, ...behaviours, ...fleet, ...ocean, ...adaptive, ...expedition].sort((a, b) => place(a.id) - place(b.id))
export type Files = Record<string, string>
export const starters = (t: CodeTask): Files => Object.fromEntries([[t.file, t.starter], ...(t.others ?? []).map((o) => [o.file, o.starter])])
export const solutions = (t: CodeTask): Files => Object.fromEntries([[t.file, t.solution], ...(t.others ?? []).map((o) => [o.file, o.solution])])
export const python = (t: CodeTask) => t.file.endsWith('.py')
const earlier = (id: string, kept: Record<string, Files | undefined>): Files => {
  const t = lesson(id)!.task as CodeTask
  return kept[id] ?? { ...solutions(t), ...t.made }
}
/** A short stamp for a set of earlier code, so a log can say which version made it. */
export function revision(ids: string[], kept: Record<string, Files | undefined> = {}) {
  let h = 0x811c9dc5
  for (const c of JSON.stringify(ids.map((id) => Object.entries(earlier(id, kept)).sort(([a], [b]) => (a < b ? -1 : 1))))) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193)
  return (h >>> 0).toString(16).padStart(8, '0')
}
/** Everything needed to run a lesson, here or on the student's own computer. */
function linked(files:Files):Files {
  return files['steer.cpp'] ? {...files,'steer.cpp':adapter(files['steer.cpp'])} : files
}
export const program = (t: CodeTask, files: Files, kept: Record<string, Files | undefined> = {}): Files => ({
  ...Object.assign({}, ...(t.uses ?? []).map((id) => linked(earlier(id, kept)))),
  ...(t.freeze && { 'revision.hpp': `#pragma once\n// Worked out from the code of ${t.freeze.length} earlier lessons. It changes when any of them does.\ninline const char* revision = "${revision(t.freeze, kept)}";\n` }),
  ...t.extra,
  ...linked(files),
  ...(python(t) ? { 'main.py': t.harness, 'check.py': pyHelper } : { 'main.cpp': t.harness, 'check.hpp': helper }),
})
export const original = (id: string) => !id.startsWith('masc-')
export const lesson = (id: string) => authored.find((l) => l.id === id)
export type Link = { metres: number; speed: number; bytes: number; bps: number; processing: number }
export const legs = (k: Link) => {
  const air = (8 * k.bytes) / k.bps
  const travel = k.metres / k.speed
  return { air, travel, processing: k.processing, reply: 2 * travel + 2 * air + k.processing }
}
/** Two test links per attempt. They change each time, so a remembered answer does not pass. */
export function challenge(attempt: number): [Link, Link] {
  const k = attempt % 5
  return [
    { metres: 1500 * (2 + k), speed: 1500, bytes: 0, bps: 1000, processing: 0 },
    { metres: 750 * (3 + k), speed: 1500, bytes: 125 * (1 + (k % 3)), bps: 1000, processing: 0.5 },
  ]
}
export const fits = (k: Link, timeout: number) => {
  const { reply } = legs(k)
  return Number.isFinite(timeout) && timeout >= reply - 1e-9 && timeout <= reply * 1.25
}
