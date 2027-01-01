// Module 10, Autonomous behaviours. Lessons 123 to 134.
import type { CoreLesson } from '../lessons.ts'
const cc = String.raw
const noise = cc`  // A small repeatable noise source, so every computer gets the same numbers.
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
const vessel = cc`  // A simple teaching model of Nautilus. Same rudder lag and turn rate as the steering lesson.
  const double rad = 3.14159265358979 / 180;
  inline double bearing(double east, double north) { double b = std::atan2(east, north) / rad; return b < 0 ? b + 360 : b; }
  struct Vessel {
    double east = 0, north = 0, heading = 0, yaw = 0, fin = 0;
    // One step of 0.05 s. rudder is your own controller. It subtracts two headings, so it is given
    // the compass reading nearest to the command and works across north.
    void move(double wanted, double speed, double setEast = 0, double setNorth = 0) {
      const double dt = 0.05;
      double u = rudder(wanted, wanted - std::remainder(wanted - heading, 360));
      if (!std::isfinite(u)) u = 0;
      u = std::clamp(u, -1.0, 1.0);
      fin += dt * (u - fin) / 0.18;
      yaw += dt * (42 * fin - yaw) / 0.78;
      heading += dt * yaw;
      east += dt * (speed * std::sin(heading * rad) + setEast);
      north += dt * (speed * std::cos(heading * rad) + setNorth);
    }
  };
`
export const behaviours: CoreLesson[] = [
  {
    id: 'l6',
    will: 'You’ll follow one decision through a helm, from which behaviours are active to the heading it picks.',
    matters: 'This matters because when Nautilus turns the wrong way, you need to know which behaviour asked for it.',
    minutes: '15–20',
    needs: ['masc-026', 'masc-030', 'masc-034', 'l3'],
    success: 'Only active behaviours count, the best total wins, and no active behaviour means no command.',
    watch: 'We could not get captions for this clip. Can you see anything on the screen that tells you which behaviour is in charge, such as a mode name or a change of heading?',
    after: 'The clip shows the MOOS-IvP software itself. You’ll build a very small helm, so that you can see every step of one decision.',
    explain: [
      'A helm runs several times a second and decides where to go. In MOOS-IvP it is made of behaviours, each with one job, such as follow the survey or go home.',
      'First the helm checks conditions. The mission file might say that the survey needs DEPLOY to be true and RETURN to be false. A behaviour whose conditions are not met is idle, and it has no say at all.',
      'Each active behaviour scores every heading and speed it could take. That set of scores is called an objective function. The helm multiplies each score by the behaviour’s weight and adds them up. The highest total becomes the desired heading and speed. A separate controller then moves the rudder.',
      'Say 90° scores 90 for the survey and 20 for home, and 180° scores 40 and 80. With equal weights the totals are 110 and 120, so 180° wins. Double the survey’s weight and they become 200 and 160, so 90° wins.',
      'Yours is a simple teaching version. It tries a list of headings one at a time and leaves out speed. The real helm stores each function in pieces that cover ranges of headings and speeds, and searches those. This is interval programming, the IvP in the name.',
      'If nothing is active, nobody is steering. Return −1, so the vehicle can stop.',
    ],
    equation: ['J(h)=\\sum_i w_i f_i(h)', 'The total for heading h is the sum, over the active behaviours, of each weight times that behaviour’s score for h.'],
    predict: {
      ask: 'RETURN becomes true. The survey is still counted by mistake, with the same weight as home. What does Nautilus do?',
      choices: [
        { text: 'It goes home, because that came last', why: 'The order does not matter. Both scores are added, so both still pull.' },
        { text: 'It picks a heading between the two', right: true, why: 'Yes. With smooth scores the best total lies between them, which suits neither.' },
        { text: 'It stops', why: 'A helm stops when nothing is active. Here too many are.' },
      ],
    },
    steps: [
      'Press Run. Read the trace. Nautilus has a heading before it is deployed, and the wrong one after RETURN.',
      'Fix `surveyActive`, so the survey stops when RETURN is true.',
      'In `decide`, add a behaviour’s score only if it is active.',
      'Submit. It is tested with other weights, other numbers of headings and no active behaviour.',
    ],
    hints: [
      'There are two loops. The outer one goes through headings and the inner one through behaviours.',
      'The survey needs deploy to be true and returning to be false. An exclamation mark means not.',
      '`if (all[b].active) { total += all[b].weight * all[b].score[c]; }`',
    ],
    cause: { text: 'If Nautilus takes a heading between two behaviours, one of them should be idle. For joining conditions, go back to', lesson: 'masc-026' },
    gained: 'You can now trace any Nautilus command back to the behaviours that made it.',
    task: {
      kind: 'code',
      file: 'helm.cpp',
      plot: { x: 'Seconds', y: 'Heading, degrees', lines: ['Selected', 'Wanted by the mission'] },
      starter: cc`#include <string>
#include <vector>

// One behaviour. score holds a number from 0 to 100 for each heading it could take.
struct Behaviour {
  std::string name;
  bool active;      // true while its conditions are met
  double weight;
  std::vector<double> score;
};

// The survey runs once Nautilus is deployed, until it is told to return.
bool surveyActive(bool deploy, bool returning) {
  return deploy;
}

// Going home needs both flags.
bool homeActive(bool deploy, bool returning) {
  return deploy && returning;
}

// Returns the place of the heading with the highest total, or -1 if nothing is active.
// headings is how many there are to choose from.
int decide(std::vector<Behaviour> all, int headings) {
  int best = -1;
  double most = 0;
  for (int c = 0; c < headings; c++) {
    double total = 0;
    for (int b = 0; b < (int)all.size(); b++) {
      total += all[b].weight * all[b].score[c];
    }
    if (total > most) {
      most = total;
      best = c;
    }
  }
  return best;
}
`,
      solution: cc`#include <string>
#include <vector>

// One behaviour. score holds a number from 0 to 100 for each heading it could take.
struct Behaviour {
  std::string name;
  bool active;      // true while its conditions are met
  double weight;
  std::vector<double> score;
};

// The survey runs once Nautilus is deployed, until it is told to return.
bool surveyActive(bool deploy, bool returning) {
  return deploy && !returning;
}

// Going home needs both flags.
bool homeActive(bool deploy, bool returning) {
  return deploy && returning;
}

// Returns the place of the heading with the highest total, or -1 if nothing is active.
// headings is how many there are to choose from.
int decide(std::vector<Behaviour> all, int headings) {
  int best = -1;
  double most = 0;
  for (int c = 0; c < headings; c++) {
    double total = 0;
    for (int b = 0; b < (int)all.size(); b++) {
      if (all[b].active) {
        total += all[b].weight * all[b].score[c];
      }
    }
    if (total > most) {
      most = total;
      best = c;
    }
  }
  return best;
}
`,
      harness: cc`#include "check.hpp"
#include <algorithm>
#include "helm.cpp"

// Smooth scores that are best at one heading. Candidates are 0, 10, 20 and so on up to 350.
static std::vector<double> around(double wanted) {
  std::vector<double> s;
  for (int i = 0; i < 36; ++i) s.push_back(100 * (1 - std::pow(std::remainder(i * 10 - wanted, 360) / 180, 2)));
  return s;
}
static int select(bool deploy, bool returning) {
  int at = decide({{"survey", surveyActive(deploy, returning), 1, around(90)}, {"home", homeActive(deploy, returning), 1, around(250)}}, 36);
  return at < 0 || at > 35 ? -1 : at * 10;
}
int main() {
  using namespace masc;
  // A simple teaching mission. DEPLOY is set at 20 s and RETURN at 80 s. Survey wants 90, home wants 250.
  int last = -2;
  bool right = true;
  for (int t = 0; t <= 120; t += 5) {
    bool deploy = t >= 20, returning = t >= 80;
    int got = select(deploy, returning), want = !deploy ? -1 : returning ? 250 : 90;
    right = right && got == want;
    if (deploy && got >= 0) row(t, got, want);
    if (got != last || t == 20 || t == 80)
      std::cout << t << " s: DEPLOY " << text(deploy) << ", RETURN " << text(returning) << ". " << (got < 0 ? std::string("No command") : "Heading " + text(got)) << '\n';
    last = got;
  }
  int early = select(false, false), survey = select(true, false), home = select(true, true);
  auto name = [](int h) { return h < 0 ? std::string("no command") : text(h) + " degrees"; };
  say("Before launch: " + name(early) + ". Survey: " + name(survey) + ". After RETURN: " + name(home) + ".");
  if (!submitting()) return 0;
  check("Nothing runs before launch", !surveyActive(false, false) && !homeActive(false, true), surveyActive(false, false) ? "survey active" : homeActive(false, true) ? "home active" : "both idle", "Both behaviours need DEPLOY to be true.");
  check("RETURN stops the survey", surveyActive(true, false) && !surveyActive(true, true), surveyActive(true, true) ? "survey still active" : surveyActive(true, false) ? "survey stops" : "survey never starts", "The survey needs RETURN to be false.");
  auto pick = [](const std::string& label, std::vector<Behaviour> all, int count, int want, const std::string& advice) {
    int got = decide(all, count);
    check(label, got == want, "picked number " + text(got) + ", expected " + text(want), advice);
  };
  pick("Equal weights", {{"a", true, 1, {90, 40}}, {"b", true, 1, {20, 80}}}, 2, 1, "The totals are 110 and 120.");
  pick("Twice the weight on the first", {{"a", true, 2, {90, 40}}, {"b", true, 1, {20, 80}}}, 2, 0, "The totals are 200 and 160. Multiply by the weight.");
  pick("An idle behaviour has no vote", {{"a", false, 50, {100, 0, 0}}, {"b", true, 1, {10, 20, 60}}}, 3, 2, "Skip any behaviour that is not active, however heavy it is.");
  pick("Nothing active", {{"a", false, 1, {90, 40}}, {"b", false, 1, {20, 80}}}, 2, -1, "With no votes the answer is -1.");
  pick("No behaviours at all", {}, 2, -1, "With no votes the answer is -1.");
  check("The whole mission", right, "launch " + name(early) + ", survey " + name(survey) + ", return " + name(home), "Expected no command, then 90, then 250.");
}
`,
    },
  },
  {
    id: 'l16',
    will: 'You’ll score every compass heading by how close it is to the one you want, including across north.',
    matters: 'This matters because a helm that thinks 2° is far from 358° will turn Nautilus almost a full circle.',
    minutes: '10–15',
    needs: ['masc-052', 'masc-118', 'l6'],
    success: 'The score peaks at the wanted heading, falls evenly on both sides, and never drops below 0.',
    watch: 'In the square example, what is the objective function, and which inputs may the optimiser change?',
    after: 'In the video you choose the lengths of two sides. Here you choose one heading, and it goes around in a circle.',
    explain: [
      'A behaviour tells the helm what it likes with an objective function. The decision variable is the heading, and the function gives each heading a score. Ours is 100 at the wanted heading and loses 2 points for every degree away.',
      'The difference has to be the short way round. From 358° to 2° is 4°, so the score is 92. Plain subtraction gives 356° and a score of −612.',
      'Wrap the difference with `std::remainder(a, 360)`, then take its size with `std::fabs`. A heading to the left should score the same as one the same distance to the right.',
      'Stop at 0. Beyond 50° every heading is equally unwelcome. If scores could go far below 0, one behaviour could veto headings that others want.',
      'The width matters too. A narrow peak insists on one heading. A wide one leaves room for compromise. In MOOS-IvP a behaviour can build this shape with a tool called ZAIC_PEAK. There you set the peak, its width and its base, and you have to switch on value wrapping for headings.',
    ],
    equation: ['f(h)=\\max\\left(0,\\;100-2\\,|{\\rm wrap}(h-h_w)|\\right)', 'The score for heading h is one hundred minus twice the size of the wrapped difference from the wanted heading, or zero if that is negative.'],
    predict: {
      ask: 'The wanted heading is 350°. Which scores higher, 10° or 325°?',
      choices: [
        { text: '325°, because it is a closer number', why: 'It is 25° away. 10° looks far off as a number, but it is only 20° past north.' },
        { text: '10°', right: true, why: 'Yes. It is 20° away and scores 60. 325° is 25° away and scores 50.' },
        { text: 'They score the same', why: 'They would if they were equally far away. One is 20° off and the other 25°.' },
      ],
    },
    steps: [
      'Press Run. Look at the peak for 350°. It should carry on past north and come back in at the left of the chart.',
      'Wrap the difference before you take its size.',
      'Keep the score from going below 0.',
      'Submit. It is tested all the way around the compass.',
    ],
    hints: [
      'Compare the scores for 340° and 0° when 350° is wanted. They should match.',
      '`double away = std::fabs(std::remainder(heading - wanted, 360));`',
      'Work out the score first. Then `if (score < 0) { return 0; }`',
    ],
    cause: { text: 'If the chart is wrong only on one side of north, the difference is not wrapped. Go back to', lesson: 'masc-052' },
    gained: 'A Nautilus behaviour can now say how much it likes any heading.',
    task: {
      kind: 'code',
      file: 'prefer.cpp',
      plot: { x: 'Heading it could take, degrees', y: 'Score', lines: ['350° wanted', '90° wanted'] },
      starter: cc`#include <cmath>

