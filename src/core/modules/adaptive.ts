// Module 15, Adaptive scientific missions. Lessons 177 to 184.
import type { CoreLesson } from '../lessons.ts'
const cc = String.raw
const py = String.raw
// Every model in this module has made-up water. They share this generator, so every computer gets the same numbers.
const dice = py`class Dice:
    """A small generator with a fixed seed, so every computer gets the same numbers."""
    def __init__(self, seed):
        self.s = seed * 7919 + 17
        for _ in range(3):
            self.next()

    def next(self):
        self.s = (self.s * 1664525 + 1013904223) % 2 ** 32
        return (self.s >> 8) / 2 ** 24

    def noise(self, size):
        return size * (sum(self.next() for _ in range(12)) - 6)
`
// The top of limits.cpp, the same in the starter and the worked answer.
const plan = cc`#include <cmath>
#include <vector>

struct Place {
  double east = 0;    // metres
  double north = 0;   // metres
};

struct Plan {
  std::vector<Place> corners;   // the survey area, clockwise seen from above
  Place home;
  double margin = 20;           // metres to keep inside the edge
  double deepest = 12;          // metres
};

struct State {
  Place at;
  double depth = 0;       // metres, positive down
  double battery = 100;   // percent. Nautilus uses 0.04 for each metre.
};

enum class Action { Continue, GoHome, Surface };
`
export const adaptive: CoreLesson[] = [
  {
    id: 'anneal',
    will: 'You’ll search for a front with simulated annealing, and test cooling schedules against a plain grid search.',
    matters: 'This matters because a search that stops at the first good answer can put the front 2 km from where it really is.',
    minutes: '20–25',
    needs: ['l20', 'masc-118'],
    success: 'Worse guesses are accepted less often as the heat falls, and your schedule beats the grid in most runs.',
    watch: 'The temperature T starts at 80 and is multiplied by 0.9 each time. What goes wrong if you cool too fast, and what if you cool too slowly?',
    after: 'The video calls its search setting temperature. Nautilus already measures a temperature, so here it is called heat. The video cools once each epoch. You’ll cool after every try.',
    explain: [
      'This fit has three unknowns, the position of the front and the temperature on each side. The misfit is the root mean square gap between the readings and a guess, in °C. Smaller is better.',
      'A search that accepts only better guesses stops at the first low point. Here a warm patch near 700 m looks a little like a front. A search that starts at 0 m gets stuck just before it. The real front is at 2,630 m.',
      'Simulated annealing sometimes accepts a worse guess, so it can climb out again. The chance depends on how much worse the guess is, and on a number called the heat, also in °C. At a heat of 1, a guess that is 0.3 °C worse is accepted 74% of the time. At a heat of 0.1 that falls to 5%.',
      'The cooling schedule sets how the heat falls. Multiply it by a rate below 1 after every try.',
      'To compare schedules you need a baseline that never changes. The grid tries 600 evenly spread guesses, and each annealing run gets 600 too. One lucky run proves little, so count how many of 20 runs beat the grid.',
      'With one unknown, a grid would do. Each extra unknown multiplies the guesses it needs.',
    ],
    equation: ['P=e^{-\\Delta/H}', 'The chance P of accepting a worse guess is the exponential of minus the extra misfit delta divided by the heat H.'],
    predict: {
      ask: 'A new guess is 0.5 °C worse and the heat is 0.5 °C. How often should it be accepted?',
      choices: [
        { text: 'Never, because it is worse', why: 'A search like that gets stuck at the first low point, in the warm patch.' },
        { text: 'About 37% of the time', right: true, why: 'Yes. 0.5 ÷ 0.5 is 1, and the exponential of −1 is 0.37.' },
        { text: '50% of the time', why: 'The heat is not a chance. It is divided into the extra misfit first.' },
      ],
    },
    steps: [
      'Press Run. All three schedules give the same result. See where the search on the chart gets stuck.',
      'Fill in `accept`. Take every better guess, and take a worse one only when roll is below the chance.',
      'Make `cool` multiply the heat by the rate. Run again and compare 0.9 with 0.999.',
      'Change RATE until your schedule beats the grid in at least 13 of the 20 runs, then submit. It is tested on two new transects.',
    ],
    hints: [
      'If change is 0 or less, the answer is True. Deal with that first, then with a heat of 0.',
      '`math.exp(-change / heat)` is the chance. Compare roll with it.',
      '`return roll < math.exp(-change / heat)` and `return heat * rate`. After 600 tries the heat should be small but not gone, so try a RATE near 0.993.',
    ],
    cause: { text: 'If every schedule gives the same result, `cool` is not changing the heat. For misfit and least squares, go back to', lesson: 'l20' },
    gained: 'You can now fit a front when the first good answer may be the wrong one, and show that the search was worth using.',
    task: {
      kind: 'code',
      file: 'cooling.py',
      plot: { x: 'Try', y: 'Position of the guess, m', lines: ['Your schedule', 'Rate 0.9'] },
      extra: {
        'search.py': py`"""Two ways to fit a front to readings. A simple teaching version with made-up water."""
import math

TRIES = 600


${dice}

def front(distance, guess):
    """Temperature that a guess predicts. A guess is (position in m, left in C, right in C)."""
    at, left, right = guess
    return (left + right) / 2 + (right - left) / 2 * math.tanh((distance - at) / 150)


def transect(seed, truth, patch):
    """Readings every 200 m. A 250 m patch of water from the right side lies on the left side."""
    dice = Dice(seed)
    return [(d, (truth[2] if patch <= d <= patch + 250 else front(d, truth)) + dice.noise(0.1)) for d in range(0, 4001, 200)]


def misfit(readings, guess):
    """Root mean square gap between the readings and the guess, in C. Smaller is better."""
    return math.sqrt(sum((t - front(d, guess)) ** 2 for d, t in readings) / len(readings))


def grid(readings, low):
    """The baseline. Tries 600 evenly spread guesses and never uses luck. Returns (misfit, guess)."""
    best = None
    for i in range(24):
        for j in range(5):
            for k in range(5):
                guess = ((i + 0.5) * 4000 / 24, low + 1.6 * (j + 0.5), low + 1.6 * (k + 0.5))
                now = (misfit(readings, guess), guess)
                if best is None or now < best:
                    best = now
    return best


def anneal(readings, low, accept, cool, rate, seed):
    """Also 600 tries. Starts at 0 m with a heat of 1. Returns (misfit, guess, positions) for the best one seen."""
    dice = Dice(seed)
    here = (0, low + 4, low + 4)
    score = misfit(readings, here)
    best, path, heat = (score, here), [0], 1.0
    for _ in range(TRIES - 1):
        steps = [2 * dice.next() - 1 for _ in range(3)]
        guess = (min(4000, max(0, here[0] + 300 * steps[0])),
                 min(low + 8, max(low, here[1] + 0.5 * steps[1])),
                 min(low + 8, max(low, here[2] + 0.5 * steps[2])))
        new = misfit(readings, guess)
        if accept(new - score, heat, dice.next()):
            here, score = guess, new
            best = min(best, (score, here))
        heat = cool(heat, rate)
        path.append(here[0])
    return best[0], best[1], path
`,
      },
      starter: py`import math

# The share of the heat that is kept after each try. 0.5 cools very fast.
RATE = 0.5


def accept(change, heat, roll):
    """True if the search should move to the new guess.

    change is the new misfit minus the old one, in C. Negative means a better fit.
    heat is in C and may be 0. roll is a random number from 0 to 1.
    """
    return change <= 0


def cool(heat, rate):
    """The heat for the next try."""
    return heat
`,
      solution: py`import math

# The share of the heat that is kept after each try. 0.5 cools very fast.
RATE = 0.993


def accept(change, heat, roll):
    """True if the search should move to the new guess.

    change is the new misfit minus the old one, in C. Negative means a better fit.
    heat is in C and may be 0. roll is a random number from 0 to 1.
    """
    if change <= 0:
        return True
    if heat <= 0:
        return False
    return roll < math.exp(-change / heat)


def cool(heat, rate):
    """The heat for the next try."""
    return heat * rate
`,
      harness: py`from check import *
from search import anneal, grid, transect

mine = load('cooling.py')
accept, cool, rate = mine['accept'], mine['cool'], mine['RATE']


def trials(readings, low, rate):
    """Twenty runs that differ only in their seed."""
    return attempt(lambda: [anneal(readings, low, accept, cool, rate, seed) for seed in range(1, 21)])


def wins(runs, base):
    return sum(r[0] < base[0] for r in runs) if isinstance(runs, list) else runs


# Made-up water. 14 C on the left and 16 C on the right, with the front at 2,630 m and a warm patch at 600 m.
water = transect(3, (2630, 14, 16), 600)
base = grid(water, 11)
print(f'Grid: misfit {base[0]:.2f} C, {abs(base[1][0] - 2630):.0f} m from the front')
results = {}
for name, r in (('Rate 0.9', 0.9), (f'Yours, {rate}', rate), ('Rate 0.999', 0.999)):
    runs = results[name] = trials(water, 11, r)
    if isinstance(runs, list):
        off = sorted(abs(x[1][0] - 2630) for x in runs)
        print(f'{name}: beats the grid in {wins(runs, base)} of 20 runs, typically {(off[9] + off[10]) / 2:.0f} m from the front')
    else:
        print(f'{name}: {runs}')
fast, yours = list(results.values())[:2]
if isinstance(fast, list) and isinstance(yours, list):
    for i in range(0, 600, 5):
        row(i, yours[0][2][i], fast[0][2][i])
    say(f'Your schedule beats the grid in {wins(yours, base)} of 20 runs, and a rate of 0.9 in {wins(fast, base)}. The chart shows the first run of each. The front is at 2630 m.')
if submitting():
    def share(change, heat):
        """How often a guess is accepted, in percent, over 1000 evenly spread rolls."""
        return attempt(lambda: round(100 * sum(bool(accept(change, heat, (i + 0.5) / 1000)) for i in range(1000)) / 1000, 1))

    def near(name, got, want, advice):
        ok = isinstance(got, (int, float)) and abs(got - want) <= 0.2
        check(name, ok, f'{got}%, expected {want}%', advice)

    near('A better guess is always taken', share(-0.2, 0.001), 100, 'If change is 0 or less, return True before you work out a chance.')
    near('A worse guess is often taken when hot', share(0.3, 1), 74.1, 'The chance is math.exp(-change / heat). Return roll < chance.')
    near('The same guess is rarely taken when cold', share(0.3, 0.1), 5, 'The chance should fall with the heat, so divide change by heat.')
    near('With no heat a worse guess is refused', share(0.1, 0), 0, 'Return False when heat is 0, before you divide.')

    def ten():
        heat = 80
        for _ in range(10):
            heat = cool(heat, 0.9)
        return heat
    expect('Ten cooling steps match the video', attempt(ten), 27.89, 'Multiply the heat by the rate. 80 falls to 72, then to 64.8.')
    score = 0
    for seed, truth, patch, low in ((7, (3050, 17, 12.5), 800, 11), (4, (2810, -0.5, 2), 800, -4)):
        sea = transect(seed, truth, patch)
        n = wins(trials(sea, low, rate), grid(sea, low))
        score = score + n if isinstance(n, int) and isinstance(score, int) else n
    check('Your schedule beats the grid on new water', isinstance(score, int) and score >= 26, f'{score} of 40 runs, 26 needed', 'If the search freezes in the patch, raise RATE. If it is still wandering at the end, lower RATE.')
`,
    },
  },
  {
    id: 'adapt',
    will: 'You’ll choose where Nautilus samples next, using only the readings it has already taken.',
    matters: 'This matters because code that peeks at the simulator’s answer looks perfect on your desk and is useless in the sea.',
    minutes: '15–20',
    needs: ['l19', 'field', 'masc-036'],
    success: 'The next place depends only on the readings, and 12 readings find the front to within 5 m.',
    watch: 'Look at where the vehicle goes. Can you tell whether its path was planned beforehand or chosen on the way?',
    after: 'We could not check the words in this clip, so go by the pictures. Its title is about adaptive sampling in real water. You’ll adapt along one straight line, in made-up water.',
    explain: [
      'A fixed survey decides every sampling place before it starts. An adaptive survey picks the next place from what it has measured so far.',
      'Say the water goes from 14 to 16 °C, so the level halfway is 15 °C. If Nautilus reads 14 °C at 1,000 m and 16 °C at 2,000 m, the front is somewhere between them. Call that pair a crossing. Sample in the middle, at 1,500 m. Whatever it reads, the front is now inside a gap of 500 m. Each new reading halves the gap again.',
      'With no crossing there is nothing to halve. Then sample the middle of the widest gap, because that is where a front could be hiding.',
      'A simulator has a trap. The true position of the front is stored in the same program. If your code reads it, the results look perfect and prove nothing. This is called leaking the truth.',
      'You can test for a leak. Make two seas with the front in different places, but with the same readings so far. Code that uses only readings must choose the same next place in both.',
      'This model has no noise. In real water, halving stops helping once the two temperatures differ by less than the noise.',
    ],
    predict: {
      ask: 'The readings are 14.0 at 0 m, 14.1 at 1,000 m, 15.9 at 1,400 m and 16.0 at 4,000 m. The level is 15 °C. Where should Nautilus sample next?',
      choices: [
        { text: '2,700 m, the middle of the widest gap', why: 'Both ends of that gap read about 16 °C, so the front is not in there. Use the widest gap only when there is no crossing.' },
        { text: '1,200 m', right: true, why: 'Yes. The level is passed between 1,000 m and 1,400 m, and this is halfway.' },
        { text: '1,400 m', why: 'You already have a reading there. Another one would tell you nothing new in this model.' },
      ],
    },
    steps: [
      'Press Run. The front is found at once. Then read what happens in two seas that gave the same readings.',
      'Remove `sea.hpp` and the line that uses secret. Nautilus will never have either.',
      'Loop over neighbouring readings. Return the middle of the pair that passes the level.',
      'If no pair does, return the middle of the widest gap. Submit. The hidden fronts are in new places.',
    ],
    hints: [
      'A pair passes the level when one temperature is below it and the other is not.',
      '`if ((a.temperature < level) != (b.temperature < level))` is true for warming and for cooling water. `!=` means the two answers differ.',
      'Keep `double widest = 0;` and `double next = seen[0].distance;` before the loop. When a gap is larger than widest, store the gap and its middle. Return next after the loop.',
    ],
    cause: { text: 'If only cooling water fails, you tested for a colder reading first and a warmer one second. For looking at pairs, go back to', lesson: 'l19' },
    gained: 'Nautilus can now close in on a front it has never seen.',
    task: {
      kind: 'code',
      file: 'adapt.cpp',
      plot: { x: 'Reading number', y: 'Metres along the track', lines: ['Where you sampled', 'The front, hidden from Nautilus'] },
      extra: {
        'sample.hpp': cc`#pragma once

// One reading that Nautilus has taken.
struct Sample {
  double distance = 0;      // metres along the track
  double temperature = 0;   // degrees Celsius
};
`,
        'sea.hpp': cc`#pragma once
#include <cmath>

// The simulator's made-up water. It is a simple teaching model.
// Only the simulator may use this file. Nautilus cannot know any of it.
struct Sea {
  double front = 1320;   // metres along the track
  double left = 14;      // degrees Celsius before the front
  double right = 16;     // degrees Celsius after it
};
Sea secret;

// What the thermometer reads at this distance, to the nearest 0.01 C.
double measure(double distance) {
  double t = (secret.left + secret.right) / 2 + (secret.right - secret.left) / 2 * std::tanh((distance - secret.front) / 150);
  return std::round(t * 100) / 100;
}
`,
      },
      starter: cc`#include <vector>
#include "sample.hpp"
#include "sea.hpp"

// seen holds every reading so far, in order along the track. There are always at least two.
// level is halfway between the two bodies of water, in degrees Celsius.
// Returns where to take the next reading, in metres along the track.
double nextSample(std::vector<Sample> seen, double level) {
  return secret.front;
}
`,
      solution: cc`#include <vector>
#include "sample.hpp"

// seen holds every reading so far, in order along the track. There are always at least two.
// level is halfway between the two bodies of water, in degrees Celsius.
// Returns where to take the next reading, in metres along the track.
double nextSample(std::vector<Sample> seen, double level) {
  double widest = 0;
  double next = seen[0].distance;
  for (int i = 1; i < (int)seen.size(); i++) {
    Sample a = seen[i - 1];
    Sample b = seen[i];
    double middle = (a.distance + b.distance) / 2;
    if ((a.temperature < level) != (b.temperature < level)) {
      return middle;
    }
    if (b.distance - a.distance > widest) {
      widest = b.distance - a.distance;
      next = middle;
    }
  }
  return next;
}
`,
      harness: cc`#include "check.hpp"
#include "adapt.cpp"
#include "sample.hpp"
#include "sea.hpp"

static double one(double v) { return std::round(v * 10) / 10 + 0.0; }
static Sample taken(double distance, double temperature) {
  Sample s;
  s.distance = distance;
  s.temperature = temperature;
  return s;
}
// Measures at this distance and keeps the list in order.
static void add(std::vector<Sample>& seen, double distance) {
  int i = 0;
  while (i < (int)seen.size() && seen[i].distance < distance) ++i;
  seen.insert(seen.begin() + i, taken(distance, measure(distance)));
}
// Where the temperature passes the level, on a straight line between two readings. -1 if it never does.
static double estimate(const std::vector<Sample>& seen, double level) {
  for (size_t i = 1; i < seen.size(); ++i) {
    const Sample &a = seen[i - 1], &b = seen[i];
    if ((a.temperature < level) != (b.temperature < level))
      return a.distance + (level - a.temperature) / (b.temperature - a.temperature) * (b.distance - a.distance);
  }
  return -1;
}
struct Choice { std::vector<Sample> seen; double next; };
struct Survey { std::vector<Choice> choices; double off = 0; };
static double middle(const Sea& sea) { return (sea.left + sea.right) / 2; }
// Both ends first, then ten more places. Your code gets a copy of the readings and nothing else.
static Survey adaptive(const Sea& sea) {
  secret = sea;
  Survey s;
  std::vector<Sample> seen;
  add(seen, 0);
  add(seen, 4000);
  while (seen.size() < 12) {
    double next = nextSample(seen, middle(sea));
    s.choices.push_back({seen, next});
    add(seen, next >= 0 && next <= 4000 ? next : 0);
  }
  s.off = std::fabs(estimate(seen, middle(sea)) - sea.front);
  return s;
}
static double even(const Sea& sea) {
  secret = sea;
  std::vector<Sample> seen;
  for (int i = 0; i < 12; ++i) add(seen, i * 4000 / 11.0);
  return std::fabs(estimate(seen, middle(sea)) - sea.front);
}
// The same readings again, with the front moved. Returns how many choices changed.
static int changed(const std::vector<Choice>& choices, const Sea& other, double level) {
  secret = other;
  int n = 0;
  for (auto& c : choices) if (!(std::fabs(nextSample(c.seen, level) - c.next) < 1e-9)) ++n;
  return n;
}
int main() {
  using namespace masc;
  Sea here, there;
  there.front = 2710;
  // 0 m reads 14 C and 4,000 m reads 16 C in both seas.
  std::vector<Sample> ends = {taken(0, 14), taken(4000, 16)};
  secret = here;
  double a = nextSample(ends, 15);
  secret = there;
  double b = nextSample(ends, 15);
  std::cout << "Two seas, the same two readings: 14 C at 0 m and 16 C at 4000 m\n";
  std::cout << "  Front at 1320 m: you sample next at " << one(a) << " m\n  Front at 2710 m: you sample next at " << one(b) << " m\n";
  std::cout << (nearly(a, b) ? "The same choice, so nothing leaked.\n" : "Different choices. The readings were the same, so your code knew something Nautilus cannot.\n");
  Survey s = adaptive(here);
  for (size_t i = 0; i < s.choices.size(); ++i) row(i + 3, s.choices[i].next, here.front);
  std::string words = "After 12 readings your front is " + text(one(s.off)) + " m out. Twelve evenly spaced readings are " + text(one(even(here))) + " m out.";
  std::cout << words << '\n';
  say(words + (nearly(a, b) ? "" : " But your choice changes with the hidden answer."));
  if (!submitting()) return 0;
  Sea warm, cold, other;
  warm.front = 3377;
  warm.left = 9;
  warm.right = 12;
  cold.front = 1240;
  cold.left = 1.5;
  cold.right = -1;
  other.front = 2222;
  Survey w = adaptive(warm), c = adaptive(cold);
  int leaks = changed(w.choices, other, middle(warm)) + changed(c.choices, other, middle(cold));
  check("The same readings give the same place", leaks == 0, text(leaks) + " of 20 choices changed when only the hidden front moved", "Use seen and level only. Remove secret and sea.hpp.");
  auto test = [](const std::string& name, std::vector<Sample> seen, double level, double want, const std::string& advice) {
    expect(name, nextSample(seen, level), want, " m", advice);
  };
  test("A crossing comes before a wider gap", {taken(0, 14), taken(1000, 14), taken(2000, 16), taken(4000, 16)}, 15, 1500, "Look for the pair that passes the level, and return its middle.");
  test("Works when the water gets colder", {taken(0, 9), taken(600, 9), taken(800, 5), taken(3000, 5)}, 7, 700, "The first reading may be above the level and the second below it.");
  test("Works around 0 C", {taken(0, -1.5), taken(400, 0.5), taken(2000, 0.5)}, -0.5, 200, "Compare each temperature with level, not with 0.");
  test("No crossing searches the widest gap", {taken(0, 14), taken(500, 14.1), taken(2500, 14), taken(3000, 14)}, 15, 1500, "Remember the widest gap so far and its middle.");
  test("The widest gap can come last", {taken(200, 16), taken(900, 16), taken(1700, 16.1)}, 15, 1300, "Compare every gap with the widest so far.");
  check("Finds a warming front", w.off < 5, text(one(w.off)) + " m out, evenly spaced is " + text(one(even(warm))) + " m", "Keep halving the pair that holds the crossing.");
  check("Finds a cooling front", c.off < 5, text(one(c.off)) + " m out, evenly spaced is " + text(one(even(cold))) + " m", "Keep halving the pair that holds the crossing.");
}
`,
    },
  },
  {
    id: 'l22',
    will: 'You’ll turn a written brief for a river survey into objectives that a program can check.',
    matters: 'This matters because without a number, two people can look at the same run and disagree about whether it worked.',
    minutes: '15–20',
    needs: ['masc-041', 'masc-047', 'competition'],
    success: 'Each of the six measures has a limit. A good run misses nothing, and each faulty run is caught for the right reason.',
    watch: 'There is no clip for this lesson yet. Before you start, ask yourself how you would prove to someone else that a survey went well.',
    after: 'There is no clip for this lesson yet. Read the brief at the top of the file instead. It is all you need.',
    explain: [
      'The brief follows a class exercise from MIT on the Charles River. Two surface boats look for a temperature front. Only the boats were real. A computer on shore made up the front. Here the boats are simulated as well, and the limits are ours.',
      'A brief says what someone wants. An objective says how you will know. It needs a quantity, a limit, a unit and a side. Take “find the front accurately”. As an objective it is “the front position error is at most 10 m”.',
      'The side matters. Error and time must be at most the limit. Crossings and battery must be at least the limit. Exactly on the limit is allowed for both.',
      'Put the limit in the unit of the measurement. The brief says 20 minutes and the log is in seconds, so the limit is 20 × 60 = 1,200 s. One bad reading in twenty is 5% bad, so at least 95% are good.',
      'If something was never measured, you cannot claim it. Count it as missed.',
      'In a simulation you can work out the position error, because you made the front. On a real river you would need a second, independent measurement.',
    ],
    predict: {
      ask: 'The brief says “both boats back within 20 minutes”. The log gives time in seconds. Which objective is right?',
      choices: [
        { text: 'time is at most 20', why: 'That means 20 seconds. Every run would miss it, including the good ones.' },
        { text: 'time is at least 1,200', why: 'The unit is right but the side is not. This asks the boats to come back late.' },
        { text: 'time is at most 1,200', right: true, why: 'Yes. 20 minutes is 1,200 s, and coming back sooner is fine.' },
      ],
    },
    steps: [
      'Press Run. Read the six runs, then look at how few problems the starter finds.',
      'For each line of the brief, write down the measure, the side and the limit in the unit of the log.',
      'Put them in OBJECTIVES and make `misses` check each one.',
      'Submit. Runs exactly on the limits and runs with missing measurements are tested.',
    ],
    hints: [
      'The fifth line of the brief holds two objectives, one for time and one for battery.',
      '`run.get(name)` gives None if the measure is not there. Test for None before you compare.',
      'The last four rows are `("good_readings", "at least", 95)`, `("outside", "at most", 0)`, `("time", "at most", 1200)` and `("battery", "at least", 20)`.',
    ],
    cause: { text: 'If a run with 0 seconds outside is counted as missed, you tested for a false value instead of None. Go back to', lesson: 'masc-041' },
    gained: 'You can now say before a mission what success means, and prove afterwards whether you got it.',
    task: {
      kind: 'code',
      file: 'objectives.py',
      starter: py`# The brief:
#   1. Find where the river passes 16 C, to within 10 metres.
#   2. Cross that line at least four times, so that one bad crossing cannot fool us.
#   3. No more than one reading in twenty may be bad.
#   4. Neither boat may leave the area, not even for a second.
#   5. Both boats must be back within 20 minutes, with at least a fifth of the battery left.
#
# A run is measured like this:
#   {"front_error": 6.2, "crossings": 5, "good_readings": 97.5, "outside": 0, "time": 1080, "battery": 31}
# Those are metres, a count, percent, seconds, seconds and percent.

# One row for each objective: the measure, "at most" or "at least", and the limit.
OBJECTIVES = [
    ("crossings", "at least", 1),
]


def misses(run):
    """A list of the measures that miss their objective. Empty if the run did all that was asked."""
    missed = []
    for name, side, limit in OBJECTIVES:
        value = run[name]
        if side == "at least" and value < limit:
            missed.append(name)
    return missed
`,
      solution: py`# The brief:
#   1. Find where the river passes 16 C, to within 10 metres.
#   2. Cross that line at least four times, so that one bad crossing cannot fool us.
#   3. No more than one reading in twenty may be bad.
#   4. Neither boat may leave the area, not even for a second.
#   5. Both boats must be back within 20 minutes, with at least a fifth of the battery left.
#
# A run is measured like this:
#   {"front_error": 6.2, "crossings": 5, "good_readings": 97.5, "outside": 0, "time": 1080, "battery": 31}
# Those are metres, a count, percent, seconds, seconds and percent.

# One row for each objective: the measure, "at most" or "at least", and the limit.
OBJECTIVES = [
    ("front_error", "at most", 10),
    ("crossings", "at least", 4),
    ("good_readings", "at least", 95),
    ("outside", "at most", 0),
    ("time", "at most", 1200),
    ("battery", "at least", 20),
]


def misses(run):
    """A list of the measures that miss their objective. Empty if the run did all that was asked."""
    missed = []
    for name, side, limit in OBJECTIVES:
        value = run.get(name)
        if value is None:
            missed.append(name)
        elif side == "at least" and value < limit:
            missed.append(name)
        elif side == "at most" and value > limit:
            missed.append(name)
    return missed
`,
      harness: py`from check import *

misses = load('objectives.py')['misses']
# Made-up results from simulated runs. The good run meets the brief, and each of the others breaks one line of it.
GOOD = {'front_error': 6.2, 'crossings': 5, 'good_readings': 97.5, 'outside': 0, 'time': 1080, 'battery': 31}


def run(**changes):
    return {**GOOD, **changes}


def asked(result):
    """Your answer as a sorted list, so the order does not matter."""
    return attempt(lambda: sorted(misses(result)))


shown = {
    'A': GOOD,
    'B': run(front_error=38),
    'C': run(crossings=1),
    'D': run(good_readings=71),
    'E': run(outside=45),
    'F': run(time=2100, battery=8),
}
print('Run  Error  Crossings  Good  Outside    Time  Battery  Missed')
for name, r in shown.items():
    got = asked(r)
    words = (', '.join(got) or 'nothing') if isinstance(got, list) else got
    print(f'{name:3}  {r["front_error"]:3g} m  {r["crossings"]:9}  {r["good_readings"]:3g}%  {r["outside"]:5} s  {r["time"]:4} s  {r["battery"]:6}%  {words}')
if submitting():
    expect('The good run misses nothing', asked(run()), [], 'Check each side and unit. 20 minutes is 1200 seconds, and a fifth is 20 percent.')
    expect('A front 12 m out is caught', asked(run(front_error=12)), ['front_error'], 'The error must be at most 10 metres.')
    expect('Three crossings are too few', asked(run(crossings=3)), ['crossings'], 'The brief asks for at least four.')
    expect('One bad reading in ten is caught', asked(run(good_readings=90)), ['good_readings'], 'One bad reading in twenty is 5 percent, so at least 95 percent must be good.')
    expect('One second outside is caught', asked(run(outside=1)), ['outside'], 'At most 0 seconds. The limit is 0, not missing.')
    expect('21 minutes is too long', asked(run(time=1260)), ['time'], 'The log is in seconds. 20 minutes is 1200.')
    expect('15% battery is too little', asked(run(battery=15)), ['battery'], 'A fifth is 20 percent.')
    expect('Exactly on every limit is allowed', asked({'front_error': 10, 'crossings': 4, 'good_readings': 95, 'outside': 0, 'time': 1200, 'battery': 20}), [], 'Use > for at most and < for at least, so the limit itself passes.')
    lost = run(front_error=None)
    del lost['battery']
    expect('A missing measure counts as missed', asked(lost), ['battery', 'front_error'], 'Use run.get(name). If the value is None, add the name to missed.')
    expect('Every miss is reported', asked({'front_error': 50, 'crossings': 0, 'good_readings': 0, 'outside': 9, 'time': 5000, 'battery': 0}), ['battery', 'crossings', 'front_error', 'good_readings', 'outside', 'time'], 'Look at all six. Do not stop at the first miss.')
`,
    },
  },
  {
    id: 'region',
    will: 'You’ll measure how far Nautilus is inside its survey area, and decide when it must go home or surface.',
    matters: 'This matters because under water nobody can step in, so the limits have to be in the vehicle before it leaves.',
    minutes: '20–25',
    needs: ['masc-027', 'masc-054', 'recovery', 'l22'],
    success: 'Clearance is right inside, on and outside the edge, and the most serious problem always decides what Nautilus does.',
    watch: 'What does the ship have to give Autosub before its mission starts, and why does Autosub need it?',
    after: 'The clip does not show survey limits. But the team leaves and comes back the next day, so the vehicle has to keep to its limits alone. You’ll write two of those decisions.',
    explain: [
      'The survey area is a shape with straight edges. Its corners are listed clockwise, seen from above. Sail along any edge in that order and the inside is always to starboard. This works for areas with no dents. Split an area with a dent into two.',
      'For each edge, work out how far Nautilus is to starboard of the line. The smallest answer is the clearance. Positive is inside, 0 is on the edge and negative is outside.',
      'Take the edge from (0, 0) to (0, 300), which points north. Nautilus is at 40 m east, 100 m north. The sum is (300 × 40 − 0 × 100) ÷ 300 = 40 m.',
      'Keep a margin inside the edge for reaction time, turning and position error. At 1.5 m/s with 4 s to react, a 10 m turn and 4 m of error, that is 6 + 10 + 4 = 20 m.',
      'Then decide, most serious first. Surface if Nautilus is outside, too deep, or has no more battery than the trip home needs. At the surface it can be found. Otherwise go home if it is closer to the edge than the margin, or if the battery is down to 10 + 0.04 × distance home. Otherwise continue.',
    ],
    equation: ['c=\\min\\frac{\\Delta N\\,(e-E_1)-\\Delta E\\,(n-N_1)}{\\sqrt{\\Delta E^2+\\Delta N^2}}', 'Clearance c is the smallest value over all edges. For an edge, take its change in north times the east offset from its first corner, minus its change in east times the north offset. Divide by the length of the edge.'],
    predict: {
      ask: 'Nautilus is 5 m inside the edge, where the margin is 20 m. It is also 3 m deeper than its limit. What should it do?',
      choices: [
        { text: 'Go home, because it is inside the margin', why: 'That is true, but it would travel home while too deep. Deal with the more serious problem first.' },
        { text: 'Surface', right: true, why: 'Yes. Too deep comes first. The order of your tests decides this.' },
        { text: 'Continue, because it is still inside the area', why: 'It has broken two limits. The margin exists so that it can act before it reaches the edge.' },
      ],
    },
    steps: [
      'Press Run. Nautilus runs out through the eastern edge at 400 m. See whether your clearance ever goes below 0.',
      'In `clearance`, replace the distance to the middle of the edge with the distance to starboard of it.',
      'On paper, decide what should happen exactly on the margin, on the edge and at the depth limit.',
      'In `decide`, put the three reasons to surface first. Then submit.',
    ],
    hints: [
      'Work out `double de = b.east - a.east;` and `double dn = b.north - a.north;` for each edge. Its length is `std::hypot(de, dn)`.',
      '`double away = (dn * (p.east - a.east) - de * (p.north - a.north)) / std::hypot(de, dn);`',
      '`if (edge < 0 || now.depth > plan.deepest || now.battery <= 0.04 * home) { return Action::Surface; }` comes before the test for going home.',
    ],
    cause: { text: 'If a place inside gives a negative clearance, the two products are the wrong way round. For directions along and across a line, go back to', lesson: 'masc-054' },
    gained: 'Nautilus can now keep inside its survey area and give up safely when it has to.',
    task: {
      kind: 'code',
      file: 'limits.cpp',
      plot: { x: 'Metres east', y: 'Metres', lines: ['Your clearance', 'Margin'] },
      starter: cc`${plan}
// How far p is inside the area, in metres. 0 is on the edge and negative is outside.
double clearance(std::vector<Place> corners, Place p) {
  double least = 1e9;
  for (int i = 0; i < (int)corners.size(); i++) {
    int next = i + 1;
    if (next == (int)corners.size()) {
      next = 0;   // the last corner joins back to the first
    }
    Place a = corners[i];
    Place b = corners[next];
    double away = std::hypot(p.east - (a.east + b.east) / 2, p.north - (a.north + b.north) / 2);
    if (away < least) {
      least = away;
    }
  }
  return least;
}

// What Nautilus should do now.
Action decide(Plan plan, State now) {
  double edge = clearance(plan.corners, now.at);
  double home = std::hypot(plan.home.east - now.at.east, plan.home.north - now.at.north);
  if (edge < plan.margin || now.battery <= 10 + 0.04 * home) {
    return Action::GoHome;
  }
  if (now.depth > plan.deepest) {
    return Action::Surface;
  }
  return Action::Continue;
}
`,
      solution: cc`${plan}
// How far p is inside the area, in metres. 0 is on the edge and negative is outside.
double clearance(std::vector<Place> corners, Place p) {
  double least = 1e9;
  for (int i = 0; i < (int)corners.size(); i++) {
    int next = i + 1;
    if (next == (int)corners.size()) {
      next = 0;   // the last corner joins back to the first
    }
    Place a = corners[i];
    Place b = corners[next];
    double de = b.east - a.east;
    double dn = b.north - a.north;
    double away = (dn * (p.east - a.east) - de * (p.north - a.north)) / std::hypot(de, dn);
    if (away < least) {
      least = away;
    }
  }
  return least;
}

// What Nautilus should do now.
Action decide(Plan plan, State now) {
  double edge = clearance(plan.corners, now.at);
  double home = std::hypot(plan.home.east - now.at.east, plan.home.north - now.at.north);
  if (edge < 0 || now.depth > plan.deepest || now.battery <= 0.04 * home) {
    return Action::Surface;
  }
  if (edge < plan.margin || now.battery <= 10 + 0.04 * home) {
    return Action::GoHome;
  }
  return Action::Continue;
}
`,
      harness: cc`#include "check.hpp"
#include "limits.cpp"

static Place at(double east, double north) {
  Place p;
  p.east = east;
  p.north = north;
  return p;
}
static std::string word(Action a) { return a == Action::Continue ? "continue" : a == Action::GoHome ? "go home" : "surface"; }
static double one(double v) { return std::round(v * 10) / 10 + 0.0; }
int main() {
  using namespace masc;
  // A made-up survey area, 400 m east by 220 m north, with home near its south-west corner.
  Plan plan;
  plan.corners = {at(0, 0), at(0, 220), at(400, 220), at(400, 0)};
  plan.home = at(30, 30);
  auto state = [](double east, double north, double depth, double battery) {
    State s;
    s.at = at(east, north);
    s.depth = depth;
    s.battery = battery;
    return s;
  };
  std::cout << "Running east along north = 150. The edge is at 400 m east.\n";
  for (double east = 300; east <= 440; east += 5) {
    double c = clearance(plan.corners, at(east, 150));
    row(east, c, plan.margin);
    if (std::fmod(east, 20) == 0) std::cout << "  " << east << " m: clearance " << one(c) << " m, " << word(decide(plan, state(east, 150, 8, 90))) << '\n';
  }
  say("At 440 m east Nautilus is 40 m outside. Your clearance there is " + text(one(clearance(plan.corners, at(440, 150)))) + " m, and your decision is to " + word(decide(plan, state(440, 150, 8, 90))) + ".");
  if (!submitting()) return 0;
  auto room = [&](const std::string& name, std::vector<Place> corners, Place p, double want, const std::string& advice) {
    expect(name, clearance(corners, p), want, " m", advice);
  };
  room("In the middle", plan.corners, at(200, 110), 110, "The nearest edges are north and south, 110 m away.");
  room("Close to a long edge", plan.corners, at(120, 7), 7, "Measure to the edge, not to a corner or to the middle of it.");
  room("Exactly on the edge", plan.corners, at(400, 130), 0, "On the edge the distance is 0.");
  room("Outside to the east", plan.corners, at(430, 130), -30, "Outside is negative. Keep the sign.");
  room("Outside to the south", plan.corners, at(90, -12), -12, "Outside is negative for every edge, not only the eastern one.");
  // One sloping edge, 500 m long, with negative coordinates. It is a 3, 4, 5 triangle.
  std::vector<Place> slope = {at(-200, -100), at(-200, 200), at(200, 200)};
  room("Inside a sloping edge", slope, at(-20, 60), 20, "Divide by the length of the edge, and include the edge from the last corner to the first.");
  room("Outside a sloping edge", slope, at(50, -20), -86, "Use both products. A sloping edge needs its change in east as well as in north.");
  auto judge = [&](const std::string& name, State s, Action want, const std::string& advice) {
    Action got = decide(plan, s);
    check(name, got == want, word(got) + ", expected " + word(want), advice);
  };
  judge("Well inside, it continues", state(200, 110, 8, 90), Action::Continue, "Nothing is wrong here.");
  judge("Exactly on the margin, it continues", state(200, 20, 8, 90), Action::Continue, "Only closer than the margin counts. Use <.");
  judge("Inside the margin, it goes home", state(200, 12, 8, 90), Action::GoHome, "The clearance is 12 m and the margin is 20 m.");
  judge("On the edge, it goes home", state(400, 130, 8, 90), Action::GoHome, "0 is on the edge, not outside. Only a negative clearance is outside.");
  judge("Outside, it surfaces", state(405, 130, 8, 90), Action::Surface, "Test for a negative clearance before you test the margin.");
  judge("At the depth limit, it continues", state(200, 110, 12, 90), Action::Continue, "12 m is allowed. Only deeper counts.");
  judge("Too deep near the edge, it surfaces", state(200, 12, 12.5, 90), Action::Surface, "Too deep is more serious than close to the edge, so test it first.");
  // 300 m from home. The trip needs 12% and the spare is 10%.
  judge("At the battery level to leave, it goes home", state(330, 30, 8, 22), Action::GoHome, "10 + 0.04 x 300 is 22%. Use <=.");
  judge("A little above that level, it continues", state(330, 30, 8, 22.5), Action::Continue, "It needs 22% here and has 22.5%.");
  judge("With too little to get home, it surfaces", state(330, 30, 8, 11), Action::Surface, "The trip home needs 12%. Going home would end with a flat battery under water.");
}
`,
    },
  },
  {
    id: 'l23',
    will: 'You’ll turn raw sensor messages into log rows with a position, a time, a temperature and a quality flag.',
    matters: 'This matters because a temperature with the wrong position puts the front in the wrong place, and nobody can repair it later.',
    minutes: '15–20',
    needs: ['masc-044', 'field', 'masc-117'],
    success: 'Every message gives one row, placed where the water was measured, and every bad reading is kept and flagged.',
    watch: 'What does Dorado carry as well as its sensors, and what does the speaker say about places and times?',
    after: 'Dorado collects water in samplers that are studied after the dive. Your log is simpler. It needs the same care, because a sample is useful only if you know where and when it was taken.',
    explain: [
      'The thermometer on this boat is slow to report. Each message holds the time of the measurement and the time it arrived, 8 s later. At 2 m/s the boat has moved 16 m by then.',
      'So use the time of the measurement, and look up where the boat was at that moment. `place_at` is already written. It draws a straight line between the two nearest points of the track. It returns None if the track does not cover that time.',
      'Each row also gets a flag. Use the first of these that fits.',
      '`no position` means the track does not cover the time. East and north are then None. `missing` means the temperature is None. `range` means the temperature is below −2 or above 35 °C, which this water cannot be. Anything else is `ok`.',
      'Keep the value, even when it is flagged. A reading of 99.9 °C is wrong, but it is evidence of a fault. If you change it or drop the row, the evidence is gone.',
      'A flag of ok means only that no rule was broken. A sensor that reads 1 °C too high passes all of them.',
    ],
    predict: {
      ask: 'A message was measured at 40 s and arrived at 48 s. The boat was at 90 m east at 40 s and at 106 m at 48 s. Which position goes in the row?',
      choices: [
        { text: '106 m', why: 'That is where the boat was when the message arrived. The water was measured 16 m earlier.' },
        { text: '98 m', why: 'Halfway between the two is not where the measurement was made either.' },
        { text: '90 m', right: true, why: 'Yes. The position, the time and the temperature must all belong to the same moment.' },
      ],
    },
    steps: [
      'Press Run. One bad reading squashes the whole chart. Find it in the printed rows, and see what its flag says.',
      'Use `reading["time"]` for the time and for the position.',
      'Choose the flag with if, elif and else, in the order given. Handle a position of None first.',
      'Submit. The next transect runs west, and one reading is exactly 0 °C.',
    ],
    hints: [
      '`where = place_at(track, reading["time"])` gives a pair or None. Start with `east = None` and `north = None`, and fill them only if where is not None.',
      '`if where is None:` comes first, then `elif temperature is None:`. Only after that is it safe to compare the temperature with a number.',
      '`elif temperature < -2 or temperature > 35:` sets "range". The else sets "ok".',
    ],
    cause: { text: 'If the front is 16 m too far along, the row still uses the arrival time. For flags that keep every row, go back to', lesson: 'masc-044' },
    gained: 'Nautilus can now bring home a log that someone else can check.',
    task: {
      kind: 'code',
      file: 'record.py',
      plot: { x: 'Metres east', y: 'Temperature, °C', lines: ['Your rows marked ok', 'River'] },
      starter: py`# A point of the track looks like {"time": 30, "east": 70, "north": 25}.
# A reading looks like {"time": 32, "arrived": 40, "temperature": 15.2}. Times are in seconds.

def place_at(track, time):
    """(east, north) at this time in metres, or None if the track does not cover it."""
    for i in range(1, len(track)):
        a = track[i - 1]
        b = track[i]
        if a["time"] <= time <= b["time"]:
            part = (time - a["time"]) / (b["time"] - a["time"])
            return (a["east"] + part * (b["east"] - a["east"]), a["north"] + part * (b["north"] - a["north"]))
    return None


def make_row(track, reading):
    """One log row with time, east, north, temperature and flag."""
    temperature = reading["temperature"]
    east, north = place_at(track, reading["arrived"])
    flag = "ok"
    return {"time": reading["arrived"], "east": east, "north": north, "temperature": temperature, "flag": flag}
`,
      solution: py`# A point of the track looks like {"time": 30, "east": 70, "north": 25}.
# A reading looks like {"time": 32, "arrived": 40, "temperature": 15.2}. Times are in seconds.

def place_at(track, time):
    """(east, north) at this time in metres, or None if the track does not cover it."""
    for i in range(1, len(track)):
        a = track[i - 1]
        b = track[i]
        if a["time"] <= time <= b["time"]:
            part = (time - a["time"]) / (b["time"] - a["time"])
            return (a["east"] + part * (b["east"] - a["east"]), a["north"] + part * (b["north"] - a["north"]))
    return None


def make_row(track, reading):
    """One log row with time, east, north, temperature and flag."""
    temperature = reading["temperature"]
    where = place_at(track, reading["time"])
    east = None
    north = None
    if where is not None:
        east, north = where
    if where is None:
        flag = "no position"
    elif temperature is None:
        flag = "missing"
    elif temperature < -2 or temperature > 35:
        flag = "range"
    else:
        flag = "ok"
    return {"time": reading["time"], "east": east, "north": north, "temperature": temperature, "flag": flag}
`,
      harness: py`import copy
import math
from check import *

make_row = load('record.py')['make_row']


def river(east, front):
    """Made-up river. 15 C to the west of the front and 17 C to the east of it."""
    return 16 + math.tanh((east - front) / 12)


def transect(start, way, front, bad):
    """A boat at 2 m/s. Its track has a point every 10 s and its thermometer reports every 4 s, 8 s late."""
    track = [{'time': t, 'east': start + way * 2 * t, 'north': 40 + 0.1 * t} for t in range(0, 181, 10)]
    readings = []
    for t in range(-4, 169, 4):
        value = round(river(start + way * 2 * t, front), 2)
        readings.append({'time': t, 'arrived': t + 8, 'temperature': bad.get(t, value)})
    return track, readings


def crossing(rows):
    """Metres east where the rows marked ok pass 16 C."""
    good = [r for r in rows if r['flag'] == 'ok' and isinstance(r['temperature'], (int, float))]
    for a, b in zip(good, good[1:]):
        if (a['temperature'] < 16) != (b['temperature'] < 16):
            part = (16 - a['temperature']) / (b['temperature'] - a['temperature'])
            return a['east'] + part * (b['east'] - a['east'])
    return None


track, readings = transect(10, 1, 180, {48: None, 116: 99.9})
rows = attempt(lambda: [make_row(track, r) for r in readings])
KEYS = ('time', 'east', 'north', 'temperature', 'flag')
if isinstance(rows, list) and all(isinstance(r, dict) and all(k in r for k in KEYS) for r in rows):
    print(','.join(KEYS))
    for r in rows:
        if r['time'] < 12 or 44 <= r['time'] <= 60 or 112 <= r['time'] <= 124:
            print(','.join('' if r[k] is None else str(r[k]) for k in KEYS))
    for r in rows:
        if r['flag'] == 'ok' and isinstance(r['temperature'], (int, float)) and isinstance(r['east'], (int, float)):
            row(r['east'], r['temperature'], river(r['east'], 180))
    at = attempt(lambda: crossing(rows))
    flags = {f: sum(r['flag'] == f for r in rows) for f in ('ok', 'missing', 'range', 'no position')}
    say(f'{flags["ok"]} of {len(rows)} rows are marked ok. ' + (f'They put the 16 C line at {at:.0f} m east. The river was made with it at 180 m.' if isinstance(at, float) else 'They do not show a front.'))
else:
    print('Each row needs', ', '.join(KEYS) + '. Your first row:', rows[0] if isinstance(rows, list) else rows)
if submitting():
    line = [{'time': 100, 'east': 0, 'north': 0}, {'time': 110, 'east': 20, 'north': -10}, {'time': 130, 'east': 20, 'north': 30}]

    def ask(time, temperature, *keys):
        return attempt(lambda: [make_row(line, {'time': time, 'arrived': time + 8, 'temperature': temperature}).get(k) for k in keys])

    expect('The row has the time of the measurement', ask(104, 15.5, 'time'), [104], 'Use reading["time"], not reading["arrived"].')
    expect('The position belongs to the same moment', ask(104, 15.5, 'east', 'north'), [8, -4], 'Call place_at with reading["time"].')
    expect('The last point of the track counts', ask(130, 15.5, 'east', 'north', 'flag'), [20, 30, 'ok'], 'The track covers this time, so the row has a position.')
    expect('A missing reading is kept and flagged', ask(120, None, 'east', 'north', 'temperature', 'flag'), [20, 10, None, 'missing'], 'Leave the temperature as None and keep the position.')
    expect('A reading of 0 C is ok', ask(104, 0, 'temperature', 'flag'), [0, 'ok'], 'Test with "is None", because 0 counts as false.')
    expect('An impossible reading is kept and flagged', ask(104, 99.9, 'temperature', 'flag'), [99.9, 'range'], 'Set the flag and leave the value alone.')
    expect('The limits themselves are ok', [ask(104, v, 'flag') for v in (-2, 35, -2.1, 35.1)], [['ok'], ['ok'], ['range'], ['range']], 'Only below -2 or above 35 is out of range.')
    expect('A time before the track has no position', ask(97, 15.5, 'east', 'north', 'temperature', 'flag'), [None, None, 15.5, 'no position'], 'If place_at gives None, leave east and north as None.')
    expect('No position comes before missing', ask(150, None, 'flag'), ['no position'], 'Use the first flag in the list that fits.')
    west, messages = transect(390, -1, 95, {0: 0, 60: None, 132: -40})
    before = copy.deepcopy(messages)
    log = attempt(lambda: [make_row(west, m) for m in messages])
    at = attempt(lambda: crossing([r for r in log if r['temperature'] != 0]))
    check('The front is in the right place going west', isinstance(at, float) and abs(at - 95) < 1, f'{at:.1f} m east, expected 95 m' if isinstance(at, float) else at, 'Every row needs the position at the time of its measurement.')
    expect('Every message gives a row', attempt(lambda: (len(log), messages == before)), (44, True), 'Return a row for bad readings too, and do not change the message.')
`,
    },
  },
  {
    id: 'l24',
    will: 'You’ll keep an estimate going while the thermometer is out, and let its doubt grow until it can no longer be trusted.',
    matters: 'This matters because a failed sensor that is read as 0 °C looks like the coldest front Nautilus has ever met.',
    minutes: '15–20',
    needs: ['masc-035', 'masc-120', 'l14'],
    success: 'A missing reading never changes the temperature, the doubt grows with time, and a real 0 °C is still believed.',
    watch: 'Which two noise settings does he usually tune, and what does the process noise describe?',
    after: 'The video estimates the position of a vehicle. You’ll estimate a temperature with the same sums. The clip does not cover missing readings, so watch what the process noise does when there are none.',
    explain: [
      'A reading has two parts here, a value and a flag called valid. When the thermometer fails, valid is false and this driver leaves 0 in value. That 0 is not a temperature. Blend it in, and the estimate dives towards 0 °C and Nautilus sees a front that is not there.',
      'A Kalman filter handles a gap well. Each step has two halves. First add process noise to the variance, because the water may have changed since the last step. Then correct with the reading. If there is no reading, skip the second half. The temperature stays where it was and the doubt grows.',
      'Here the variance grows by 0.01 °C² each second, and a reading has a variance of 0.04. In steady use the variance settles near 0.016, a standard deviation of 0.12 °C. After 15 s without a reading it is 0.166, and the standard deviation is 0.41 °C.',
      'Trust the estimate while its standard deviation is at most 0.5 °C. Beyond that, Nautilus should stop hunting for the front and keep to its planned route.',
      'Keep the age too. It is the number of seconds since the last valid reading, and it tells a person reading the log what happened.',
    ],
    equation: ['P\\leftarrow P+q\\,\\Delta t', 'At every step the variance P grows by the process noise q times the time step delta t, with or without a reading.'],
    predict: {
      ask: 'The estimate is 15 °C. The thermometer fails for 10 s. What should the estimate be at the end?',
      choices: [
        { text: '0 °C', why: 'The driver puts 0 there, but it means nothing when valid is false.' },
        { text: '15 °C, and as sure as before', why: 'The value is right. But the water may have changed in 10 s, so it should be less sure.' },
        { text: '15 °C, and less sure', right: true, why: 'Yes. It is still the best guess, and its variance has grown by 0.1.' },
      ],
    },
    steps: [
      'Press Run. The thermometer fails from 30 s to 60 s. Compare your estimate with the water.',
      'In `update`, correct the estimate only when the reading is valid. Let the variance grow every time.',
      'Set age to 0 on a valid reading and add seconds when there is none.',
      'Make `trusted` test the standard deviation. Submit. One invalid reading holds 99 and another holds nan.',
    ],
    hints: [
      'The first line of `update` is right. The next lines belong inside an if.',
      '`if (r.valid) {` holds the gain, the temperature, the variance and `age = 0;`. The else holds `age = age + seconds;`.',
      '`return std::sqrt(variance) <= 0.5;`',
    ],
    cause: { text: 'If the doubt never grows in the gap, the process noise is inside the if. For the two halves of the filter, go back to', lesson: 'masc-120' },
    gained: 'Nautilus can now ride out a sensor failure and say how much it still knows.',
    task: {
      kind: 'code',
      file: 'outage.cpp',
      plot: { x: 'Seconds', y: 'Temperature, °C', lines: ['Your estimate', 'Water'] },
      starter: cc`#include <cmath>

// What the thermometer gave. When valid is false, value means nothing.
struct Reading {
  bool valid;
  double value;   // degrees Celsius
};

class WaterEstimate {
 public:
  double temperature;   // degrees Celsius
  double variance;      // degrees Celsius squared
  double age = 0;       // seconds since the last valid reading, or since the start

  WaterEstimate(double start, double startVariance) {
    temperature = start;
    variance = startVariance;
  }

  // Called once for every reading, valid or not. seconds is the time since the last call.
  void update(Reading r, double seconds) {
    variance = variance + 0.01 * seconds;
    double gain = variance / (variance + 0.04);
    temperature = temperature + gain * (r.value - temperature);
    variance = (1 - gain) * variance;
    age = 0;
  }

  // True while the standard deviation is at most 0.5 C.
  bool trusted() {
    return true;
  }
};
`,
      solution: cc`#include <cmath>

// What the thermometer gave. When valid is false, value means nothing.
struct Reading {
  bool valid;
  double value;   // degrees Celsius
};

class WaterEstimate {
 public:
  double temperature;   // degrees Celsius
  double variance;      // degrees Celsius squared
  double age = 0;       // seconds since the last valid reading, or since the start

  WaterEstimate(double start, double startVariance) {
    temperature = start;
    variance = startVariance;
  }

  // Called once for every reading, valid or not. seconds is the time since the last call.
  void update(Reading r, double seconds) {
    variance = variance + 0.01 * seconds;
    if (r.valid) {
      double gain = variance / (variance + 0.04);
      temperature = temperature + gain * (r.value - temperature);
      variance = (1 - gain) * variance;
      age = 0;
    } else {
      age = age + seconds;
    }
  }

  // True while the standard deviation is at most 0.5 C.
  bool trusted() {
    return std::sqrt(variance) <= 0.5;
  }
};
`,
      harness: cc`#include "check.hpp"
#include <algorithm>
#include "outage.cpp"

// A small generator with a fixed seed, so every computer gets the same noise.
struct Dice {
  unsigned s;
  double next() { s = s * 1664525u + 1013904223u; return (s >> 8) / 16777216.0; }
  double noise(double sd) {
    double sum = -6;
    for (int i = 0; i < 12; ++i) sum += next();
    return sd * sum;
  }
};
static double hundredth(double v) { return std::round(v * 100) / 100 + 0.0; }
// Made-up water that cools slowly. A simple teaching model.
static double water(double t) { return 15 - 0.012 * t; }
static std::string tell(const WaterEstimate& e) {
  return masc::text(hundredth(e.temperature)) + " C, variance " + masc::text(std::round(e.variance * 1000) / 1000) + ", age " + masc::text(e.age) + " s";
}
int main() {
  using namespace masc;
  Dice dice{21};
  WaterEstimate e(14, 4);
  double lowest = 99;
  int lost = -1;
  for (int t = 1; t <= 90; ++t) {
    bool valid = t < 30 || t >= 60;
    double value = water(t) + dice.noise(0.2);
    e.update({valid, valid ? value : 0}, 1);
    if (!valid) lowest = std::min(lowest, e.temperature);
    if (lost < 0 && t > 5 && !e.trusted()) lost = t;
    row(t, e.temperature, water(t));
    if (t == 29 || t == 44 || t == 59 || t == 60) std::cout << t << " s: " << tell(e) << (e.trusted() ? ", trusted" : ", not trusted") << '\n';
  }
  std::string words = "During the outage your estimate fell as low as " + text(hundredth(lowest)) + " C. The water never went below " + text(hundredth(water(90))) + " C. " + (lost < 0 ? "You trusted it all the way through." : "You stopped trusting it at " + text(lost) + " s.");
  std::cout << words << '\n';
  say(words);
  if (!submitting()) return 0;
  auto near = [](double a, double b) { return nearly(a, b, 0.0005); };
  WaterEstimate a(15, 0.03);
  a.update({true, 15.6}, 1);
  check("A valid reading is blended in", near(a.temperature, 15.3) && near(a.variance, 0.02) && a.age == 0, tell(a) + ", expected 15.3 C, variance 0.02, age 0 s", "The variance grows to 0.04, so the gain is 0.5.");
  WaterEstimate b(15, 0.02);
  for (int i = 0; i < 10; ++i) b.update({false, 0}, 1);
  check("A missing reading leaves the temperature alone", near(b.temperature, 15), tell(b) + ", expected 15 C", "Correct the temperature only when r.valid is true.");
  check("Doubt grows while there are no readings", near(b.variance, 0.12), tell(b) + ", expected variance 0.12", "Add 0.01 x seconds on every call, and shrink the variance only on a valid reading.");
  check("Age counts the seconds without a reading", near(b.age, 10), tell(b) + ", expected age 10 s", "Add seconds to age when the reading is not valid.");
  WaterEstimate c(15, 0.02);
  c.update({false, 0}, 2.5);
  c.update({false, 0}, 7.5);
  check("Longer steps give the same doubt", near(c.variance, 0.12) && near(c.age, 10), tell(c) + ", expected variance 0.12, age 10 s", "Use seconds, not a count of calls.");
  WaterEstimate d(4, 0.02);
  d.update({false, 99}, 1);
  d.update({false, NAN}, 1);
  check("The value of an invalid reading is never used", near(d.temperature, 4) && near(d.variance, 0.04), tell(d) + ", expected 4 C, variance 0.04", "Look at valid, not at whether value is 0.");
  WaterEstimate f(0.6, 0.03);
  f.update({true, 0}, 1);
  check("A real reading of 0 C is used", near(f.temperature, 0.3) && f.age == 0, tell(f) + ", expected 0.3 C, age 0 s", "0 C is a possible temperature. Only valid tells you whether to use it.");
  WaterEstimate g(15, 0.02);
  for (int i = 0; i < 39; ++i) g.update({false, 0}, 1);
  bool before = g.trusted();
  g.update({true, -1}, 1);
  check("The first reading after a gap counts for more", near(g.temperature, 0.3913) && near(g.variance, 0.0365) && g.age == 0, tell(g) + ", expected 0.39 C, variance 0.037, age 0 s", "After 40 s the variance is 0.42, so the gain is about 0.91.");
  check("Trust is lost in a long gap and comes back", !before && g.trusted(), std::string(before ? "trusted" : "not trusted") + " after 39 s, then " + (g.trusted() ? "trusted" : "not trusted") + " after a reading", "Compare the square root of the variance with 0.5.");
  check("Exactly 0.5 C is trusted", WaterEstimate(15, 0.25).trusted(), WaterEstimate(15, 0.25).trusted() ? "trusted" : "not trusted", "Take the square root of the variance, then use <=.");
  check("A rough first guess is not trusted", !WaterEstimate(10, 4).trusted(), WaterEstimate(10, 4).trusted() ? "trusted" : "not trusted", "Its standard deviation is 2 C.");
}
`,
    },
  },
  {
    id: 'l25',
    will: 'You’ll score a fixed and an adaptive survey, and refuse to compare them if their conditions differ.',
    matters: 'This matters because the better survey and the easier conditions look the same in a table of results.',
    minutes: '15–20',
    needs: ['masc-047', 'competition', 'l20', 'adapt'],
    success: 'The error cannot cancel out, all three measures are compared, and a pair that is not matched gives reasons instead of numbers.',
    watch: 'For errors of 5 and −10, what are the mean absolute error and the root mean squared error?',
    after: 'The video scores two predictions. You’ll score a front position, in metres, every time Nautilus takes a reading.',
    explain: [
      'At each reading, Nautilus has an estimate of where the front is. The error is the estimate minus the truth. We know the truth only because we made the water.',
      'Do not average the errors with their signs. Errors of 30 and −40 m average to −5 m, which looks excellent. Square them, take the mean, then take the square root. That gives 35.4 m. It is called the root mean square error, or RMS error, and it has the same unit as the error.',
      'Skip the readings before the first crossing, when there is no estimate. They are None, not 0.',
      'One number is never the whole story. An adaptive survey stays near the front, so its error is small. It also turns more often, which costs energy, and it sees less of the line. Coverage is the share of the line that has at least one reading. Report all three and say which one your question needs.',
      'The comparison is fair only if everything else is the same. That means the seed, the length of the run, the sensor noise and the drift of the front. If one of them differs, or was not recorded, give no numbers. Say what was different.',
    ],
    equation: ['E=\\sqrt{\\frac{1}{n}\\sum_{i=1}^{n}(\\hat{x}_i-x_i)^2}', 'The error E is the square root of the mean of the squared gaps between each estimate and the true position.'],
    predict: {
      ask: 'The errors at two readings are 10 m and −70 m. What is the RMS error?',
      choices: [
        { text: '30 m', why: 'That is the size of the plain average, −30. The signs partly cancelled.' },
        { text: '40 m', why: 'That is the mean of the sizes, the mean absolute error. Squaring gives large errors more weight.' },
        { text: '50 m', right: true, why: 'Yes. (100 + 4,900) ÷ 2 is 2,500, and its square root is 50.' },
      ],
    },
    steps: [
      'Press Run. In pair 2 the front stood still for the fixed survey and drifted for the adaptive one. See what the starter concludes.',
      'Fix `rms_error` so that errors cannot cancel. Return None if there was never an estimate.',
      'Make `different` list every condition that differs or is missing from a run.',
      'In `compare`, leave the three numbers as None when the runs do not match. Submit.',
    ],
    hints: [
      '`math.sqrt(sum(g ** 2 for g in gaps) / len(gaps))` gives the RMS error. Deal with an empty list first.',
      'In `different`, loop over CONDITIONS. Get both values with `.get(name)`. Add the name if either is None or if they are not equal.',
      'In `compare`, start with a result whose three numbers are None. Fill them in only if `result["different"]` is empty. If either error is None, leave error as None.',
    ],
    cause: { text: 'If the error is small but the chart shows large gaps, signs are cancelling. For fair pairs, go back to', lesson: 'competition' },
    gained: 'You can now say what adapting bought you, what it cost, and when you are not allowed to say either.',
    task: {
      kind: 'code',
      file: 'evaluate.py',
      plot: { x: 'Minutes', y: 'Error in front position, m', lines: ['Adaptive', 'Fixed'] },
      extra: {
        'surveys.py': py`"""Two ways to survey a moving front. A simple teaching model, not a real vehicle or a real sea."""
import math

LENGTH = 4000   # metres of line
LEVEL = 15      # C, halfway between the two bodies of water


${dice}

def survey(strategy, seed, seconds=7200, noise=0.1, drift=0.12):
    """One run at 1.5 m/s with a reading every 50 m.

    "fixed" runs the whole line, back and forth. "adaptive" turns back 300 m after it crosses the front.
    The seed sets where the front starts. drift is its speed in m/s.
    Driving costs 0.1 Wh for each metre and a turn costs 2 Wh.
    """
    dice = Dice(seed)
    start = 1000 + 1000 * dice.next()
    distance, way, time, energy = 0, 1, 0.0, 0.0
    last, found, since = None, None, None
    estimate, truth, seen = [], [], set()
    while time <= seconds:
        at = start + drift * time
        temperature = LEVEL + math.tanh((distance - at) / 150) + dice.noise(noise)
        seen.add(min(distance // 100, LENGTH // 100 - 1))
        if last is not None and (last < LEVEL) != (temperature < LEVEL):
            part = (LEVEL - last) / (temperature - last)
            found = distance - way * 50 * (1 - part)
            since = 0
        elif since is not None:
            since += 50
        last = temperature
        estimate.append(found)
        truth.append(at)
        ahead = distance + way * 50
        if not 0 <= ahead <= LENGTH or (strategy == "adaptive" and since == 300):
            way = -way
            energy += 2
        distance += way * 50
        time += 50 / 1.5
        energy += 5
    return {
        "strategy": strategy,
        "conditions": {"seed": seed, "seconds": seconds, "noise": noise, "drift": drift},
        "estimate": estimate,
        "truth": truth,
        "energy": energy,
        "coverage": 100 * len(seen) / (LENGTH // 100),
    }
`,
      },
      starter: py`import math

# These must be the same in both runs.
CONDITIONS = ["seed", "seconds", "noise", "drift"]

# A run has "conditions", "energy" in Wh, "coverage" in percent, and two lists in metres,
# "estimate" and "truth". An estimate is None until the front has been crossed once.

def rms_error(run):
    """Root mean square error of the front position, in metres. None if there was never an estimate."""
    gaps = [e - t for e, t in zip(run["estimate"], run["truth"]) if e is not None]
    return sum(gaps) / len(gaps)


def different(a, b):
    """A list of the conditions that are not the same in both runs, or are missing from one."""
    return []


def compare(fixed, adaptive):
    """Adaptive minus fixed for each measure. Every number is None if the runs are not matched."""
    return {
        "different": different(fixed, adaptive),
        "error": rms_error(adaptive) - rms_error(fixed),
        "energy": adaptive["energy"] - fixed["energy"],
        "coverage": adaptive["coverage"] - fixed["coverage"],
    }
`,
      solution: py`import math

# These must be the same in both runs.
CONDITIONS = ["seed", "seconds", "noise", "drift"]

# A run has "conditions", "energy" in Wh, "coverage" in percent, and two lists in metres,
# "estimate" and "truth". An estimate is None until the front has been crossed once.

def rms_error(run):
    """Root mean square error of the front position, in metres. None if there was never an estimate."""
    gaps = [e - t for e, t in zip(run["estimate"], run["truth"]) if e is not None]
    if not gaps:
        return None
    return math.sqrt(sum(g ** 2 for g in gaps) / len(gaps))


def different(a, b):
    """A list of the conditions that are not the same in both runs, or are missing from one."""
    names = []
    for name in CONDITIONS:
        first = a["conditions"].get(name)
        second = b["conditions"].get(name)
        if first is None or second is None or first != second:
            names.append(name)
    return names


def compare(fixed, adaptive):
    """Adaptive minus fixed for each measure. Every number is None if the runs are not matched."""
    result = {"different": different(fixed, adaptive), "error": None, "energy": None, "coverage": None}
    if not result["different"]:
        a = rms_error(fixed)
        b = rms_error(adaptive)
        if a is not None and b is not None:
            result["error"] = b - a
        result["energy"] = adaptive["energy"] - fixed["energy"]
        result["coverage"] = adaptive["coverage"] - fixed["coverage"]
    return result
`,
      harness: py`import math
from check import *
from surveys import survey

mine = load('evaluate.py')
rms_error, different, compare = mine['rms_error'], mine['different'], mine['compare']


def tidy(metres):
    return f'{metres:.0f} m' if isinstance(metres, (int, float)) else metres


def words(result):
    if not isinstance(result, dict):
        return str(result)
    if any(result.get(k) is None for k in ('error', 'energy', 'coverage')):
        return f'no comparison. Different: {result.get("different")}'
    return f'adaptive minus fixed is {result["error"]:+.0f} m of error, {result["energy"]:+.0f} Wh and {result["coverage"]:+g} points of coverage'


fixed, adaptive = survey('fixed', 6), survey('adaptive', 6)
still = survey('fixed', 6, drift=0)
first, second = attempt(lambda: compare(fixed, adaptive)), attempt(lambda: compare(still, adaptive))
for r in (fixed, adaptive):
    print(f'{r["strategy"].capitalize()}: your error {tidy(attempt(lambda: rms_error(r)))}, {r["energy"]:.0f} Wh, {r["coverage"]:g}% covered')
print('Pair 1, same conditions:', words(first))
print('Pair 2, the front stood still for the fixed survey:', words(second))
for i, (f, a, t) in enumerate(zip(fixed['estimate'], adaptive['estimate'], fixed['truth'])):
    if f is not None and a is not None:
        row(i * 50 / 1.5 / 60, a - t, f - t)
say('Pair 1: ' + words(first) + '. Pair 2: ' + words(second) + '.')
if submitting():
    SAME = {'seed': 3, 'seconds': 600, 'noise': 0.1, 'drift': 0}

    def made(estimate, truth, energy=100, coverage=50, **changes):
        return {'conditions': {**SAME, **changes}, 'estimate': estimate, 'truth': truth, 'energy': energy, 'coverage': coverage}

    def numbers(a, b):
        got = attempt(lambda: compare(a, b))
        return [got.get(k) for k in ('error', 'energy', 'coverage')] if isinstance(got, dict) else got

    expect('Errors of opposite sign do not cancel', attempt(lambda: rms_error(made([130, 60], [100, 100]))), 35.355, 'Square each error before you average them.', ' m')
    expect('The error is in metres', attempt(lambda: rms_error(made([-7, -7], [0, 0]))), 7, 'Take the square root of the mean of the squares.', ' m')
    expect('Readings with no estimate are skipped', attempt(lambda: rms_error(made([None, None, 510, 430], [0, 900, 500, 500]))), 50, 'Leave out the pairs whose estimate is None, and divide by how many are left.', ' m')
    expect('No estimate gives no error', attempt(lambda: rms_error(made([None, None], [5, 6]))), None, 'Return None when the list of gaps is empty.')
    a, b = made([110, 110], [100, 100], 90, 100), made([103, 97], [100, 100], 104, 35)
    expect('A matched pair gives all three numbers', numbers(a, b), [-7, 14, -65], 'Adaptive minus fixed, for error, energy and coverage.')
    expect('Matched runs have no differences', attempt(lambda: different(a, b)), [], 'Compare the value of each condition in the two runs.')
    windy = made([103, 97], [100, 100], 104, 35, noise=0.3, drift=0.1)
    expect('Every difference is named', attempt(lambda: sorted(different(a, windy))), ['drift', 'noise'], 'Loop over CONDITIONS and keep going after the first difference.')
    expect('Unmatched runs give no numbers', numbers(a, windy), [None, None, None], 'If different finds anything, leave all three as None.')
    silent = made([103, 97], [100, 100])
    del silent['conditions']['seed']
    expect('A condition nobody recorded is a difference', attempt(lambda: [different(a, silent), different(silent, a), different(silent, silent)]), [['seed'], ['seed'], ['seed']], 'Use .get(name). If either value is None, you cannot show that they match.')
    blind = made([None, None], [100, 100], 95, 20)
    expect('A survey that found nothing still has a cost', numbers(a, blind), [None, 5, -80], 'If either error is None, leave only the error as None.')
    f, g = survey('fixed', 12), survey('adaptive', 12)
    def true_error(r):
        s = [(e - t) ** 2 for e, t in zip(r['estimate'], r['truth']) if e is not None]
        return math.sqrt(sum(s) / len(s))
    expect('A new pair of surveys is scored', numbers(f, g), [true_error(g) - true_error(f), g['energy'] - f['energy'], g['coverage'] - f['coverage']], 'Check rms_error first, then the order of the subtraction.')
`,
    },
  },
  {
    id: 'logs',
    will: 'You’ll find the first moment a failed run went wrong, repair the cause, and prove it with a rerun.',
    matters: 'This matters because the place where you notice a failure is often long after the place where it began.',
    minutes: '20–25',
    needs: ['masc-052', 'masc-043', 'masc-046', 'l25'],
    success: 'You find the cause at 42.5 s instead of a symptom at 72 s, and the corrected run agrees with the good one.',
    watch: 'How does the presenter put x and y on the same graph, and how does he set how much time is shown?',
    after: 'The video compares lines by eye, which is a good start. Here a program looks for the first difference, so you know which second to look at.',
    explain: [
      'Nautilus flew the same mission twice, with the same noise. Run 1 used the old software and worked. Run 2 used a new version and ended 35 m from where it should be. Only the software changed, so the first difference between the logs points at the fault.',
      'The logs are rounded differently, so tiny differences mean nothing. Give each signal a tolerance, in its own unit. Compass and smooth are in degrees, rudder has no unit, east and north are in metres.',
      'Match rows by time, not by row number. If one log lost a row, every later row number is out of step.',
      'The signals are listed from cause to effect. The compass is smoothed, the smooth heading sets the rudder, and the rudder moves the boat. If several differ at the earliest time, report the first in the list. Say the compass agrees and smooth does not. Then the input was the same and the output was not. The fault is in the smoothing.',
      'Smoothing averages the old heading and the new one. Across north that goes wrong. The plain average of 350° and 10° is 180°, which is south. Move half of the short way instead. `math.remainder(new - old, 360)` gives the short way, here +20°.',
      'Then run again. A correction is only a guess until the rerun agrees.',
    ],
    predict: {
      ask: 'At 42.5 s the compass agrees in both logs, and the smooth heading and the rudder differ. At 72 s the north position differs too. Where do you look first?',
      choices: [
        { text: 'At the position code, because that is where the boat went wrong', why: 'The position only shows where the boat was steered. It had been off course for half a minute by then.' },
        { text: 'At the rudder, because it steers the boat', why: 'The rudder did what the smooth heading told it. Its input was already wrong.' },
        { text: 'At the smoothing, because its input agrees and its output does not', right: true, why: 'Yes. It is the first step that turned a good value into a bad one.' },
      ],
    },
    steps: [
      'Press Run. The starter compares only the north position. Look at the two rows it prints, and count how many signals are already different.',
      'Make `first_difference` match rows by time and test every signal against its own tolerance.',
      'Run again. Work out which step had a good input and a bad output.',
      'Correct `smooth_heading`, run once more to see the two tracks agree, then submit.',
    ],
    hints: [
      '`others = {row["time"]: row for row in b}` lets you look up the row with the same time using `others.get(row["time"])`.',
      'Loop over the rows of a, and inside that over `for name in tolerance:`. Return at the first gap that is larger than `tolerance[name]`.',
      '`return (old + math.remainder(new - old, 360) / 2) % 360`. The `% 360` brings the answer back between 0 and 360.',
    ],
    cause: { text: 'If the rerun still fails near north, the average does not take the short way round. Go back to', lesson: 'masc-052' },
    gained: 'You can now explain a failed Nautilus mission from its logs, and show that you have fixed it.',
    task: {
      kind: 'code',
      file: 'replay.py',
      plot: { x: 'Seconds', y: 'Metres east', lines: ['Rerun with your smoothing', 'Run 1'] },
      extra: {
        'vehicle.py': py`"""A simple teaching model of Nautilus turning and moving. It does not match a real vehicle."""
import math


${dice}

def gap(name, a, b):
    """Size of the difference between two logged values. Headings go the short way round."""
    if name in ("compass", "smooth"):
        return abs(math.remainder(a - b, 360))
    return abs(a - b)


def fly(smooth_heading, legs, seed, digits):
    """Runs the legs, a list of (seconds, heading), at 1.5 m/s. Returns a log with two rows a second."""
    dice = Dice(seed)
    heading = smooth = float(legs[0][1])
    rate = fin = east = north = 0.0
    log = []
    for seconds, wanted in legs:
        for _ in range(seconds * 2):
            compass = (heading + 2 * dice.next() - 1) % 360
            smooth = smooth_heading(smooth, compass)
            rudder = max(-1, min(1, 0.02 * math.remainder(wanted - smooth, 360)))
            values = {"compass": compass, "smooth": smooth, "rudder": rudder, "east": east, "north": north}
            log.append({"time": len(log) / 2, **{k: round(v, digits) for k, v in values.items()}})
            for _ in range(10):
                fin += 0.05 * (rudder - fin) / 0.18
                rate += 0.05 * (42 * fin - rate) / 0.78
                heading += 0.05 * rate
                east += 0.075 * math.sin(math.radians(heading))
                north += 0.075 * math.cos(math.radians(heading))
    return log
`,
      },
      starter: py`import math
from vehicle import gap

# gap(name, x, y) is the size of the difference between two logged values of one signal.
# For headings it goes the short way round.

def first_difference(a, b, tolerance):
    """The earliest time two logs disagree, and the signal. None if they agree.

    a and b are lists of rows in time order. tolerance gives the largest gap allowed for each signal,
    listed from cause to effect. Skip a time that only one log has.
    """
    for i in range(min(len(a), len(b))):
        if gap("north", a[i]["north"], b[i]["north"]) > tolerance["north"]:
            return {"time": a[i]["time"], "name": "north"}
    return None


def smooth_heading(old, new):
    """Halfway from the old heading to the new one, in degrees from 0 to 360."""
    return (old + new) / 2
`,
      solution: py`import math
from vehicle import gap

# gap(name, x, y) is the size of the difference between two logged values of one signal.
# For headings it goes the short way round.

def first_difference(a, b, tolerance):
    """The earliest time two logs disagree, and the signal. None if they agree.

    a and b are lists of rows in time order. tolerance gives the largest gap allowed for each signal,
    listed from cause to effect. Skip a time that only one log has.
    """
    others = {row["time"]: row for row in b}
    for row in a:
        other = others.get(row["time"])
        if other is not None:
            for name in tolerance:
                if gap(name, row[name], other[name]) > tolerance[name]:
                    return {"time": row["time"], "name": name}
    return None


def smooth_heading(old, new):
    """Halfway from the old heading to the new one, in degrees from 0 to 360."""
    return (old + math.remainder(new - old, 360) / 2) % 360
`,
      harness: py`import math
from check import *
from vehicle import fly, gap

mine = load('replay.py')
first_difference, smooth_heading = mine['first_difference'], mine['smooth_heading']
LIMITS = {'compass': 0.5, 'smooth': 0.5, 'rudder': 0.02, 'east': 2, 'north': 2}


def version_1(old, new):
    way = (new - old + 180) % 360 - 180
    return (old + way / 2) % 360


def version_2(old, new):
    return (old + new) / 2


def worst(a, b, name):
    """The largest gap in one signal between two logs of the same mission."""
    return max(gap(name, x[name], y[name]) for x, y in zip(a, b))


# North-east for 40 s, then through north to 340 degrees. The saved logs keep different numbers of decimals.
mission = [(40, 60), (60, 340)]
run_1, run_2 = fly(version_1, mission, 1, 3), fly(version_2, mission, 1, 2)
found = attempt(lambda: first_difference(run_1, run_2, LIMITS))
off = math.hypot(run_1[-1]['east'] - run_2[-1]['east'], run_1[-1]['north'] - run_2[-1]['north'])
print(f'Run 2 ends {off:.0f} m from where run 1 ended.')
print('Your first difference:', found)
if isinstance(found, dict) and 'time' in found:
    for name, log in (('Run 1', run_1), ('Run 2', run_2)):
        for r in log:
            if r['time'] == found['time']:
                print(f'  {name}:', ', '.join(f'{k} {v}' for k, v in r.items()))
rerun = attempt(lambda: fly(smooth_heading, mission, 1, 2))
if isinstance(rerun, list):
    for x, y in zip(rerun, run_1):
        row(x['time'], x['east'], y['east'])
    far = worst(rerun, run_1, 'east')
    where = f'{found.get("name")} at {found.get("time")} s' if isinstance(found, dict) else found
    say(f'Your first difference is {where}. With your smoothing, the rerun is up to {far:.1f} m from run 1.')
else:
    print('Rerun:', rerun)
if submitting():
    def logs(*rows):
        """Short logs. Each row is (time, compass, rudder, north)."""
        return [dict(zip(('time', 'compass', 'rudder', 'north'), r)) for r in rows]

    small = {'compass': 1, 'rudder': 0.1, 'north': 5}
    steady = logs((0, 90, 0, 0), (1, 90, 0, 0), (2, 90, 0, 0), (3, 90, 0, 0))

    def first(b, a=steady):
        return attempt(lambda: first_difference(a, b, small))

    expect('The saved runs first differ at the cause', found, {'time': 42.5, 'name': 'smooth'}, 'Test every signal in each row, and return at the first one that is out.')
    expect('The earliest row wins over the order of signals', first(logs((0, 90, 0, 0), (1, 90, -0.5, 0), (2, 70, -0.5, 9), (3, 50, 0, 20))), {'time': 1, 'name': 'rudder'}, 'Loop over the rows on the outside and the signals on the inside.')
    expect('In one row the first signal is reported', first(logs((0, 90, 0, 0), (1, 90, 0, 0), (2, 80, 0.4, -8), (3, 50, 0, 20))), {'time': 2, 'name': 'compass'}, 'Go through tolerance in the order it is given.')
    expect('Differences inside the tolerance are ignored', first(logs((0, 90.9, 0.05, -4), (1, 89, 0.1, 5), (2, 90, 0, 0), (3, 90, 0, 0))), None, 'Only a gap larger than the tolerance counts. Each signal has its own.')
    expect('A lost row does not put the logs out of step', first(logs((0, 10, 0, 0), (2, 30, 0, 0), (3, 40, 0.3, 0)), logs((0, 10, 0, 0), (1, 20, 0, 0), (2, 30, 0, 0), (3, 40, 0, 0))), {'time': 3, 'name': 'rudder'}, 'Look up the row with the same time, and skip a time that only one log has.')
    expect('Equal logs have no difference', first(steady), None, 'Return None after the loop.')

    def halfway(name, old, new, want, advice):
        got = attempt(lambda: smooth_heading(old, new))
        ok = isinstance(got, (int, float)) and abs(math.remainder(got - want, 360)) < 0.01 and -0.01 <= got <= 360.01
        check(name, ok, f'{got} degrees, expected {want}', advice)

    halfway('Smoothing away from north still works', 90, 100, 95, 'Halfway from 90 to 100 is 95.')
    halfway('Smoothing across north to starboard', 350, 20, 5, 'The short way is +30, and half of that is +15. Bring the answer back below 360.')
    halfway('Smoothing across north to port', 20, 350, 5, 'The short way is -30, and half of that is -15.')
    halfway('The answer is never negative', 2, 350, 356, 'Use % 360 so that -4 becomes 356.')
    for name, legs, seed in (('The corrected rerun agrees with run 1', mission, 1), ('Another mission across north agrees too', [(30, 300), (60, 25)], 5)):
        good, again = fly(version_1, legs, seed, 3), attempt(lambda: fly(smooth_heading, legs, seed, 3))
        far = max(worst(good, again, 'east'), worst(good, again, 'north')) if isinstance(again, list) else None
        check(name, far is not None and far < 0.5, again if far is None else f'{far:.1f} m apart at most', 'Correct smooth_heading so that it averages the short way round.')
`,
    },
  },
]
