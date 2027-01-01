// Module 13, Multi-vehicle autonomy.
import type { CoreLesson } from '../lessons.ts'
const cc = String.raw
const py = String.raw
export const fleet: CoreLesson[] = [
  {
    id: 'l7',
    will: 'You’ll keep the newest report from each vehicle, so the shore never mixes them up.',
    matters: 'This matters because two vehicles use the same variable names, and the shore must know whose depth it is looking at.',
    minutes: '15–20',
    needs: ['l3', 'masc-034', 'masc-035'],
    success: 'Each vehicle keeps its own newest report, a late report never replaces a newer one, and an unknown vehicle gives nothing.',
    watch: 'This clip describes a task at a seabed cage and does not explain communities. What is the task, and can you see more than one vehicle working on it?',
    after: 'There is no clip for this lesson yet. You’ll build one part of a fleet mission, which is how the shore tells the vehicles’ reports apart.',
    explain: [
      'A community is one database and the programs connected to it. Nautilus is one community and its companion, MASC-02, is another. The shore is a third. Inside each vehicle the depth is called NAV_DEPTH, and that causes no trouble because the databases are separate.',
      'A bridge copies chosen messages from a vehicle to the shore. If both arrive as NAV_DEPTH, each new one replaces the last. The shore then shows one vehicle that jumps between 12 m and 50 m.',
      'So every report carries the name of its sender. On shore, keep one newest report for each name. MOOS does the same with NODE_REPORT, which has the vehicle’s name inside it.',
      'Reports can also arrive out of order. Say one was sent at 40 s and arrives at 52 s, after the report from 45 s. Compare the sent times and keep the report from 45 s.',
      'This is like a callsign on a shared radio channel. The comparison stops at the time. A voice on the radio is heard at once, but a bridged report may describe where the vehicle was some time ago.',
      '`Report()` makes an empty report. Use it when nothing has been heard from a vehicle.',
    ],
    predict: {
      ask: 'The shore has MASC-02’s report sent at 45 s. Now one arrives from MASC-02 that was sent at 40 s. What should the shore keep?',
      choices: [
        { text: 'The one sent at 40 s, because it arrived last', why: 'It arrived last but it is older. Keeping it would move the vehicle back to where it was.' },
        { text: 'The one sent at 45 s', right: true, why: 'Yes. The sent time says which report is newer, whatever order they arrive in.' },
        { text: 'The average of the two', why: 'The vehicle has moved between them. An average is a place it may never have been.' },
      ],
    },
    steps: [
      'Press Run. Both lines on the chart should be separate vehicles. See what the shore shows instead.',
      'In `receive`, look for a stored report with the same vehicle name. Replace it only if the new one was sent later. If there is none, add the report.',
      'In `from`, return the report with that name, or `Report()` if there is none.',
      'Submit. It uses three vehicles, late reports and a name that has never been heard.',
    ],
    hints: [
      'Both functions need a loop over latest that compares vehicle names.',
      'In `receive`, leave with `return;` once you have found the vehicle, whether or not you replaced its report. Put `latest.push_back(r);` after the loop.',
      '`if (latest[i].vehicle == r.vehicle) { if (r.sent > latest[i].sent) { latest[i] = r; } return; }`',
    ],
    cause: { text: 'If a vehicle appears twice, the loop adds a report before it has looked at every stored one. For grouping facts in a struct, go back to', lesson: 'masc-034' },
    gained: 'The shore can now follow Nautilus and its companion at the same time.',
    task: {
      kind: 'code',
      file: 'shore.cpp',
      plot: { x: 'Seconds', y: 'Depth at the shore, m', lines: ['MASC-01', 'MASC-02'] },
      starter: cc`#include <string>
#include <vector>

// One report, as it reaches the shore.
struct Report {
  std::string vehicle;   // who sent it
  double sent = 0;       // seconds, when it was sent
  double depth = 0;      // metres, positive down
};

// The newest report from each vehicle.
class ShoreLog {
 public:
  // Reports can be late, so an older one may arrive after a newer one.
  void receive(Report r) {
    latest.clear();
    latest.push_back(r);
  }

  // The newest report from this vehicle, or Report() if it has never been heard.
  Report from(std::string vehicle) {
    if (latest.empty()) {
      return Report();
    }
    return latest[0];
  }

  // How many vehicles have been heard.
  int heard() { return latest.size(); }

 private:
  std::vector<Report> latest;   // one for each vehicle
};
`,
      solution: cc`#include <string>
#include <vector>

// One report, as it reaches the shore.
struct Report {
  std::string vehicle;   // who sent it
  double sent = 0;       // seconds, when it was sent
  double depth = 0;      // metres, positive down
};

// The newest report from each vehicle.
class ShoreLog {
 public:
  // Reports can be late, so an older one may arrive after a newer one.
  void receive(Report r) {
    for (int i = 0; i < (int)latest.size(); i++) {
      if (latest[i].vehicle == r.vehicle) {
        if (r.sent > latest[i].sent) {
          latest[i] = r;
        }
        return;
      }
    }
    latest.push_back(r);
  }

  // The newest report from this vehicle, or Report() if it has never been heard.
  Report from(std::string vehicle) {
    for (int i = 0; i < (int)latest.size(); i++) {
      if (latest[i].vehicle == vehicle) {
        return latest[i];
      }
    }
    return Report();
  }

  // How many vehicles have been heard.
  int heard() { return latest.size(); }

 private:
  std::vector<Report> latest;   // one for each vehicle
};
`,
      harness: cc`#include "check.hpp"
#include "shore.cpp"

// A small generator with a fixed seed, so every computer gets the same run.
struct Dice {
  unsigned s;
  double next() { s = s * 1664525u + 1013904223u; return (s >> 8) / 16777216.0; }
};
static Report make(const std::string& who, double sent, double depth) {
  Report r;
  r.vehicle = who;
  r.sent = sent;
  r.depth = depth;
  return r;
}
static std::string tell(const Report& r) {
  return r.vehicle.empty() ? "nothing" : r.vehicle + " at " + masc::text(r.depth) + " m, sent at " + masc::text(r.sent) + " s";
}
int main() {
  using namespace masc;
  // A simple teaching model. Each vehicle reports every 5 s. The link loses some reports and delays others.
  struct Post { double arrives; Report r; };
  std::vector<Post> air;
  Dice dice{7};
  for (int t = 0; t <= 120; t += 5) for (int v = 0; v < 2; ++v) {
    bool lost = dice.next() < 0.2;
    double delay = dice.next() < 0.3 ? 12 : 1;
    if (!lost) air.push_back({t + delay, make(v ? "MASC-02" : "MASC-01", t, v ? 60 - 0.1 * t : 10 + 0.1 * t)});
  }
  ShoreLog shore;
  for (int t = 0; t <= 130; ++t) {
    for (auto& p : air) if (p.arrives == t) shore.receive(p.r);
    Report a = shore.from("MASC-01"), b = shore.from("MASC-02");
    if (!a.vehicle.empty() && !b.vehicle.empty()) row(t, a.depth, b.depth);
  }
  Report a = shore.from("MASC-01"), b = shore.from("MASC-02");
  std::cout << "Asked for MASC-01: " << tell(a) << "\nAsked for MASC-02: " << tell(b) << "\nVehicles heard: " << shore.heard() << '\n';
  say(a.depth == b.depth ? "The shore gives both vehicles the same depth, " + text(a.depth) + " m." : "The shore ends with MASC-01 at " + text(a.depth) + " m and MASC-02 at " + text(b.depth) + " m.");
  if (!submitting()) return 0;
  ShoreLog s;
  s.receive(make("MASC-02", 10, 42));
  s.receive(make("MASC-01", 11, 8));
  s.receive(make("MASC-07", 12, 0));
  auto is = [&](const std::string& name, const std::string& who, double sent, double depth, const std::string& advice) {
    Report r = s.from(who);
    check(name, r.vehicle == who && nearly(r.sent, sent) && nearly(r.depth, depth), tell(r), advice);
  };
  is("MASC-02 keeps its own report", "MASC-02", 10, 42, "Another vehicle's report replaced it. Keep one report for each name.");
  is("MASC-01 keeps its own report", "MASC-01", 11, 8, "Return the report whose vehicle matches the name you were asked for.");
  check("Three vehicles are heard", s.heard() == 3, text(s.heard()) + (s.heard() == 1 ? " vehicle" : " vehicles"), "Add a report only when that vehicle has none yet.");
  s.receive(make("MASC-02", 20, 45));
  is("A newer report replaces the old one", "MASC-02", 20, 45, "If the new report was sent later, store it over the old one.");
  s.receive(make("MASC-02", 15, 43));
  is("A late report is ignored", "MASC-02", 20, 45, "Compare the sent times. The last to arrive is not always the newest.");
  check("Repeats do not add a vehicle", s.heard() == 3, text(s.heard()) + (s.heard() == 1 ? " vehicle" : " vehicles"), "After finding the vehicle, return before the push_back.");
  Report none = s.from("MASC-09");
  check("An unknown vehicle gives nothing", none.vehicle.empty(), tell(none), "If no stored report has that name, return Report().");
}
`,
    },
  },
  {
    id: 'l8',
    will: 'You’ll trace which program each message reaches when a simulation runs on two computers.',
    matters: 'This matters because a mission that works on one laptop can go silent when the shore moves to another.',
    minutes: '15–20',
    needs: ['b1', 'l7', 'masc-030'],
    success: 'Each route leads to the right community or to nobody, and two listeners on one port of one machine are reported.',
    watch: 'A reply has reached your device. What does the port number tell the device that the address did not?',
    after: 'The video sends web pages to a browser. You’ll send vehicle messages to a bridge, but the port does the same job.',
    explain: [
      'A message needs two things to find a program on a network. The host says which machine. The port says which program on that machine. A port is a 16-bit number, so it runs from 0 to 65,535.',
      'A listener is a program waiting on one port of one machine. Two machines can both use port 9200, because they are different machines. Two programs on the same machine cannot normally share a port.',
      'The name localhost means this machine. It is always the sender’s own machine. While everything runs on one laptop, `localhost` works for every route. Move the shore to a second machine and the same route now leads back to the sender.',
      'Here the shore is 192.168.1.10 and Nautilus is 192.168.1.11. A route from Nautilus to localhost:9200 goes to 192.168.1.11:9200. A route to 192.168.1.10:9200 goes to the shore.',
      'Bridges such as pShare send UDP. UDP does not wait for an acknowledgement, so a message to the wrong port disappears and the sender carries on. That is why you trace the route before the mission.',
    ],
    predict: {
      ask: 'Nautilus sends to localhost:9200. The shore listens on port 9200 of the other machine. Where does the message go?',
      choices: [
        { text: 'To the shore, because the port matches', why: 'The port is only half of it. The host picks the machine first, and localhost is never another machine.' },
        { text: 'To port 9200 on Nautilus’s own machine', right: true, why: 'Yes. localhost always means the machine the sender is on.' },
        { text: 'Nowhere, and Nautilus gets an error', why: 'UDP sends without waiting for an answer, so Nautilus is not told.' },
      ],
    },
    steps: [
      'Press Run. Read where each route ends up. Nothing reaches the shore.',
      'In `reaches`, work out the real host first. Then a listener matches only if both its machine and its port match.',
      'Fill in `clash` so it is true when two listeners share a machine and a port.',
      'Submit. It uses a layout you have not seen.',
    ],
    hints: [
      'At the top of `reaches`, if to.host is "localhost", change it to from.',
      'In `clash`, compare each listener with every later one. That takes a loop inside a loop, with the inner one starting at `i + 1`.',
      '`if (all[i].machine == to.host && all[i].port == to.port) { return all[i].community; }`',
    ],
    cause: { text: 'If only the localhost routes fail, you are comparing the word localhost with a machine’s address. For looping through a list, go back to', lesson: 'masc-030' },
    gained: 'You can now check a two-machine mission before anything is launched.',
    task: {
      kind: 'code',
      file: 'network.cpp',
      starter: cc`#include <string>
#include <vector>

// A bridge waiting for messages.
struct Listener {
  std::string machine;     // its address, such as 192.168.1.10
  int port = 0;
  std::string community;   // whose bridge it is
};

// Where a message is sent.
struct Route {
  std::string host;   // an address, or localhost
  int port = 0;
};

// The community a message reaches, or "nobody". from is the sender's address.
std::string reaches(std::string from, Route to, std::vector<Listener> all) {
  for (int i = 0; i < (int)all.size(); i++) {
    if (all[i].port == to.port) {
      return all[i].community;
    }
  }
  return "nobody";
}

// True if two listeners want the same port on the same machine.
bool clash(std::vector<Listener> all) {
  return false;
}
`,
      solution: cc`#include <string>
#include <vector>

// A bridge waiting for messages.
struct Listener {
  std::string machine;     // its address, such as 192.168.1.10
  int port = 0;
  std::string community;   // whose bridge it is
};

// Where a message is sent.
struct Route {
  std::string host;   // an address, or localhost
  int port = 0;
};

// The community a message reaches, or "nobody". from is the sender's address.
std::string reaches(std::string from, Route to, std::vector<Listener> all) {
  if (to.host == "localhost") {
    to.host = from;
  }
  for (int i = 0; i < (int)all.size(); i++) {
    if (all[i].machine == to.host && all[i].port == to.port) {
      return all[i].community;
    }
  }
  return "nobody";
}

// True if two listeners want the same port on the same machine.
bool clash(std::vector<Listener> all) {
  for (int i = 0; i < (int)all.size(); i++) {
    for (int j = i + 1; j < (int)all.size(); j++) {
      if (all[i].machine == all[j].machine && all[i].port == all[j].port) {
        return true;
      }
    }
  }
  return false;
}
`,
      harness: cc`#include "check.hpp"
#include "network.cpp"

static Listener at(const std::string& machine, int port, const std::string& who) {
  Listener l;
  l.machine = machine;
  l.port = port;
  l.community = who;
  return l;
}
static Route to(const std::string& host, int port) {
  Route r;
  r.host = host;
  r.port = port;
  return r;
}
int main() {
  using namespace masc;
  const std::string shore = "192.168.1.10", boat = "192.168.1.11";
  std::vector<Listener> lab = {at(boat, 9200, "Nautilus"), at(shore, 9200, "shore"), at(shore, 9202, "MASC-02")};
  struct Line { std::string who, from; Route r; };
  for (auto& l : std::vector<Line>{{"Nautilus", boat, to("localhost", 9200)}, {"Nautilus", boat, to(shore, 9200)}, {"shore", shore, to("localhost", 9202)}, {"shore", shore, to(boat, 9202)}})
    std::cout << l.who << " on " << l.from << " sends to " << l.r.host << ':' << l.r.port << "\n  reaches " << reaches(l.from, l.r, lab) << '\n';
  if (!submitting()) return 0;
  const std::string a = "10.0.0.4", b = "10.0.0.9";
  std::vector<Listener> sea = {at(a, 9301, "MASC-01"), at(b, 9300, "shore"), at(b, 9301, "MASC-02"), at(a, 9305, "tank")};
  auto test = [&](const std::string& name, const std::string& from, Route r, const std::string& want, const std::string& advice) {
    std::string got = reaches(from, r, sea);
    check(name, got == want, r.host + ":" + text(r.port) + " reached " + (got.empty() ? "nothing" : got) + ", expected " + want, advice);
  };
  test("An address and port find the shore", a, to(b, 9300), "shore", "Match the machine and the port.");
  test("The same port on the other machine is someone else", a, to(b, 9301), "MASC-02", "The port alone is not enough. Compare the machine too.");
  test("localhost stays on the first machine", a, to("localhost", 9301), "MASC-01", "Replace localhost with the sender's own address before you search.");
  test("localhost stays on the second machine", b, to("localhost", 9301), "MASC-02", "localhost depends on who is sending. Use from.");
  test("localhost does not find the other machine", a, to("localhost", 9300), "nobody", "The shore is on the other machine, so this route is broken.");
  test("A wrong port reaches nobody", a, to(b, 9305), "nobody", "That port is open only on the other machine.");
  test("A wrong address reaches nobody", a, to("10.0.0.5", 9300), "nobody", "No machine has that address.");
  bool twice = clash({at(a, 9300, "one"), at(b, 9300, "two"), at(a, 9300, "three")});
  check("Two bridges on one port clash", twice, twice ? "clash reported" : "no clash reported", "The first and third share a machine and a port. Compare every pair.");
  check("One port on two machines is fine", !clash(sea) && !clash({}), clash(sea) ? "clash reported" : "no clash", "Report a clash only if the machine and the port both match.");
}
`,
    },
  },
  {
    id: 'l9',
    will: 'You’ll carry one report from Nautilus through the shore to its companion, and find where it stops.',
    matters: 'This matters because a message between vehicles can fail at several places, and each needs a different repair.',
    minutes: '20–25',
    needs: ['l7', 'masc-027', 'masc-031'],
    success: 'The shore gives the right reason for each message, and the companion posts only what was addressed to it, under the right name.',
    watch: 'Look for the robot names on the screen. Can you see anything that shows which robot a command is meant for?',
    after: 'The clip steers robots in ROS 2. You’ll use the MOOS way, where the message itself says who it is from and who it is for.',
    explain: [
      'uField is a set of MOOS programs that pass messages between vehicles through the shore. This lesson uses a small teaching version. The real programs also limit how often a vehicle can send and how long a message can be.',
      'Follow one message. Nautilus wraps a value in an envelope that says from, to and variable. The bridge carries it to the shore. The shore decides whether to pass it on. The companion opens the envelope and posts the value in its own database.',
      'The shore copies real limits by refusing messages between vehicles that are too far apart. It does not know where they are. It has only the last position each one reported.',
      'So check the age first. If either report is more than 5 s old, stop with Stale, because the distance cannot be trusted. Then find the distance. A vehicle 60 m east and 80 m north is 100 m away. With a 100 m range that is allowed, and 101 m is TooFar.',
      'The companion checks that the message is for it. Then it posts the value under the variable named in the envelope. If it posted under any other name, no program would notice it.',
      'In `{m.variable, m.value}`, the braces fill the members of Mail in order.',
    ],
    predict: {
      ask: 'The companion’s last report put it 40 m away. That report is 30 s old. Range is 100 m. What should the shore do?',
      choices: [
        { text: 'Deliver, because 40 m is in range', why: 'It was 40 m away 30 s ago. At 2 m/s it could have moved 60 m since then.' },
        { text: 'Stop with Stale', right: true, why: 'Yes. The position is too old to work out a distance.' },
        { text: 'Stop with TooFar', why: 'Nothing says it is too far. The shore does not know where it is, and that is a different fault.' },
      ],
    },
    steps: [
      'Press Run. Follow each message from top to bottom. All four are delivered, under a name nobody asked for.',
      'In `forward`, return Stale if either report is more than 5 s old. Then return TooFar if the two places are further apart than range.',
      'In `unwrap`, post under the envelope’s own variable, and return `Mail()` if the message is for someone else.',
      'Submit. It tests the edges of both limits.',
    ],
    hints: [
      'a and b are places in heard. `now - heard[a].time` is the age of the sender’s report.',
      'The distance uses both vehicles: `std::hypot(heard[a].east - heard[b].east, heard[a].north - heard[b].north)`.',
      '`if (m.to != me) { return Mail(); }` and then `return {m.variable, m.value};`',
    ],
    cause: { text: 'If an old report is called TooFar, the distance is tested before the age. For returning a state from an enum, go back to', lesson: 'masc-027' },
    gained: 'Nautilus can now send a finding to its companion, and you can say where a lost one stopped.',
    task: {
      kind: 'code',
      file: 'courier.cpp',
      starter: cc`#include <cmath>
#include <string>
#include <vector>

// What the shore did with a message.
enum class Stop { Delivered, Unknown, Stale, TooFar };

// The last thing the shore heard from one vehicle.
struct NodeReport {
  std::string vehicle;
  double east = 0;    // metres
  double north = 0;   // metres
  double time = 0;    // seconds, when it was there
};

// One value in its envelope.
struct Message {
  std::string from;
  std::string to;
  std::string variable;
  double value = 0;
};

// What a vehicle posts in its own database. No name means it posts nothing.
struct Mail {
  std::string name;
  double value = 0;
};

// The place of a vehicle in the list, or -1.
int find(std::vector<NodeReport> heard, std::string vehicle) {
  for (int i = 0; i < (int)heard.size(); i++) {
    if (heard[i].vehicle == vehicle) {
      return i;
    }
  }
  return -1;
}

// Runs on shore. range is in metres. A report more than 5 s old is stale.
Stop forward(Message m, std::vector<NodeReport> heard, double now, double range) {
  int a = find(heard, m.from);
  int b = find(heard, m.to);
  if (a < 0 || b < 0) {
    return Stop::Unknown;
  }
  return Stop::Delivered;
}

// Runs on the vehicle called me.
Mail unwrap(Message m, std::string me) {
  return {"NODE_MESSAGE", m.value};
}
`,
      solution: cc`#include <cmath>
#include <string>
#include <vector>

// What the shore did with a message.
enum class Stop { Delivered, Unknown, Stale, TooFar };

// The last thing the shore heard from one vehicle.
struct NodeReport {
  std::string vehicle;
  double east = 0;    // metres
  double north = 0;   // metres
  double time = 0;    // seconds, when it was there
};

// One value in its envelope.
struct Message {
  std::string from;
  std::string to;
  std::string variable;
  double value = 0;
};

// What a vehicle posts in its own database. No name means it posts nothing.
struct Mail {
  std::string name;
  double value = 0;
};

// The place of a vehicle in the list, or -1.
int find(std::vector<NodeReport> heard, std::string vehicle) {
  for (int i = 0; i < (int)heard.size(); i++) {
    if (heard[i].vehicle == vehicle) {
      return i;
    }
  }
  return -1;
}

// Runs on shore. range is in metres. A report more than 5 s old is stale.
Stop forward(Message m, std::vector<NodeReport> heard, double now, double range) {
  int a = find(heard, m.from);
  int b = find(heard, m.to);
  if (a < 0 || b < 0) {
    return Stop::Unknown;
  }
  if (now - heard[a].time > 5 || now - heard[b].time > 5) {
    return Stop::Stale;
  }
  double apart = std::hypot(heard[a].east - heard[b].east, heard[a].north - heard[b].north);
  if (apart > range) {
    return Stop::TooFar;
  }
  return Stop::Delivered;
}

// Runs on the vehicle called me.
Mail unwrap(Message m, std::string me) {
  if (m.to != me) {
    return Mail();
  }
  return {m.variable, m.value};
}
`,
      harness: cc`#include "check.hpp"
#include "courier.cpp"

static std::string word(Stop s) {
  return s == Stop::Delivered ? "Delivered" : s == Stop::Unknown ? "Unknown" : s == Stop::Stale ? "Stale" : "TooFar";
}
static NodeReport seen(const std::string& who, double east, double north, double time) {
  NodeReport r;
  r.vehicle = who;
  r.east = east;
  r.north = north;
  r.time = time;
  return r;
}
static Message letter(const std::string& from, const std::string& to, const std::string& variable, double value) {
  Message m;
  m.from = from;
  m.to = to;
  m.variable = variable;
  m.value = value;
  return m;
}
int main() {
  using namespace masc;
  // A simple teaching model. MASC-02 drives east at 2 m/s. None of its reports get through from 20 s to 40 s.
  for (int t : {5, 15, 30, 45}) {
    int last = t > 20 && t <= 40 ? 20 : t;
    std::vector<NodeReport> heard = {seen("MASC-01", 0, 0, t), seen("MASC-02", 60 + 2 * last, 0, last)};
    Message m = letter("MASC-01", "MASC-02", "FRONT_TEMP", 14.5);
    Stop s = forward(m, heard, t, 100);
    std::cout << t << " s  Nautilus sends FRONT_TEMP to MASC-02\n      shore last heard MASC-02 at " << 60 + 2 * last << " m, " << t - last << " s ago: " << word(s) << '\n';
    if (s == Stop::Delivered) {
      Mail mail = unwrap(m, "MASC-02");
      std::cout << "      MASC-02 posts " << (mail.name.empty() ? "nothing" : mail.name + " = " + text(mail.value)) << '\n';
    }
  }
  if (!submitting()) return 0;
  auto test = [](const std::string& name, std::vector<NodeReport> heard, Stop want, const std::string& advice) {
    Stop got = forward(letter("MASC-03", "MASC-04", "CTD_SALINITY", 34.2), heard, 200, 100);
    check(name, got == want, word(got) + ", expected " + word(want), advice);
  };
  test("Two fresh reports in range are delivered", {seen("MASC-04", -20, -30, 199), seen("MASC-03", 10, 10, 198)}, Stop::Delivered, "Both are fresh and 50 m apart.");
  test("Exactly 100 m is in range", {seen("MASC-03", -10, -20, 200), seen("MASC-04", 50, 60, 200)}, Stop::Delivered, "60 m east and 80 m north is 100 m. Use > so the edge is allowed.");
  test("Past 100 m is too far", {seen("MASC-03", 0, 0, 200), seen("MASC-04", -61, 80, 200)}, Stop::TooFar, "Find the straight distance between the two vehicles and compare it with range.");
  test("An old receiver is stale", {seen("MASC-03", 0, 0, 200), seen("MASC-04", 10, 0, 190)}, Stop::Stale, "The receiver was last heard 10 s ago. Test its age.");
  test("An old sender is stale", {seen("MASC-03", 0, 0, 190), seen("MASC-04", 10, 0, 200)}, Stop::Stale, "Test the age of the sender's report as well.");
  test("Exactly 5 s old is still fresh", {seen("MASC-03", 0, 0, 195), seen("MASC-04", 10, 0, 195)}, Stop::Delivered, "Stale means more than 5 s. Use >.");
  test("Old and far away is stale", {seen("MASC-03", 0, 0, 200), seen("MASC-04", 900, 0, 100)}, Stop::Stale, "Test age first. An old position gives a distance you cannot trust.");
  test("A vehicle never heard is unknown", {seen("MASC-03", 0, 0, 200)}, Stop::Unknown, "Keep the first test. There is no report to look at.");
  Mail mine = unwrap(letter("MASC-03", "MASC-04", "CTD_SALINITY", 34.2), "MASC-04");
  check("The value is posted under its own name", mine.name == "CTD_SALINITY" && nearly(mine.value, 34.2), (mine.name.empty() ? "nothing" : mine.name) + " = " + text(mine.value), "Use the variable from the envelope.");
  Mail other = unwrap(letter("MASC-03", "MASC-04", "CTD_SALINITY", 34.2), "MASC-05");
  check("A message for someone else is not posted", other.name.empty(), other.name.empty() ? "nothing posted" : other.name + " posted", "Compare m.to with me, and return Mail() if they differ.");
}
`,
    },
  },
  {
    id: 'bridge',
    will: 'You’ll find out why a variable never appears on shore, using what each side recorded.',
    matters: 'This matters because a missing route and a misspelt name look the same from the shore. Both are silence.',
    minutes: '15–20',
    needs: ['b6', 'masc-041', 'l9'],
    success: 'Your function tells apart a working bridge, a variable never published, a wrong name and a missing route.',
    watch: 'In the remap on the command line, which name comes first, the old one or the new one?',
    after: 'The video changes the name on purpose in ROS 2. You’ll look for a name that was changed by mistake in a MOOS bridge.',
    explain: [
      'A history is a list of messages that a community recorded. Each has a time, a name and a value. The time is when the vehicle sent it, and the bridge keeps it.',
      'Suppose the shore asks for NAV_DEPTH and sees nothing. Work through the possible causes in order, from the vehicle to the shore.',
      'First, did the vehicle publish NAV_DEPTH at all? If not, the bridge is not to blame. Second, did any reach the shore under that name? One is enough to show the route works. A radio link can lose the rest.',
      'Third, did it arrive under another name? Look for a shore message with the same time and the same value. If Nautilus sent NAV_DEPTH 12.4 at 30 s and the shore has NAV_Depth 12.4 at 30 s, the route changed the name. Names are case-sensitive, so the shore app ignores it.',
      'Two different variables can hold the same value at the same time. Skip any shore name that the vehicle also publishes, because that message is there in its own right.',
      'If nothing matches, there is no route.',
    ],
    predict: {
      ask: 'Nautilus sent CTD_TEMP six times. The shore’s history has it twice, under the right name. What is the best diagnosis?',
      choices: [
        { text: 'There is no route', why: 'Two arrived, so a route exists. With no route you would see none.' },
        { text: 'The route works and the link is losing messages', right: true, why: 'Yes. One arrival under the right name proves the route and the name.' },
        { text: 'The name is mismatched', why: 'A wrong name is wrong every time. Two arrived under the right one.' },
      ],
    },
    steps: [
      'Press Run. Compare the two histories with the diagnosis for each variable. Only some are right.',
      'Return "not published" if the vehicle never sent the name, and "working" if the shore has it.',
      'Look for the same time and value under another name, and return "arrives as" followed by that name.',
      'Submit. It uses histories you have not seen, with lost messages.',
    ],
    hints: [
      'sent already holds every message the vehicle sent with this name. An empty list counts as false, so `if not sent:` works.',
      'For the wrong name you need two loops. Take each message in sent and compare it with each message in shore.',
      '`if s["time"] == m["time"] and s["value"] == m["value"] and s["name"] not in published: return "arrives as " + s["name"]`',
    ],
    cause: { text: 'If a working variable is called a wrong name, test for the right name before you search for others. For reading dictionaries, go back to', lesson: 'masc-041' },
    gained: 'You can now find which link in the chain has gone silent, without guessing.',
    task: {
      kind: 'code',
      file: 'silent.py',
      starter: py`# A message looks like {"time": 30, "name": "NAV_DEPTH", "value": 12.4}.
# time is when the vehicle sent it. The bridge does not change it.

def diagnose(name, vehicle, shore):
    """Why the shore sees or does not see name. vehicle and shore are lists of messages.

    Returns "not published", "working", "arrives as X" or "no route".
    """
    sent = [m for m in vehicle if m["name"] == name]
    published = [m["name"] for m in vehicle]
    if sent:
        return "working"
    return "no route"
`,
      solution: py`# A message looks like {"time": 30, "name": "NAV_DEPTH", "value": 12.4}.
# time is when the vehicle sent it. The bridge does not change it.

def diagnose(name, vehicle, shore):
    """Why the shore sees or does not see name. vehicle and shore are lists of messages.

    Returns "not published", "working", "arrives as X" or "no route".
    """
    sent = [m for m in vehicle if m["name"] == name]
    published = [m["name"] for m in vehicle]
    if not sent:
        return "not published"
    for s in shore:
        if s["name"] == name:
            return "working"
    for m in sent:
        for s in shore:
            if s["time"] == m["time"] and s["value"] == m["value"] and s["name"] not in published:
                return "arrives as " + s["name"]
    return "no route"
`,
      harness: py`from check import *

diagnose = load('silent.py')['diagnose']


class Dice:
    """A small generator with a fixed seed, so every computer gets the same run."""
    def __init__(self, seed):
        self.s = seed

    def next(self):
        self.s = (self.s * 1664525 + 1013904223) % 2 ** 32
        return (self.s >> 8) / 2 ** 24


def message(time, name, value):
    return {'time': time, 'name': name, 'value': value}


def cross(vehicle, routes, loss, seed):
    """A simple teaching model of a bridge. routes gives the name each variable has on shore."""
    dice = Dice(seed)
    return [message(m['time'], routes[m['name']], m['value']) for m in vehicle if dice.next() >= loss and m['name'] in routes]


def table(title, history):
    print(title)
    for name in sorted({m['name'] for m in history}):
        print('  ', name, [m['value'] for m in history if m['name'] == name])


vehicle = []
for i in range(6):
    vehicle += [message(10 * i, 'CTD_TEMP', round(14 + 0.1 * i, 1)), message(10 * i, 'CTD_SALINITY', 35.1), message(10 * i, 'NAV_DEPTH', 12 + i)]
shore = cross(vehicle, {'CTD_TEMP': 'CTD_TEMP', 'NAV_DEPTH': 'NAV_Depth'}, 0.5, 3)
table('Nautilus sent', vehicle)
table('The shore received', shore)
for name in ('CTD_TEMP', 'CTD_SALINITY', 'NAV_DEPTH', 'FRONT_FOUND'):
    print(f'{name}: {attempt(lambda: diagnose(name, vehicle, shore))}')
if submitting():
    dive = []
    for i in range(8):
        dive += [message(5 * i, 'OXYGEN', 210 - i), message(5 * i, 'NAV_SPEED', 1.5), message(5 * i, 'DESIRED_SPEED', 1.5), message(5 * i, 'TURBIDITY', 0), message(5 * i, 'NAV_HEADING', 90 + i)]
    land = cross(dive, {'OXYGEN': 'OXYGEN', 'DESIRED_SPEED': 'DESIRED_SPEED', 'NAV_HEADING': 'NAV_HDG', 'TURBIDITY': 'turbidity'}, 0.4, 11)
    ask = lambda name, a=dive, b=land: attempt(lambda: diagnose(name, a, b))
    expect('A route that loses messages still works', ask('OXYGEN'), 'working', 'One arrival under the right name is enough.')
    expect('A changed name is found', ask('NAV_HEADING'), 'arrives as NAV_HDG', 'Look on shore for the same time and the same value.')
    expect('Capital letters matter', ask('TURBIDITY'), 'arrives as turbidity', 'These two names are different to MOOS. Do not change the case before comparing.')
    expect('Another variable with the same value is not a match', ask('NAV_SPEED'), 'no route', 'The vehicle publishes DESIRED_SPEED itself. Skip names that are in published.')
    expect('A variable never sent is not the bridge', ask('CTD_TEMP'), 'not published', 'If sent is empty, look at the vehicle first.')
    expect('The same value at another time is not a match', ask('DEPTH', [message(0, 'DEPTH', 9), message(5, 'DEPTH', 8)], [message(3, 'ALTITUDE', 9), message(5, 'ALTITUDE', 30)]), 'no route', 'Time and value must both match.')
    expect('An empty shore history means no route', ask('OXYGEN', dive, []), 'no route', 'Nothing arrived under any name.')
`,
    },
  },
  {
    id: 'paths',
    will: 'You’ll share survey points between two vehicles, then choose the order in which each one visits its own.',
    matters: 'This matters because who visits a point and when it is visited are two decisions, and mixing them hides mistakes in both.',
    minutes: '20–25',
    needs: ['l2', 'masc-030', 'masc-031'],
    success: 'Every point goes to the nearer start, every vehicle visits its points once, and its route is no longer than nearest-first.',
    watch: 'What does the problem ask you to choose, and when are approximate answers used instead of exact ones?',
    after: 'The video has one salesman who returns to the start. You have two vehicles, so first decide whose points they are. They do not have to return here.',
    explain: [
      'Assigning decides which vehicle gets a point. Here each point goes to the vehicle that starts nearest to it. If two are equally near, the first one takes it. The start positions come from the mission plan, so both vehicles can work this out before launch.',
      'Ordering decides when a vehicle visits the points it already has. It must never add a point or lose one.',
      'Nearest-first is a quick way to order them. From where you are, go to the nearest point you have not visited, and repeat.',
      'It is fast but not always the shortest. From 0 m, with points at 3 m east, 5 m west and 13 m east, nearest-first goes 3, then back 8, then 18. That is 29 m. Going west first takes 5 + 18 = 23 m. You may use a better method if you know one.',
      'If you keep the two parts separate, you can test them separately. A wrong assignment cannot be repaired by a clever order.',
      '`mine.erase(mine.begin() + next);` removes item number next from a vector. Use it once a point has been visited.',
    ],
    predict: {
      ask: 'You improve the order of Nautilus’s visits. What happens to the companion’s list of points?',
      choices: [
        { text: 'It gets shorter', why: 'Points would only move between vehicles if you changed the assignment.' },
        { text: 'Nothing', right: true, why: 'Yes. Ordering only rearranges the points a vehicle already has.' },
        { text: 'It has to be worked out again', why: 'The companion’s points depend on the start positions, and those have not changed.' },
      ],
    },
    steps: [
      'Press Run. The chart shows Nautilus’s route over the ground. Count how often it crosses the area.',
      'Make `assign` choose the start nearest to each point. Run again and look at the route.',
      'Make `visitOrder` go to the nearest remaining point each time, starting from start.',
      'Submit. It uses new points, ties and an empty list.',
    ],
    hints: [
      'Both functions need the same idea. Keep the best place number so far, and replace it when you find something nearer.',
      'In `visitOrder`, repeat while mine is not empty. Find the nearest, add it to order, move start to that point, then erase it from mine.',
      '`if (distance(points[mine[i]], start) < distance(points[mine[next]], start)) { next = i; }` with next starting at 0.',
    ],
    cause: { text: 'If a tie goes to the second vehicle, you used <= where you need <. For straight-line distance, go back to', lesson: 'l2' },
    gained: 'Nautilus and its companion can now split a survey and each plan a sensible route.',
    task: {
      kind: 'code',
      file: 'share_points.cpp',
      plot: { x: 'East, m', y: 'North, m', lines: ['Nautilus’s route'] },
      starter: cc`#include <cmath>
#include <vector>

struct Place {
  double east = 0;    // metres
  double north = 0;   // metres
};

double distance(Place a, Place b) {
  return std::hypot(a.east - b.east, a.north - b.north);
}

// The vehicle number for each point. starts has one place for each vehicle.
std::vector<int> assign(std::vector<Place> points, std::vector<Place> starts) {
  std::vector<int> owner;
  for (int i = 0; i < (int)points.size(); i++) {
    int best = i % starts.size();   // takes turns
    owner.push_back(best);
  }
  return owner;
}

// mine holds the numbers of one vehicle's points. Returns them in visiting order.
std::vector<int> visitOrder(std::vector<int> mine, std::vector<Place> points, Place start) {
  std::vector<int> order;
  for (int i = 0; i < (int)mine.size(); i++) {
    order.push_back(mine[i]);
  }
  return order;
}
`,
      solution: cc`#include <cmath>
#include <vector>

struct Place {
  double east = 0;    // metres
  double north = 0;   // metres
};

double distance(Place a, Place b) {
  return std::hypot(a.east - b.east, a.north - b.north);
}

// The vehicle number for each point. starts has one place for each vehicle.
std::vector<int> assign(std::vector<Place> points, std::vector<Place> starts) {
  std::vector<int> owner;
  for (int i = 0; i < (int)points.size(); i++) {
    int best = 0;
    for (int v = 1; v < (int)starts.size(); v++) {
      if (distance(points[i], starts[v]) < distance(points[i], starts[best])) {
        best = v;
      }
    }
    owner.push_back(best);
  }
  return owner;
}

// mine holds the numbers of one vehicle's points. Returns them in visiting order.
std::vector<int> visitOrder(std::vector<int> mine, std::vector<Place> points, Place start) {
  std::vector<int> order;
  while (!mine.empty()) {
    int next = 0;
    for (int i = 1; i < (int)mine.size(); i++) {
      if (distance(points[mine[i]], start) < distance(points[mine[next]], start)) {
        next = i;
      }
    }
    order.push_back(mine[next]);
    start = points[mine[next]];
    mine.erase(mine.begin() + next);
  }
  return order;
}
`,
      harness: cc`#include "check.hpp"
#include "share_points.cpp"

// A small generator with a fixed seed, so every computer gets the same points.
struct Dice {
  unsigned s;
  double next() { s = s * 1664525u + 1013904223u; return (s >> 8) / 16777216.0; }
};
static Place at(double east, double north) {
  Place p;
  p.east = east;
  p.north = north;
  return p;
}
static std::vector<Place> scatter(unsigned seed, int n, double size) {
  Dice dice{seed};
  std::vector<Place> all;
  for (int i = 0; i < n; ++i) {
    double e = std::round(dice.next() * size - size / 2), m = std::round(dice.next() * size - size / 2);
    all.push_back(at(e, m));
  }
  return all;
}
static bool real(int i, const std::vector<Place>& points) { return i >= 0 && i < (int)points.size(); }
static double length(const std::vector<int>& order, const std::vector<Place>& points, Place from) {
  double sum = 0;
  for (int i : order) {
    if (!real(i, points)) return NAN;
    sum += std::hypot(points[i].east - from.east, points[i].north - from.north);
    from = points[i];
  }
  return sum;
}
static std::vector<int> share(const std::vector<int>& owner, int v) {
  std::vector<int> mine;
  for (size_t i = 0; i < owner.size(); ++i) if (owner[i] == v) mine.push_back(i);
  return mine;
}
static bool same(const std::vector<int>& a, const std::vector<int>& b) {
  if (a.size() != b.size()) return false;
  for (int x : a) {
    int left = 0, right = 0;
    for (int y : a) left += x == y;
    for (int y : b) right += x == y;
    if (left != right) return false;
  }
  return true;
}
// Nearest-first, written again here so your answer has something to be compared with.
static double greedy(std::vector<int> left, const std::vector<Place>& points, Place from) {
  double sum = 0;
  while (!left.empty()) {
    size_t k = 0;
    double best = 1e18;
    for (size_t i = 0; i < left.size(); ++i) {
      double d = std::hypot(points[left[i]].east - from.east, points[left[i]].north - from.north);
      if (d < best) { best = d; k = i; }
    }
    sum += best;
    from = points[left[k]];
    left.erase(left.begin() + k);
  }
  return sum;
}
static std::string list(const std::vector<int>& v) {
  std::string s;
  for (int i : v) s += (s.empty() ? "" : " ") + masc::text(i);
  return s.empty() ? "none" : s;
}
int main() {
  using namespace masc;
  std::vector<Place> points = scatter(5, 20, 200), starts = {at(-100, 0), at(100, 0)};
  std::vector<int> owner = assign(points, starts);
  double total = 0, first = 0;
  for (int v = 0; v < 2; ++v) {
    std::vector<int> order = visitOrder(share(owner, v), points, starts[v]);
    double far = length(order, points, starts[v]);
    total += far;
    std::cout << (v ? "MASC-02 visits " : "Nautilus visits ") << list(order) << "\n  " << std::round(far) << " m\n";
    if (v == 0) {
      first = far;
      notes.lines.push_back("@row|-100|0");
      for (int i : order) if (real(i, points)) notes.lines.push_back("@row|" + text(points[i].east) + '|' + text(points[i].north));
    }
  }
  say("Nautilus travels " + text(std::round(first)) + " m. Both vehicles together travel " + text(std::round(total)) + " m.");
  if (!submitting()) return 0;
  std::vector<int> got = assign({at(10, 0), at(70, 5), at(-40, 90), at(50, 80)}, {at(0, 0), at(80, 0), at(0, 100)});
  check("Each point goes to the nearest start", got == std::vector<int>({0, 1, 2, 2}), list(got) + ", expected 0 1 2 2", "Compare the distance to every start and keep the smallest.");
  got = assign({at(0, 30), at(0, -7)}, {at(-50, 0), at(50, 0)});
  check("A tie goes to the first vehicle", got == std::vector<int>({0, 0}), list(got) + ", expected 0 0", "Change vehicle only when the new one is strictly nearer.");
  std::vector<Place> line = {at(13, 0), at(3, 0), at(-5, 0), at(0, 400)};
  got = visitOrder({0, 1, 2}, line, at(0, 0));
  check("A short route is found", same(got, {0, 1, 2}) && length(got, line, at(0, 0)) <= 29.01, list(got) + ", " + text(length(got, line, at(0, 0))) + " m", "Nearest-first gives 29 m here. Measure from where the vehicle is now, not always from the start.");
  std::vector<Place> sea = scatter(91, 30, 400);
  std::vector<Place> ports = {at(-60, -200), at(90, 180)};
  for (int v = 0; v < 2; ++v) {
    std::vector<int> mine;
    for (int i = 0; i < 30; ++i) if ((std::hypot(sea[i].east + 60, sea[i].north + 200) <= std::hypot(sea[i].east - 90, sea[i].north - 180)) == (v == 0)) mine.push_back(i);
    std::vector<int> order = visitOrder(mine, sea, ports[v]);
    std::string who = v ? "MASC-02" : "Nautilus";
    check(who + " visits each of its points once", same(order, mine), text(order.size()) + " visits for " + text(mine.size()) + " points", "Ordering must not add, lose or repeat a point.");
    double far = length(order, sea, ports[v]), limit = greedy(mine, sea, ports[v]);
    check(who + " takes a sensible route", far <= limit + 0.01, text(std::round(far)) + " m, nearest-first takes " + text(std::round(limit)) + " m", "After each visit, measure from the point you have reached.");
  }
  check("No points means no visits", visitOrder({}, sea, at(0, 0)).empty() && assign({}, ports).empty(), "empty lists", "An empty list should give an empty list.");
}
`,
    },
  },
  {
    id: 'replan',
    will: 'You’ll find which survey points were really missed and decide which vehicle goes back for them.',
    matters: 'This matters because a plan says where a vehicle meant to go, and only its log says where it went.',
    minutes: '20–25',
    needs: ['paths', 'masc-034', 'l7'],
    success: 'A point is done only if a logged position came within 5 m of it, and missed points go to a vehicle that is still reporting.',
    watch: 'Watch the vehicles and their tasks. Can you see a task move from one vehicle to another during the clip?',
    after: 'The clip comes from research on teams of different robots on long missions. You have two vehicles, and you’ll work from their position logs.',
    explain: [
      'Finishing a plan is not the same as visiting every point. A current can push Nautilus wide of a point, and the helm may count it as passed and carry on. A vehicle can also stop early.',
      'A visit log is a list of fixes. Each fix has the vehicle, the time and its position. A point counts as visited if any fix, from either vehicle, is within close metres of it. With close at 5 m, a fix 3 m east and 4 m north of the point is exactly 5 m away and counts.',
      'The log has limits. If fixes are far apart, a vehicle could pass over a point between two of them. Here they are 5 m apart, so a pass over the point always leaves one close enough, even if some are lost.',
      'Next, decide who goes back. Compare each vehicle’s newest fix. Rows can arrive late, so the last row is not always the newest. Compare the times.',
      'A vehicle that has said nothing for 60 s may have surfaced or failed. Do not give it work. If nobody is left, return -1 and leave the point for the next survey.',
    ],
    predict: {
      ask: 'The plan had 12 points. Both vehicles report that their plan is finished. How many points were visited?',
      choices: [
        { text: '12', why: 'That is what was planned. A vehicle can finish its plan and still have passed 9 m from a point.' },
        { text: 'You can’t tell until you check the fixes', right: true, why: 'Yes. Only a position close to a point shows that it was visited.' },
        { text: '6 each', why: 'That is how the plan was shared. It says nothing about what happened.' },
      ],
    },
    steps: [
      'Press Run. MASC-02 stopped halfway. Compare that with the list of missed points.',
      'In `missed`, test every point against every fix, and keep the ones with no fix close enough.',
      'In `newestFix`, compare times. In `whoGoes`, pass over a vehicle whose newest fix is older than silent.',
      'Submit. It uses late rows, a silent vehicle and an empty log.',
    ],
    hints: [
      'In `missed`, start each point with `bool visited = false;` and set it to true inside the loop over the log.',
      'In `newestFix`, replace newest only if it is still -1 or this row has a later time.',
      '`if (newest >= 0 && now - log[newest].time <= silent) {` goes around the part of `whoGoes` that measures the distance.',
    ],
    cause: { text: 'If a silent vehicle still gets work, its age is not tested before its distance. For choosing the nearest, go back to', lesson: 'paths' },
    gained: 'Your two vehicles can now repair a survey from what really happened.',
    task: {
      kind: 'code',
      file: 'replan.cpp',
      starter: cc`#include <cmath>
#include <vector>

struct Point {
  double east = 0;    // metres
  double north = 0;   // metres
};

// One row of the visit log.
struct Fix {
  int vehicle = 0;
  double time = 0;    // seconds
  double east = 0;    // metres
  double north = 0;   // metres
};

// The numbers of the points that no fix came within close metres of.
std::vector<int> missed(std::vector<Point> points, std::vector<Fix> log, double close) {
  std::vector<int> left;
  // Assumes each fix is one visit.
  for (int i = (int)log.size(); i < (int)points.size(); i++) {
    left.push_back(i);
  }
  return left;
}

// The place in the log of this vehicle's newest fix, or -1.
int newestFix(std::vector<Fix> log, int vehicle) {
  int newest = -1;
  for (int i = 0; i < (int)log.size(); i++) {
    if (log[i].vehicle == vehicle) {
      newest = i;
    }
  }
  return newest;
}

// The nearest vehicle heard from in the last silent seconds, or -1.
int whoGoes(Point p, std::vector<Fix> log, int vehicles, double now, double silent) {
  int best = -1;
  double bestRange = 0;
  for (int v = 0; v < vehicles; v++) {
    int newest = newestFix(log, v);
    if (newest >= 0) {
      double range = std::hypot(log[newest].east - p.east, log[newest].north - p.north);
      if (best < 0 || range < bestRange) {
        best = v;
        bestRange = range;
      }
    }
  }
  return best;
}
`,
      solution: cc`#include <cmath>
#include <vector>

struct Point {
  double east = 0;    // metres
  double north = 0;   // metres
};

// One row of the visit log.
struct Fix {
  int vehicle = 0;
  double time = 0;    // seconds
  double east = 0;    // metres
  double north = 0;   // metres
};

// The numbers of the points that no fix came within close metres of.
std::vector<int> missed(std::vector<Point> points, std::vector<Fix> log, double close) {
  std::vector<int> left;
  for (int i = 0; i < (int)points.size(); i++) {
    bool visited = false;
    for (int k = 0; k < (int)log.size(); k++) {
      if (std::hypot(log[k].east - points[i].east, log[k].north - points[i].north) <= close) {
        visited = true;
      }
    }
    if (!visited) {
      left.push_back(i);
    }
  }
  return left;
}

// The place in the log of this vehicle's newest fix, or -1.
int newestFix(std::vector<Fix> log, int vehicle) {
  int newest = -1;
  for (int i = 0; i < (int)log.size(); i++) {
    if (log[i].vehicle == vehicle && (newest < 0 || log[i].time > log[newest].time)) {
      newest = i;
    }
  }
  return newest;
}

// The nearest vehicle heard from in the last silent seconds, or -1.
int whoGoes(Point p, std::vector<Fix> log, int vehicles, double now, double silent) {
  int best = -1;
  double bestRange = 0;
  for (int v = 0; v < vehicles; v++) {
    int newest = newestFix(log, v);
    if (newest >= 0 && now - log[newest].time <= silent) {
      double range = std::hypot(log[newest].east - p.east, log[newest].north - p.north);
      if (best < 0 || range < bestRange) {
        best = v;
        bestRange = range;
      }
    }
  }
  return best;
}
`,
      harness: cc`#include "check.hpp"
#include "replan.cpp"

// A small generator with a fixed seed, so every computer gets the same log.
struct Dice {
  unsigned s;
  double next() { s = s * 1664525u + 1013904223u; return (s >> 8) / 16777216.0; }
};
static Point at(double east, double north) {
  Point p;
  p.east = east;
  p.north = north;
  return p;
}
static Fix fix(int vehicle, double time, double east, double north) {
  Fix f;
  f.vehicle = vehicle;
  f.time = time;
  f.east = east;
  f.north = north;
  return f;
}
static std::string list(const std::vector<int>& v) {
  std::string s;
  for (int i : v) s += (s.empty() ? "" : " ") + masc::text(i);
  return s.empty() ? "none" : s;
}
int main() {
  using namespace masc;
  // A simple teaching model. Two lanes 60 m apart with a point every 20 m, at 1 m/s.
  // A current pushes Nautilus 9 m wide at point 3. MASC-02 stops at 50 m and goes quiet.
  std::vector<Point> points;
  for (int i = 0; i < 12; ++i) points.push_back(at(20 * (i % 6), i < 6 ? 0 : 60));
  std::vector<Fix> log, late;
  Dice dice{21};
  for (int m = 0; m <= 100; m += 5) for (int v = 0; v < 2; ++v) {
    if (v == 1 && m > 50) continue;
    Fix f = fix(v, m, m, v ? 60 : m > 45 && m < 75 ? -9 : 0);
    if (dice.next() < 0.15) continue;   // lost on the way
    (dice.next() < 0.15 ? late : log).push_back(f);
  }
  log.insert(log.end(), late.begin(), late.end());
  std::vector<int> left = missed(points, log, 5);
  std::cout << "12 points planned, " << log.size() << " fixes reached the shore\nMissed points: " << list(left) << '\n';
  for (int i : left) {
    int who = i >= 0 && i < 12 ? whoGoes(points[i], log, 2, 125, 60) : -1;
    std::cout << "  point " << i << " goes to " << (who == 0 ? "Nautilus" : who == 1 ? "MASC-02, last heard 75 s ago" : "nobody") << '\n';
  }
  if (!submitting()) return 0;
  auto find = [](const std::string& name, std::vector<Point> p, std::vector<Fix> l, std::vector<int> want, const std::string& advice) {
    std::vector<int> got = missed(p, l, 5);
    check(name, got == want, "missed " + list(got) + ", expected " + list(want), advice);
  };
  find("Finds the points each vehicle missed", points, log, {3, 9, 10, 11}, "Measure from each point to every fix. Nautilus passed 9 m from point 3.");
  find("Visits can come in any order", {at(0, 0), at(50, 0), at(-50, 20)}, {fix(0, 1, -50, 21), fix(1, 2, 49, 0)}, {0}, "The number of fixes does not tell you which points were reached. Use positions.");
  find("Exactly 5 m away counts", {at(10, 10), at(-10, -10)}, {fix(0, 1, 13, 14), fix(0, 2, -13, -14.1)}, {1}, "The first fix is 5 m from its point and the second is 5.1 m away. Use <=.");
  find("An empty log leaves every point", {at(0, 0), at(5, 5)}, {}, {0, 1}, "With no fixes, nothing has been visited.");
  std::vector<Fix> mixed = {fix(1, 90, 30, 0), fix(0, 100, 0, 0), fix(0, 80, 90, 0), fix(1, 60, -80, 0)};
  int row0 = newestFix(mixed, 0), row1 = newestFix(mixed, 1);
  check("Late rows do not move a vehicle back", row0 == 1 && row1 == 0, "newest rows " + text(row0) + " and " + text(row1) + ", expected 1 and 0", "Compare the times. Do not rely on the order of the rows.");
  check("An unheard vehicle has no fix", newestFix(mixed, 5) == -1, text(newestFix(mixed, 5)), "Start at -1 and change it only when the vehicle matches.");
  auto who = [&](const std::string& name, Point p, double now, int want, const std::string& advice) {
    int got = whoGoes(p, mixed, 2, now, 60);
    check(name, got == want, "vehicle " + text(got) + ", expected " + text(want), advice);
  };
  who("The nearest vehicle goes", at(40, 0), 105, 1, "Vehicle 1 is at 30 m and vehicle 0 is at 0 m. Use each one's newest fix.");
  who("A silent vehicle gets no work", at(40, 0), 155, 0, "Vehicle 1 was last heard 65 s ago. Test the age before the distance.");
  who("Exactly 60 s is still in touch", at(40, 0), 150, 1, "Silent means more than 60 s. Use <= for the ones you keep.");
  who("Nobody left gives -1", at(40, 0), 400, -1, "If every vehicle is silent, leave best at -1.");
}
`,
    },
  },
  {
    id: 'l10',
    will: 'You’ll work out how far apart survey tracks should be from what the sensor can see.',
    matters: 'This matters because tracks too far apart leave gaps, and tracks too close waste the battery.',
    minutes: '15–20',
    needs: ['masc-051', 'masc-029', 'paths'],
    success: 'The tracks cover the whole area with the overlap you asked for, using no more tracks than needed.',
    watch: 'If a drone holds its height and the ground rises, what happens to each photo and to the overlap?',
    after: 'The video plans photos from a drone. Nautilus looks down at the seabed with a sonar or camera, and the geometry is the same.',
    explain: [
      'A downward sensor sees a strip of seabed called the swath. Its width depends on the altitude, which is the height above the seabed, and on the beam angle from edge to edge.',
      'Half the beam makes a right triangle with the seabed. So half the swath is altitude times the tangent of half the angle. At 10 m with a 90° beam, half the swath is 10 × tan 45° = 10 m, and the whole swath is 20 m. This assumes a flat seabed and a level vehicle.',
      '`std::tan` needs radians. Multiply degrees by 3.14159265 and divide by 180.',
      'Overlap is the part of the swath that the next track sees again. It covers small steering errors. With 25% overlap and a 20 m swath, 5 m is shared, so the tracks are 15 m apart.',
      'Put the first track half a swath in from the edge, because half the sensor’s view is on each side. Then keep adding tracks until the last one sees the far edge.',
      'Flying lower shows more detail and narrows the swath, so you need more tracks.',
    ],
    equation: ['w=2h\\tan\\frac{\\theta}{2},\\qquad s=w(1-o)', 'Swath w equals twice the altitude h times the tangent of half the beam angle theta. Track spacing s equals the swath times one minus the overlap o.'],
    predict: {
      ask: 'The swath is 20 m and you want 25% overlap. How far apart are the tracks?',
      choices: [
        { text: '20 m', why: 'That puts the strips edge to edge with no overlap. One small steering error leaves a gap.' },
        { text: '15 m', right: true, why: 'Yes. A quarter of 20 m is shared, so each track moves 15 m along.' },
        { text: '25 m', why: 'That adds the overlap instead of taking it away. It leaves 5 m unseen between strips.' },
      ],
    },
    steps: [
      'Press Run. The survey asks for 25% overlap. Compare that with the share in the caption, and note how many tracks it takes.',
      'Fill in `swath` using half the beam angle in radians.',
      'In `tracks`, start half a swath in, and make the spacing allow for the overlap.',
      'Submit. It uses other altitudes, beams and widths.',
    ],
    hints: [
      'The starter’s swath is the altitude. That is right only for one beam angle.',
      'Spacing is the swath times `(1 - overlap)`. A track at `at` can see as far as `at + swathWidth / 2`.',
      '`return 2 * altitude * std::tan(angle / 2 * 3.14159265 / 180);` and `double at = swathWidth / 2;`',
    ],
    cause: { text: 'If the swath is wildly wrong, the angle is in degrees or was not halved. Go back to', lesson: 'masc-051' },
    gained: 'Nautilus can now cover an area with no gaps and no wasted tracks.',
    task: {
      kind: 'code',
      file: 'coverage.cpp',
      plot: { x: 'Metres across the area', y: 'Number of passes', lines: ['Passes that see it', 'One pass'] },
      starter: cc`#include <cmath>
#include <vector>

// Width of seabed the sensor sees, in metres. altitude is the height above the
// seabed in metres. angle is the full beam, in degrees.
double swath(double altitude, double angle) {
  return altitude;
}

// Where each track goes, in metres from the near edge of an area width metres wide.
// overlap is a share of the swath, from 0 up to but not including 1.
std::vector<double> tracks(double width, double swathWidth, double overlap) {
  std::vector<double> lines;
  double spacing = swathWidth;
  double at = 0;
  lines.push_back(at);
  while (at + swathWidth / 2 < width) {
    at = at + spacing;
    lines.push_back(at);
  }
  return lines;
}
`,
      solution: cc`#include <cmath>
#include <vector>

// Width of seabed the sensor sees, in metres. altitude is the height above the
// seabed in metres. angle is the full beam, in degrees.
double swath(double altitude, double angle) {
  return 2 * altitude * std::tan(angle / 2 * 3.14159265 / 180);
}

// Where each track goes, in metres from the near edge of an area width metres wide.
// overlap is a share of the swath, from 0 up to but not including 1.
std::vector<double> tracks(double width, double swathWidth, double overlap) {
  std::vector<double> lines;
  double spacing = swathWidth * (1 - overlap);
  double at = swathWidth / 2;
  lines.push_back(at);
  while (at + swathWidth / 2 < width) {
    at = at + spacing;
    lines.push_back(at);
  }
  return lines;
}
`,
      harness: cc`#include "check.hpp"
#include "coverage.cpp"

static int passes(const std::vector<double>& lines, double wide, double x) {
  int n = 0;
  for (double at : lines) n += std::fabs(at - x) <= wide / 2 + 1e-9;
  return n;
}
static double tenth(double v) { return std::round(v * 10) / 10; }
// Measures a pattern over the area, using the true width of the sensor's view.
struct Result { double unseen = 0, least = 1e9; };
static Result measure(const std::vector<double>& lines, double wide, double width) {
  Result r;
  for (int i = 0; i * 0.1 <= width; ++i) if (!passes(lines, wide, i * 0.1)) r.unseen += 0.1;
  for (size_t i = 1; i < lines.size(); ++i) r.least = std::min(r.least, 1 - std::fabs(lines[i] - lines[i - 1]) / wide);
  return r;
}
int main() {
  using namespace masc;
  // 12 m above the seabed with an 80 degree beam. True view 2 x 12 x tan 40 degrees.
  const double truth = 20.1384;
  double mine = swath(12, 80);
  std::vector<double> lines = tracks(100, mine, 0.25);
  Result seen = measure(lines, truth, 100);
  for (int x = 0; x <= 100; ++x) row(x, passes(lines, truth, x), 1);
  std::cout << "Your swath: " << tenth(mine) << " m\nTracks at:";
  for (double at : lines) std::cout << ' ' << tenth(at);
  std::cout << " m\n";
  say(text(lines.size()) + " tracks. " + (seen.unseen > 0.05 ? text(tenth(seen.unseen)) + " m of the area is never seen." : "Every part of the area is seen.") + (lines.size() > 1 ? " Neighbours share at least " + text(std::round(100 * seen.least)) + "% of the swath." : ""));
  if (!submitting()) return 0;
  expect("Swath at 10 m with a 90 degree beam", swath(10, 90), 20, " m", "Half the beam is 45 degrees, and its tangent is 1. Remember both sides.");
  expect("Swath at 5 m with a 60 degree beam", swath(5, 60), 5.7735, " m", "Halve the angle, change it to radians, then take the tangent.");
  expect("Swath at zero altitude", swath(0, 60), 0, " m", "Touching the seabed, the sensor sees no width.");
  struct Case { const char* name; double width, wide, overlap; int most; };
  // most is worked out by hand: 1 + the gaps needed after the first swath, rounded up.
  for (Case c : {Case{"wide area", 124, 20, 0.25, 8}, Case{"half overlap", 47, 12, 0.5, 7}, Case{"no overlap", 99, 10, 0, 10}}) {
    std::vector<double> t = tracks(c.width, c.wide, c.overlap);
    Result r = measure(t, c.wide, c.width);
    std::string name = c.name;
    check("Every part is seen, " + name, r.unseen < 0.05, text(tenth(r.unseen)) + " m unseen", "The first track sees half a swath each side. Keep adding tracks until the far edge is seen.");
    check("Neighbours overlap enough, " + name, t.size() > 1 && r.least >= c.overlap - 0.001, text(t.size() > 1 ? std::round(100 * r.least) : 0) + "% shared, wanted " + text(100 * c.overlap) + "%", "Spacing is the swath times one minus the overlap.");
    check("No wasted tracks, " + name, (int)t.size() <= c.most, text(t.size()) + " tracks, " + text(c.most) + " are enough", "Start half a swath in from the edge and stop when the far edge is seen.");
  }
  std::vector<double> narrow = tracks(6, 20, 0.2);
  check("A narrow area needs one track", narrow.size() == 1 && measure(narrow, 20, 6).unseen < 0.05, text(narrow.size()) + (narrow.size() == 1 ? " track" : " tracks"), "One swath already covers it, so do not add another.");
}
`,
    },
  },
  {
    id: 'share',
    will: 'You’ll join the logs of two vehicles and count every observation once.',
    matters: 'This matters because a reading that was passed on twice looks like extra evidence when it is the same evidence again.',
    minutes: '15–20',
    needs: ['masc-041', 'masc-044', 'l9'],
    success: 'Each observation appears once, two vehicles measuring at the same moment still count as two, and both logs are unchanged.',
    watch: 'This clip introduces a research group and does not explain how to join logs. What kinds of vehicle can you see that might share measurements?',
    after: 'There is no clip for this lesson yet. You’ll do one job every team of robots needs, which is joining two logs without counting anything twice.',
    explain: [
      'Nautilus and its companion each keep a log. They also send each other copies of what they measure. So Nautilus’s log holds its own readings and some of the companion’s, and the other way round.',
      'If you put the two logs end to end, the shared readings appear twice. Say one vehicle measured 14 °C and 14 °C, and a 17 °C reading was sent twice. The mean should be 15 °C. Counting the copy makes it 15.5 °C.',
      'To know a copy when you see one, give each observation an identity that never changes. Here it has two parts, source and number. The source is the vehicle that took the reading. The number counts its readings from 1.',
      'Both parts matter. MASC-01 and MASC-02 each have a reading number 7. Time and temperature are not safe either. Two vehicles can measure 14.2 °C at the same second, and that is two real observations.',
      'In Python, `(row["source"], row["number"])` is a pair. A pair can be a dictionary key, so each identity can hold one row.',
      'A copy can lose its value on the way and arrive as None. If one copy has a value, keep that one.',
    ],
    predict: {
      ask: 'At 40 s both vehicles read 14.2 °C. The log has a row from MASC-01 and a row from MASC-02. How many observations is that?',
      choices: [
        { text: 'One, because the time and value match', why: 'Two sensors took two readings. They agree, and that is useful evidence.' },
        { text: 'Two', right: true, why: 'Yes. The sources differ, so these are separate measurements.' },
        { text: 'You can’t tell', why: 'The source and number tell you. A copy would have both the same.' },
      ],
    },
    steps: [
      'Press Run. Compare the number of rows with the number of readings really taken.',
      'In `merge`, build a dictionary with one row for each identity.',
      'If the row you kept has no temperature and a later copy does, replace it.',
      'Submit. It also checks that swapping the two logs gives the same mean.',
    ],
    hints: [
      'Loop over `ours + theirs`. Before storing a row, ask whether its key is already in the dictionary.',
      '`key = (row["source"], row["number"])` makes the identity.',
      '`if key not in kept or kept[key]["temperature"] is None: kept[key] = row`, and at the end `return list(kept.values())`',
    ],
    cause: { text: 'If one vehicle’s readings vanish, your key uses only the number. For marking repeats in one log, go back to', lesson: 'masc-044' },
    gained: 'You can now combine what both vehicles saw and trust the count.',
    task: {
      kind: 'code',
      file: 'combine.py',
      starter: py`# A row looks like {"source": "MASC-01", "number": 7, "time": 40, "temperature": 14.2}.
# source is the vehicle that took the reading. A damaged temperature is None.

def merge(ours, theirs):
    """Every observation from both logs, once each."""
    return ours + theirs


def summary(ours, theirs):
    """How many good readings there are, and their mean."""
    values = [r["temperature"] for r in merge(ours, theirs) if r["temperature"] is not None]
    if not values:
        return {"count": 0, "mean": None}
    return {"count": len(values), "mean": sum(values) / len(values)}
`,
      solution: py`# A row looks like {"source": "MASC-01", "number": 7, "time": 40, "temperature": 14.2}.
# source is the vehicle that took the reading. A damaged temperature is None.

def merge(ours, theirs):
    """Every observation from both logs, once each."""
    kept = {}
    for row in ours + theirs:
        key = (row["source"], row["number"])
        if key not in kept or kept[key]["temperature"] is None:
            kept[key] = row
    return list(kept.values())


def summary(ours, theirs):
    """How many good readings there are, and their mean."""
    values = [r["temperature"] for r in merge(ours, theirs) if r["temperature"] is not None]
    if not values:
        return {"count": 0, "mean": None}
    return {"count": len(values), "mean": sum(values) / len(values)}
`,
      harness: py`import copy
from check import *

mine = load('combine.py')
merge, summary = mine['merge'], mine['summary']


def r(source, number, time, temperature):
    return {'source': source, 'number': number, 'time': time, 'temperature': temperature}


def ids(rows):
    return sorted(([x['source'], x['number'], x['temperature']] for x in rows), key=str)


# Each vehicle takes 12 readings. MASC-02 is in the warm patch and sends most of its readings to Nautilus.
a = [r('MASC-01', i + 1, 10 * i, 14.0) for i in range(12)]
b = [r('MASC-02', i + 1, 10 * i, 16.0) for i in range(12)]
ours, theirs = a + b[3:], b + a[:2]
got = attempt(lambda: summary(ours, theirs))
print(f'Nautilus has {len(ours)} rows and MASC-02 has {len(theirs)}. They took 24 readings.')
print('After joining:', got)
if submitting():
    def ask(x, y):
        return attempt(lambda: ids(merge(x, y)))
    expect('The tank logs give 24 readings', got.get('count') if isinstance(got, dict) else got, 24, 'Shared rows are still there twice. Keep one row for each source and number.')
    expect('The mean is not pulled by copies', got.get('mean') if isinstance(got, dict) else got, 15, 'Each reading should count once in the mean.', ' C')
    expect('A shared reading is kept once', ask([r('A', 1, 0, 9.5), r('B', 4, 3, 9.1)], [r('B', 4, 3, 9.1)]), [['A', 1, 9.5], ['B', 4, 9.1]], 'Use a dictionary whose key is the source and number.')
    expect('The same number from two vehicles is two readings', ask([r('A', 7, 50, 12.0)], [r('B', 7, 61, 13.0)]), [['A', 7, 12.0], ['B', 7, 13.0]], 'Put the source in the key as well as the number.')
    expect('Two vehicles that agree are two readings', ask([r('A', 3, 40, 14.2)], [r('B', 5, 40, 14.2)]), [['A', 3, 14.2], ['B', 5, 14.2]], 'Do not compare times or temperatures. Use the identity.')
    expect('A repeat inside one log is kept once', ask([r('A', 1, 0, -1.5), r('A', 1, 0, -1.5), r('A', 2, 1, 0.0)], []), [['A', 1, -1.5], ['A', 2, 0.0]], 'Check rows from both logs in the same way.')
    good, bad = r('B', 2, 9, 11.0), r('B', 2, 9, None)
    expect('A good copy replaces a damaged one', [ask([bad], [good]), ask([good], [bad])], [[['B', 2, 11.0]], [['B', 2, 11.0]]], 'If the kept row has temperature None, let the next copy replace it.')
    x, y = [r('A', 1, 0, 10.0), r('B', 1, 0, 12.0)], [r('B', 1, 0, 12.0), r('B', 2, 5, 17.0)]
    before = copy.deepcopy([x, y])
    expect('Either order gives the same mean', [attempt(lambda: summary(x, y)['mean']), attempt(lambda: summary(y, x)['mean'])], [13, 13], 'Three readings, 10, 12 and 17, whichever log comes first.')
    expect('Both logs are unchanged', [x, y] == before, True, 'Build a new collection. Do not remove rows from the logs.')
    expect('Two empty logs give no mean', attempt(lambda: summary([], [])), {'count': 0, 'mean': None}, 'With no rows, merge should return an empty list.')
`,
    },
  },
  {
    id: 'masc-165',
    will: 'You’ll let Nautilus finish the survey when its companion has to go home early.',
    matters: 'This matters because the companion may leave halfway along a track, and its last message may be lost.',
    minutes: '20–25',
    needs: ['replan', 'l10', 'masc-153'],
    success: 'Nautilus starts where the companion was last known to have finished, takes every later track, and leaves a working companion alone.',
    watch: 'Which two kinds of uncertainty does the speaker say a robot team has to cope with?',
    after: 'The talk is about teams that must keep working when information is missing or false. Here nobody lies, but messages are late and some are lost.',
    explain: [
      'The companion surveys its tracks in order, starting at track 0. Every 20 s it sends a progress message with the track it is on and how many metres of it are done. If its battery runs low it sends one more, with returning set to true.',
      'Nautilus knows only these messages. They can arrive late or never, so use the one with the latest sent time. The last one in the list may be older.',
      'If the newest message says track 2 is done as far as 30 m, then tracks 0 and 1 are finished. Nautilus takes track 2 from 30 m to its end, then every later track from 0. Starting at track 3 would leave 170 m of a 200 m track unsurveyed.',
      'When should it take over? If the newest message says returning, do it now. If that message was lost, Nautilus hears nothing. More than 120 s of silence is treated as returning.',
      'This choice repeats some water. The companion may have gone further than its last message said. A repeat costs a little battery. A gap costs data.',
      '`jobs.push_back({t, 0});` adds a Job with track t and from 0.',
    ],
    predict: {
      ask: 'The newest message says track 1 is done as far as 160 m of 200 m, and the companion is returning. What does Nautilus take first?',
      choices: [
        { text: 'Track 2 from the start', why: 'That skips the last 40 m of track 1. Nobody would survey it.' },
        { text: 'Track 1 from 160 m', right: true, why: 'Yes. Finish the incomplete track, then go on to the next.' },
        { text: 'Track 1 from the start', why: 'The first 160 m is done. Repeating it uses battery for nothing.' },
      ],
    },
    steps: [
      'Press Run. The chart counts passes along all four tracks. Find the part nobody surveys.',
      'In `newest`, use the sent time instead of the order of arrival.',
      'In `takeOver`, begin with the unfinished part of the track it was on.',
      'Return no jobs while the companion is still working. Submit.',
    ],
    hints: [
      'For `newest`, keep the place of the best message so far and replace it when another was sent later.',
      'The unfinished track needs a job only if its metres are less than its length.',
      '`bool gone = heard[last].returning || now - heard[last].sent > 120;` and if it is not gone, return the empty list.',
    ],
    cause: { text: 'If Nautilus takes over while the companion is working, check both reasons for leaving. For silence on a link, go back to', lesson: 'masc-153' },
    gained: 'Nautilus can now complete a shared survey even when its companion disappears.',
    task: {
      kind: 'code',
      file: 'handover.cpp',
      plot: { x: 'Metres along all four tracks', y: 'Number of passes', lines: ['Passes', 'One pass'] },
      starter: cc`#include <vector>

// A message from the companion about its own survey.
struct Progress {
  double sent = 0;          // seconds
  int track = 0;            // the track it is on. Earlier tracks are finished.
  double metres = 0;        // how much of this track is done
  bool returning = false;   // true if it is going home
};

// Part of a track for Nautilus to survey, from this many metres to the end.
struct Job {
  int track = 0;
  double from = 0;
};

// The place of the message that was sent last, or -1 if there are none.
int newest(std::vector<Progress> heard) {
  return (int)heard.size() - 1;
}

// What Nautilus takes over. lengths has the length of each track in metres.
std::vector<Job> takeOver(std::vector<double> lengths, std::vector<Progress> heard, double now) {
  std::vector<Job> jobs;
  int last = newest(heard);
  if (last < 0) {
    return jobs;
  }
  for (int t = heard[last].track + 1; t < (int)lengths.size(); t++) {
    jobs.push_back({t, 0});
  }
  return jobs;
}
`,
      solution: cc`#include <vector>

// A message from the companion about its own survey.
struct Progress {
  double sent = 0;          // seconds
  int track = 0;            // the track it is on. Earlier tracks are finished.
  double metres = 0;        // how much of this track is done
  bool returning = false;   // true if it is going home
};

// Part of a track for Nautilus to survey, from this many metres to the end.
struct Job {
  int track = 0;
  double from = 0;
};

// The place of the message that was sent last, or -1 if there are none.
int newest(std::vector<Progress> heard) {
  int best = -1;
  for (int i = 0; i < (int)heard.size(); i++) {
    if (best < 0 || heard[i].sent > heard[best].sent) {
      best = i;
    }
  }
  return best;
}

// What Nautilus takes over. lengths has the length of each track in metres.
std::vector<Job> takeOver(std::vector<double> lengths, std::vector<Progress> heard, double now) {
  std::vector<Job> jobs;
  int last = newest(heard);
  if (last < 0) {
    return jobs;
  }
  bool gone = heard[last].returning || now - heard[last].sent > 120;
  if (!gone) {
    return jobs;
  }
  int track = heard[last].track;
  if (heard[last].metres < lengths[track]) {
    jobs.push_back({track, heard[last].metres});
  }
  for (int t = track + 1; t < (int)lengths.size(); t++) {
    jobs.push_back({t, 0});
  }
  return jobs;
}
`,
      harness: cc`#include "check.hpp"
#include "handover.cpp"

// A small generator with a fixed seed, so every computer gets the same link.
struct Dice {
  unsigned s;
  double next() { s = s * 1664525u + 1013904223u; return (s >> 8) / 16777216.0; }
};
static Progress note(double sent, int track, double metres, bool returning) {
  Progress p;
  p.sent = sent;
  p.track = track;
  p.metres = metres;
  p.returning = returning;
  return p;
}
static std::string tell(const std::vector<Job>& jobs) {
  std::string s;
  for (auto& j : jobs) s += (s.empty() ? "" : ", ") + ("track " + masc::text(j.track)) + " from " + masc::text(j.from) + " m";
  return s.empty() ? "no jobs" : s;
}
// A simple teaching model. The companion surveys at 1.5 m/s and turns for home after done metres.
// It sends progress every 20 s. Some messages are lost and some arrive late.
struct Trip { std::vector<Progress> heard; double left; };
static Trip sail(unsigned seed, double done, bool lastOneArrives) {
  Dice dice{seed};
  struct Post { double arrives; Progress p; };
  std::vector<Post> air;
  for (int t = 0; 1.5 * t < done; t += 20) {
    int track = 1.5 * t / 200;
    bool lost = t > 0 && dice.next() < 0.3;
    double delay = dice.next() < 0.3 ? 50 : 2;
    if (!lost) air.push_back({t + delay, note(t, track, 1.5 * t - 200 * track, false)});
  }
  int track = done / 200;
  double left = done / 1.5;
  if (lastOneArrives) air.push_back({left + 1, note(left, track, done - 200 * track, true)});
  Trip trip{{}, left};
  while (!air.empty()) {
    size_t k = 0;
    for (size_t i = 1; i < air.size(); ++i) if (air[i].arrives < air[k].arrives) k = i;
    trip.heard.push_back(air[k].p);
    air.erase(air.begin() + k);
  }
  return trip;
}
static int passes(double x, double done, const std::vector<Job>& jobs) {
  int n = x < done;
  for (auto& j : jobs) n += x >= 200 * j.track + j.from && x < 200 * (j.track + 1);
  return n;
}
struct Cover { double gap = 0, twice = 0; };
static Cover cover(double done, const std::vector<Job>& jobs) {
  Cover c;
  for (int x = 0; x < 800; ++x) {
    int n = passes(x + 0.5, done, jobs);
    c.gap += n == 0;
    c.twice += n > 1;
  }
  return c;
}
int main() {
  using namespace masc;
  const std::vector<double> four = {200, 200, 200, 200};
  // The companion stops 430 m into 800 m of tracks. Its returning message is lost.
  Trip trip = sail(12, 430, false);
  std::vector<Job> jobs = takeOver(four, trip.heard, trip.left + 150);
  std::cout << "Messages as they arrived:\n";
  for (auto& p : trip.heard) std::cout << "  sent " << p.sent << " s, track " << p.track << ", " << p.metres << " m\n";
  std::cout << "Nautilus takes: " << tell(jobs) << '\n';
  for (int x = 0; x < 800; x += 5) row(x, passes(x + 0.5, 430, jobs), 1);
  Cover c = cover(430, jobs);
  say(text(c.gap) + " m is never surveyed and " + text(c.twice) + " m is surveyed twice.");
  if (!submitting()) return 0;
  auto test = [](const std::string& name, std::vector<double> lengths, std::vector<Progress> heard, double now, std::vector<Job> want, const std::string& advice) {
    std::vector<Job> got = takeOver(lengths, heard, now);
    bool ok = got.size() == want.size();
    for (size_t i = 0; ok && i < got.size(); ++i) ok = got[i].track == want[i].track && nearly(got[i].from, want[i].from);
    check(name, ok, tell(got) + ", expected " + tell(want), advice);
  };
  check("Nothing is left unsurveyed", c.gap == 0, text(c.gap) + " m missed", "Start from the metres in the newest message, on the track the companion was on.");
  check("Little is surveyed twice", c.twice <= 60, text(c.twice) + " m twice", "Do not repeat finished tracks or the finished part of a track.");
  Trip other = sail(40, 275, true);
  Cover d = cover(275, takeOver(four, other.heard, other.left + 60));
  check("A clear goodbye leaves no gap and no repeat", d.gap == 0 && d.twice == 0, text(d.gap) + " m missed, " + text(d.twice) + " m twice", "The returning message has the exact place. Use it, even if an older message arrives after it.");
  test("A late message does not undo progress", {150, 90, 120}, {note(300, 2, 40, true), note(200, 1, 10, false)}, 310, {{2, 40}}, "Compare the sent times in newest.");
  test("A finished track is not repeated", {150, 90, 120}, {note(200, 1, 90, true)}, 210, {{2, 0}}, "Add the current track only if metres is less than its length.");
  test("A working companion keeps its tracks", {150, 90, 120}, {note(100, 0, 50, false), note(200, 1, 10, false)}, 230, {}, "It was heard 30 s ago and is not returning. Return no jobs.");
  test("Exactly 120 s of silence is not enough", {150, 90}, {note(200, 1, 10, false)}, 320, {}, "Take over only after more than 120 s.");
  test("More than 120 s of silence is enough", {150, 90}, {note(200, 0, 0, false)}, 321, {{0, 0}, {1, 0}}, "Use the newest message, even though it does not say returning.");
  test("Nothing heard gives no jobs", {150, 90}, {}, 500, {}, "With no message, newest should be -1.");
}
`,
    },
  },
  {
    id: 'competition',
    will: 'You’ll compare two survey strategies fairly and decide whether the difference is real.',
    matters: 'This matters because one strategy can win only because it was given an easier patch of sea.',
    minutes: '20–30',
    needs: ['masc-047', 'masc-118', 'l10', 'share'],
    success: 'Both strategies meet the same seeds, energy and area, rule-breaking runs score 0, and you report the mean difference with its error.',
    watch: 'This clip introduces a speaker and does not compare strategies. Which vehicles, or groups of vehicles, can you see in it?',
    after: 'There is no clip for this lesson yet. You’ll run the kind of fair trial you need before choosing how a group should survey.',
    explain: [
      'A strategy is a rule for where to go. Lines runs parallel tracks. Wander turns at random. The score is how many features a run finds.',
      'Some patches of sea hold 10 features and some hold 50. If the two strategies get different patches, you measure the patches. The seed is the number that sets up a patch. Give both strategies the same seeds, the same energy and the same area. Each seed then makes a pair.',
      'For each pair, take the second score minus the first. Differences of 4, 2, 6 and 0 have a mean of 3.',
      'A run that leaves the area or uses too much energy scores 0. Do not drop it. A strategy could hide its failures that way.',
      'Is a mean of 3 real or luck? The standard error says how far the mean might be off. Divide the standard deviation of the differences by the square root of the number of pairs. Here that is 2.58 ÷ 2 = 1.29. Call the result clear if the mean is more than two standard errors from zero. It is a rule of thumb and is rough for few pairs.',
      '`statistics.stdev(values)` gives the standard deviation. It needs at least two values.',
    ],
    equation: ['e=\\frac{s}{\\sqrt{n}}', 'The standard error e equals the standard deviation s of the differences, divided by the square root of the number of pairs n.'],
    predict: {
      ask: 'Strategy A runs on seeds 1 to 20. Strategy B runs on seeds 21 to 40 and finds more. What have you shown?',
      choices: [
        { text: 'B is better', why: 'B may have had patches with more features in them. Nothing was held the same.' },
        { text: 'Very little, because they surveyed different patches', right: true, why: 'Yes. Run both on the same seeds and compare them pair by pair.' },
        { text: 'A is better, because it came first', why: 'The order of the runs says nothing about the strategy.' },
      ],
    },
    steps: [
      'Press Run. Look at the differences on the chart and the verdict below it.',
      'Give both strategies the same seed. Make a run score 0 if it left the area or used more than the energy allowed.',
      'Work out error, and set clear only when the mean is more than two errors from zero.',
      'Submit. It records the conditions you ask for.',
    ],
    hints: [
      'score needs two tests. `run["inside"]` is True or False, and `run["used"]` is in watt-hours.',
      'With fewer than two differences, error is None and clear is False.',
      '`error = statistics.stdev(differences) / math.sqrt(len(differences))` and `clear = abs(mean) > 2 * error`',
    ],
    cause: { text: 'If a strategy that loses is never clear, you forgot abs around the mean. For fair comparisons, go back to', lesson: 'masc-047' },
    gained: 'You can now choose a survey strategy on evidence, and say how sure you are.',
    task: {
      kind: 'code',
      file: 'paired.py',
      plot: { x: 'Seed', y: 'Extra features found by lines', lines: ['Difference', 'Mean'] },
      extra: {
        'survey.py': py`"""A simple teaching model of a survey. It does not match a real vehicle or a real sea."""
import math


class Dice:
    """A small generator with a fixed seed, so every computer gets the same numbers."""
    def __init__(self, seed):
        self.s = seed * 7919 + 17
        for _ in range(3):
            self.next()

    def next(self):
        self.s = (self.s * 1664525 + 1013904223) % 2 ** 32
        return (self.s >> 8) / 2 ** 24


def trial(strategy, seed, energy, size):
    """One run over a square of size metres. The seed decides where the features are.

    energy is in Wh, at 0.1 Wh for each metre. Features within 10 m of the track are found.
    Returns {"found": number, "used": Wh, "inside": True or False}.
    """
    sea = Dice(seed)
    features = [(sea.next() * size, sea.next() * size) for _ in range(10 + int(sea.next() * 41))]
    turns = Dice(seed + 5000)
    east, north, heading = 15.0, 0.0, 0.0
    found, used, inside = set(), 0.0, True
    while used + 0.5 <= energy:
        if strategy == "lines":
            # North, across 20 m, south, across 20 m.
            lap = (used / 0.1) % (2 * size + 40)
            heading = 0 if lap < size else 90 if lap < size + 20 else 180 if lap < 2 * size + 20 else 90
        elif turns.next() < 0.1:
            heading = turns.next() * 360
        step_east = 5 * math.sin(math.radians(heading))
        step_north = 5 * math.cos(math.radians(heading))
        if strategy != "lines" and not (0 <= east + step_east <= size and 0 <= north + step_north <= size):
            heading = turns.next() * 360
            continue
        east, north, used = east + step_east, north + step_north, used + 0.5
        inside = inside and -0.01 <= east <= size + 0.01 and -0.01 <= north <= size + 0.01
        for i, (e, n) in enumerate(features):
            if math.hypot(e - east, n - north) <= 10:
                found.add(i)
    return {"found": len(found), "used": used, "inside": inside}
`,
      },
      starter: py`import math
import statistics

# trial(strategy, seed, energy, size) runs one survey and returns
# {"found": 12, "used": 95.0, "inside": True}. Energy is in Wh and size in metres.

def score(run, energy):
    """Features found. A run that left the area or used more than energy scores 0."""
    return run["found"]


def compare(trial, first, second, seeds, energy, size):
    """Runs both strategies on every seed. Differences are second minus first."""
    differences = []
    for seed in seeds:
        a = trial(first, seed, energy, size)
        b = trial(second, seed + 100, energy, size)
        differences.append(score(b, energy) - score(a, energy))
    mean = sum(differences) / len(differences)
    error = None
    clear = mean > 0
    return {"differences": differences, "mean": mean, "error": error, "clear": clear}
`,
      solution: py`import math
import statistics

# trial(strategy, seed, energy, size) runs one survey and returns
# {"found": 12, "used": 95.0, "inside": True}. Energy is in Wh and size in metres.

def score(run, energy):
    """Features found. A run that left the area or used more than energy scores 0."""
    if not run["inside"] or run["used"] > energy:
        return 0
    return run["found"]


def compare(trial, first, second, seeds, energy, size):
    """Runs both strategies on every seed. Differences are second minus first."""
    differences = []
    for seed in seeds:
        a = trial(first, seed, energy, size)
        b = trial(second, seed, energy, size)
        differences.append(score(b, energy) - score(a, energy))
    mean = sum(differences) / len(differences)
    error = None
    clear = False
    if len(differences) > 1:
        error = statistics.stdev(differences) / math.sqrt(len(differences))
        clear = abs(mean) > 2 * error
    return {"differences": differences, "mean": mean, "error": error, "clear": clear}
`,
      harness: py`from check import *
from survey import trial

mine = load('paired.py')
compare, score = mine['compare'], mine['score']
seeds = list(range(1, 21))
got = attempt(lambda: compare(trial, 'wander', 'lines', seeds, 100, 200))
if isinstance(got, dict):
    for seed, d in zip(seeds, got['differences']):
        row(seed, d, got['mean'])
    wins = sum(d > 0 for d in got['differences'])
    off = 'no error given' if got['error'] is None else f'standard error {got["error"]:.1f}'
    say(f'Lines finds more on {wins} of {len(got["differences"])} seeds. Mean difference {got["mean"]:.1f}, {off}.')
    print(f'Lines minus wander: mean {got["mean"]:.2f}, {off}, clear: {got["clear"]}')
else:
    print(got)
if submitting():
    def fake(table, asked=None):
        """Stands in for the survey, gives set scores and writes down what it was asked for."""
        def run(strategy, seed, energy, size):
            if asked is not None:
                asked.append((strategy, seed, energy, size))
            found, used, inside = table.get((strategy, seed), (0, 10, True))
            return {'found': found, 'used': used, 'inside': inside}
        return run

    def pairs(*scores):
        return {(s, i + 1): (v, 50, True) for i, p in enumerate(scores) for s, v in zip('AB', p)}

    asked = []
    attempt(lambda: compare(fake({}, asked), 'A', 'B', [3, 8, 21], 80, 150))
    given = {s: sorted(x[1] for x in asked if x[0] == s) for s in 'AB'}
    expect('Both strategies meet the same seeds', given, {'A': [3, 8, 21], 'B': [3, 8, 21]}, 'Pass the same seed to both trials.')
    expect('Both get the same energy and area', sorted({x[2:] for x in asked}), [(80, 150)], 'Pass energy and size through unchanged.')
    four = attempt(lambda: compare(fake(pairs((10, 14), (30, 32), (5, 11), (20, 20))), 'A', 'B', [1, 2, 3, 4], 100, 200))
    key = lambda result, name: result.get(name) if isinstance(result, dict) else result
    expect('Differences are taken pair by pair', key(four, 'differences'), [4, 2, 6, 0], 'Second minus first, on the same seed.')
    expect('The standard error is right', key(four, 'error'), 1.291, 'Divide the standard deviation of the differences by the square root of 4.')
    expect('A mean of 3 is clear here', key(four, 'clear'), True, '3 is more than twice 1.29.')
    level = attempt(lambda: compare(fake(pairs((10, 15), (30, 27), (5, 9), (20, 18))), 'A', 'B', [1, 2, 3, 4], 100, 200))
    expect('A small mean in a wide spread is not clear', [key(level, 'mean'), key(level, 'clear')], [1, False], 'The differences are 5, -3, 4 and -2. Compare the mean with twice the error.')
    worse = attempt(lambda: compare(fake(pairs((14, 10), (32, 30), (11, 5), (22, 20))), 'A', 'B', [1, 2, 3, 4], 100, 200))
    expect('A clear loss is also clear', [key(worse, 'mean'), key(worse, 'clear')], [-3.5, True], 'Use abs(mean), because a difference can be negative.')
    expect('Leaving the area scores 0', attempt(lambda: score({'found': 9, 'used': 50, 'inside': False}, 100)), 0, 'Test run["inside"].')
    expect('Using too much energy scores 0', attempt(lambda: score({'found': 9, 'used': 100.5, 'inside': True}, 100)), 0, 'Compare run["used"] with energy.')
    expect('Using exactly the energy is allowed', attempt(lambda: score({'found': 9, 'used': 100, 'inside': True}, 100)), 9, 'Only more than the limit breaks the rule.')
    one = attempt(lambda: compare(fake(pairs((3, 9))), 'A', 'B', [1], 100, 200))
    expect('One pair is never clear', [key(one, 'mean'), key(one, 'error'), key(one, 'clear')], [6, None, False], 'stdev needs two values. With fewer, leave error at None and clear at False.')
`,
    },
  },
]