// Score for a heading, when wanted would be best. Both are in degrees.
// 100 at the best heading, 2 less for every degree away, and never below 0.
double preference(double heading, double wanted) {
  double away = std::fabs(heading - wanted);
  return 100 - 2 * away;
}
`,
      solution: cc`#include <cmath>

// Score for a heading, when wanted would be best. Both are in degrees.
// 100 at the best heading, 2 less for every degree away, and never below 0.
double preference(double heading, double wanted) {
  double away = std::fabs(std::remainder(heading - wanted, 360));
  double score = 100 - 2 * away;
  if (score < 0) {
    return 0;
  }
  return score;
}
`,
      harness: cc`#include "check.hpp"
#include <algorithm>
#include "prefer.cpp"

int main() {
  using namespace masc;
  for (int h = 0; h <= 360; h += 2) row(h, preference(h, 350), preference(h, 90));
  double left = preference(330, 350), right = preference(10, 350);
  std::cout << "Wanted 350 degrees\nScore at 330: " << left << "\nScore at 350: " << preference(350, 350) << "\nScore at 10:  " << right << '\n';
  say("With 350 degrees wanted, 330 scores " + text(left) + " and 10 scores " + text(right) + ". Both are 20 degrees away" + (nearly(left, right) ? ", so they match." : ", so they should match."));
  if (!submitting()) return 0;
  expect("The wanted heading", preference(215, 215), 100, "", "No difference should give the full score.");
  expect("12 degrees away", preference(78, 90), 76, "", "Lose 2 points for every degree.");
  expect("From 358 to 2", preference(2, 358), 92, "", "They are 4 degrees apart. Wrap the difference.");
  expect("From 5 to 355", preference(355, 5), 80, "", "They are 10 degrees apart. Wrap the difference.");
  expect("0 and 360 are the same", preference(360, 10), preference(0, 10), "", "Both point north, so they need the same score.");
  expect("50 degrees past north", preference(48, 358), 0, "", "At 50 degrees away the score reaches 0.");
  double lowest = 1e9, uneven = 0;
  for (int w = 0; w < 360; w += 10) {
    for (int h = 0; h < 360; h += 5) lowest = std::min(lowest, preference(h, w));
    uneven = std::max(uneven, std::fabs(preference((w + 30) % 360, w) - 40) + std::fabs(preference((w + 330) % 360, w) - 40));
  }
  check("No score is below 0", lowest >= 0, "lowest is " + text(lowest), "Return 0 when the score would be negative.");
  check("Even on both sides, all the way round", uneven < 0.01, uneven < 0.01 ? "30 degrees either side scores 40" : "up to " + text(uneven) + " points out", "30 degrees left and 30 degrees right should both score 40, whatever heading is wanted.");
}
`,
    },
  },
  {
    id: 'l15',
    will: 'You’ll change how much one behaviour counts, and predict the new heading before you run it.',
    matters: 'This matters because two behaviours often want different headings, and the weights settle the argument.',
    minutes: '15–20',
    needs: ['l6', 'l16'],
    success: 'Your helm uses both weights, you can make it choose 60°, and your prediction is within 2°.',
    watch: 'What happens to the winner as the weight moves across, first on the front that bulges and then on the one that dents inward?',
    after: 'The video weighs costs, so its lowest total wins. A helm weighs scores, so the highest total wins.',
    explain: [
      'The route wants Nautilus to go north. A sampling behaviour wants a turn to 90°. It cannot do both. The helm multiplies each score by its weight, adds them, and takes the heading with the highest total.',
      'These two scores are wide and smooth, so the best total lies between the two headings. For this shape you can work it out by hand. The answer moves from the route towards the turn by the turn’s share of the total weight. With weights of 100 and 50 the share is 50 ÷ 150, or a third. A third of 90° is 30°.',
      'Only the ratio counts. Weights of 200 and 100 give the same answer as 100 and 50.',
      'Shape matters as well as weight. Use the narrow pointed scores from the last lesson and there is no gentle middle. The heading stays on one peak, then jumps to the other when the weights cross.',
      'So weights express a preference, and they are not a safety rule. In MOOS-IvP each behaviour has a priority weight, called pwt, that does this job. A very heavy behaviour can still be outvoted by several others. Anything that must never happen needs its own check.',
    ],
    equation: ['h=h_1+\\frac{w_2}{w_1+w_2}\\,(h_2-h_1)', 'For these smooth scores, the chosen heading is the first heading plus the second weight’s share of the total, times the difference between them.'],
    predict: {
      ask: 'The route wants 0° and the turn wants 90°. Both weights are 100. You double both. What changes?',
      choices: [
        { text: 'Nothing', right: true, why: 'Yes. Every total doubles, so the same heading still wins.' },
        { text: 'It turns further towards 90°', why: 'That needs the turn’s share to grow. Here it is still half.' },
        { text: 'It turns twice as fast', why: 'Weights choose the heading. The controller decides how fast to get there.' },
      ],
    },
    steps: [
      'Press Run. The selected heading stays at 45°, whatever the weight is.',
      'In `bestHeading`, multiply each score by its weight before you add them.',
      'Work out by hand which turn weight gives 60°, and set `turnWeight`. Then work out the heading for a weight of 300 and put it in `predictionAt300`.',
      'Run, and compare your prediction with the chart. Then submit.',
    ],
    hints: [
      'For 60° you need two thirds of the way from 0° to 90°. The route’s 100 is then one third of the total.',
      'For 300, the turn’s share is 300 ÷ 400. Multiply that by 90.',
      '`double total = routeWeight * score(h, route) + turnWeight * score(h, turn);`',
    ],
    cause: { text: 'If the heading never moves, the weights are not being used. For how the totals work, go back to', lesson: 'l6' },
    gained: 'You can now tune two behaviours and know what Nautilus will do before it does it.',
    task: {
      kind: 'code',
      file: 'weights.cpp',
      plot: { x: 'Weight on the turn', y: 'Selected heading, degrees', lines: ['Your helm', 'Wanted by the turn'] },
      starter: cc`#include <cmath>

// A wide, smooth score from 0 to 100. There is nothing to change here.
double score(double heading, double wanted) {
  double away = std::remainder(heading - wanted, 360) / 180;
  return 100 * (1 - away * away);
}

// The whole-number heading, from 0 to 359, with the highest weighted total.
int bestHeading(double route, double routeWeight, double turn, double turnWeight) {
  int best = 0;
  double most = -1;
  for (int h = 0; h < 360; h++) {
    double total = score(h, route) + score(h, turn);
    if (total > most) {
      most = total;
      best = h;
    }
  }
  return best;
}

// The route wants 0 degrees with a weight of 100. The turn wants 90 degrees.
double turnWeight = 50;        // choose this so that the helm picks 60 degrees
double predictionAt300 = 0;    // the heading you expect if the turn's weight is 300
`,
      solution: cc`#include <cmath>

// A wide, smooth score from 0 to 100. There is nothing to change here.
double score(double heading, double wanted) {
  double away = std::remainder(heading - wanted, 360) / 180;
  return 100 * (1 - away * away);
}

// The whole-number heading, from 0 to 359, with the highest weighted total.
int bestHeading(double route, double routeWeight, double turn, double turnWeight) {
  int best = 0;
  double most = -1;
  for (int h = 0; h < 360; h++) {
    double total = routeWeight * score(h, route) + turnWeight * score(h, turn);
    if (total > most) {
      most = total;
      best = h;
    }
  }
  return best;
}

// The route wants 0 degrees with a weight of 100. The turn wants 90 degrees.
double turnWeight = 200;       // choose this so that the helm picks 60 degrees
double predictionAt300 = 67.5; // the heading you expect if the turn's weight is 300
`,
      harness: cc`#include "check.hpp"
#include <algorithm>
#include "weights.cpp"

int main() {
  using namespace masc;
  for (int w = 0; w <= 600; w += 20) row(w, bestHeading(0, 100, 90, w), 90);
  int chosen = bestHeading(0, 100, 90, turnWeight), at300 = bestHeading(0, 100, 90, 300);
  std::cout << "Route weight 100, turn weight " << turnWeight << ": the helm picks " << chosen << " degrees\nTurn weight 300: you predicted " << predictionAt300 << ", the helm picks " << at300 << " degrees\n";
  say("The heading goes from " + text(bestHeading(0, 100, 90, 0)) + " degrees with no weight on the turn to " + text(bestHeading(0, 100, 90, 600)) + " with a weight of 600.");
  if (!submitting()) return 0;
  auto test = [](const std::string& name, double got, double want, const std::string& advice) {
    check(name, std::fabs(std::remainder(got - want, 360)) <= 1, text(got) + " degrees, expected " + text(want), advice);
  };
  test("Equal weights meet halfway", bestHeading(0, 100, 90, 100), 45, "Half of the weight is on each.");
  test("Half the weight on the turn", bestHeading(0, 100, 90, 50), 30, "The turn has a third of the weight.");
  test("No weight means no say", bestHeading(0, 100, 90, 0), 0, "Multiply each score by its weight. A weight of 0 removes it.");
  test("Only the ratio matters", bestHeading(200, 3, 140, 1), 185, "The turn has a quarter of the weight, and it is 60 degrees to port.");
  test("A compromise across north", bestHeading(350, 1, 30, 1), 10, "Halfway from 350 to 30 is 10.");
  check("Your weight gives 60 degrees", chosen >= 58 && chosen <= 62, text(chosen) + " degrees with a weight of " + text(turnWeight), "The turn needs two thirds of the total weight.");
  check("Your prediction for a weight of 300", nearly(predictionAt300, 67.5, 2), "you said " + text(predictionAt300) + " degrees", "The turn has 300 of 400. Take that share of 90 degrees.");
}
`,
    },
  },
  {
    id: 'alpha',
    will: 'You’ll add a waypoint to Nautilus’s circuit and check it visits them all in the new order.',
    matters: 'This matters because one waypoint in the wrong place in the list can send the vehicle back across its own track.',
    minutes: '15–20',
    needs: ['masc-029', 'masc-034', 'l2', 'f4', 'l6'],
    success: 'Nautilus visits A, B, F, C, D and E, then starts again at A, using your own heading controller.',
    watch: 'What confirms that the boat has reached a waypoint, and what else can you change between waypoints?',
    after: 'The video sends a list of waypoints to a boat. You’ll edit the list in code and see the route that comes out.',
    explain: [
      'A waypoint behaviour holds a list of points and heads for one at a time. When Nautilus comes inside the capture radius, here 8 m, it moves to the next. The order in the list is the order on the water.',
      'This circuit uses the same five points as the Alpha example mission that comes with MOOS-IvP. A sixth point, F, is at 100 m east and 100 m south. South is negative, so that is {100, −100}. It belongs between B and C.',
      'Put it in the wrong place and everything still runs. Nautilus goes to every point, but not in the order that was planned. So do not trust the list. Read the order that was really visited.',
      'After the last point the circuit should start again. Places in the list run from 0 to count − 1. With six points, the one after number 5 is number 0. Going on to number 6 would read past the end.',
      'In the real mission you edit the list of points in the file `alpha.bhv`, and a setting called repeat says how many more laps to do. Here your controller from the feedback lesson moves the rudder.',
    ],
    predict: {
      ask: 'You add F at the end of the list, after E. What happens?',
      choices: [
        { text: 'It visits F between B and C anyway, because F is close to them', why: 'Nautilus does not look for the nearest point. It follows the list.' },
        { text: 'It goes from E across to F, then back to A', right: true, why: 'Yes. Every point is visited, but in an order you did not want.' },
        { text: 'It ignores F', why: 'F is in the list, so it gets its turn, last.' },
      ],
    },
    steps: [
      'Press Run. Read the order, and see where Nautilus stops.',
      'Add F to `circuit`, straight after B.',
      'Fix `following` so the last waypoint leads back to the first.',
      'Run again. Check the order on your own before you submit.',
    ],
    hints: [
      'Each line in the list is one waypoint, with east first and north second.',
      'If the next place would be count or more, it should be 0.',
      '`if (now + 1 >= count) { return 0; }` and after it `return now + 1;`',
    ],
    cause: { text: 'If Nautilus stops after one lap, the next place is past the end of the list. Go back to', lesson: 'masc-029' },
    gained: 'Nautilus can now run a circuit you have changed, lap after lap.',
    task: {
      kind: 'code',
      file: 'circuit.cpp',
      uses: ['f4'],
      plot: { x: 'East, m', y: 'North, m', lines: ['Path of Nautilus'] },
      starter: cc`#include <vector>

// Metres from the chart origin. West and south are negative.
struct Place {
  double east;
  double north;
};

// The circuit, in the order Nautilus should visit it.
std::vector<Place> circuit() {
  return {
    {60, -40},     // A
    {60, -160},    // B
    {150, -160},   // C
    {180, -100},   // D
    {150, -40},    // E
  };
}

// Place in the list of the waypoint after this one. Places start at 0.
// count is how many waypoints there are, and the circuit repeats.
int following(int now, int count) {
  return now + 1;
}
`,
      solution: cc`#include <vector>

// Metres from the chart origin. West and south are negative.
struct Place {
  double east;
  double north;
};

