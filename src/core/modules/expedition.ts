// Module 16, the final Nautilus research expedition. It builds on the student's own code from modules 2, 4 and 6.
import type { CoreLesson } from '../lessons.ts'
import { judge, vehicle } from './expedition.sim.ts'
import logs from './expedition.logs.json' with { type: 'json' }
const cc = String.raw
const early = ['f4', 'l2', 'f3', 'masc-052']
const sim = { 'expedition.hpp': vehicle, 'judge.hpp': judge }
const plan = (spacing: string, rev: string, same: string, home: string) => cc`#include "expedition.hpp"

// Everything needed to repeat a survey.
struct Mission {
  std::string vehicle;
  std::string revision;       // the code it was planned with
  int seed;                   // sets the sensor noise, so a run can be repeated
  double sampleEvery;         // seconds
  std::vector<Waypoint> route;
};

// A fixed survey. Legs run north and south between 40 and 260 m, and step to the east.
// now is the revision of your code today.
Mission baseline(std::string now) {
  Mission m;
  m.vehicle = "MASC-01";
  m.revision = ${rev};
  m.seed = 190;
  m.sampleEvery = 5;
  double spacing = ${spacing};
  bool northwards = true;
  for (double east = 20; east <= 380; east = east + spacing) {
    double first = northwards ? 40 : 260;
    double second = northwards ? 260 : 40;
    m.route.push_back({east, first});
    m.route.push_back({east, second});
    northwards = !northwards;
  }
${home}  return m;
}

// True if the mission was planned with the code we have now.
bool sameCode(const Mission& m, std::string now) {
  return ${same};
}

// Metres from the harbour along the whole route.
double routeMetres(const Mission& m) {
  double total = 0;
  Waypoint from = {20, 20};
  for (Waypoint to : m.route) {
    total = total + distanceTo(to.east - from.east, to.north - from.north);
    from = to;
  }
  return total;
}
`
const survey = (steer: string, missing: string) => cc`#include "expedition.hpp"
#include "mission.cpp"

// One line of the raw log. A missing reading leaves its place empty.
void record(Vehicle& auv, std::ostream& log) {
  Reading t = auv.temperature();
  log << auv.name() << ',' << auv.time() << ',' << auv.east() << ',' << auv.north() << ',' << auv.depth() << ',';
${missing}}

// Follows the route and samples on time. Gives up after an hour.
void survey(Vehicle& auv, const Mission& m, std::ostream& log) {
  int next = 0;
  double due = 0;
  int count = m.route.size();
  while (next < count && auv.time() < 3600) {
    if (auv.time() >= due) {
      record(auv, log);
      due = due + m.sampleEvery;
    }
    double east = m.route[next].east - auv.east();
    double north = m.route[next].north - auv.north();
    if (distanceTo(east, north) < 8) {
      next = next + 1;
      continue;
    }
    double wanted = bearingTo(east, north);
    double heading = auv.heading();
    auv.step(${steer});
  }
}
`
const tactics = (turn: string, done: string) => cc`#include "expedition.hpp"

// The newest readings of one leg, oldest first. A leg starts when the vehicle turns.
// Water north of the front is below 13.5 degrees and water south of it is above.
// Returns true once the vehicle is clearly through the front and should turn back.
bool turnBack(const std::vector<Reading>& leg, bool northwards) {
${turn}}

// mine is how far this vehicle has got and partner is how far the other one had got, both in metres east.
// age is how old the partner's report is, in seconds.
// direction is 1 if this vehicle is working towards the east and -1 if it is working towards the west.
// Returns true once the two vehicles have met, so this one can stop.
bool finished(double mine, double partner, double age, double direction) {
${done}}
`
const py = String.raw
const analyse = (energy: string, error: string, half: string, match: string) => py`import csv


def read(path):
    """Returns the header as a dict and the rows as a list of dicts."""
    with open(path) as f:
        header = dict(part.split('=') for part in f.readline().strip('# \n').split())
        return header, list(csv.DictReader(f))


def crossings(rows):
    """Where the temperature passes 13.5, as (east, north, half the distance between the two samples)."""
    found = []
    good = [row for row in rows if row['flag'] == 'good']
    for a, b in zip(good, good[1:]):
        if a['vehicle'] != b['vehicle']:
            continue
        ta, tb = float(a['temperature']), float(b['temperature'])
        if (ta > 13.5) == (tb > 13.5):
            continue
        k = (13.5 - ta) / (tb - ta)
        ea, na, eb, nb = float(a['east']), float(a['north']), float(b['east']), float(b['north'])
        gap = ((eb - ea) ** 2 + (nb - na) ** 2) ** 0.5
        found.append((ea + k * (eb - ea), na + k * (nb - na), ${half}))
    return sorted(found)


def energy(rows):
    """Watt-hours used by every vehicle in the log. Each one uses 120 W while it runs."""
${energy}

def mean_error(estimate, truth):
    """Mean distance between two lists of front positions, in metres."""
${error}

def coverage(points, width=400, reach=25):
    """Percent of the width that lies within reach metres of a crossing."""
    covered = [e for e in range(width) if any(abs(e - p[0]) <= reach for p in points)]
    return 100 * len(covered) / width


def matched(a, b):
    """True if two headers describe surveys that can be compared."""
    return ${match}
`
const base: Omit<CoreLesson, 'id' | 'will' | 'matters' | 'needs' | 'success' | 'watch' | 'after' | 'explain' | 'predict' | 'steps' | 'hints' | 'cause' | 'gained' | 'task'> = { minutes: '15–20' }
export const expedition: CoreLesson[] = [
  {
    ...base,
    id: 'l26',
    will: 'You’ll plan the baseline survey and stamp it with the version of your own code that will fly it.',
    matters: 'This matters because a result nobody can trace back to its software cannot be checked or repeated.',
    needs: ['l22', 'region', 'logs'],
    success: 'The plan covers the whole area, fits the energy, comes home and knows when your code has changed.',
    watch: 'Which movements and camera actions can the pilot put into a plan?',
    after: 'The operator combines instructions. You will specify movements and sampling in code, which lets a teammate reproduce your mission.',
    explain: [
      'You have built all the parts. Now they fly together. Nautilus will use your `rudder`, `distanceTo`, `bearingTo` and `turnTo` exactly as you last passed them.',
      'The question is where the temperature front lies across an area 400 m wide. A fixed survey answers it first. That is the baseline, and you will test the adaptive survey under the same conditions. A worse result is useful too.',
      'Your four files are stamped with a revision, an eight character code worked out from their contents. Change one letter and the revision changes. Store it in the mission when you plan. Later, compare it with the code you have then. If they differ, the plan is out of date.',
      'The legs run north and south. Anywhere between two legs is a guess, so keep them no more than 100 m apart. Closer legs cost more. At 1.5 m/s and 120 W, each 1,000 m takes 22 Wh. You may use 50 Wh, and that includes the trip home.',
      'The seed sets the sensor’s random error. With the same seed, a run repeats exactly.',
    ],
    predict: {
      ask: 'You plan the survey today. Tomorrow you change the gain in your heading controller and pass that lesson again. What should happen to the plan?',
      choices: [
        { text: 'Nothing, the route is the same', why: 'The route is the same and the track will not be. The log would name code that did not fly it.' },
        { text: 'It should be refused until you plan again', right: true, why: 'Yes. The revision in the plan no longer matches the code.' },
        { text: 'It should switch back to the old gain', why: 'Nothing keeps two versions here. It can only notice the difference and stop.' },
      ],
    },
    steps: [
      'Press Run. Look at how many legs there are, where the track ends and what it costs.',
      'Store the revision in the mission, and make `sameCode` compare the two.',
      'Choose a spacing that leaves no gap over 100 m and stays inside 50 Wh.',
      'Add the harbour, 20 m east and 20 m north, as the last waypoint. Then submit.',
    ],
    hints: [
      '380 − 20 is 360 m of width. How many equal steps of under 100 m is that?',
      'Work out the cost of 5 legs of 220 m, 4 steps, and the trip back. Then try 6 legs.',
      '`m.revision = now;`, a spacing of 90, `m.route.push_back({20, 20});` and `m.revision == now`.',
    ],
    cause: { text: 'If the energy is too high, your legs are too close together. For turning a question into limits like these, go back to', lesson: 'l22' },
    gained: 'Nautilus has a baseline plan that says exactly which code it was made for.',
    task: {
      kind: 'code',
      file: 'mission.cpp',
      plot: { x: 'Metres east', y: 'Metres north', lines: ['Planned route'] },
      uses: early,
      freeze: early,
      extra: sim,
      starter: plan('180', '"latest"', 'true', ''),
      solution: plan('90', 'now', 'm.revision == now', '  m.route.push_back({20, 20});\n'),
      harness: cc`#include "expedition.hpp"
#include "mission.cpp"
#include "judge.hpp"
using namespace masc;

int main() {
  const bool submit = submitting();
  Mission m = baseline(revision);
  const double wh = 120 * routeMetres(m) / 1.5 / 3600;
  notes.lines.push_back("@row|20|20");
  std::vector<double> legs;
  double low = 1e9, high = -1e9, west = 1e9, east = -1e9;
  for (std::size_t i = 0; i < m.route.size(); i++) {
    const Waypoint w = m.route[i];
    notes.lines.push_back("@row|" + text(w.east) + '|' + text(w.north));
    low = std::min(low, w.north), high = std::max(high, w.north), west = std::min(west, w.east), east = std::max(east, w.east);
    if (i && std::fabs(w.east - m.route[i - 1].east) < 1 && std::min(w.north, m.route[i - 1].north) <= 60 && std::max(w.north, m.route[i - 1].north) >= 240) legs.push_back(w.east);
  }
  std::sort(legs.begin(), legs.end());
  double gap = legs.empty() ? 400 : std::max(2 * (legs.front() - 0), 2 * (400 - legs.back()));
  for (std::size_t i = 1; i < legs.size(); i++) gap = std::max(gap, legs[i] - legs[i - 1]);
  std::cout << "Code revision " << revision << "\nPlan made with " << m.revision << "\n" << legs.size() << " legs, widest gap " << gap << " m\n" << std::round(routeMetres(m)) << " m, " << round1(wh) << " Wh\n";
  const bool home = !m.route.empty() && distanceTo(m.route.back().east - 20, m.route.back().north - 20) < 10;
  say(text(legs.size()) + " legs and " + round1(wh) + " Wh. " + (home ? "It ends at the harbour." : "It does not end at the harbour."));
  if (!submit) return 0;
  check("It names the vehicle", m.vehicle == "MASC-01", m.vehicle, "Nautilus is MASC-01 in every log.");
  check("It records today's code", m.revision == revision && baseline("0000abcd").revision == "0000abcd", m.revision, "Store the value of now. A typed revision goes out of date.");
  Mission old = m;
  old.revision = "1234abcd";
  Mission same = m;
  same.revision = "1234abcd";
  check("It notices changed code", !sameCode(old, "1234abce") && sameCode(same, "1234abcd"), sameCode(old, "1234abce") ? "a changed version was accepted" : "compared", "Return whether the revision in the mission equals now.");
  check("No gap over 100 m", gap <= 100.5, round1(gap) + " m", "Reduce the spacing. The first and last legs should be within 50 m of each edge.");
  check("It stays inside the area", low >= 20 && high <= 280 && west >= 20 && east <= 380, round1(west) + " to " + round1(east) + " m east", "Keep 20 m from every edge. The area is 400 by 300 m.");
  check("It fits the energy", wh <= 50 && wh > 10, round1(wh) + " Wh of 50", "Fewer legs cost less. Look for the widest spacing that is still allowed.");
  check("It comes home", home, m.route.empty() ? "no route" : "ends at " + round1(m.route.back().east) + ", " + round1(m.route.back().north), "Add a last waypoint at 20 m east and 20 m north.");
  // The plan is flown by the controller from the heading lesson.
  Vehicle auv("MASC-01", {20, 20}, 300, [](double, double) { return 0.0; }, 1);
  for (int i = 0; i < 600; i++) auv.step(rudder(auv.heading() + turnTo(45, auv.heading()), auv.heading()));
  const double off = std::fabs(turnTo(45, auv.heading()));
  check("Your own controller steers it", off < 5, round1(off) + " degrees off after 30 s", "Your heading controller does not settle here. Open its lesson in Module 2 and pass it again.");
}
`,
    },
  },
  {
    ...base,
    id: 'masc-186',
    will: 'You’ll write the check that decides whether Nautilus may leave the dock.',
    matters: 'This matters because every one of these faults can be fixed on the dock, and none of them can at 5 m down.',
    needs: ['l26', 'region', 'masc-156'],
    success: 'Your check finds each fault, fixes what it can, tests again and knows when to stay ashore.',
    watch: 'What do the people on the boat do with the vehicle before they let it go?',
    after: 'We could not check the words in this clip, so go by the pictures. Your version of the same job is a list of tests in code.',
    explain: [
      'A preflight check compares readings with limits you wrote down earlier. Here there are three.',
      'Calibration. The thermometer sits in a bath next to a reference. It must agree within 0.05 °C. A bigger difference would move the front you measure.',
      'Timing. Nautilus’s clock must be within 0.1 s of GPS time. At 1.5 m/s, a clock that is 10 s out puts every sample 15 m from where it was taken.',
      'Power. The battery holds 600 Wh when full. After the survey at least 180 Wh must be left.',
      'A fault can often be fixed. Fix it, then test everything again, because a repair that is not tested is a guess. A repair may also need a second try, as a clock does when a GPS message is missed.',
      'Some faults stay. A broken thermometer fails again after every calibration, and a loop that waits for it never ends. So allow three rounds. If a fault is still there, the answer is no.',
    ],
    predict: {
      ask: 'The clock was 4 s out. You synchronised it. What comes next?',
      choices: [
        { text: 'Launch', why: 'You have sent a command. You have not seen that it worked.' },
        { text: 'Read everything again', right: true, why: 'Yes. Only a new reading shows that it worked, and that nothing else changed.' },
        { text: 'Replace the clock', why: 'One fault and one fix do not show that the clock is broken. Test it first.' },
      ],
    },
    steps: [
      'Press Run. Three vehicles are on the dock. See which ones the starter clears for launch.',
      'Fill in `faults` so it returns the name of every test that fails.',
      'In `ready`, fix each fault, then read and test again, up to three rounds.',
      'Submit. One of the vehicles has a fault that cannot be fixed.',
    ],
    hints: [
      'Differences can be positive or negative. Use `std::fabs`.',
      'Put the reading inside the loop, so each round sees fresh values. Return true as soon as the list is empty.',
      'After the loop, test once more: `return faults(dock.read(), needed).empty();`',
    ],
    cause: { text: 'If a broken vehicle is cleared, the last reading was taken before the repair. For deciding when to stop, go back to', lesson: 'region' },
    gained: 'Nautilus only leaves the dock when its thermometer, clock and battery have all been tested.',
    task: {
      kind: 'code',
      file: 'preflight.cpp',
      extra: {
        'dock.hpp': cc`#pragma once
#include <cmath>
#include <string>
#include <vector>

// A vehicle on the dock, with faults you can repair. A teaching model.
struct Readings {
  double thermometer;  // degrees, in the bath
  double reference;    // degrees, the true value
  double clock;        // seconds, on the vehicle
  double gps;          // seconds, the true time
  double battery;      // watt-hours
};
class Dock {
 public:
  Dock(double offset, double late, double battery, int missedSyncs, bool broken)
      : offset_(offset), late_(late), battery_(battery), missed_(missedSyncs), broken_(broken) {}
  Readings read() {
    reads++;
    return {12.0 + offset_, 12.0, 5000 + 60.0 * reads + late_, 5000 + 60.0 * reads, battery_};
  }
  void calibrate() {  // matches the thermometer to the reference
    repairs++;
    offset_ = broken_ ? -offset_ : 0;
  }
  void synchronise() {  // sets the clock from GPS. A message is sometimes missed.
    repairs++;
    if (missed_-- <= 0) late_ = 0;
  }
  void charge() {  // fills the battery
    repairs++;
    battery_ = 600;
  }
  int reads = 0;
  int repairs = 0;

 private:
  double offset_, late_, battery_;
  int missed_;
  bool broken_;
};
`,
      },
      starter: cc`#include "dock.hpp"

// The name of every test that fails: "calibration", "clock" or "power".
// needed is the energy the survey will use, in watt-hours.
std::vector<std::string> faults(Readings r, double needed) {
  std::vector<std::string> found;
  if (r.battery < needed) {
    found.push_back("power");
  }
  return found;
}

// True if the vehicle may launch. Repairs what it can, for up to three rounds.
bool ready(Dock& dock, double needed) {
  std::vector<std::string> found = faults(dock.read(), needed);
  for (std::string fault : found) {
    if (fault == "calibration") dock.calibrate();
    if (fault == "clock") dock.synchronise();
    if (fault == "power") dock.charge();
  }
  return true;
}
`,
      solution: cc`#include "dock.hpp"

// The name of every test that fails: "calibration", "clock" or "power".
// needed is the energy the survey will use, in watt-hours.
std::vector<std::string> faults(Readings r, double needed) {
  std::vector<std::string> found;
  if (std::fabs(r.thermometer - r.reference) > 0.05) {
    found.push_back("calibration");
  }
  if (std::fabs(r.clock - r.gps) > 0.1) {
    found.push_back("clock");
  }
  if (r.battery - needed < 180) {
    found.push_back("power");
  }
  return found;
}

// True if the vehicle may launch. Repairs what it can, for up to three rounds.
bool ready(Dock& dock, double needed) {
  for (int round = 0; round < 3; round++) {
    std::vector<std::string> found = faults(dock.read(), needed);
    if (found.empty()) {
      return true;
    }
    for (std::string fault : found) {
      if (fault == "calibration") dock.calibrate();
      if (fault == "clock") dock.synchronise();
      if (fault == "power") dock.charge();
    }
  }
  return faults(dock.read(), needed).empty();
}
`,
      harness: cc`#include "check.hpp"
#include "preflight.cpp"
using namespace masc;

static std::string list(const std::vector<std::string>& v) {
  std::string s;
  for (const auto& x : v) s += (s.empty() ? "" : ", ") + x;
  return v.empty() ? "no faults" : s;
}
static bool only(const std::vector<std::string>& v, const std::string& x) { return x.empty() ? v.empty() : v.size() == 1 && v[0] == x; }
int main() {
  Dock good(0.01, 0.02, 600, 0, false), slow(0.0, 4.0, 600, 1, false), broken(0.4, 0.0, 600, 0, true);
  const bool a = ready(good, 42), b = ready(slow, 42), c = ready(broken, 42);
  const double left = std::fabs(slow.read().clock - slow.read().gps + 60);
  std::cout << "Healthy vehicle: " << (a ? "launch" : "stay") << "\nClock 4 s out: " << (b ? "launch" : "stay") << ", clock error now " << left << " s\nBroken thermometer: " << (c ? "launch" : "stay") << "\n";
  if (!submitting()) return 0;
  const Readings fine = {12.03, 12, 100.05, 100, 222};
  auto with = [&](double t, double clock, double battery) { Readings r = fine; r.thermometer = t; r.clock = clock; r.battery = battery; return faults(r, 42); };
  check("A healthy vehicle has no faults", with(12.03, 100.05, 222).empty(), list(with(12.03, 100.05, 222)), "These readings are all just inside their limits. 222 - 42 leaves 180 Wh.");
  check("Finds a warm thermometer", only(with(12.07, 100, 300), "calibration"), list(with(12.07, 100, 300)), "0.07 degrees is over the limit of 0.05.");
  check("Finds a cold thermometer", only(with(11.9, 100, 300), "calibration"), list(with(11.9, 100, 300)), "A difference can be negative. Compare its size, without the sign.");
  check("Finds a slow clock", only(with(12, 99.5, 300), "clock"), list(with(12, 99.5, 300)), "The clock is 0.5 s behind. Compare the size of the difference with 0.1.");
  check("Keeps the reserve", only(with(12, 100, 221), "power"), list(with(12, 100, 221)), "221 - 42 is 179 Wh. At least 180 Wh has to be left after the survey.");
  check("Finds two faults at once", with(13, 90, 300).size() == 2, list(with(13, 90, 300)), "Test every limit. Do not stop at the first fault.");
  check("Clears the healthy vehicle without repairs", a && good.repairs == 0, text(good.repairs) + " repairs", "With no faults, return true at once.");
  check("Tries the clock again", b && left < 0.1, text(left) + " s out after " + text(slow.repairs) + " repairs", "The first GPS message was missed. Read and test again after every repair.");
  check("Keeps the broken vehicle ashore", !c, c ? "cleared for launch" : "stayed ashore", "Its thermometer is still wrong after every calibration. Return false when the last test fails.");
  check("Stops trying", broken.repairs >= 2 && broken.repairs <= 3, text(broken.repairs) + " repairs", "Allow up to three rounds, then decide.");
  Dock flat(0, 0, 150, 0, false);
  const bool d = ready(flat, 42);
  check("Charges a low battery", d && flat.read().battery == 600, text(flat.read().battery) + " Wh", "A power fault is repaired with charge.");
}
`,
    },
  },
  {
    ...base,
    id: 'masc-187',
    will: 'You’ll fly the baseline survey with your own steering code and save its raw log.',
    matters: 'This matters because every later claim about the front rests on these numbers.',
    needs: ['l26', 'masc-186', 'l24'],
    success: 'Nautilus flies all five legs and comes home, and the log is complete, honest and repeatable.',
    watch: 'Which part of the baseline route should stay fixed when the thermometer misses a reading?',
    after: 'There is no clip for this run. Follow the five planned legs in the survey and check the raw log. A missing temperature changes a flag in the log. The next waypoint stays the same.',
    explain: [
      'This is the first run of everything together. Your plan gives the route. `bearingTo` turns the next waypoint into a heading, `rudder` steers, and `distanceTo` decides when to move on.',
      'There is one trap, and you have met it before. The legs run north, and north is both 0° and 360°. At 359° with a command of 1°, direct subtraction gives −358°. Your new controller wraps that difference to +2°. An older controller may still turn the long way round.',
      'To support both controllers, give each a nearby command. `turnTo` says how far to turn the short way. Add that to the heading you have now, and the error inside the controller is right.',
      'The thermometer misses a few readings in every hundred. Its value is then 0, which means nothing. Water at 0° would look like a huge front. Leave the place empty and write `missing` as the flag.',
      'The log’s first line records the survey, your code revision and the seed. Anyone with those three can make the same file again.',
    ],
    predict: {
      ask: 'Nautilus is heading 358° and the next waypoint is at 2°. Which equivalent command gives a +4° error even with plain subtraction?',
      choices: [
        { text: '2°', why: 'Your wrapped controller accepts 2°. Plain subtraction gives 2 − 358 = −356°, so an older controller would turn hard to port.' },
        { text: '362°', right: true, why: 'Yes. 358 + 4. The controller sees an error of 4° and eases to starboard.' },
        { text: '0°', why: 'That is not the way to the waypoint, and the error is still −358°.' },
      ],
    },
    steps: [
      'Press Run. Look at the track, and at the lowest temperature in the log.',
      'Pass a nearby command to `rudder`. Compare it with the direct call. A controller with internal wrapping should follow the same track.',
      'Fix `record` so a missing reading has no number. Run again and download the log.',
      'Submit. The survey is flown twice, and the two logs must match.',
    ],
    hints: [
      'Add a `std::cout` line to print wanted and heading on the first leg. Look at them near 0 and 360.',
      'The command should be the present heading plus the short turn.',
      '`rudder(heading + turnTo(wanted, heading), heading)` and `if (t.valid) { log << t.value << ",good\\n"; } else { log << ",missing\\n"; }`',
    ],
    cause: { text: 'If Nautilus circles at the start of a leg that runs north, the heading is going the long way round. Go back to', lesson: 'masc-052' },
    gained: 'Nautilus has flown its first complete survey, using your range function and saved steering controller.',
    task: {
      kind: 'code',
      file: 'survey.cpp',
      plot: { x: 'Metres east', y: 'Metres north', lines: ['Track'] },
      uses: [...early, 'l26'],
      freeze: early,
      extra: sim,
      made: logs.baseline,
      starter: survey('rudder(wanted, heading)', '  log << t.value << ",good\\n";\n'),
      solution: survey('rudder(heading + turnTo(wanted, heading), heading)', '  if (t.valid) {\n    log << t.value << ",good\\n";\n  } else {\n    log << ",missing\\n";\n  }\n'),
      harness: cc`#include "expedition.hpp"
#include "survey.cpp"
#include "judge.hpp"
using namespace masc;

static std::string fly(const Mission& m, double& wh, Waypoint& end) {
  Vehicle auv = nautilus(m.seed);
  std::ostringstream log;
  log << std::fixed << std::setprecision(2);
  survey(auv, m, log);
  wh = auv.energy();
  end = {auv.east(), auv.north()};
  return header("baseline", m.seed) + log.str();
}
int main() {
  const bool submit = submitting();
  const Mission m = baseline(revision);
  double wh = 0, again = 0;
  Waypoint end{}, other{};
  const std::string log = fly(m, wh, end);
  const auto list = lines(log);
  double lowest = 1e9, highest = -1e9;
  int missing = 0, wrong = 0;
  for (std::size_t i = 0; i < list.size(); i++) {
    const Line& l = list[i];
    if (i % 3 == 0) notes.lines.push_back("@row|" + text(l.east) + '|' + text(l.north));
    if (!l.good) { missing++; continue; }
    lowest = std::min(lowest, l.temperature), highest = std::max(highest, l.temperature);
    if (std::fabs(l.temperature - truth::water(l.east, l.north)) > 0.2) wrong++;
  }
  // How far the track strays from the planned lines, sampled at the legs.
  int reached = 0;
  for (const Waypoint& w : m.route) {
    double best = 1e9;
    for (const Line& l : list) best = std::min(best, distanceTo(l.east - w.east, l.north - w.north));
    if (best < 15) reached++;
  }
  const auto found = crossings(list);
  std::cout << list.size() << " samples, " << missing << " missing\nLowest " << round1(lowest) << ", highest " << round1(highest) << " degrees\n" << round1(wh) << " Wh, ends at " << round1(end.east) << ", " << round1(end.north) << "\nFront crossed " << found.size() << " times, mean error " << round1(frontError(found)) << " m\n";
  say(text(reached) + " of " + text(m.route.size()) + " waypoints reached, " + text(found.size()) + " crossings of the front.");
  keep("baseline.csv", log);
  std::ostringstream real;
  real << std::fixed << std::setprecision(2) << "east,front\n";
  for (int e = 20; e <= 380; e += 10) real << e << ',' << truth::front(e) << '\n';
  keep("truth.csv", real.str());
  if (!submit) return 0;
  check("The plan matches your code", sameCode(m, revision), m.revision, "Your earlier code has changed since you planned. Open Build the research mission and submit it again.");
  check("Every waypoint is reached", reached == (int)m.route.size(), text(reached) + " of " + text(m.route.size()), "Look at the track. On a leg that runs north, the heading must not go the long way round.");
  check("It comes home", distanceTo(end.east - 20, end.north - 20) < 10, round1(end.east) + ", " + round1(end.north), "The last waypoint is the harbour.");
  check("It fits the energy", wh <= 55, round1(wh) + " Wh", "Wandering costs energy. Fix the steering first.");
  bool steady = list.size() > 100;
  for (std::size_t i = 1; i < list.size(); i++) if (std::fabs(list[i].time - list[i - 1].time - m.sampleEvery) > 0.06) steady = false;
  check("A sample every 5 seconds", steady, text(list.size()) + " samples", "Leave the sampling lines as they were. Every sample needs its own line, even a missing one.");
  check("Missing readings are marked", missing >= 8 && log.find("missing") != std::string::npos, text(missing) + " marked", "When valid is false, write no number and the flag missing.");
  check("No false zeros", lowest > 11 && wrong == 0, round1(lowest) + " degrees at the lowest", "A missing reading was logged as 0. Leave its place empty.");
  check("The front is found on every leg", found.size() >= 5, text(found.size()) + " crossings", "Each leg should pass from warm water to cold, or back.");
  const std::string second = fly(m, again, other);
  check("The same run gives the same log", second == log, second == log ? "identical" : "different", "Something is left over from the first run. Keep every variable inside survey.");
}
`,
    },
  },
  {
    ...base,
    id: 'masc-188',
    will: 'You’ll fly the survey again with two vehicles that follow the front and share their progress.',
    matters: 'This matters because samples taken far from the front say almost nothing about where it is.',
    needs: ['masc-187', 'adapt', 'share'],
    success: 'The two vehicles cover the front together, produce a measurable estimate and leave at least 180 Wh of the 235 Wh mission allowance for recovery.',
    watch: 'What can a moving robot resolve that a fixed instrument cannot?',
    after: 'A mobile sensor can follow a changing feature. Your job is to steer towards a temperature boundary without spending the whole battery searching.',
    explain: [
      'The baseline spends most of its time in water that is plainly warm or plainly cold. An adaptive survey zigzags across the front and turns back soon after it has crossed.',
      'Turn too early and noise fools you. One reading can be wrong by 0.15°, and readings near the front are close to 13.5 anyway. So wait until the last three good readings are all at least 0.6° past 13.5. Going north that is below 12.9, and going south it is above 14.1. Skip missing readings. They tell you nothing.',
      'MASC-02 is a second vehicle with the same code. It starts at the eastern end and works west. Every 30 s each sends how far it has got by acoustic modem, and some messages are lost.',
      'When you have reached the place your partner last reported, the whole front is covered and you can go home. The report has an age. If it is more than 90 s old, do not rely on it. Carry on, because a gap in the data is worse than some overlap.',
      'Keep the water, sensor model, sample interval and code revision fixed. This comparison changes both the number of vehicles and the route. It tests the combined strategy. Count energy for both boats against one shared budget.',
    ],
    predict: {
      ask: 'You are going north. The last three readings are 12.7, missing, 12.8. Should Nautilus turn back?',
      choices: [
        { text: 'Yes, both readings are past the front', why: 'You have only two good readings. Look further back for a third before you decide.' },
        { text: 'Not on these three alone', right: true, why: 'Yes. You need three good readings, so look at the one before as well.' },
        { text: 'Yes, missing counts as cold', why: 'A missing reading has no temperature. Counting it as cold is the false zero again.' },
      ],
    },
    steps: [
      'Press Run. See how the zigzag behaves when one reading is enough to turn.',
      'Write `turnBack` so it needs three good readings in a row, skipping missing ones.',
      'Write `finished` for both directions, and ignore a report older than 90 s.',
      'Compare the error and the energy with the baseline, then submit.',
    ],
    hints: [
      'Go through leg from the end to the start. Count good readings until you have three.',
      'For the meeting point, `(partner - mine) * direction` is positive while there is still a gap.',
      '`if (northwards ? value > 12.9 : value < 14.1) { return false; }` for each of the three, and `return age <= 90 && (partner - mine) * direction <= 0;`',
    ],
    cause: { text: 'If one vehicle never stops, look at the sign of direction. For choosing samples from what you have seen, go back to', lesson: 'adapt' },
    gained: 'Nautilus and its partner can now map a front together, and decide for themselves where to look.',
    task: {
      kind: 'code',
      file: 'tactics.cpp',
      plot: { x: 'Metres east', y: 'Metres north', lines: ['Tracks', 'True front'] },
      uses: [...early, 'l26', 'masc-187'],
      freeze: early,
      extra: {
        ...sim,
        'explore.hpp': cc`#pragma once
// Two vehicles zigzag along the front with your turnBack and finished. You do not need to change this.

struct Explorer {
  Vehicle auv;
  double direction;       // 1 works east, -1 works west
  Waypoint home;
  double partner;         // how far the partner had got, in metres east
  double heard = 0;       // when that report was sent
  double reach = 0;       // how far this one has got
  bool northwards = true;
  bool returning = false;
  bool stopped = false;
  double due = 0;
  std::vector<Reading> leg = {};

  void step(std::ostream& log) {
    if (auv.time() >= due) {
      Reading t = auv.temperature();
      log << auv.name() << ',' << auv.time() << ',' << auv.east() << ',' << auv.north() << ',' << auv.depth() << ',';
      if (t.valid) log << t.value << ",good\n";
      else log << ",missing\n";
      due += 5;
      if (!returning) {
        leg.push_back(t);
        const bool edge = northwards ? auv.north() > 275 : auv.north() < 25;
        if (edge || turnBack(leg, northwards)) {
          northwards = !northwards;
          leg.clear();
        }
        reach = auv.east();
        returning = finished(reach, partner, auv.time() - heard, direction) || reach > 385 || reach < 15;
      }
    }
    // A steep zigzag, 70 degrees either side of due east or due west, keeps the crossings close together.
    double wanted = direction > 0 ? (northwards ? 20 : 160) : (northwards ? 340 : 200);
    if (returning) {
      const double east = home.east - auv.east(), north = home.north - auv.north();
      if (distanceTo(east, north) < 8) stopped = true;
      wanted = bearingTo(east, north);
    }
    const double heading = auv.heading();
    auv.step(rudder(heading + turnTo(wanted, heading), heading));
  }
};
struct Result {
  std::string log;
  double energy;
  double meeting;  // metres of overlap, or a gap if negative
};
inline Result explore(int seed, bool lossy) {
  Explorer one{Vehicle("MASC-01", {20, 110}, 20, truth::water, seed), 1, {20, 20}, 380};
  Explorer two{Vehicle("MASC-02", {380, 110}, 340, truth::water, seed + 1), -1, {380, 20}, 20};
  one.reach = 20, two.reach = 380;
  std::ostringstream log, far;
  log << std::fixed << std::setprecision(2);
  far << std::fixed << std::setprecision(2);
  for (int i = 0; i < 72000 && !(one.stopped && two.stopped); i++) {
    if (!one.stopped) one.step(log);
    if (!two.stopped) two.step(far);
    // A report every 30 s. Every third one is lost. Sound takes well under a second over this distance.
    const int n = i / 600;
    if (i % 600 == 0 && !(lossy && n % 3 == 2)) {
      two.partner = one.reach, two.heard = i * 0.05;
      one.partner = two.reach, one.heard = i * 0.05;
    }
  }
  return {log.str() + far.str(), one.auv.energy() + two.auv.energy(), one.reach - two.reach};
}
`,
      },
      made: logs.adaptive,
      starter: tactics(
        `  if (leg.empty()) {
    return false;
  }
  // One reading decides, and a missing one counts as 0.
  double value = leg.back().value;
  return northwards ? value < 13.5 : value > 13.5;
`,
        `  return mine >= partner;
`,
      ),
      solution: tactics(
        `  int good = 0;
  for (int i = (int)leg.size() - 1; i >= 0 && good < 3; i--) {
    if (!leg[i].valid) {
      continue;
    }
    double value = leg[i].value;
    if (northwards ? value > 12.9 : value < 14.1) {
      return false;
    }
    good = good + 1;
  }
  return good == 3;
`,
        `  return age <= 90 && (partner - mine) * direction <= 0;
`,
      ),
      harness: cc`#include "expedition.hpp"
#include "tactics.cpp"
namespace fixed {
#include "survey.cpp"
}
#include "judge.hpp"
#include "explore.hpp"
using namespace masc;

static std::vector<Reading> leg(std::vector<double> v) {
  std::vector<Reading> r;
  for (double x : v) r.push_back({x != 0, x});
  return r;
}
int main() {
  const bool submit = submitting();
  const fixed::Mission m = fixed::baseline(revision);
  Vehicle auv = nautilus(m.seed);
  std::ostringstream plain;
  plain << std::fixed << std::setprecision(2);
  fixed::survey(auv, m, plain);
  const double before = frontError(crossings(lines(plain.str())));
  const Result r = explore(m.seed, true);
  const auto list = lines(r.log);
  const auto found = crossings(list);
  const double error = frontError(found);
  // Each vehicle gets its own line, then the front. A missing value leaves a gap in the chart.
  const double none = std::nan("");
  for (std::size_t i = 0; i < list.size(); i++) {
    if (i && list[i].vehicle != list[i - 1].vehicle) row(none, none, none);
    if (i % 2 == 0) row(list[i].east, list[i].north, none);
  }
  for (int east = 0; east <= 400; east += 5) row(east, none, truth::front(east));
  std::cout << "Baseline: error " << round1(before) << " m, " << round1(auv.energy()) << " Wh\nAdaptive: error " << round1(error) << " m, " << round1(r.energy) << " Wh\n" << found.size() << " crossings, widest gap " << round1(widestGap(found)) << " m\n" << (r.meeting >= 0 ? "Overlap " : "Gap between the vehicles ") << round1(std::fabs(r.meeting)) << " m\n";
  say("Front error " + round1(error) + " m, against " + round1(before) + " m for the baseline.");
  keep("adaptive.csv", header("adaptive", m.seed) + r.log);
  if (!submit) return 0;
  check("Turns after three cold readings", turnBack(leg({14.9, 13.2, 12.5, 12.2, 12.1}), true), "going north", "The last three are all below 12.9, so turn.");
  check("Waits near the front", !turnBack(leg({14.9, 13.2, 12.5, 12.2}), true) && !turnBack(leg({14.2, 14.3, 13.4}), false), "two past it, one close", "Three good readings have to be 0.6 degrees past 13.5.");
  check("Turns after three warm readings", turnBack(leg({12.1, 13.9, 14.5, 14.8, 14.9}), false), "going south", "Going south the water gets warmer. Look for readings above 14.1.");
  check("Skips missing readings", turnBack(leg({14.9, 12.3, 12.2, 0, 12.1}), true) && !turnBack(leg({14.9, 12.3, 0, 12.1}), true) && !turnBack(leg({0, 0, 0}), true), "checked with one and three missing", "Use valid. A missing reading counts neither for nor against.");
  check("A short leg does not turn", !turnBack(leg({}), true) && !turnBack(leg({12.1, 12.0}), true), "with 0 and 2 readings", "Return true only after you have counted three good readings.");
  check("Stops when they meet, going east", finished(200, 190, 20, 1) && !finished(180, 190, 20, 1), "meeting at 190 m", "Working east, you have met when your position is past the partner's.");
  check("Stops when they meet, going west", finished(180, 190, 20, -1) && !finished(200, 190, 20, -1), "meeting at 190 m", "Working west, the test is the other way round. Use direction.");
  check("Does not trust an old report", !finished(200, 190, 120, 1) && finished(200, 190, 90, 1), "120 s old and 90 s old", "Over 90 s old means carry on.");
  check("The same conditions as the baseline", fixed::sameCode(m, revision), std::string("revision ") + revision, "Your earlier code has changed since you planned. Submit Build the research mission again.");
  check("No part of the front is skipped", widestGap(found) <= 60 && r.meeting > -10, round1(widestGap(found)) + " m at the widest", "The vehicles stopped too soon, or turned back before they had crossed.");
  check("Recovery reserve", r.energy > 0 && 235 - r.energy >= 180, round1(235 - r.energy) + " Wh left, minimum 180 Wh", "Sum both vehicles. A long detour can breach the shared 55 Wh limit.");
  check("Two measurable estimates", found.size() >= 2 && std::isfinite(error) && std::isfinite(before) && error >= 0 && before >= 0, round1(error) + " m against " + round1(before), "Check for crossings on both routes. Either strategy may win.");
}
`,
    },
  },
  {
    ...base,
    id: 'masc-189',
    will: 'You’ll work out how good each survey was from its raw log, and draw both fronts on one chart.',
    matters: 'This matters because “the adaptive one looked better” is an opinion, and a number from the log is evidence.',
    needs: ['masc-188', 'l25', 'masc-048'],
    success: 'You compare error, uncertainty, energy, coverage and recovery reserve from matching logs.',
    watch: 'What does the presenter say a picture of your data helps you to see?',
    after: 'The video introduces Matplotlib. Here the page draws the chart, from the numbers your functions return.',
    explain: [
      'You have two raw logs and a third file, `truth.csv`. It holds the real front from the model. At sea there is no such file, so this step is only possible in a simulation.',
      'Error is how far the estimate is from the truth. Take the size of each difference before you average. Otherwise 5 m too far north and 5 m too far south add up to a perfect score.',
      'Uncertainty is what you can say without the truth. The front was crossed somewhere between two samples. Put it at the crossing point, give or take half the distance between them. At 1.5 m/s and 5 s, samples are 7.5 m apart, so that is about ±3.8 m.',
      'Energy has to count both vehicles. Each one starts its own clock at 0, so find the last time for each and add them. Coverage is how much of the width lies near a crossing. Subtract total energy from the shared allowance of 235 watt-hours. At 41 watt-hours used, 194 remain. That leaves a margin of 14 above the recovery minimum.',
      'Compare only surveys with the same seed and the same revision. If either is different, you cannot say what caused the change.',
    ],
    equation: ['E=\\frac{1}{n}\\sum\\left|y_{\\rm estimate}-y_{\\rm true}\\right|', 'The mean error E is the average size of the difference between the estimated and the true position of the front.'],
    predict: {
      ask: 'At one place the estimate is 6 m too far north. At another it is 6 m too far south. What is the mean error?',
      choices: [
        { text: '0 m', why: 'That is the average with its signs left on. Both estimates are wrong.' },
        { text: '6 m', right: true, why: 'Yes. Each one is 6 m away, and the direction does not matter.' },
        { text: '12 m', why: 'That is the sum. Divide by the number of places.' },
      ],
    },
    steps: [
      'Press Run. Compare the numbers for the two surveys. An error of almost 0 should make you suspicious.',
      'Fix `mean_error` and `energy`.',
      'Report half the distance between the samples in `crossings`, and make `matched` compare seed and revision.',
      'Read the chart, then submit. Your functions are also tested on small logs with known answers.',
    ],
    hints: [
      'Python’s `abs` gives the size of a number.',
      'A dictionary can hold the last time for each vehicle: `last[row["vehicle"]] = float(row["time"])`. Add up the values.',
      '`gap / 2` in crossings, `120 * sum(last.values()) / 3600` in energy, and `a["seed"] == b["seed"] and a["revision"] == b["revision"]`.',
    ],
    cause: { text: 'If the adaptive energy is about half what you expect, only one vehicle was counted. For fair comparisons, go back to', lesson: 'l25' },
    gained: 'You can now say how well Nautilus did, in numbers anyone can work out again from the logs.',
    task: {
      kind: 'code',
      file: 'analyse.py',
      plot: { x: 'Metres east', y: 'Metres north', lines: ['Adaptive', 'True front', 'Baseline'] },
      uses: ['masc-187', 'masc-188'],
      made: logs.results,
      starter: analyse(
        `    return 120 * float(rows[-1]['time']) / 3600
`,
        `    return sum(e - t for e, t in zip(estimate, truth)) / len(truth)
`,
        'gap',
        'True',
      ),
      solution: analyse(
        `    last = {}
    for row in rows:
        last[row['vehicle']] = float(row['time'])
    return 120 * sum(last.values()) / 3600
`,
        `    return sum(abs(e - t) for e, t in zip(estimate, truth)) / len(truth)
`,
        'gap / 2',
        "a['seed'] == b['seed'] and a['revision'] == b['revision']",
      ),
      harness: py`import csv
import json
from check import attempt, check, expect, row, same, say, submitting
import analyse

HEAD = '# survey={} revision={} seed={}\n'
COLUMNS = 'vehicle,time,east,north,depth,temperature,flag\n'


def between(points, east):
    """The estimated front at one place, by straight lines between crossings."""
    if east <= points[0][0]:
        return points[0][1]
    for a, b in zip(points, points[1:]):
        if east <= b[0]:
            return a[1] + (b[1] - a[1]) * (east - a[0]) / max(1e-9, b[0] - a[0])
    return points[-1][1]


def small(name, rows, revision='aaaa1111', seed=1):
    with open(name, 'w') as f:
        f.write(HEAD.format(name, revision, seed) + COLUMNS + ''.join(','.join(map(str, r)) + '\n' for r in rows))
    return analyse.read(name)


submit = submitting()
with open('truth.csv') as f:
    truth = [(float(r['east']), float(r['front'])) for r in csv.DictReader(f)]
result = {}
drawn = {}
headers = {}
for name in ('baseline', 'adaptive'):
    headers[name], rows = analyse.read(name + '.csv')
    points = analyse.crossings(rows)
    drawn[name] = [between(points, e) for e, _ in truth]
    result[name] = {
        'error': round(analyse.mean_error(drawn[name], [n for _, n in truth]), 1),
        'uncertainty': round(sum(p[2] for p in points) / len(points), 1),
        'energy': round(analyse.energy(rows), 1),
        'coverage': round(analyse.coverage(points)),
        'crossings': len(points),
    }
    print(f"{name:9} recovery reserve {235 - result[name]['energy']:.1f} Wh (minimum 180 Wh)")
    print(f"{name:9} error {result[name]['error']} m, give or take {result[name]['uncertainty']} m, {result[name]['energy']} Wh, {result[name]['coverage']}% covered, {len(points)} crossings")
print('Revision', headers['baseline']['revision'], 'and', headers['adaptive']['revision'])
for (e, n), a, b in zip(truth, drawn['adaptive'], drawn['baseline']):
    row(e, a, n, b)
say(f"Mean error {result['adaptive']['error']} m adaptive and {result['baseline']['error']} m baseline.")
print('@file|results.json|' + json.dumps({'revision': headers['baseline']['revision'], **result}))

if submit:
    expect('Errors do not cancel', attempt(lambda: analyse.mean_error([156, 144], [150, 150])), 6, 'Take the size of each difference with abs before you add them up.', ' m')
    expect('A perfect estimate scores 0', attempt(lambda: analyse.mean_error([150, 160], [150, 160])), 0, 'Divide the total by the number of places.', ' m')
    log = [('A', 0, 0, 0, 5, 15, 'good'), ('A', 5, 0, 7, 5, 14, 'good'), ('A', 10, 0, 15, 5, 13, 'good'), ('B', 0, 50, 15, 5, 12, 'good'), ('B', 5, 50, 20, 5, '', 'missing'), ('B', 10, 50, 25, 5, 14, 'good'), ('B', 20, 50, 30, 5, 15, 'good')]
    head, rows = small('two.csv', log)
    expect('Energy counts both vehicles', attempt(lambda: round(analyse.energy(rows), 3)), 1, 'One ran for 10 s and the other for 20 s, which is 30 s at 120 W. Keep the last time of each vehicle.', ' Wh')
    points = attempt(lambda: analyse.crossings(rows))
    found = isinstance(points, list) and len(points) == 2
    check('Crossings are found within each vehicle', found and same([p[:2] for p in points], [(0, 11), (50, 22.5)]), points, 'There should be one for each vehicle. Leave the rest of crossings as it was.')
    check('Uncertainty is half the distance between samples', found and same([p[2] for p in points], [4, 5]), [p[2] for p in points] if found else points, 'The samples are 8 m and 10 m apart, so the front is within 4 m and 5 m.')
    other, _ = small('seed.csv', log, seed=2)
    newer, _ = small('code.csv', log, revision='bbbb2222')
    again, _ = small('same.csv', log)
    check('Accepts surveys that match', attempt(lambda: analyse.matched(head, again)) is True, 'same seed, same revision', 'Return True when both the seed and the revision are equal.')
    check('Refuses a different seed', attempt(lambda: analyse.matched(head, other)) is False, 'seed 1 and seed 2', 'A different seed means different sensor noise.')
    check('Refuses different code', attempt(lambda: analyse.matched(head, newer)) is False, 'aaaa1111 and bbbb2222', 'A different revision means different software flew it.')
    ok = attempt(lambda: analyse.matched(headers['baseline'], headers['adaptive'])) is True
    check('Your two surveys can be compared', ok, headers['baseline']['revision'] + ' and ' + headers['adaptive']['revision'], 'The logs came from different versions of your code. Submit the baseline and the adaptive expedition again.')
`,
    },
  },
  {
    ...base,
    id: 'defence',
    will: 'You’ll defend a decision with your own numbers, explain a run that went wrong, and take the whole project away with you.',
    matters: 'This matters because the next crew will act on what you write, and they were not there.',
    needs: ['masc-189', 'logs'],
    success: 'You find the fault in a run you have not seen, your claim stands on your own results, and your project runs on another computer.',
    watch: 'What turns a claim into something that a second person can test?',
    after: 'Name the result, the units and the conditions. Point to an observed run that could have disproved the claim.',
    explain: [
      'A claim answers a question in one or two sentences. Evidence is the numbers that support it. Reasoning says why those numbers support that claim, and what they cannot show.',
      'You have evidence. Your analysis gave an error, an uncertainty, an energy and a coverage for each survey. Quote the numbers with their units, and name the revision that made them.',
      'Be exact about limits. This was a teaching model. The position was known, the current was zero and the front stood still. A worse result can be just as useful. Use the adaptive strategy only if it reduces error and costs no more than half a watt-hour extra. That decision rule is for this experiment.',
      'Runs go wrong as well, and you have to say why. Find the first moment when something stopped behaving, and look at which signal it was. Everything after that is a result of it. A reading that goes perfectly flat is suspicious, because a live sensor always has a little noise.',
      'The page can check your numbers and your diagnosis. It cannot judge your writing. Ask someone to read it and tell you what you decided and why.',
    ],
    predict: {
      ask: 'In a replay the compass reading goes perfectly flat at 40 s. At 45 s the rudder goes to full and stays there. Which one is the cause?',
      choices: [
        { text: 'The rudder', why: 'It did what the controller asked. The controller was looking at a compass that had stopped.' },
        { text: 'The compass', right: true, why: 'Yes. It went wrong first, and the rudder followed from it.' },
        { text: 'You cannot tell', why: 'The order tells you. The first signal to go wrong comes before the others.' },
      ],
    },
    steps: [
      'Look at the three charts of the surprise run. Say when it went wrong, what failed and what to do.',
      'Copy your own results from the analysis into the evidence, and choose the decision they support.',
      'Write your claim, evidence and reasoning.',
      'Make the project file, then submit. Unzip it and follow its README on a computer with a C++ compiler and Python.',
    ],
    hints: [
      'Work from left to right on all three charts at once. Stop at the first thing that looks wrong.',
      'Compare what was commanded with what was measured. If a command is ignored, the actuator failed. If a measurement goes flat, the sensor failed.',
      'Your numbers are in the results of Scientific analysis. Open it and press Run to see them again.',
    ],
    cause: { text: 'If your numbers are refused, copy them from your latest analysis. For finding where two runs part, go back to', lesson: 'logs' },
    gained: 'Nautilus’s expedition is complete. You built it, flew it, measured it and can explain it.',
    task: { kind: 'defence' },
  },
]