// The circuit, in the order Nautilus should visit it.
std::vector<Place> circuit() {
  return {
    {60, -40},     // A
    {60, -160},    // B
    {100, -100},   // F
    {150, -160},   // C
    {180, -100},   // D
    {150, -40},    // E
  };
}

// Place in the list of the waypoint after this one. Places start at 0.
// count is how many waypoints there are, and the circuit repeats.
int following(int now, int count) {
  if (now + 1 >= count) {
    return 0;
  }
  return now + 1;
}
`,
      harness: cc`#include "check.hpp"
#include <algorithm>
namespace steering {
#include "steer.cpp"
}
using steering::rudder;
#include "circuit.cpp"

namespace sim {
${vessel}
  // Names of the waypoints in the order Nautilus reached them, until it has reached this many.
  inline std::string visit(const std::vector<Place>& route, const std::vector<std::pair<Place, char>>& names, size_t want, bool show) {
    Vessel v;
    std::string order;
    int now = 0, count = (int)route.size();
    for (int i = 0; i < 36000 && order.size() < want && now >= 0 && now < count; ++i) {
      double east = route[now].east - v.east, north = route[now].north - v.north;
      if (show && i % 40 == 0) masc::row(v.east, v.north, v.north);
      if (std::hypot(east, north) <= 8) {
        char c = '?';
        for (const auto& n : names) if (std::hypot(n.first.east - route[now].east, n.first.north - route[now].north) < 0.5) c = n.second;
        order += c;
        now = following(now, count);
        continue;
      }
      v.move(bearing(east, north), 1.5);
    }
    return order;
  }
}
static std::string spaced(const std::string& s) {
  std::string out;
  for (char c : s) out += std::string(out.empty() ? "" : " ") + c;
  return s.empty() ? "nothing" : out;
}
int main() {
  using namespace masc;
  const std::vector<std::pair<Place, char>> names = {{{60, -40}, 'A'}, {{60, -160}, 'B'}, {{150, -160}, 'C'}, {{180, -100}, 'D'}, {{150, -40}, 'E'}, {{100, -100}, 'F'}};
  std::string order = sim::visit(circuit(), names, 8, true);
  std::cout << "Wanted:  A B F C D E A B\nVisited: " << spaced(order) << (order.size() < 8 ? ", then no waypoint left" : "") << '\n';
  say("Nautilus visited " + spaced(order) + (order.size() < 8 ? " and then stopped." : " and is still going."));
  if (!submitting()) return 0;
  check("F comes straight after B", has(order, "BF"), spaced(order), "Put {100, -100} on its own line after B.");
  check("The first lap is in order", order.substr(0, 6) == "ABFCDE", spaced(order.substr(0, 6)), "It should read A B F C D E. Keep the other five where they were.");
  check("A second lap begins", order.size() == 8 && order.substr(6) == "AB", order.size() > 6 ? spaced(order.substr(6)) : "stopped", "The waypoint after the last is the first.");
  expect("In the middle of a list", following(2, 6), 3, "", "Move on by one.");
  expect("At the end of a longer list", following(9, 10), 0, "", "Use count, not a fixed number.");
  expect("A list with one waypoint", following(0, 1), 0, "", "The only waypoint follows itself.");
  std::string other = sim::visit({{-40, 50}, {-90, -20}, {30, -60}}, {{{-40, 50}, 'X'}, {{-90, -20}, 'Y'}, {{30, -60}, 'Z'}}, 5, false);
  check("A circuit of three points", other == "XYZXY", spaced(other), "following has to work for any number of waypoints.");
}
`,
    },
  },
  {
    id: 'bravo',
    will: 'You’ll make Nautilus loiter at depth, come up for one full minute, and go down again.',
    matters: 'This matters because a minute at the surface is when Nautilus gets its fix and sends its data, and a slow climb can use up that time.',
    minutes: '15–20',
    needs: ['masc-027', 'masc-035', 'objects', 'l6'],
    success: 'Nautilus loiters for 200 s and spends a full 60 s at the surface, whether it climbs slowly or quickly.',
    watch: 'What does the glider change to sink or rise, and which part turns that into forward motion?',
    after: 'The glider changes its weight in the water. Nautilus uses stern planes, which only work while it moves, so it circles as it loiters.',
    explain: [
      'To loiter is to stay near one place by circling it. In this mission Nautilus loiters at 10 m for 200 s, surfaces for 60 s, and repeats. That gives four phases: Dive, Loiter, Ascend and Surface.',
      'Each phase needs a rule for leaving it. Some rules use time and some use a measurement. Loiter ends when its time is up. Dive ends when the measured depth reaches 9.5 m.',
      'The common mistake is the climb. Asking for 0 m does not put Nautilus at the surface. At 0.2 m/s it needs 50 s to get there from 10 m. If the minute starts with the request, only 10 s of it is left at the surface. Start it when the measured depth is 0.5 m or less.',
      'since holds the time when the present phase began. The function `go` changes the phase and sets since, so the two never get out of step. Time in this phase is now minus since.',
      'In the Bravo mission for MOOS-IvP the same changes come from durations and flags in the mission file. The thinking is the same. Every phase needs a clear way in and a clear way out.',
    ],
    predict: {
      ask: 'The 60 s starts when the climb is requested. The climb takes 70 s. What happens?',
      choices: [
        { text: 'Nautilus gets 60 s at the surface', why: 'The clock ran during the climb. It had finished before Nautilus arrived.' },
        { text: 'Nautilus is sent down again before it reaches the surface', right: true, why: 'Yes. The timer ends 10 s too early, and the vehicle never gets a fix.' },
        { text: 'Nautilus waits at the surface for 70 s', why: 'Nothing adds the climb to the wait. The same clock covers both.' },
      ],
    },
    steps: [
      'Press Run. Nautilus comes up once and never goes down again.',
      'In the Surface case, go back to Dive after 60 s. Run again and look at how long it is really at the surface.',
      'In the Ascend case, wait for the measured depth before you move on.',
      'Submit. It is tested with a slow climb, a fast climb and a clock that does not start at 0.',
    ],
    hints: [
      'The Loiter case shows how to wait for a time. The Dive case shows how to wait for a depth.',
      'Ascend needs `if (depth <= 0.5)` around its go.',
      'In Surface, `if (now - since >= 60) { go(Phase::Dive, now); }`',
    ],
    cause: { text: 'If one phase is skipped, look for a go with no condition. For switch and case, go back to', lesson: 'masc-027' },
    gained: 'Nautilus can now work at depth and come up on time to report.',
    task: {
      kind: 'code',
      file: 'bravo.cpp',
      plot: { x: 'Seconds', y: 'Depth, m', lines: ['Nautilus', 'Commanded'] },
      starter: cc`enum class Phase { Dive, Loiter, Ascend, Surface };

// Loiters at 10 m for 200 s, then spends 60 s at the surface, and repeats.
class Bravo {
 public:
  Phase phase = Phase::Dive;
  double since = 0;   // when this phase began, in seconds

  // Called once a second with the time and the measured depth in metres.
  // Returns the depth to go to.
  double update(double now, double depth) {
    switch (phase) {
      case Phase::Dive:
        if (depth >= 9.5) {
          go(Phase::Loiter, now);
        }
        break;
      case Phase::Loiter:
        if (now - since >= 200) {
          go(Phase::Ascend, now);
        }
        break;
      case Phase::Ascend:
        go(Phase::Surface, now);
        break;
      case Phase::Surface:
        break;
    }
    if (phase == Phase::Ascend || phase == Phase::Surface) {
      return 0;
    }
    return 10;
  }

 private:
  // Changes the phase and notes the time.
  void go(Phase next, double now) {
    phase = next;
    since = now;
  }
};
`,
      solution: cc`enum class Phase { Dive, Loiter, Ascend, Surface };

// Loiters at 10 m for 200 s, then spends 60 s at the surface, and repeats.
class Bravo {
 public:
  Phase phase = Phase::Dive;
  double since = 0;   // when this phase began, in seconds

  // Called once a second with the time and the measured depth in metres.
  // Returns the depth to go to.
  double update(double now, double depth) {
    switch (phase) {
      case Phase::Dive:
        if (depth >= 9.5) {
          go(Phase::Loiter, now);
        }
        break;
      case Phase::Loiter:
        if (now - since >= 200) {
          go(Phase::Ascend, now);
        }
        break;
      case Phase::Ascend:
        if (depth <= 0.5) {
          go(Phase::Surface, now);
        }
        break;
      case Phase::Surface:
        if (now - since >= 60) {
          go(Phase::Dive, now);
        }
        break;
    }
    if (phase == Phase::Ascend || phase == Phase::Surface) {
      return 0;
    }
    return 10;
  }

 private:
  // Changes the phase and notes the time.
  void go(Phase next, double now) {
    phase = next;
    since = now;
  }
};
`,
      harness: cc`#include "check.hpp"
#include <algorithm>
#include <cstdint>
#include "bravo.cpp"

namespace sim {
${noise}
  struct Result { double surface = 0, loiter = 0; int visits = 0; };
  // A simple teaching model. Nautilus moves towards the commanded depth at a fixed rate. Your code gets a noisy depth reading.
  inline Result trial(double climb, double start, bool show) {
    Bravo b;
    Noise error{3};
    Result r;
    double depth = 0, up = 0, down = 0;
    bool dived = false;
    for (int t = 0; t <= 900; ++t) {
      double want = b.update(start + t, std::max(0.0, depth + error.bell(0.05)));
      if (show && t % 3 == 0) masc::row(t, depth, want);
      if (depth > 9) dived = true;
      if (dived && depth <= 0.5) {
        if (up == 0) ++r.visits;
        ++up;
      } else {
        if (up > 0 && r.surface == 0) r.surface = up;
        up = 0;
      }
      if (depth >= 9.4) ++down;
      else {
        if (down > 0 && r.loiter == 0) r.loiter = down;
        down = 0;
      }
      depth += std::clamp(want - depth, -climb, climb);
    }
    return r;
  }
}
int main() {
  using namespace masc;
  sim::Result r = sim::trial(0.2, 0, true);
  auto stay = [](const sim::Result& r) { return r.surface > 0 ? text(r.surface) + " s at the surface" : r.visits > 0 ? std::string("never went down again") : std::string("never reached the surface"); };
  std::cout << "Climbing at 0.2 m/s: " << stay(r) << "\nVisits to the surface in 15 minutes: " << r.visits << '\n';
  say("First visit: " + stay(r) + ". Visits in 15 minutes: " + text(r.visits) + ".");
  if (!submitting()) return 0;
  Bravo first;
  expect("It starts by diving", first.update(0, 0), 10, " m", "The first command should be 10 m.");
  check("A full minute after a slow climb", r.surface >= 57 && r.surface <= 70, stay(r), "Start the minute when the measured depth is 0.5 m or less.");
  sim::Result quick = sim::trial(1, 0, false);
  check("A full minute after a fast climb", quick.surface >= 57 && quick.surface <= 70, stay(quick), "Leave the surface 60 s after arriving there.");
  check("Loiters for 200 s", r.loiter >= 196 && r.loiter <= 216, text(r.loiter) + " s at depth", "The Loiter case was right. Leave it as it was.");
  check("It repeats", r.visits == 2 && quick.visits == 3, text(r.visits) + " slow and " + text(quick.visits) + " fast visits in 15 minutes", "After the minute, go back to Dive.");
  sim::Result late = sim::trial(0.2, 5000, false);
  check("The clock can start anywhere", late.surface >= 57 && late.surface <= 70 && late.visits == 2, stay(late), "Measure time from since, not from 0.");
}
`,
    },
  },
  {
    id: 'l18',
    will: 'You’ll make Nautilus announce a waypoint once, at the moment it arrives.',
    matters: 'This matters because an arrival that is counted twice skips a waypoint or takes two samples.',
    minutes: '10–15',
    needs: ['masc-035', 'l2', 'alpha'],
    success: 'One pass gives one event, even with a jittery range, and the next waypoint can trigger its own.',
    watch: 'What does the robot report as it reaches each waypoint, and what does it do before it goes on?',
    after: 'The robot in the video stops at each waypoint. Nautilus keeps moving, so it can cross the edge of the circle several times.',
    explain: [
      'Being inside the arrival radius is a state. It is true for as long as Nautilus is there. Arriving is an event. It happens once. Code that runs on arrival needs the event.',
      'At 1.5 m/s and 20 readings a second, Nautilus can spend 10 s inside the circle. Asking only whether the range is small enough gives 200 arrivals.',
      'Looking for the change from outside to inside is better, but not enough. The measured range is noisy. Near the edge it might read 10.2, 9.9, 10.1, 9.8, and that looks like two arrivals. You have heard the same thing when a weak signal keeps opening and closing a radio’s squelch.',
      'So remember that this waypoint has been reported. Once `reported` is true, stay quiet, whatever the range does. When the mission moves on, call `reset` to get ready for the next one.',
      'In MOOS-IvP the waypoint behaviour can post a flag you name each time it reaches a point, and an endflag when the whole list is done. Other behaviours wait for those flags, so a repeated one would start them again.',
    ],
    predict: {
      ask: 'The radius is 10 m. The range reads 12, 9, 7, 9, 12. How many events should there be?',
      choices: [
        { text: '3', why: 'Three readings are inside, but Nautilus arrived once.' },
        { text: '1', right: true, why: 'Yes, at the reading of 9 on the way in.' },
        { text: '2', why: 'Going out again is a different event. Here only arrivals count.' },
      ],
    },
    steps: [
      'Press Run. Nautilus passes one waypoint. Count the arrivals it reports.',
      'In `update`, return true only if the range is inside the radius and this waypoint has not been reported. Remember to set reported.',
      'Write `reset`, so the same object can be used for the next waypoint.',
      'Submit. One test has a range that jitters across the edge.',
    ],
    hints: [
      'You need two conditions joined with &&.',
      'Set `reported = true;` before you return true.',
      '`if (range <= radius && !reported) { reported = true; return true; }` and after it `return false;`',
    ],
    cause: { text: 'If it never forgets between waypoints, check that reset changes the member and not a new variable. Go back to', lesson: 'objects' },
    gained: 'Nautilus can now start something exactly once when it arrives.',
    task: {
      kind: 'code',
      file: 'arrival.cpp',
      plot: { x: 'Seconds', y: 'Measured range, m', lines: ['Range', 'Arrival radius'] },
      starter: cc`// Reports a waypoint once, when Nautilus first comes inside the arrival radius.
class Arrival {
 public:
  double radius;           // metres
  bool reported = false;   // true once this waypoint has been reported

  Arrival(double r) {
    radius = r;
  }

  // Called with every range measurement, in metres.
  // True only at the moment of arrival. Exactly on the radius counts.
  bool update(double range) {
    return range <= radius;
  }

  // Gets ready for the next waypoint.
  void reset() {
  }
};
`,
      solution: cc`// Reports a waypoint once, when Nautilus first comes inside the arrival radius.
class Arrival {
 public:
  double radius;           // metres
  bool reported = false;   // true once this waypoint has been reported

  Arrival(double r) {
    radius = r;
  }

  // Called with every range measurement, in metres.
  // True only at the moment of arrival. Exactly on the radius counts.
  bool update(double range) {
    if (range <= radius && !reported) {
      reported = true;
      return true;
    }
    return false;
  }

  // Gets ready for the next waypoint.
  void reset() {
    reported = false;
  }
};
`,
      harness: cc`#include "check.hpp"
#include <algorithm>
#include <cstdint>
#include "arrival.cpp"

namespace sim {
${noise}
}
static int events(Arrival& a, const std::vector<double>& ranges) {
  int n = 0;
  for (double r : ranges) if (a.update(r)) ++n;
  return n;
}
int main() {
  using namespace masc;
  // A simple teaching pass at 1.5 m/s, 6 m to one side of the waypoint. The range is measured 20 times a second with about 0.5 m of noise.
  sim::Noise error{11};
  Arrival a(10);
  int seen = 0;
  double first = -1;
  for (int i = 0; i <= 800; ++i) {
    double t = i * 0.05, range = std::hypot(1.5 * (t - 20), 6) + error.bell(0.5);
    if (i % 4 == 0) row(t, range, 10);
    if (a.update(range) && ++seen == 1) first = t;
  }
  std::cout << "Arrivals reported: " << seen << '\n';
  if (seen) std::cout << "First one at " << first << " s\n";
  say("You report " + text(seen) + (seen == 1 ? " arrival" : " arrivals") + " for one pass.");
  if (!submitting()) return 0;
  auto count = [](const std::string& name, std::vector<double> v, int want, const std::string& advice) {
    Arrival fresh(10);
    int got = events(fresh, v);
    check(name, got == want, text(got) + (got == 1 ? " event" : " events") + ", expected " + text(want), advice);
  };
  check("One pass, one arrival", seen == 1, text(seen) + (seen == 1 ? " event" : " events"), "Remember that this waypoint has been reported.");
  Arrival when(10);
  bool early = when.update(12) || when.update(10.5), now = when.update(9.5), late = when.update(6) || when.update(9) || when.update(14);
  check("At the first reading inside", !early && now && !late, early ? "too early" : !now ? "missed" : late ? "repeated" : "on time", "Return true for the first reading inside the radius, and false for the rest.");
  count("A range that jitters at the edge", {10.3, 9.9, 10.1, 9.8, 10.2, 9.7}, 1, "Comparing with the last reading is not enough. Keep reported true until reset.");
  count("Exactly on the radius", {11, 10, 11}, 1, "Use <=.");
  count("A pass that is too wide", {14, 11, 10.5, 12}, 0, "Nothing came inside, so nothing should be reported.");
  count("Already inside at the start", {3, 2, 3}, 1, "The first reading inside is the arrival.");
  Arrival again(10);
  int one = events(again, {12, 8, 12});
  again.reset();
  int two = events(again, {15, 9, 8, 15});
  check("The next waypoint gets its own", one == 1 && two == 1, text(one) + " then " + text(two), "reset should set reported back to false.");
  Arrival small(3);
  check("Each object has its own radius", events(small, {9, 5, 4}) == 0 && events(small, {2.5}) == 1, "radius 3 m", "Use radius, not a fixed number.");
}
`,
    },
  },
  {
    id: 'zig',
    will: 'You’ll make Nautilus turn 45° off its course for 20 s when it reaches a waypoint, then go back to its route.',
    matters: 'This matters because crossing a plume or a front at an angle shows its edges, and the survey still has to be finished afterwards.',
    minutes: '15–20',
    needs: ['masc-052', 'f4', 'bravo', 'l18'],
    success: 'The turn is measured from the course at the event, lasts for its set time, and ends on the route.',
    watch: 'In the smartwatch example, what are the two states, and what event moves it from one to the other?',
    after: 'The watch changes state when a button is pressed. Your event is the arrival you built in the last lesson.',
    explain: [
      'A ZigLeg is a short, planned detour. An event starts it, a timer ends it, and then the route takes over again. Your arrival code supplies the event and your heading controller does the steering.',
      'When the event comes, write down two things: the time and the course at that moment. The course to hold is that saved course plus the angle. If you add 45° to the present heading every time, the target moves as Nautilus turns, and it goes round in circles.',
      'Take a course of 340° and an angle of +45°. The sum is 385°, which is 25°. Keep headings from 0 up to 360. A negative angle turns to port.',
      'The turn is active while now minus began is less than the duration. After that, return the route’s heading. Return the route of the moment, not the saved course, because Nautilus has moved to one side and the bearing to the waypoint has changed.',
      'MIT’s marine autonomy course has students write this for the real helm as a behaviour called BHV_ZigLeg. There it offers a preference for the offset heading, and its weight has to beat the waypoint’s. Yours takes over completely while it is active, which makes it a simpler teaching version.',
    ],
    equation: ['h=(h_{\\rm event}+\\alpha)\\bmod 360,\\quad t_0\\le t<t_0+T', 'From the event until the duration is over, the heading is the course at the event plus the angle, wrapped to a compass heading.'],
    predict: {
      ask: 'The event comes on a course of 340°. Ten seconds later Nautilus points to 25°. What should the ZigLeg ask for?',
      choices: [
        { text: '70°', why: 'That adds 45° to where Nautilus points now. Do that and the target keeps running ahead.' },
        { text: '25°', right: true, why: 'Yes. 340 + 45 is 385, which is 25. The target stays fixed.' },
        { text: '385°', why: 'The direction is right, but a compass heading has to be below 360.' },
      ],
    },
    steps: [
      'Press Run. Nautilus reaches the waypoint, turns, and never comes back.',
      'In `start`, save the course as well as the time.',
      'In `heading`, use the saved course while the time is running, and the route at any other time.',
      'Submit. It is tested with a turn to port and with a second event.',
    ],
    hints: [
      'start is given course and does nothing with it. There is a member waiting for it.',
      'Two things must be true for the detour: it has started, and less than duration has passed since it began.',
      '`if (started && now - began < duration) { return std::fmod(base + angle + 360, 360); }`',
    ],
    cause: { text: 'If the heading is above 360 or below 0, it needs a whole turn added or taken off. Go back to', lesson: 'masc-052' },
    gained: 'Nautilus can now leave its route for a reason, and come back.',
    task: {
      kind: 'code',
      file: 'zigleg.cpp',
      uses: ['f4', 'l18'],
      plot: { x: 'Seconds', y: 'Degrees from the new leg', lines: ['Nautilus', 'Your command'] },
      starter: cc`#include <cmath>

// A timed turn away from the route.
class ZigLeg {
 public:
  double angle;           // degrees, positive to starboard
  double duration;        // seconds
  bool started = false;
  double began = 0;       // time of the event, in seconds
  double base = 0;        // course at the event, in degrees

  ZigLeg(double a, double d) {
    angle = a;
    duration = d;
  }

  // The event. course is the heading the route asked for at that moment.
  void start(double now, double course) {
    started = true;
    began = now;
  }

  // The heading to steer, from 0 up to 360. route is what the route asks for now.
  double heading(double now, double route) {
    if (started) {
      return route + angle;
    }
    return route;
  }
};
`,
      solution: cc`#include <cmath>

// A timed turn away from the route.
class ZigLeg {
 public:
  double angle;           // degrees, positive to starboard
  double duration;        // seconds
  bool started = false;
  double began = 0;       // time of the event, in seconds
  double base = 0;        // course at the event, in degrees

  ZigLeg(double a, double d) {
    angle = a;
    duration = d;
  }

  // The event. course is the heading the route asked for at that moment.
  void start(double now, double course) {
    started = true;
    began = now;
    base = course;
  }

  // The heading to steer, from 0 up to 360. route is what the route asks for now.
  double heading(double now, double route) {
    if (started && now - began < duration) {
      return std::fmod(base + angle + 360, 360);
    }
    return route;
  }
};
`,
      harness: cc`#include "check.hpp"
#include <algorithm>
namespace steering {
#include "steer.cpp"
}
using steering::rudder;
namespace lesson128 {
#include "arrival.cpp"
}
using lesson128::Arrival;
#include "zigleg.cpp"

namespace sim {
${vessel}
  struct Result { double event = -1, turned = 0, after = 0; bool finished = false; };
  // Two legs of a simple teaching survey. Your Arrival gives the event and your rudder does the steering.
  inline Result trial(double angle, bool show) {
    Vessel v;
    v.heading = 340;
    Arrival gate(10);
    ZigLeg zig(angle, 20);
    Result r;
    double base = 0;
    bool second = false;
    for (int i = 0; i <= 4800; ++i) {
      double t = i * 0.05, east = (second ? -69 : -34) - v.east, north = (second ? 291 : 94) - v.north;
      bool there = gate.update(std::hypot(east, north));
      if (there && second) {
        r.finished = true;
        break;
      }
      if (there) {
        second = true;
        east = -69 - v.east;
        north = 291 - v.north;
        base = bearing(east, north);
        r.event = t;
        zig.start(t, base);
        gate.reset();
      }
      double route = bearing(east, north), want = zig.heading(t, route);
      if (show && i % 10 == 0 && t <= 140) masc::row(t, std::remainder(v.heading - 350, 360), std::remainder(want - 350, 360));
      if (second && t > r.event + 12 && t < r.event + 20) r.turned = std::remainder(v.heading - base, 360);
      if (second && t < r.event + 45) r.after = std::fabs(std::remainder(v.heading - route, 360));
      v.move(want, 1.5);
    }
    return r;
  }
}
int main() {
  using namespace masc;
  auto whole = [](double v) { return text(std::round(v)); };
  sim::Result r = sim::trial(45, true);
  std::cout << "Waypoint reached at " << r.event << " s\nHeading near the end of the turn: " << whole(r.turned) << " degrees from the course\n25 s after the turn should end: " << whole(r.after) << " degrees off the route\n";
  say("Nautilus turned " + whole(r.turned) + " degrees. Later it was " + whole(r.after) + " degrees off the route, and it " + (r.finished ? "reached" : "never reached") + " the next waypoint.");
  if (!submitting()) return 0;
  ZigLeg z(45, 20);
  expect("No event means no turn", z.heading(50, 123), 123, " degrees", "Before start is called, return the route.");
  z.start(100, 340);
  expect("45 degrees past north", z.heading(105, 340), 25, " degrees", "340 plus 45 is 385. Take off a whole turn.");
  expect("The target does not move", z.heading(118, 200), 25, " degrees", "Use the course saved at the event, not the route of the moment.");
  expect("The turn ends on time", z.heading(120.5, 331), 331, " degrees", "After the duration, return the route.");
  z.start(300, 10);
  expect("A second event starts again", z.heading(301, 10), 55, " degrees", "start should save the new time and the new course.");
  ZigLeg port(-45, 8);
  port.start(0, 20);
  double soon = port.heading(7, 20), later = port.heading(9, 20);
  check("A short turn to port", nearly(soon, 335) && nearly(later, 20), text(soon) + " degrees, then " + text(later), "20 minus 45 is -25, which is 335. Use angle and duration, not fixed numbers.");
  check("Nautilus makes the turn", r.turned > 30 && r.turned < 60, whole(r.turned) + " degrees from the course", "It should be close to 45 degrees.");
  check("Nautilus finishes the route", r.after < 12 && r.finished, whole(r.after) + " degrees off the route, " + (r.finished ? "waypoint reached" : "waypoint missed"), "When the time is up, return the route.");
  sim::Result left = sim::trial(-45, false);
  check("The same to port", left.turned < -30 && left.turned > -60 && left.finished, whole(left.turned) + " degrees, " + (left.finished ? "waypoint reached" : "waypoint missed"), "A negative angle should turn Nautilus to port.");
}
`,
    },
  },
  {
    id: 'l11',
    will: 'You’ll create one behaviour for each vessel that reports in, and remove it when the reports stop.',
    matters: 'This matters because Nautilus could steer around a boat that left ten minutes ago.',
    minutes: '15–20',
    needs: ['masc-029', 'masc-033', 'masc-034', 'l6'],
    success: 'One vessel never has two behaviours, late reports are ignored, and a vessel that comes back starts fresh.',
    watch: 'Why not delete a track the first time its object is missed?',
    after: 'The speaker tracks objects that have no names, so he counts hits and misses. Your reports have a name, a time and a range, such as Nautilus might get by acoustic modem. You’ll go by the age of the newest one.',
    explain: [
      'A contact is another vessel that Nautilus knows about from reports. Each contact needs its own behaviour, because each has its own range and its own history.',
      'The name is what links reports together. If the name is already in the list, update that entry. If it is new, add one. Without that check, 30 reports from one boat become 30 behaviours, and all of them vote.',
      'Messages can arrive in the wrong order. A report measured at 8 s may come after one from 10 s. The older one is not news, so ignore it. Compare the measurement times, not the arrival times.',
      'Reports also stop. At 2 m/s, a boat last heard from 10 s ago could be 20 m away from where you think it is. Here we remove a contact when its last report is more than 10 s old. Remove the whole entry. If the boat returns later, it gets a new one, and its old closest range does not come back with it.',
      'In MOOS-IvP a contact manager watches the reports, and the helm makes a behaviour for each contact from a template. This is called spawning. The behaviour is removed when its job is complete. Your list is a simple teaching version of that.',
    ],
    predict: {
      ask: 'Boat B was last heard at 30 s. Its next report, measured at 27 s, arrives at 31 s. What should you do?',
      choices: [
        { text: 'Update B, because this report came last', why: 'It arrived last, but it describes an earlier moment. You would move B back in time.' },
        { text: 'Ignore it', right: true, why: 'Yes. You already have something newer.' },
        { text: 'Add a second B', why: 'It is the same boat. Two entries would count it twice.' },
      ],
    },
    steps: [
      'Press Run. Two boats report, one leaves and comes back. Compare your number of behaviours with the number of boats.',
      'In `report`, look for the name first. Update that entry if the new time is later, and then return.',
      'In `retire`, build a new list of the contacts that are still fresh, and put it in place of the old one.',
      'Submit. Two neighbours in the list go quiet together in one test.',
    ],
    hints: [
      'Use a loop over the list. When `list[i].name == name`, deal with it and return, so that nothing is added.',
      'closest changes only when the new range is smaller.',
      'In retire: make `std::vector<Contact> live;`, loop and push_back every contact with `now - list[i].time <= 10`, then `list = live;`',
    ],
    cause: { text: 'If the list does not change at all, the function is working on a copy. For references, go back to', lesson: 'masc-033' },
    gained: 'Nautilus now keeps track of who is nearby, and forgets those who have gone.',
    task: {
      kind: 'code',
      file: 'contacts.cpp',
      plot: { x: 'Seconds', y: 'How many', lines: ['Your behaviours', 'Boats heard in the last 10 s'] },
      starter: cc`#include <string>
#include <vector>

// One behaviour for one contact.
struct Contact {
  std::string name;
  double time;      // when it was last measured, in seconds
  double range;     // metres at that time
  double closest;   // smallest range so far, in metres
};

// Handles one report. A new name adds a contact. A known name is updated,
// unless the report is older than the one we have.
void report(std::vector<Contact>& list, std::string name, double time, double range) {
  list.push_back({name, time, range, range});
}

// Removes every contact whose last report is more than 10 seconds old.
void retire(std::vector<Contact>& list, double now) {
}
`,
      solution: cc`#include <string>
#include <vector>

// One behaviour for one contact.
struct Contact {
  std::string name;
  double time;      // when it was last measured, in seconds
  double range;     // metres at that time
  double closest;   // smallest range so far, in metres
};

// Handles one report. A new name adds a contact. A known name is updated,
// unless the report is older than the one we have.
void report(std::vector<Contact>& list, std::string name, double time, double range) {
  for (int i = 0; i < (int)list.size(); i++) {
    if (list[i].name == name) {
      if (time > list[i].time) {
        list[i].time = time;
        list[i].range = range;
        if (range < list[i].closest) {
          list[i].closest = range;
        }
      }
      return;
    }
  }
  list.push_back({name, time, range, range});
}

// Removes every contact whose last report is more than 10 seconds old.
void retire(std::vector<Contact>& list, double now) {
  std::vector<Contact> live;
  for (int i = 0; i < (int)list.size(); i++) {
    if (now - list[i].time <= 10) {
      live.push_back(list[i]);
    }
  }
  list = live;
}
`,
      harness: cc`#include "check.hpp"
#include <algorithm>
#include "contacts.cpp"

static std::string tell(const std::vector<Contact>& list) {
  std::string out;
  for (size_t i = 0; i < list.size() && i < 4; ++i) out += (i ? ", " : "") + list[i].name + " at " + masc::text(list[i].range) + " m";
  return list.empty() ? "nobody" : out + (list.size() > 4 ? " and " + masc::text(list.size() - 4) + " more" : "");
}
int main() {
  using namespace masc;
  // A simple teaching scene. Boat B reports from 5 to 40 s and again from 75 to 90 s. Boat C reports from 20 to 60 s.
  std::vector<Contact> list;
  double lastB = -100, lastC = -100;
  size_t most = 0;
  bool right = true;
  for (int t = 0; t <= 110; ++t) {
    if (t % 5 == 0 && ((t >= 5 && t <= 40) || (t >= 75 && t <= 90))) report(list, "B", lastB = t, 20 + std::abs(t - 25));
    if (t % 4 == 0 && t >= 20 && t <= 60) report(list, "C", lastC = t, 60 - t / 2);
    retire(list, t);
    size_t want = (t - lastB <= 10) + (t - lastC <= 10);
    right = right && list.size() == want;
    most = std::max(most, list.size());
    row(t, list.size(), want);
  }
  std::cout << "Most behaviours at once: " << most << "\nLeft at the end: " << tell(list) << '\n';
  say("There are never more than two boats. You had up to " + text(most) + " behaviours, and " + text(list.size()) + " at the end.");
  if (!submitting()) return 0;
  std::vector<Contact> a;
  report(a, "B", 10, 50);
  check("A new name adds a contact", a.size() == 1 && a[0].name == "B" && nearly(a[0].range, 50) && nearly(a[0].closest, 50), tell(a), "Add it with its time and range. The first range is also the closest.");
  report(a, "B", 12, 30);
  report(a, "B", 14, 45);
  check("The same name is updated", a.size() == 1 && nearly(a[0].range, 45) && nearly(a[0].time, 14), text(a.size()) + " in the list, " + tell(a), "Look for the name before you add anything.");
  check("The closest range is kept", !a.empty() && nearly(a[0].closest, 30), a.empty() ? "nobody" : text(a[0].closest) + " m, expected 30", "Change closest only when the new range is smaller.");
  report(a, "B", 11, 99);
  check("A late report is ignored", a.size() == 1 && nearly(a[0].range, 45) && nearly(a[0].time, 14), tell(a), "It was measured at 11 s and you already have 14 s. Compare the times.");
  report(a, "C", 15, 70);
  check("Another boat gets its own", a.size() == 2, tell(a), "A name that is not in the list should be added.");
  retire(a, 24);
  check("Exactly 10 seconds is still fresh", a.size() == 2, text(a.size()) + " left, expected 2", "B was heard at 14 s and it is now 24 s. Use <=.");
  retire(a, 24.5);
  check("Silence removes a contact", a.size() == 1 && a[0].name == "C", tell(a), "B is 10.5 s old and should go. C is 9.5 s old and should stay.");
  report(a, "B", 60, 80);
  retire(a, 61);
  check("A boat that returns starts fresh", a.size() == 1 && a[0].name == "B" && nearly(a[0].closest, 80), a.empty() ? "nobody" : a[0].name + ", closest " + text(a[0].closest) + " m, expected 80", "Remove the whole contact when it goes quiet, so its old closest range goes too.");
  std::vector<Contact> many;
  for (const char* n : {"D", "E", "F", "G"}) report(many, n, n[0] == 'F' ? 100 : 10, 25);
  retire(many, 101);
  check("Several can go at once", many.size() == 1 && many[0].name == "F", tell(many), "Only F is fresh. If you remove while you count, you can skip the next one.");
  check("The whole scene", right, "up to " + text(most) + " at once", "The two lines on the chart should match.");
}
`,
    },
  },
  {
    id: 'masc-131',
    will: 'You’ll measure how far Nautilus has been pushed off its line, and steer it back.',
    matters: 'This matters because a survey only covers the seabed if each line is where the plan says it is.',
    minutes: '15–20',
    needs: ['masc-053', 'masc-054', 'f4', 'masc-099', 'alpha'],
    success: 'The error has the right sign on any line, and Nautilus stays within 10 m in a cross-current.',
    watch: 'With no wind, which way would the aircraft point to follow a northbound track? What could make its heading and track differ?',
    after: 'A current plays the part of wind for Nautilus. Heading describes the direction of the nose. The track over the seabed depends on both the water motion and the motion through the water.',
    explain: [
      'Cross-track error is how far Nautilus is from the planned line, measured straight across it. We count it as positive when Nautilus is to starboard of the line, looking along the way it travels.',
      'If Nautilus holds the heading of the line, a current still carries it sideways. At 0.4 m/s across the track, it is 80 m off after 200 s. The compass shows nothing wrong, because the bow points the right way.',
      'To measure the error, take the offset from the start of the line, and the east and north of the line itself. Multiply offset east by line north, take away offset north times line east, and divide by the line’s length. Try a line going north and Nautilus 5 m to the east. The answer is +5.',
      'Then correct the heading. Turn to port when the error is positive. With 3° for each metre, 5 m of error gives 15°. Limit the turn to 45°, or a large error would turn Nautilus away from the waypoint.',
      'Some error remains, because Nautilus must point partly into the current and only an error makes it do so. This is the steady offset from the control lessons. The real waypoint behaviour in MOOS-IvP does a similar job by steering for a point on the line a short distance ahead, called the lead.',
    ],
    equation: ['e=\\frac{\\Delta x\\,L_N-\\Delta y\\,L_E}{L}', 'Error e is the offset east times the line’s north, minus the offset north times the line’s east, divided by the line’s length.'],
    predict: {
      ask: 'The line runs south. Nautilus is 5 m east of it. What is the cross-track error?',
      choices: [
        { text: '+5 m', why: 'That would be right going north. Facing south, east is on your left.' },
        { text: '−5 m', right: true, why: 'Yes. Looking south, east is to port, so the error is negative.' },
        { text: '0 m', why: 'It is not on the line. The size is 5 m and only the sign needs thought.' },
      ],
    },
    steps: [
      'Press Run. The current pushes Nautilus to port. Read how far off the line it ends.',
      'Write `crossTrack` from the sum in the lesson. Run again and check the sign.',
      'In `courseFor`, turn towards the line by a few degrees for each metre, and limit the turn.',
      'Submit. The second trial runs another way with the current from the other side.',
    ],
    hints: [
      'Start with four values: offset east and north from the start, and the line’s own east and north.',
      '`return (east * lineNorth - north * lineEast) / std::hypot(lineEast, lineNorth);`',
      '`double turn = 3 * error;` then limit it from −45 to 45, and return `std::fmod(leg - turn + 360, 360)`.',
    ],
    cause: { text: 'If Nautilus speeds away from the line, the correction has the wrong sign. For signs and gain, go back to', lesson: 'masc-099' },
    gained: 'Nautilus can now hold a survey line while the water pushes it sideways.',
    task: {
      kind: 'code',
      file: 'track.cpp',
      uses: ['f4'],
      plot: { x: 'Seconds', y: 'Metres off the line', lines: ['Nautilus', 'The line'] },
      starter: cc`#include <cmath>

// Metres from the chart origin.
struct Place {
  double east = 0;
  double north = 0;
};

// Metres from the line between two places, measured straight across it.
// Positive when Nautilus is to starboard of the line.
double crossTrack(Place from, Place to, Place at) {
  return 0;
}

// The heading to steer, from 0 up to 360 degrees.
// leg is the bearing of the line and error is the cross-track error in metres.
double courseFor(double leg, double error) {
  return leg;
}
`,
      solution: cc`#include <cmath>

// Metres from the chart origin.
struct Place {
  double east = 0;
  double north = 0;
};

// Metres from the line between two places, measured straight across it.
// Positive when Nautilus is to starboard of the line.
double crossTrack(Place from, Place to, Place at) {
  double lineEast = to.east - from.east;
  double lineNorth = to.north - from.north;
  double east = at.east - from.east;
  double north = at.north - from.north;
  return (east * lineNorth - north * lineEast) / std::hypot(lineEast, lineNorth);
}

// The heading to steer, from 0 up to 360 degrees.
// leg is the bearing of the line and error is the cross-track error in metres.
double courseFor(double leg, double error) {
  double turn = 3 * error;
  if (turn > 45) {
    turn = 45;
  }
  if (turn < -45) {
    turn = -45;
  }
  return std::fmod(leg - turn + 360, 360);
}
`,
      harness: cc`#include "check.hpp"
#include <algorithm>
#include <cstdint>
namespace steering {
#include "steer.cpp"
}
using steering::rudder;
#include "track.cpp"

namespace sim {
${noise}
${vessel}
  struct Result { double typical, end; };
  // One 300 m leg with a steady cross-current. Your code gets a position estimate with about 0.5 m of noise.
  inline Result trial(Place to, double setEast, double setNorth, bool show) {
    Vessel v;
    Noise error{19};
    double length = std::hypot(to.east, to.north), leg = bearing(to.east, to.north), want = leg, sum = 0, off = 0;
    v.heading = leg;
    for (int i = 0; i <= 4000; ++i) {
      off = (v.east * to.north - v.north * to.east) / length;
      if (i % 20 == 0) {
        Place at;
        at.east = v.east + error.bell(0.5);
        at.north = v.north + error.bell(0.5);
        want = courseFor(leg, crossTrack({}, to, at));
        if (show) masc::row(i * 0.05, off, 0);
      }
      if (i > 2000) sum += std::fabs(off) / 2000;
      v.move(want, 1.5, setEast, setNorth);
    }
    return {sum, off};
  }
}
int main() {
  using namespace masc;
  auto tenth = [](double v) { return text(std::round(v * 10) / 10 + 0.0); };
  sim::Result r = sim::trial({260, 150}, -0.2, 0.3464, true);
  std::cout << "Leg at 60 degrees, current 0.4 m/s from starboard to port\nOff the line after 200 s: " << tenth(r.end) << " m\n";
  say("After 200 s Nautilus is " + tenth(std::fabs(r.end)) + " m " + (r.end < 0 ? "to port" : "to starboard") + " of the line.");
  if (!submitting()) return 0;
  auto metres = [](const std::string& name, Place from, Place to, Place at, double want, const std::string& advice) { expect(name, crossTrack(from, to, at), want, " m", advice); };
  metres("East of a line going north", {0, 0}, {0, 100}, {5, 40}, 5, "East is to starboard when you face north.");
  metres("East of a line going south", {0, 100}, {0, 0}, {5, 40}, -5, "Facing south, east is to port. The direction of the line has to matter.");
  metres("A slanting line", {10, 10}, {40, 50}, {50, 40}, 14, "Measure the offset from the start of the line, and divide by the line's length, which is 50 m.");
  metres("On the line", {0, 0}, {30, 40}, {15, 20}, 0, "Halfway along the line the error is 0.");
  auto turn = [](double leg, double error) { return std::remainder(courseFor(leg, error) - leg, 360); };
  check("No error, no correction", nearly(turn(60, 0), 0), text(turn(60, 0)) + " degrees", "On the line, steer the line.");
  check("To starboard, so steer to port", turn(180, 6) < -1 && turn(180, 6) >= -90, text(turn(180, 6)) + " degrees", "A positive error needs a smaller heading.");
  double across = courseFor(350, -8);
  check("To port, with the line close to north", turn(350, -8) > 1 && turn(350, -8) <= 90 && across >= 0 && across < 360, "steers " + text(across) + " degrees", "Turn to starboard and keep the heading from 0 up to 360.");
  check("A large error is limited", turn(90, 400) < -1 && turn(90, 400) >= -90 && turn(90, -400) > 1 && turn(90, -400) <= 90, text(turn(90, 400)) + " and " + text(turn(90, -400)) + " degrees", "Limit the turn, so Nautilus never turns its back on the waypoint.");
  check("Stays within 10 m in the current", r.typical < 10, tenth(r.typical) + " m off on average in the second half", "If it is between 10 and 20 m, use more degrees for each metre.");
  sim::Result other = sim::trial({-120, -275}, -0.3665, 0.16, false);
  check("Another line, another current", other.typical < 10, tenth(other.typical) + " m off on average in the second half", "The sign has to work on every line.");
}
`,
    },
  },
  {
    id: 'recovery',
    will: 'You’ll decide when Nautilus must head home, and make sure the survey cannot talk it out of it.',
    matters: 'This matters because a vehicle that keeps surveying on its last energy is a vehicle you go looking for.',
    minutes: '15–20',
    needs: ['masc-008', 'masc-025', 'masc-035', 'f4', 'l6', 'l18'],
    success: 'Distance decides when to leave, the decision sticks, and Nautilus gets home at the surface with energy left.',
    watch: 'What can still trigger a response after the remote link is lost?',
    after: 'Borrow the idea of an on-board rule from the aircraft. Nautilus normally loses radio underwater, so decide from energy and distance instead. You’ll use the energy rule from the first module, this time in code that runs on the vehicle.',
    explain: [
      'A fixed limit such as 20% is a poor rule. Close to the boat it ends the survey too soon, and far away it is too late. What matters is whether the energy left will get Nautilus home.',
      'In this model Nautilus uses 0.04% of its battery for each metre, and we keep 10% spare. So it must leave when the battery falls to 10 + 0.04 × distance home. At 500 m that is 30%. At 1,000 m it is 50%.',
      'The boat can also call Nautilus back. A recall counts at any battery level.',
      'The decision has to stick. A battery reading jumps about, and it often rises a little when the motor slows down. If Nautilus changed its mind each time, it could turn back and forth at the limit until the energy ran out. So once it is returning, it stays returning.',
      'Then the return must win completely. Take the heading, the speed and the depth from the home command. If only the heading changes, Nautilus arrives under the boat at 15 m.',
      'The real helm usually does this with conditions. A RETURN flag makes the survey idle and the return behaviour active, so the survey has no vote at all. That is safer than giving the return a large weight.',
    ],
    equation: ['B_{\\rm leave}=10+0.04\\,d', 'The battery level at which to leave, in percent, equals ten plus 0.04 times the distance home in metres.'],
    predict: {
      ask: 'Nautilus is 800 m from home with 40% left. Should it leave now?',
      choices: [
        { text: 'No, 40% is plenty', why: 'The trip needs 32% and the spare is 10%. That makes 42%.' },
        { text: 'Yes', right: true, why: 'Yes. 10 + 0.04 × 800 is 42%, and it is already below that.' },
        { text: 'Not until it reaches 32%', why: 'That leaves nothing spare. Any current against it would use up the last of the battery.' },
      ],
    },
    steps: [
      'Press Run. Nautilus surveys away from home. Find where the distance home crosses the distance its battery allows.',
      'In `update`, work out the level at which to leave. Return on that or on a recall, and never change back.',
      'In `choose`, let the home command take over all of it.',
      'Submit. It is tested near and far, with a battery reading that recovers, and with a recall.',
    ],
    hints: [
      'returning is a member, so it remembers. Only ever set it to true.',
      '`if (recall || battery <= 10 + 0.04 * home) { returning = true; }`',
      'choose needs only an if and two returns: home when returning, survey when not.',
    ],
    cause: { text: 'If Nautilus starts home and then goes back to work, the decision is being made again each time. For an event that sticks, go back to', lesson: 'l18' },
    gained: 'Nautilus can now end its own mission and come home while it still can.',
    task: {
      kind: 'code',
      file: 'recovery.cpp',
      uses: ['f4'],
      plot: { x: 'Seconds', y: 'Metres', lines: ['Distance home', 'Distance the battery allows'] },
      starter: cc`// What a behaviour asks the vehicle to do.
struct Command {
  double heading;   // degrees
  double speed;     // m/s
  double depth;     // metres
};

// Decides when Nautilus must go home. It uses 0.04% of battery for each metre,
// and 10% is kept spare.
class Recovery {
 public:
  bool returning = false;

  // battery is in percent, home is the distance home in metres.
  // recall is true when the boat calls Nautilus back.
  // Returns true from the moment Nautilus must return, and from then on.
  bool update(double battery, double home, bool recall) {
    returning = battery < 20;
    return returning;
  }
};

// Picks the command to follow.
Command choose(bool returning, Command survey, Command home) {
  Command c = survey;
  if (returning) {
    c.heading = home.heading;
  }
  return c;
}
`,
      solution: cc`// What a behaviour asks the vehicle to do.
struct Command {
  double heading;   // degrees
  double speed;     // m/s
  double depth;     // metres
};

// Decides when Nautilus must go home. It uses 0.04% of battery for each metre,
// and 10% is kept spare.
class Recovery {
 public:
  bool returning = false;

  // battery is in percent, home is the distance home in metres.
  // recall is true when the boat calls Nautilus back.
  // Returns true from the moment Nautilus must return, and from then on.
  bool update(double battery, double home, bool recall) {
    if (recall || battery <= 10 + 0.04 * home) {
      returning = true;
    }
    return returning;
  }
};

// Picks the command to follow.
Command choose(bool returning, Command survey, Command home) {
  if (returning) {
    return home;
  }
  return survey;
}
`,
      harness: cc`#include "check.hpp"
#include <algorithm>
#include <cstdint>
namespace steering {
#include "steer.cpp"
}
using steering::rudder;
#include "recovery.cpp"

namespace sim {
${noise}
${vessel}
  struct Result { double left = -1, battery = 0, range = 0, depth = 0; bool recovered = false; int changes = 0; };
  // A simple teaching survey. Nautilus zigzags away from home at 1.5 m/s and 15 m deep, and uses 0.04% of battery per metre.
  // Your code gets the battery reading, which is noisy, and the estimated distance home.
  inline Result trial(double battery, double recallAt, bool show) {
    Vessel v;
    Noise error{23};
    Recovery plan;
    Result r;
    r.battery = battery;
    Command now{90, 1.5, 15};
    bool was = false;
    for (int i = 0; i <= 40000; ++i) {
      double t = i * 0.05;
      r.range = std::hypot(v.east, v.north);
      if (i % 20 == 0) {
        double reading = r.battery + error.bell(0.5) + (was ? 1.5 : 0);   // it recovers a little when the speed drops
        bool go = plan.update(reading, r.range + error.bell(1), t >= recallAt);
        if (go && r.left < 0) r.left = r.range;
        if (go != was) ++r.changes;
        was = go;
        Command survey{std::fmod(t, 240) < 120 ? 60.0 : 120.0, 1.5, 15}, home{bearing(-v.east, -v.north), 1.2, 0};
        now = choose(go, survey, home);
        if (show && i % 100 == 0) masc::row(t, r.range, std::max(0.0, (r.battery - 10) / 0.04));
        if (go && r.range < 8) {
          r.recovered = r.depth < 0.5;
          break;
        }
        r.depth += std::clamp(now.depth - r.depth, -0.3, 0.3);
      }
      if (r.battery <= 0) break;
      double speed = std::isfinite(now.speed) ? std::clamp(now.speed, 0.0, 2.0) : 0;
      r.battery -= 0.04 * speed * 0.05;
      v.move(now.heading, speed);
    }
    return r;
  }
}
int main() {
  using namespace masc;
  auto whole = [](double v) { return text(std::round(v) + 0.0); };
  auto ending = [&](const sim::Result& r) { return r.recovered ? "home at the surface with " + whole(r.battery) + "% left" : r.battery <= 0 ? "out of energy " + whole(r.range) + " m from home" : r.range < 8 ? "under the boat at " + whole(r.depth) + " m deep" : whole(r.range) + " m from home"; };
  sim::Result r = sim::trial(60, 1e9, true);
  std::cout << "Turned for home at " << (r.left < 0 ? std::string("no point") : whole(r.left) + " m") << "\nChanges of mind: " << std::max(0, r.changes - 1) << "\nEnded " << ending(r) << '\n';
  say("Nautilus ended " + ending(r) + ".");
  if (!submitting()) return 0;
  auto asks = [](const std::string& name, double battery, double home, bool recall, bool want, const std::string& advice) {
    Recovery fresh;
    bool got = fresh.update(battery, home, recall);
    check(name, got == want, text(battery) + "% at " + text(home) + " m: " + (got ? "return" : "carry on"), advice);
  };
  asks("Far away with 48%", 48, 1000, false, true, "The trip needs 40% and the spare is 10%.");
  asks("Close to home with 18%", 18, 150, false, false, "The trip needs 6% and the spare is 10%, so 16% is enough. A fixed limit ends the survey too soon.");
  asks("Exactly at the limit", 30, 500, false, true, "10 plus 0.04 times 500 is 30. Use <=.");
  asks("The boat calls it back", 95, 100, true, true, "A recall counts at any battery level. Either reason is enough on its own.");
  Recovery firm;
  bool one = firm.update(29, 500, false), two = firm.update(34, 500, false), three = firm.update(90, 20, false);
  check("The decision sticks", one && two && three, one && two && three ? "still returning" : one ? "changed its mind" : "never returned", "Only ever set returning to true. A better reading must not undo it.");
  Command survey{60, 1.5, 15}, home{240, 1.2, 0}, a = choose(true, survey, home), b = choose(false, survey, home);
  check("The return takes over completely", nearly(a.heading, 240) && nearly(a.speed, 1.2) && nearly(a.depth, 0), "heading " + text(a.heading) + ", speed " + text(a.speed) + ", depth " + text(a.depth), "Use every part of the home command, including depth.");
  check("The survey runs when all is well", nearly(b.heading, 60) && nearly(b.speed, 1.5) && nearly(b.depth, 15), "heading " + text(b.heading) + ", speed " + text(b.speed) + ", depth " + text(b.depth), "Return the survey command unless returning is true.");
  check("The mission ends at home", r.recovered && r.battery >= 5 && r.changes == 1, ending(r), "Leave at 10 plus 0.04 times the distance home, and come up to the surface.");
  sim::Result called = sim::trial(95, 200, false);
  check("A recall ends at home too", called.recovered && called.changes == 1, ending(called), "A recall should work exactly like a low battery.");
}
`,
    },
  },
  {
    id: 'masc-133',
    will: 'You’ll write a new behaviour that stops the dive where cold water begins, takes 20 samples, and lets the dive go on.',
    matters: 'This matters because a scientist wants samples at the layer itself, and nobody knows its depth before the dive.',
    minutes: '20–30',
    needs: ['masc-035', 'masc-113', 'l6', 'l18', 'bravo'],
    success: 'The helm loads your behaviour, it holds one depth for 20 samples, and then Nautilus carries on down.',
    watch: 'What does a sequence node do when one of its steps fails, and what does a fallback node do?',
    after: 'The video joins actions in a tree that decides what runs next. A helm has no tree. Every loaded behaviour can ask for something at any time, and the weights settle it.',
    explain: [
      'A custom behaviour is a class with one job. The helm calls its `run` every second with the latest measurements. It answers with a request. If active is false the request is ignored.',
      'Yours waits until the temperature drops below 15 °C. At that moment it saves the depth, in `held`, and asks for that depth with a weight above the dive’s 100. It counts one sample each time. After 20 samples it stays quiet for the rest of the mission, and the dive takes over again.',
      'Save the depth once. If you ask for the present depth every second, Nautilus is always told it is in the right place, so nothing corrects it while it slowly floats up.',
      'Once it has started, it should finish. Readings near 15 °C flicker above and below the limit. `taken > 0` tells you that sampling has begun.',
      'Writing the class is not enough. The helm only asks behaviours it has loaded. In MOOS-IvP you build the behaviour as a library, tell the helm which folder it is in, and name it in the mission file. Here one line does it: `helm.load("sampler", sampler);`',
      'The file `helm.hpp` is a teaching version. It follows the active request with the highest weight. The real helm adds up weighted scores, as you did earlier.',
    ],
    predict: {
      ask: 'Your behaviour works in every test, but you forget to load it. What happens on the dive?',
      choices: [
        { text: 'The helm reports an error', why: 'The helm cannot miss something it was never told about. Nothing looks wrong.' },
        { text: 'Nautilus dives straight past the cold water', right: true, why: 'Yes. Nobody calls run, so nobody asks for anything else.' },
        { text: 'Nautilus stops at the surface', why: 'The dive behaviour is loaded and still working.' },
      ],
    },
    steps: [
      'Press Run. Nautilus passes the cold layer at 12 m and takes no samples.',
      'Add the line that loads your behaviour. Then write `run`, starting with when it is active.',
      'Save the depth at the first sample, and stop after 20.',
      'Submit. It is tested with a layer at another depth and with water that never gets cold.',
    ],
    hints: [
      'It is active when fewer than 20 samples are taken, and either the water is cold or sampling has begun.',
      'Before you count the first sample, taken is 0. That is the moment to set held.',
      '`if (taken < 20 && (now.temperature < 15 || taken > 0)) { if (taken == 0) { held = now.depth; } r.active = true; r.weight = 200; r.depth = held; taken = taken + 1; }`',
    ],
    cause: { text: 'If no samples are taken, check that it is loaded and that its weight is above 100. For how requests compete, go back to', lesson: 'l6' },
    gained: 'Nautilus can now find a layer on its own and bring back samples from it.',
    task: {
      kind: 'code',
      file: 'sampler.cpp',
      plot: { x: 'Seconds', y: 'Depth, m', lines: ['Nautilus', 'Cold water begins'] },
      extra: {
        'helm.hpp': cc`#pragma once
#include <functional>
#include <string>
#include <vector>

// A small teaching version of a helm. You do not need to change it.
// The real IvP Helm adds up weighted scores for every heading, speed and depth.
// This one follows the active request with the highest weight.

// What Nautilus measures each second.
struct Reading {
  double time;          // seconds
  double depth;         // metres, positive down
  double temperature;   // degrees Celsius
};

// What a behaviour asks for. It is ignored unless active is true.
struct Request {
  bool active = false;
  double weight = 0;
  double depth = 0;     // metres
};

class Helm {
 public:
  // Loads a behaviour under a name. The behaviour needs a method called run.
  template <class B>
  void load(std::string name, B& behaviour) {
    names.push_back(name);
    loaded.push_back([&behaviour](Reading now) { return behaviour.run(now); });
  }

  // Asks every loaded behaviour and returns the winning request.
  Request decide(Reading now) {
    Request best;
    chosen = "none";
    for (int i = 0; i < (int)loaded.size(); i++) {
      Request r = loaded[i](now);
      if (r.active && r.weight > best.weight) {
        best = r;
        chosen = names[i];
      }
    }
    return best;
  }

  std::string chosen = "none";   // name of the behaviour that won

 private:
  std::vector<std::string> names;
  std::vector<std::function<Request(Reading)>> loaded;
};
`,
      },
      starter: cc`#include "helm.hpp"

// Stops the dive where the water first drops below 15 C and takes 20 samples there.
class ColdSampler {
 public:
  int taken = 0;     // samples so far
  double held = 0;   // depth where sampling began, in metres

  // Called once a second. Each time it is active, it takes one sample.
  // Once it has begun it carries on until it has 20, even if the water warms a little.
  Request run(Reading now) {
    Request r;
    return r;
  }
};

// Runs once before the dive. The dive behaviour is loaded already, with a weight of 100.
void loadBehaviours(Helm& helm, ColdSampler& sampler) {
}
`,
      solution: cc`#include "helm.hpp"

// Stops the dive where the water first drops below 15 C and takes 20 samples there.
class ColdSampler {
 public:
  int taken = 0;     // samples so far
  double held = 0;   // depth where sampling began, in metres

  // Called once a second. Each time it is active, it takes one sample.
  // Once it has begun it carries on until it has 20, even if the water warms a little.
  Request run(Reading now) {
    Request r;
    if (taken < 20 && (now.temperature < 15 || taken > 0)) {
      if (taken == 0) {
        held = now.depth;
      }
      r.active = true;
      r.weight = 200;
      r.depth = held;
      taken = taken + 1;
    }
    return r;
  }
};

// Runs once before the dive. The dive behaviour is loaded already, with a weight of 100.
void loadBehaviours(Helm& helm, ColdSampler& sampler) {
  helm.load("sampler", sampler);
}
`,
      harness: cc`#include "check.hpp"
#include <algorithm>
#include <cstdint>
#include "sampler.cpp"

namespace sim {
${noise}
  struct Dive {
    Request run(Reading) { Request r; r.active = true; r.weight = 100; r.depth = 30; return r; }
  };
  struct Result { int taken = 0, control = 0; double top = 1e9, bottom = -1e9, end = 0; };
  // A simple teaching dive to 30 m at up to 0.25 m/s. Nautilus floats up at 0.05 m/s unless it corrects.
  // The water is 18 C at the top and 12 C at the bottom, and falls through 15 C at the layer.
  inline Result trial(double layer, bool show) {
    Helm helm;
    Dive dive;
    ColdSampler sampler;
    Noise error{37};
    helm.load("dive", dive);
    loadBehaviours(helm, sampler);
    Result r;
    double depth = 0;
    for (int t = 0; t <= 240; ++t) {
      double warmth = 15 + 3 * std::tanh((layer - depth) / 2) + error.bell(0.05);
      int before = sampler.taken;
      Request won = helm.decide({(double)t, std::max(0.0, depth + error.bell(0.03)), warmth});
      if (sampler.taken > before) {
        r.top = std::min(r.top, depth);
        r.bottom = std::max(r.bottom, depth);
      }
      if (helm.chosen != "dive" && helm.chosen != "none") ++r.control;
      if (show) masc::row(t, depth, layer);
      double want = won.active ? won.depth : depth;
      depth = std::max(0.0, depth + std::clamp(0.5 * (want - depth), -0.25, 0.25) - 0.05);
    }
    r.taken = sampler.taken;
    r.end = depth;
    return r;
  }
}
int main() {
  using namespace masc;
  auto tenth = [](double v) { return text(std::round(v * 10) / 10 + 0.0); };
  auto tell = [&](const sim::Result& r) { return text(r.taken) + " samples" + (r.taken ? " from " + tenth(r.top) + " to " + tenth(r.bottom) + " m" : "") + ", dive ended at " + tenth(r.end) + " m"; };
  sim::Result r = sim::trial(12, true);
  std::cout << "Cold water begins at 12 m\n" << tell(r) << "\nSeconds your behaviour was in control: " << r.control << '\n';
  say("The layer is at 12 m. You took " + text(r.taken) + " samples, and the dive ended at " + tenth(r.end) + " m.");
  if (!submitting()) return 0;
  ColdSampler a;
  check("Warm water is ignored", !a.run({0, 5, 18}).active && a.taken == 0, text(a.taken) + " samples", "Above 15 C the request should stay inactive.");
  Request first = a.run({1, 8, 14.9});
  check("Cold water starts it", first.active && nearly(first.depth, 8) && first.weight > 100 && a.taken == 1, (first.active ? "asks for " + text(first.depth) + " m with a weight of " + text(first.weight) : "not active"), "Set active, the depth at that moment and a weight above 100, and count the sample.");
  Request next = a.run({2, 7.6, 14.9});
  check("It asks for the same depth again", next.active && nearly(next.depth, 8), next.active ? "asks for " + text(next.depth) + " m, expected 8" : "not active", "Save the depth at the first sample. Do not replace it with the present depth.");
  Request warm = a.run({3, 7.6, 15.1});
  check("It finishes what it started", warm.active && a.taken == 3, text(a.taken) + " samples, expected 3", "Once taken is above 0, carry on even if the water reads 15.1 C.");
  for (int i = 0; i < 40; ++i) a.run({4.0 + i, 8, 14});
  check("It stops at 20", a.taken == 20 && !a.run({50, 20, 12}).active, text(a.taken) + " samples", "After 20 samples the request should stay inactive, however cold it is.");
  check("The helm runs your behaviour", r.control >= 19, text(r.control) + " s in control", "Load it in loadBehaviours, and give it a weight above 100.");
  check("20 samples at the layer", r.taken == 20 && r.top > 11 && r.bottom < 13 && r.bottom - r.top < 0.7, tell(r), "They should all come from close to 12 m.");
  check("The dive goes on afterwards", r.end > 29, "ended at " + tenth(r.end) + " m", "When the samples are done, let the dive have control.");
  sim::Result deep = sim::trial(21, false), none = sim::trial(60, false);
  check("A deeper layer", deep.taken == 20 && deep.top > 20 && deep.bottom < 22 && deep.end > 29, tell(deep), "Use the temperature to find the layer, not a fixed depth.");
  check("No cold water, no samples", none.taken == 0 && none.end > 29, tell(none), "Nothing should happen if it never drops below 15 C.");
}
`,
    },
  },
  {
    id: 'masc-134',
    will: 'You’ll put transit, loiter, sampling and recovery into one mission that runs on your own controllers.',
    matters: 'This matters because each part worked alone, and most real failures happen where one part hands over to the next.',
    minutes: '20–30',
    needs: ['f4', 'objects', 'bravo', 'masc-131', 'recovery'],
    success: 'Nautilus runs all four phases in order, samples only at depth, and comes home whenever it is told to.',
    watch: 'Watch the white track along the edge of the survey. What measurement would tell you that this leg has finished?',
    after: 'The map shows a surface craft following a survey leg. Its position changes alongside the boundary. The chart alone cannot tell you which rule will end the leg. On Nautilus you will make that handover explicit in code.',
    explain: [
      'This puts the module together. `rudder` holds the heading and `DepthHold` holds the depth. `crossTrack` and `courseFor` keep the transit on its line. `Recovery` decides when it is time to go. They run here as you left them.',
      'Mission chooses the phase and turns it into a command. It runs once a second. The heading controller runs 20 times a second underneath it. This is the same split as a helm above a controller.',
      'Two parts are missing. In the Sample phase, take one sample a second, but only when the measured depth is within 0.5 m of 10 m. After 10 samples, go to Return. A sample at 8.2 m labelled as 10 m is worse than none.',
      'The other is safety. Ask `Recovery` every second, in every phase, after the switch. If it says return, the phase is Return, whatever the plan was. Put that test inside one case and it cannot interrupt the others.',
      'Nautilus knows only its estimate. The simulator adds error to the position, and a current of about 0.2 m/s that nobody reports.',
      'The real helm would run these as separate behaviours with conditions and weights. One class with a switch is a simpler teaching version, and it is easier to follow line by line.',
    ],
    predict: {
      ask: 'The recall test is written inside the Transit case only. The boat recalls Nautilus during the loiter. What happens?',
      choices: [
        { text: 'It returns at once', why: 'The Transit case does not run during the loiter, so nobody looks at the recall.' },
        { text: 'It finishes loitering and sampling first', right: true, why: 'Yes. The recall is not seen until the plan reaches Return by itself.' },
        { text: 'It goes back to Transit', why: 'Nothing sends it backwards. The phase changes only where the code says so.' },
      ],
    },
    steps: [
      'Press Run. Nautilus reaches the station, loiters, then circles for ever in the Sample phase.',
      'Fill in the Sample case: check the depth, count, and go to Return after 10.',
      'After the switch, ask safety and change the phase to Return if it says so.',
      'Submit. It is tested with a recall, with a weak battery and with another station.',
    ],
    hints: [
      'samples is a member, so it keeps its value from one second to the next.',
      '`if (std::fabs(now.depth - 10) <= 0.5) { samples = samples + 1; }` and then test whether there are 10.',
      '`if (safety.update(now.battery, toHome, now.recall)) { phase = Phase::Return; }` goes between the switch and the last return.',
    ],
    cause: { text: 'If only the recall or the weak battery fails, safety is not being asked in every phase. Go back to', lesson: 'recovery' },
    gained: 'Nautilus can now leave, work, and come home on its own, with your code in charge from start to finish.',
    task: {
      kind: 'code',
      file: 'mission.cpp',
      uses: ['f4', 'objects', 'masc-131', 'recovery'],
      plot: { x: 'Seconds', y: 'Metres from home', lines: ['Nautilus', 'Station'] },
      starter: cc`#include <cmath>

// From your earlier lessons: Place, crossTrack, courseFor, Command and Recovery.

// What Nautilus believes about itself. It is an estimate, never the true state.
struct Estimate {
  double time;      // seconds
  Place at;         // metres
  double depth;     // metres
  double battery;   // percent
  bool recall;      // true when the boat calls Nautilus back
};

enum class Phase { Transit, Loiter, Sample, Return };

class Mission {
 public:
  Phase phase = Phase::Transit;
  double since = 0;     // when this phase began, in seconds
  int samples = 0;
  Place home;           // 0, 0
  Place station;
  Recovery safety;

  Mission(Place s) {
    station = s;
  }

  // Called once a second. Chooses the phase, then says what to do.
  Command update(Estimate now) {
    double toStation = std::hypot(station.east - now.at.east, station.north - now.at.north);
    double toHome = std::hypot(home.east - now.at.east, home.north - now.at.north);
    switch (phase) {
      case Phase::Transit:
        if (toStation < 30) {
          go(Phase::Loiter, now.time);
        }
        break;
      case Phase::Loiter:
        if (now.time - since >= 60) {
          go(Phase::Sample, now.time);
        }
        break;
      case Phase::Sample:
        // One sample a second, only within 0.5 m of 10 m. After 10 of them, return.
        break;
      case Phase::Return:
        break;
    }
    // Ask safety here, in every phase.

    return orders(now);
  }

 private:
  void go(Phase next, double time) {
    phase = next;
    since = time;
  }

  double bearing(Place from, Place to) {
    double b = std::atan2(to.east - from.east, to.north - from.north) * 180 / 3.14159265358979;
    return std::fmod(b + 360, 360);
  }

  // The command for the present phase. There is nothing to change here.
  Command orders(Estimate now) {
    if (phase == Phase::Transit) {
      return {courseFor(bearing(home, station), crossTrack(home, station, now.at)), 1.5, 10};
    }
    if (phase == Phase::Return) {
      return {bearing(now.at, home), 1.5, 0};
    }
    // Circle the station clockwise, 25 m out. Further out, turn in. Closer, turn out.
    double out = std::hypot(now.at.east - station.east, now.at.north - station.north) - 25;
    double turn = 3 * out;
    if (turn > 60) {
      turn = 60;
    }
    if (turn < -60) {
      turn = -60;
    }
    return {std::fmod(bearing(station, now.at) + 90 + turn, 360), 1.2, 10};
  }
};
`,
      solution: cc`#include <cmath>

// From your earlier lessons: Place, crossTrack, courseFor, Command and Recovery.

// What Nautilus believes about itself. It is an estimate, never the true state.
struct Estimate {
  double time;      // seconds
  Place at;         // metres
  double depth;     // metres
  double battery;   // percent
  bool recall;      // true when the boat calls Nautilus back
};

enum class Phase { Transit, Loiter, Sample, Return };

class Mission {
 public:
  Phase phase = Phase::Transit;
  double since = 0;     // when this phase began, in seconds
  int samples = 0;
  Place home;           // 0, 0
  Place station;
  Recovery safety;

  Mission(Place s) {
    station = s;
  }

  // Called once a second. Chooses the phase, then says what to do.
  Command update(Estimate now) {
    double toStation = std::hypot(station.east - now.at.east, station.north - now.at.north);
    double toHome = std::hypot(home.east - now.at.east, home.north - now.at.north);
    switch (phase) {
      case Phase::Transit:
        if (toStation < 30) {
          go(Phase::Loiter, now.time);
        }
        break;
      case Phase::Loiter:
        if (now.time - since >= 60) {
          go(Phase::Sample, now.time);
        }
        break;
      case Phase::Sample:
        if (std::fabs(now.depth - 10) <= 0.5) {
          samples = samples + 1;
        }
        if (samples >= 10) {
          go(Phase::Return, now.time);
        }
        break;
      case Phase::Return:
        break;
    }
    if (safety.update(now.battery, toHome, now.recall)) {
      phase = Phase::Return;
    }
    return orders(now);
  }

 private:
  void go(Phase next, double time) {
    phase = next;
    since = time;
  }

  double bearing(Place from, Place to) {
    double b = std::atan2(to.east - from.east, to.north - from.north) * 180 / 3.14159265358979;
    return std::fmod(b + 360, 360);
  }

  // The command for the present phase. There is nothing to change here.
  Command orders(Estimate now) {
    if (phase == Phase::Transit) {
      return {courseFor(bearing(home, station), crossTrack(home, station, now.at)), 1.5, 10};
    }
    if (phase == Phase::Return) {
      return {bearing(now.at, home), 1.5, 0};
    }
    // Circle the station clockwise, 25 m out. Further out, turn in. Closer, turn out.
    double out = std::hypot(now.at.east - station.east, now.at.north - station.north) - 25;
    double turn = 3 * out;
    if (turn > 60) {
      turn = 60;
    }
    if (turn < -60) {
      turn = -60;
    }
    return {std::fmod(bearing(station, now.at) + 90 + turn, 360), 1.2, 10};
  }
};
`,
      harness: cc`#include "check.hpp"
#include <algorithm>
#include <cstdint>
#include <limits>
#include <memory>
// Your earlier files. Each has its own space, so names inside them cannot clash with this lesson.
namespace lesson97 {
#include "steer.cpp"
}
using lesson97::rudder;
namespace lesson37 {
#include "depth_hold.cpp"
}
using lesson37::DepthHold;
namespace lesson131 {
#include "track.cpp"
}
using lesson131::Place;
using lesson131::crossTrack;
using lesson131::courseFor;
namespace lesson132 {
#include "recovery.cpp"
}
using lesson132::Command;
using lesson132::Recovery;
#include "mission.cpp"

namespace sim {
${noise}
${vessel}
  inline std::string name(Phase p) {
    const char* names[] = {"Transit", "Loiter", "Sample", "Return"};
    int i = (int)p;
    return i >= 0 && i < 4 ? names[i] : "Unknown";
  }
  struct Result {
    std::string order, trace;
    double loiter = 0, began = 0, turned = -1, shallow = 1e9, deep = -1e9, battery = 0, range = 0, depth = 0, seconds = 0;
    int samples = 0;
    bool recovered = false;
  };
  // A simple teaching mission with a steady current. Your rudder steers 20 times a second and your DepthHold works once a second,
  // with the same depth model as its own lesson. Mission is given estimates only.
  inline Result trial(Place station, double battery, double recallAt, bool show) {
    Vessel v;
    Noise error{71};
    Mission m(station);
    Result r;
    r.battery = battery;
    std::unique_ptr<DepthHold> hold;
    double level = -1;
    Phase last = Phase::Transit;
    r.order = "T";
    r.trace = "0 s Transit";
    for (int t = 0; t <= 1500; ++t) {
      Estimate now{(double)t, {}, std::max(0.0, r.depth + error.bell(0.05)), r.battery + error.bell(0.3), t >= recallAt};
      now.at.east = v.east + error.bell(1);
      now.at.north = v.north + error.bell(1);
      int before = m.samples;
      Command c = m.update(now);
      if (m.samples > before) {
        r.shallow = std::min(r.shallow, r.depth);
        r.deep = std::max(r.deep, r.depth);
      }
      if (m.phase != last) {
        if (last == Phase::Loiter) r.loiter = t - r.began;
        if (m.phase == Phase::Return) r.turned = t;
        r.began = t;
        last = m.phase;
        r.order += name(last)[0];
        if (r.order.size() < 12) r.trace += "\n" + masc::text(t) + " s " + name(last);
      }
      r.range = std::hypot(v.east, v.north);
      r.seconds = t;
      if (show && t % 4 == 0) masc::row(t, r.range, std::hypot(station.east, station.north));
      if (last == Phase::Return && r.range < 10 && r.depth < 0.5) {
        r.recovered = true;
        break;
      }
      if (r.battery <= 0) break;
      if (!hold || c.depth != level) hold = std::make_unique<DepthHold>(level = c.depth);
      r.depth = std::clamp(r.depth + 2 * hold->update(r.depth) - 0.4, 0.0, 40.0);
      double speed = std::isfinite(c.speed) ? std::clamp(c.speed, 0.0, 2.0) : 0;
      r.battery -= 0.04 * speed;
      for (int i = 0; i < 20; ++i) v.move(c.heading, speed, 0.15, 0.1);
    }
    r.samples = m.samples;
    return r;
  }
}
int main() {
  using namespace masc;
  auto whole = [](double v) { return text(std::round(v) + 0.0); };
  auto ending = [&](const sim::Result& r) { return text(r.samples) + " samples, " + (r.recovered ? "home after " + text(r.seconds) + " s with " + whole(r.battery) + "% left" : r.battery <= 0 ? "out of energy " + whole(r.range) + " m from home" : whole(r.range) + " m from home when time ran out"); };
  Place station;
  station.east = 180;
  station.north = 120;
  sim::Result r = sim::trial(station, 90, 1e9, true);
  std::cout << r.trace << "\nResult: " << ending(r) << '\n';
  say("Result: " + ending(r) + ".");
  if (!submitting()) return 0;
  check("All four phases, in order", r.order == "TLSR", r.order, "T, L, S and R stand for the four phases. Sample should lead to Return after 10 samples.");
  check("Loiters for a minute", r.loiter >= 59 && r.loiter <= 62, text(r.loiter) + " s", "The Loiter case was right. Leave it as it was.");
  check("Ten samples at 10 m", r.samples == 10 && r.shallow > 9.3 && r.deep < 10.7, text(r.samples) + " samples" + (r.samples ? " from " + text(std::round(r.shallow * 10) / 10) + " to " + text(std::round(r.deep * 10) / 10) + " m" : ""), "Count one sample a second while the depth is within 0.5 m of 10 m.");
  check("Comes home to the surface", r.recovered && r.battery > 5, ending(r), "The Return phase does this once you reach it.");
  // The same class, given made-up estimates at the station.
  Mission held(station);
  auto feed = [&](int from, int to, double depth) { for (int t = from; t < to; ++t) held.update({(double)t, station, depth, 90, false}); };
  feed(0, 70, 8.2);
  int shallow = held.samples;
  feed(70, 75, 10.4);
  int good = held.samples;
  check("It waits for the right depth", shallow == 0 && good == 5 && held.phase == Phase::Sample, text(shallow) + " samples at 8.2 m, then " + text(good) + " at 10.4 m", "Expected 0 and then 5. Test the depth before you count.");
  sim::Result called = sim::trial(station, 90, 150, false);
  check("A recall interrupts the loiter", called.order == "TLR" && called.turned >= 150 && called.turned <= 152 && called.recovered, called.order + ", turned for home at " + whole(called.turned) + " s, " + ending(called), "The recall comes at 150 s. Ask safety after the switch, so it works in every phase.");
  sim::Result weak = sim::trial(station, 23, 1e9, false);
  check("A weak battery interrupts the transit", weak.order == "TR" && weak.recovered && weak.battery > 3, weak.order + ", " + ending(weak), "Pass the battery and the distance home to safety every second.");
  Place other;
  other.east = -140;
  other.north = -90;
  sim::Result far = sim::trial(other, 90, 1e9, false);
  check("Another station", far.order == "TLSR" && far.samples == 10 && far.recovered, far.order + ", " + ending(far), "Use station and home, not fixed positions.");
}
`,
    },
  },
]
