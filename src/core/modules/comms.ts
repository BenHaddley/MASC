// Module 12, Underwater communications. Lessons 148 to 156. Lesson 147, l12, is in lessons.ts.
import type { CoreLesson } from '../lessons.ts'
const cc = String.raw
export const comms: CoreLesson[] = [
  {
    id: 'masc-148',
    will: 'You’ll compare two packet formats by how much useful data each one really delivers.',
    matters: 'This matters because Nautilus can spend more time on packet overhead than on its own measurements.',
    minutes: '10–15',
    needs: ['masc-022', 'masc-034', 'l12'],
    success: 'You get the useful rate for any format, and pick the better one on a slow link and on a fast one.',
    watch: 'Which fields must be sent every time, even with a tiny payload?',
    after: 'The video counts bytes only. An acoustic modem also spends time on a sound before each packet, so your sum needs time as well.',
    explain: [
      'A packet carries payload, the bytes you want, and overhead, the header and checks that get it there. The useful data rate is the payload in bits divided by all the time the packet takes.',
      'On a wired link, overhead is mostly bytes. Under water there is a second cost. Before each packet the modem plays a preamble, a known sound that lets the receiver lock on. Wi-Fi has one too, lasting microseconds. In this model an acoustic one takes a quarter of a second, and it takes that long however small the packet is.',
      'Take 32 bytes of payload with 8 bytes of overhead at 1,000 bits per second. Sending 40 bytes takes 0.32 s, and the preamble makes it 0.57 s. The payload is 256 bits, so the useful rate is 449 bits per second. That is less than half of what the modem claims.',
      'A bigger payload spreads the cost over more data. It is also more likely to be damaged on the way, and you lose more when it is. This lesson leaves damage out.',
      'Watch the division. Payload and overhead are whole numbers, so dividing one by the other throws the fraction away.',
    ],
    equation: [
      'R_{\\rm useful}=\\frac{8P}{8(P+H)/R+t_p}',
      'Useful rate equals 8 times payload P in bytes, divided by the time for payload plus overhead H at R bits per second, plus the preamble time.',
    ],
    predict: {
      ask: 'The modem’s data rate doubles. The preamble still takes 0.25 s. What happens to the useful rate of a small packet?',
      choices: [
        { text: 'It doubles', why: 'Only the time for the bytes is halved. The preamble takes as long as before.' },
        { text: 'It stays the same', why: 'The bytes go out in half the time, so the whole packet is quicker.' },
        { text: 'It rises, but by less than double', right: true, why: 'Yes. The preamble is a fixed time, and a faster modem cannot shorten it.' },
      ],
    },
    steps: [
      'Press Run. Both formats show a useful rate of 0. Look for a division of whole numbers.',
      'Rewrite `usefulRate` as payload bits divided by total time. Include the preamble.',
      'Make `better` compare the two useful rates at the data rate it is given.',
      'Submit. One test has a slow link and one has a fast link, and they have different winners.',
    ],
    hints: [
      'Work out the time first. It has two parts, and both are in seconds.',
      'Start the bits with 8.0, so the sum is done with fractions.',
      '`double seconds = 8.0 * (f.payload + f.overhead) / bps + f.preamble;` then `return 8.0 * f.payload / seconds;`',
    ],
    cause: { text: 'If every rate is 0, two whole numbers are being divided. Go back to', lesson: 'masc-022' },
    gained: 'Nautilus can now choose a packet format by what it delivers.',
    task: {
      kind: 'code',
      file: 'packet.cpp',
      starter: cc`// One way to build a packet.
struct Format {
  int payload;       // bytes of useful data
  int overhead;      // bytes of header and checks
  double preamble;   // seconds of sound before the first byte
};

// Useful bits delivered per second. bps is the modem's data rate in bits per second.
double usefulRate(Format f, double bps) {
  return bps * (f.payload / (f.payload + f.overhead));
}

// Returns 1 if format a delivers at least as much as b at this data rate, or 2 if b is better.
int better(Format a, Format b, double bps) {
  if (a.payload >= b.payload) {
    return 1;
  }
  return 2;
}
`,
      solution: cc`// One way to build a packet.
struct Format {
  int payload;       // bytes of useful data
  int overhead;      // bytes of header and checks
  double preamble;   // seconds of sound before the first byte
};

// Useful bits delivered per second. bps is the modem's data rate in bits per second.
double usefulRate(Format f, double bps) {
  double seconds = 8.0 * (f.payload + f.overhead) / bps + f.preamble;
  return 8.0 * f.payload / seconds;
}

// Returns 1 if format a delivers at least as much as b at this data rate, or 2 if b is better.
int better(Format a, Format b, double bps) {
  if (usefulRate(a, bps) >= usefulRate(b, bps)) {
    return 1;
  }
  return 2;
}
`,
      harness: cc`#include "check.hpp"
#include "packet.cpp"

int main() {
  using namespace masc;
  Format small{32, 8, 0.25}, large{200, 24, 0.25};
  std::cout << "Modem at 1,000 bits per second, preamble 0.25 s\n32 bytes of data, 8 of overhead: " << usefulRate(small, 1000)
            << " useful bits per second\n200 bytes of data, 24 of overhead: " << usefulRate(large, 1000) << " useful bits per second\nBetter format: " << better(small, large, 1000) << '\n';
  if (!submitting()) return 0;
  expect("The small format", usefulRate(small, 1000), 449.123, " bits/s", "256 bits in 0.57 s. Add the preamble to the time for 40 bytes.");
  expect("The large format", usefulRate(large, 1000), 783.546, " bits/s", "1,600 bits in 2.042 s. Overhead bytes take time too.");
  expect("Ethernet sizes with no preamble", usefulRate({1500, 18, 0}, 1000), 988.142, " bits/s", "With no preamble, only the 18 bytes of overhead are lost.");
  expect("No payload means no useful data", usefulRate({0, 20, 0.25}, 1000), 0, " bits/s", "Overhead on its own delivers nothing.");
  Format lean{32, 4, 0.2}, heavy{200, 60, 0.2};
  auto pick = [&](const std::string& name, Format a, Format b, double bps, int want, const std::string& advice) {
    int got = better(a, b, bps);
    check(name, got == want, "chose " + text(got) + ", with " + text(usefulRate(a, bps)) + " against " + text(usefulRate(b, bps)) + " bits/s", advice);
  };
  pick("At 80 bits/s the lean packet wins", lean, heavy, 80, 1, "At this rate the preamble hardly matters and the overhead bytes do. Compare the two useful rates.");
  pick("At 5,000 bits/s the big packet wins", lean, heavy, 5000, 2, "At this rate the preamble is most of the time. Compare the two useful rates.");
  pick("The order does not matter", heavy, lean, 80, 2, "Compare the useful rates, not the payloads.");
}
`,
    },
  },
  {
    id: 'modem',
    will: 'You’ll follow one sample from the moment it is queued until the boat receives it, or does not.',
    matters: 'This matters because a sample can be lost or delayed at any stage, and a log of each stage shows you where.',
    minutes: '15–20',
    needs: ['masc-139', 'masc-140', 'l12'],
    success: 'Your trace shows when a sample was queued, sent and received, and marks one that was too far away as lost.',
    watch: 'Which settings go into the tool, and what does it work out against distance?',
    after: 'The video uses signal over noise to draw a coverage map. You’ll use it to decide whether one packet arrives.',
    explain: [
      'Goby is open-source C++ software for acoustic networks on vehicles. It splits the job into stages. An encoder packs the message into a few bytes. A queue holds it. A scheduler, called the MAC, decides when Nautilus may send. A driver hands the bytes to the modem. The receiver undoes each stage. This page does not run Goby. You’ll write a small model of the same stages.',
      'Nautilus may start sending only when its slot opens, here every 10 s. A sample ready at 3 s waits until 10 s. `std::ceil` rounds up to a whole number, so `std::ceil(ready / 10) * 10` is the next opening.',
      'After that, add airtime and travel time. 125 bytes at 1,000 bits per second is 1 s. 1,500 m at 1,500 m/s is another 1 s. The sample is received at 12 s.',
      'It arrives only if it stands 10 dB or more above the noise. The model gives the signal 170 dB re 1 µPa at 1 m, spreads it as a sphere, and puts the noise at 90 dB on the same scale.',
      'On Ethernet, sent and received are almost the same moment. Here they are seconds apart, and a packet that was sent may never be received. Log them separately.',
    ],
    equation: [
      't_{\\rm received}=10\\left\\lceil\\frac{t_{\\rm queued}}{10}\\right\\rceil+\\frac{8B}{R}+\\frac{d}{c}',
      'Received time equals the next slot opening, plus airtime for B bytes at R bits per second, plus distance d over sound speed c.',
    ],
    predict: {
      ask: 'Your log says the modem sent the packet at 10 s. What does that tell you about the boat?',
      choices: [
        { text: 'Nothing yet', right: true, why: 'Yes. Only a receipt from the far end tells you that it arrived.' },
        { text: 'The boat has the sample', why: 'Sent means the sound left Nautilus. It still has to cross the water and stand above the noise.' },
        { text: 'The boat will have it in 1 second', why: 'That is the travel time if it arrives. It may be too weak to hear.' },
      ],
    },
    steps: [
      'Press Run. Compare the sent time with the 10 second slots, then look at what the log says about the boat 9 km away.',
      'Make `sent` the next slot opening.',
      'Add the travel time to `received`.',
      'Set `received` only when the margin is 10 dB or more. Submit.',
    ],
    hints: [
      'A sample ready exactly when the slot opens does not wait. Rounding up handles that.',
      'received starts at −1, which means lost. Change it only inside an if.',
      '`t.sent = std::ceil(ready / slotEvery) * slotEvery;` then `if (margin(range) >= 10) { t.received = t.sent + 8.0 * bytes / bps + range / 1500; }`',
    ],
    cause: { text: 'If the received time is early by about a second, the travel time is missing. For the parts of a link delay, go back to', lesson: 'l12' },
    gained: 'Nautilus can now keep a log that shows where each sample went.',
    task: {
      kind: 'code',
      file: 'trace.cpp',
      starter: cc`#include <cmath>

const double slotEvery = 10;   // Nautilus may start sending at 0, 10, 20 s and so on
const double bps = 1000;       // modem data rate, bits per second

// What happened to one sample. Times are in seconds since launch.
struct Trace {
  double queued = 0;
  double sent = 0;
  double received = -1;   // -1 means it never arrived
};

// How far the signal stands above the noise at this range in metres, in dB.
double margin(double range) {
  return 170 - 20 * std::log10(range) - 90;
}

// Follows a sample that is ready at this time. It needs a margin of 10 dB or more.
Trace follow(double ready, int bytes, double range) {
  Trace t;
  t.queued = ready;
  t.sent = ready;
  t.received = t.sent + 8.0 * bytes / bps;
  return t;
}
`,
      solution: cc`#include <cmath>

const double slotEvery = 10;   // Nautilus may start sending at 0, 10, 20 s and so on
const double bps = 1000;       // modem data rate, bits per second

// What happened to one sample. Times are in seconds since launch.
struct Trace {
  double queued = 0;
  double sent = 0;
  double received = -1;   // -1 means it never arrived
};

// How far the signal stands above the noise at this range in metres, in dB.
double margin(double range) {
  return 170 - 20 * std::log10(range) - 90;
}

// Follows a sample that is ready at this time. It needs a margin of 10 dB or more.
Trace follow(double ready, int bytes, double range) {
  Trace t;
  t.queued = ready;
  t.sent = std::ceil(ready / slotEvery) * slotEvery;
  if (margin(range) >= 10) {
    t.received = t.sent + 8.0 * bytes / bps + range / 1500;
  }
  return t;
}
`,
      harness: cc`#include "check.hpp"
#include "trace.cpp"

static std::string got(const Trace& t) {
  return t.received < 0 ? "lost on the way" : "received at " + masc::text(t.received) + " s";
}
int main() {
  using namespace masc;
  // A simple teaching model. Real modems also lose packets to echoes and to movement.
  for (double range : {1500.0, 9000.0}) {
    Trace t = follow(3, 125, range);
    std::cout << "125 bytes to a boat " << range << " m away\n  queued at " << t.queued << " s\n  sent at " << t.sent << " s\n  " << got(t) << '\n';
  }
  if (!submitting()) return 0;
  Trace a = follow(3, 125, 1500);
  expect("The queue time is kept", a.queued, 3, " s", "Store ready in t.queued.");
  expect("It waits for the next slot", a.sent, 10, " s", "Round ready up to the next multiple of 10.");
  expect("It arrives after airtime and travel", a.received, 12, " s", "Add range divided by 1,500 to the airtime.");
  expect("A slot opening now is used", follow(20, 125, 1500).sent, 20, " s", "A sample ready at 20 s does not have to wait until 30.");
  expect("Ready at launch", follow(0, 25, 750).received, 0.7, " s", "Sent at 0, then 0.2 s of airtime and 0.5 s of travel.");
  expect("A longer range still in reach", follow(41, 50, 3000).received, 52.4, " s", "The margin at 3,000 m is 10.5 dB, which is enough.");
  Trace lost = follow(5, 50, 9000);
  check("Too far away is lost", lost.received == -1, got(lost), "The margin at 9,000 m is under 1 dB. Leave received at -1.");
  expect("A lost packet was still sent", lost.sent, 10, " s", "Nautilus cannot tell that it will be lost, so sent is set as usual.");
}
`,
    },
  },
  {
    id: 'l13',
    will: 'You’ll pack a CTD reading into a small whole number, unpack it, and measure what was lost.',
    matters: 'This matters because Nautilus can send six packed readings in the airtime of one full one.',
    minutes: '15–20',
    needs: ['masc-022', 'masc-034', 'masc-148'],
    success: 'Any reading in range comes back within half a step, and a reading outside the range is refused.',
    watch: 'This clip has no English captions, so go by the pictures. What equipment can you see that could measure temperature, salt or depth?',
    after: 'The clip is from a CSIRO research ship. Your task is what comes after a measurement, which is getting it into very few bits.',
    explain: [
      'A CTD measures conductivity, temperature and depth. Conductivity is how well the water carries electricity, and it gives you the salinity. In memory each value is a double of 64 bits.',
      'You can send far less if you agree on two things first. One is the range, from the lowest value to the highest. The other is the step, the smallest difference you care about. Then number the steps from 0 and send only the number. Both ends must use the same range and step.',
      'Take temperature from −5 to 30 °C in steps of 0.1. That is 351 levels, and 9 bits can number 512. A reading of 14.27 is 192.7 steps above −5. Round to 193. Unpacked, it is 193 × 0.1 − 5 = 14.3. You lost 0.03 °C.',
      'Rounding to the nearest step loses at most half a step. Casting to int cuts the fraction off and can lose a whole one. `std::round` rounds properly.',
      'Refuse a reading outside the range. If you trim it to the edge, a broken sensor looks like real water. Packing in radio works the same way, but there you can often afford spare bits. Here one byte can cost 8 ms or more of airtime.',
    ],
    equation: [
      'n=\\operatorname{round}\\left(\\frac{x-L}{q}\\right)\\qquad x\'=L+nq',
      'Code n is the value x minus the lowest value L, divided by the step q, then rounded. Unpacked, the value is L plus n times q.',
    ],
    predict: {
      ask: 'The step is 0.5 m. What is the most a depth can change when it is packed with rounding and then unpacked?',
      choices: [
        { text: '0.5 m', why: 'That is what you can lose by cutting the fraction off. Rounding goes to the nearer step.' },
        { text: '0.25 m', right: true, why: 'Yes. No value is more than half a step from the nearest one.' },
        { text: 'Nothing', why: 'Only values exactly on a step come back unchanged.' },
      ],
    },
    steps: [
      'Press Run. Compare each reading with what comes back. −1.8 °C comes back as 3.2 °C, so look at where the range starts.',
      'Make `decode` add the lowest value back.',
      'Make `encode` round to the nearest step.',
      'Write `precisionLost` by packing and unpacking the value. Submit.',
    ],
    hints: [
      'encode takes the lowest value away. decode has to undo that.',
      '`(int)std::round(...)` rounds first and then makes an int. `std::fabs` gives a difference with no sign.',
      '`return f.low + code * f.step;` and `return std::fabs(value - decode(encode(value, f), f));`',
    ],
    cause: { text: 'If a few readings lose almost a whole step, the cast is cutting the fraction off. Go back to', lesson: 'masc-022' },
    gained: 'Nautilus can now send a CTD reading in 30 bits instead of 192.',
    task: {
      kind: 'code',
      file: 'ctd.cpp',
      starter: cc`#include <cmath>

// How one measurement is packed. All three use the unit of the measurement.
struct Field {
  double low;    // smallest value allowed
  double high;   // largest value allowed
  double step;   // smallest difference we keep
};

// How many bits it takes to number every level.
int bitsFor(Field f) {
  double levels = std::round((f.high - f.low) / f.step) + 1;
  return (int)std::ceil(std::log2(levels));
}

// Packs a value into a whole number from 0 up. Returns -1 if it is outside the range.
int encode(double value, Field f) {
  if (value < f.low || value > f.high) {
    return -1;
  }
  return (int)((value - f.low) / f.step);
}

// Turns the whole number back into a measurement.
double decode(int code, Field f) {
  return code * f.step;
}

// How far a value moves when it is packed and unpacked. Never negative.
double precisionLost(double value, Field f) {
  return 0;
}
`,
      solution: cc`#include <cmath>

// How one measurement is packed. All three use the unit of the measurement.
struct Field {
  double low;    // smallest value allowed
  double high;   // largest value allowed
  double step;   // smallest difference we keep
};

// How many bits it takes to number every level.
int bitsFor(Field f) {
  double levels = std::round((f.high - f.low) / f.step) + 1;
  return (int)std::ceil(std::log2(levels));
}

// Packs a value into a whole number from 0 up. Returns -1 if it is outside the range.
int encode(double value, Field f) {
  if (value < f.low || value > f.high) {
    return -1;
  }
  return (int)std::round((value - f.low) / f.step);
}

// Turns the whole number back into a measurement.
double decode(int code, Field f) {
  return f.low + code * f.step;
}

// How far a value moves when it is packed and unpacked. Never negative.
double precisionLost(double value, Field f) {
  return std::fabs(value - decode(encode(value, f), f));
}
`,
      harness: cc`#include "check.hpp"
#include "ctd.cpp"

int main() {
  using namespace masc;
  const Field temperature{-5, 30, 0.1}, salinity{0, 40, 0.05}, depth{0, 1000, 0.5};
  auto trip = [](const std::string& name, double v, Field f, const std::string& unit) {
    int code = encode(v, f);
    std::cout << name << ' ' << v << unit << " packs to " << code << " in " << bitsFor(f) << " bits and comes back as " << decode(code, f) << unit << '\n';
  };
  trip("Temperature", 4.27, temperature, " C");
  trip("Temperature", -1.8, temperature, " C");
  trip("Salinity", 34.88, salinity, "");
  trip("Depth", 412.3, depth, " m");
  std::cout << "Whole record: " << bitsFor(temperature) + bitsFor(salinity) + bitsFor(depth) << " bits instead of 192\n";
  if (!submitting()) return 0;
  auto code = [](const std::string& name, double v, Field f, int want, const std::string& advice) {
    int got = encode(v, f);
    check(name, got == want, text(v) + " packs to " + text(got) + ", expected " + text(want), advice);
  };
  code("Rounds to the nearest step", 14.27, temperature, 193, "192.7 steps should become 193. A cast on its own cuts the fraction off.");
  code("The lowest value is code 0", -5, temperature, 0, "Count the steps from the low end of the range.");
  code("The highest value fits", 30, temperature, 350, "35 degrees at 10 steps each is 350.");
  code("Too warm is refused", 30.5, temperature, -1, "Return -1 outside the range. Do not trim it to the edge.");
  code("Too cold is refused", -5.2, temperature, -1, "Return -1 outside the range. Do not trim it to the edge.");
  expect("Code 30 is below zero", decode(30, temperature), -2, " C", "30 steps of 0.1 above -5. Add the low end back.");
  expect("A depth comes back", decode(encode(412.3, depth), depth), 412.5, " m", "The nearest half metre to 412.3 is 412.5.");
  expect("Lost on 14.27 C", precisionLost(14.27, temperature) * 1000, 30, " thousandths of a degree", "Pack it, unpack it and compare it with the original.");
  double worst = 0;
  for (int i = 0; i <= 2692; ++i) worst = std::fmax(worst, std::fabs(-5 + 0.013 * i - decode(encode(-5 + 0.013 * i, temperature), temperature)));
  check("Never loses more than half a step", worst <= 0.05 + 1e-9, "the worst of 2,693 readings moved " + text(worst) + " C, limit 0.05 C", "Round to the nearest step, and add the low end back.");
}
`,
    },
  },
  {
    id: 'codec',
    will: 'You’ll give common readings short codes and rare ones long codes, then see when that pays.',
    matters: 'This matters because most readings in calm water repeat the one before, and Nautilus should not pay full price for them.',
    minutes: '15–20',
    needs: ['masc-029', 'masc-030', 'l13'],
    success: 'Ten steady readings take 22 bits instead of 90, and ten readings across a front take 108.',
    watch: 'Why does the presenter say it is fine for some letters to take more than 8 bits?',
    after: 'The video counts letters and builds a code from them. Your code is fixed in advance, so there is no tree to send.',
    explain: [
      'The last lesson gave every temperature 9 bits. That is safe, and it is wasteful when most readings are the same as the one before.',
      'A variable-length code gives short patterns to common things and long patterns to rare ones. Here you code the change since the last reading, in steps of 0.1 °C. No change is `0`, one bit. Up one step is `100` and down one is `101`. Anything else is `11` and then the whole 9-bit reading, which is 11 bits.',
      'No pattern is the start of another, so the receiver always knows where each one ends.',
      'Take ten steady readings with two small changes. The first costs 9 bits, seven repeats cost 7 and the two changes cost 6. That is 22 bits, not 90. In a front, where the temperature jumps every time, ten readings cost 9 + 9 × 11 = 108. There the plain code wins.',
      'There is a risk as well. Each change needs the reading before it. Compression over TCP can assume nothing is missing. Here packets do get lost, so every packet starts again with a full reading.',
    ],
    predict: {
      ask: 'The temperature code goes from 200 to 199. How many bits does that change take?',
      choices: [
        { text: '3', right: true, why: 'Yes. Down one step is the pattern 101.' },
        { text: '11', why: 'That is for a change of two steps or more. One step down is common, so it has a short code.' },
        { text: '9', why: 'That is the plain code, which sends the whole reading each time.' },
      ],
    },
    steps: [
      'Press Run. The two lines lie on top of each other, because the starter pays 9 bits for everything.',
      'Make `bitsFor` return 1, 3 or 11.',
      'In `totalBits`, charge 9 bits for the first reading and then the cost of each change.',
      'Find the front on the chart, where your line is steeper than the plain one. Submit.',
    ],
    hints: [
      'The input to `bitsFor` is a change, not a reading. It can be negative.',
      'The change at place i is `readings[i] - readings[i - 1]`, so that loop starts at 1.',
      'In `totalBits`: `if (readings.empty()) { return 0; } int bits = 9;` and then `for (int i = 1; i < (int)readings.size(); i++)`.',
    ],
    cause: { text: 'If the empty list fails or one reading is missed, look at where the loop starts. Go back to', lesson: 'masc-029' },
    gained: 'Nautilus can now send long stretches of calm water for about a quarter of the bits.',
    task: {
      kind: 'code',
      file: 'coding.cpp',
      plot: { x: 'Readings sent', y: 'Bits used', lines: ['Your code', '9 bits each'] },
      starter: cc`#include <vector>

// Bits needed for a change, in steps of 0.1 C since the reading before.
// No change: 1 bit. Up or down one step: 3 bits. Anything else: 11 bits.
int bitsFor(int change) {
  return 9;
}

// Bits needed for a whole packet of readings. Each one is a code from 0 to 350.
// The first reading is sent in full, in 9 bits. An empty packet needs 0.
int totalBits(const std::vector<int>& readings) {
  int bits = 0;
  for (int i = 0; i < (int)readings.size(); i++) {
    bits += bitsFor(readings[i]);
  }
  return bits;
}
`,
      solution: cc`#include <vector>

// Bits needed for a change, in steps of 0.1 C since the reading before.
// No change: 1 bit. Up or down one step: 3 bits. Anything else: 11 bits.
int bitsFor(int change) {
  if (change == 0) {
    return 1;
  }
  if (change == 1 || change == -1) {
    return 3;
  }
  return 11;
}

// Bits needed for a whole packet of readings. Each one is a code from 0 to 350.
// The first reading is sent in full, in 9 bits. An empty packet needs 0.
int totalBits(const std::vector<int>& readings) {
  if (readings.empty()) {
    return 0;
  }
  int bits = 9;
  for (int i = 1; i < (int)readings.size(); i++) {
    bits += bitsFor(readings[i] - readings[i - 1]);
  }
  return bits;
}
`,
      harness: cc`#include "check.hpp"
#include "coding.cpp"

int main() {
  using namespace masc;
  // A made-up transect: calm water, a front between readings 30 and 42, then calm water again.
  std::vector<int> transect;
  int code = 212;
  for (int i = 0; i < 72; ++i) {
    if (i >= 30 && i < 42) code -= 4 + i % 3;
    else if (i % 9 == 4) code += 1;
    else if (i % 9 == 7) code -= 1;
    transect.push_back(code);
  }
  std::vector<int> sent;
  row(0, totalBits(sent), 0);
  for (int c : transect) {
    sent.push_back(c);
    row(sent.size(), totalBits(sent), 9 * sent.size());
  }
  int all = totalBits(transect);
  std::string words = "72 readings take " + text(all) + " bits with your code and 648 bits at 9 bits each.";
  std::cout << words << "\nBits for no change: " << bitsFor(0) << "\nBits for up one step: " << bitsFor(1) << "\nBits for down six steps: " << bitsFor(-6) << '\n';
  say(words);
  if (!submitting()) return 0;
  auto bits = [](const std::string& name, int got, int want, const std::string& advice) {
    check(name, got == want, text(got) + " bits, expected " + text(want), advice);
  };
  bits("No change", bitsFor(0), 1, "The most common case gets the shortest code.");
  bits("Up one step", bitsFor(1), 3, "The pattern is 100.");
  bits("Down one step", bitsFor(-1), 3, "The pattern is 101. Test for -1 as well as 1.");
  check("Bigger changes", bitsFor(2) == 11 && bitsFor(-40) == 11, text(bitsFor(2)) + " and " + text(bitsFor(-40)) + " bits, expected 11 and 11", "Two bits to say a full reading follows, then 9 bits for the reading.");
  bits("Ten steady readings", totalBits({200, 200, 200, 201, 201, 200, 200, 200, 200, 200}), 22, "9 for the first, 7 for seven repeats and 6 for two small changes.");
  bits("Ten readings across a front", totalBits({200, 195, 188, 180, 171, 160, 152, 147, 143, 140}), 108, "9 for the first and 11 for each of nine jumps. Rare values cost more than the plain 90.");
  bits("One reading", totalBits({200}), 9, "The first reading is sent in full.");
  bits("An empty packet", totalBits({}), 0, "With no readings there is nothing to send. Check for that first.");
}
`,
    },
  },
  {
    id: 'goby',
    will: 'You’ll draw when packets reach Nautilus and find the ones that land on top of each other.',
    matters: 'This matters because two packets sent at different times can still collide at Nautilus.',
    minutes: '15–20',
    needs: ['masc-034', 'l12', 'modem'],
    success: 'The diagram shows each packet at its arrival time, finds the one real collision, and gives a slot length that prevents it.',
    watch: 'What does the speaker say about guard time, and why should it be kept short?',
    after: 'The video is about mobile phones, where signals cross a cell in microseconds. Under water the travel time is often the longest part of a slot.',
    explain: [
      'Time division means the senders take turns. Each one has a slot, and nobody else sends in it. On radio you can nearly treat sending and arriving as the same moment, so turns that do not overlap when sent do not overlap when received.',
      'Sound breaks that rule. Alpha is 3,000 m away and sends from 0 to 1 s. Its packet reaches Nautilus from 2 to 3 s. Bravo is 150 m away. It waits politely until 2 s and sends for 1 s. That packet arrives from 2.1 to 3.1 s, on top of Alpha’s, and both are spoiled.',
      'So compare arrivals at the receiver, not sending times. Two arrivals overlap if each one starts before the other ends. If one ends exactly as the next starts, they do not overlap.',
      'A safe slot covers the airtime, the longest travel time and some guard time for clocks that disagree. With 1 s, 2 s and 0.5 s that is 3.5 s, and only 1 s of it carries data.',
      'Goby’s scheduler can share the water in fixed slots like these. Cleverer plans let packets share the water while they travel, as long as they arrive apart.',
    ],
    equation: [
      'S=t_{\\rm air}+\\frac{d_{\\rm max}}{c}+G',
      'Slot length S equals the airtime plus the farthest distance over sound speed c, plus guard time G. All are in seconds.',
    ],
    predict: {
      ask: 'Two vehicles send at the same moment for 1 s. One is 150 m from Nautilus and the other is 3,000 m away. Do their packets collide at Nautilus?',
      choices: [
        { text: 'Yes, they were sent together', why: 'That is the radio habit. The near one arrives from 0.1 to 1.1 s and the far one from 2 to 3 s.' },
        { text: 'Yes, because they share the water', why: 'They do cross the same water. Nautilus is troubled only if they arrive together.' },
        { text: 'No, they arrive at different times', right: true, why: 'Yes. The travel times differ by 1.9 s and each packet lasts only 1 s.' },
      ],
    },
    steps: [
      'Press Run. The diagram puts each packet at the time it was sent, and every pair is called a collision. Neither is right.',
      'Make `arrives` include the travel time, then look at the diagram again.',
      'Fix `overlap` so it tests both ways round.',
      'Add the travel time to `slotLength` and submit.',
    ],
    hints: [
      'Travel time is `p.range / 1500`.',
      'The starter’s test is also true when a finished before b began. A second condition rules that out.',
      '`return arrives(a) < ends(b) && arrives(b) < ends(a);`',
    ],
    cause: { text: 'If packets seem to arrive as they are sent, the propagation delay is missing. Go back to', lesson: 'l12' },
    gained: 'Nautilus can now share the water with other vehicles without talking over them.',
    task: {
      kind: 'code',
      file: 'slots.cpp',
      starter: cc`struct Packet {
  double sent;      // seconds, when the first bit leaves
  double airtime;   // seconds, from first bit to last
  double range;     // metres from the sender to Nautilus
};

// When the first bit reaches Nautilus, in seconds. Sound travels at 1,500 m/s.
double arrives(Packet p) {
  return p.sent;
}

// When the last bit reaches Nautilus, in seconds.
double ends(Packet p) {
  return arrives(p) + p.airtime;
}

// True if the two packets are at Nautilus at the same time.
bool overlap(Packet a, Packet b) {
  return arrives(a) < ends(b);
}

// Shortest safe slot in seconds. farthest is in metres and guard is in seconds.
double slotLength(double airtime, double farthest, double guard) {
  return airtime + guard;
}
`,
      solution: cc`struct Packet {
  double sent;      // seconds, when the first bit leaves
  double airtime;   // seconds, from first bit to last
  double range;     // metres from the sender to Nautilus
};

// When the first bit reaches Nautilus, in seconds. Sound travels at 1,500 m/s.
double arrives(Packet p) {
  return p.sent + p.range / 1500;
}

// When the last bit reaches Nautilus, in seconds.
double ends(Packet p) {
  return arrives(p) + p.airtime;
}

// True if the two packets are at Nautilus at the same time.
bool overlap(Packet a, Packet b) {
  return arrives(a) < ends(b) && arrives(b) < ends(a);
}

// Shortest safe slot in seconds. farthest is in metres and guard is in seconds.
double slotLength(double airtime, double farthest, double guard) {
  return airtime + farthest / 1500 + guard;
}
`,
      harness: cc`#include "check.hpp"
#include "slots.cpp"

int main() {
  using namespace masc;
  const Packet plan[] = {{0, 1, 3000}, {2, 1, 150}, {4, 1, 1500}};
  const std::string names[] = {"Alpha  ", "Bravo  ", "Charlie"};
  std::cout << "At Nautilus, one mark every 0.25 s\n";
  for (int k = 0; k < 3; ++k) {
    std::string line;
    for (int i = 0; i < 28; ++i) {
      double t = 0.25 * i + 0.125;
      line += t >= arrives(plan[k]) && t < ends(plan[k]) ? '#' : '.';
    }
    std::cout << names[k] << ' ' << line << "  " << arrives(plan[k]) << " to " << ends(plan[k]) << " s\n";
  }
  int found = 0;
  for (int a = 0; a < 3; ++a)
    for (int b = a + 1; b < 3; ++b)
      if (overlap(plan[a], plan[b])) {
        ++found;
        std::cout << "Collision: " << tidy(names[a]) << " and " << tidy(names[b]) << '\n';
      }
  if (!found) std::cout << "No collisions found\n";
  std::cout << "Safe slot for 1 s packets from up to 3,000 m, 0.5 s guard: " << slotLength(1, 3000, 0.5) << " s\n";
  if (!submitting()) return 0;
  expect("A far packet arrives late", arrives({0, 1, 3000}), 2, " s", "Add range divided by 1,500.");
  expect("Its last bit", ends({4, 0.8, 1500}), 5.8, " s", "Sent at 4, 1 s of travel and 0.8 s of airtime.");
  expect("No distance, no delay", arrives({7, 1, 0}), 7, " s", "With no range the packet arrives as it is sent.");
  auto test = [](const std::string& name, Packet a, Packet b, bool want, const std::string& advice) {
    bool one = overlap(a, b), two = overlap(b, a);
    auto word = [](bool v) { return std::string(v ? "overlap" : "no overlap"); };
    check(name, one == want && two == want, word(one) + ", and " + word(two) + " the other way round", advice);
  };
  test("Sent apart but arriving together", {0, 1, 3000}, {2, 1, 150}, true, "They arrive from 2 to 3 s and from 2.1 to 3.1 s. Each one starts before the other ends.");
  test("Sent together but arriving apart", {0, 1, 3000}, {0, 1, 150}, false, "They arrive from 2 to 3 s and from 0.1 to 1.1 s.");
  test("One ends as the next begins", {0, 1, 1500}, {1, 1, 1500}, false, "Touching is not overlapping. Use < and not <=.");
  test("A short one inside a long one", {0, 4, 750}, {1, 0.5, 750}, true, "The short packet arrives while the long one is still coming in.");
  test("Exactly together", {3, 1, 600}, {3, 1, 600}, true, "Both arrive at the same moment. Compare each start with the other end.");
  expect("A safe slot", slotLength(1, 3000, 0.5), 3.5, " s", "Add the travel time from the farthest sender.");
  expect("A safe slot for a smaller area", slotLength(0.4, 600, 0.2), 1, " s", "0.4 s of airtime, 0.4 s of travel and 0.2 s of guard.");
}
`,
    },
  },
  {
    id: 'masc-153',
    will: 'You’ll write the rule that decides when Nautilus sends a packet again.',
    matters: 'This matters because a retry sent too early wastes battery and can land on top of the reply it was waiting for.',
    minutes: '15–20',
    needs: ['masc-026', 'l12', 'goby'],
    success: 'Twenty packets cross a lossy 3 km link with no needless copies, and Nautilus gives up after four tries.',
    watch: 'Which event starts the timer and which event cancels it? What if the second event never happens?',
    after: 'A late acknowledgement and a lost request can look identical to the sender. Make the timer long enough for both crossings before spending energy on another copy.',
    explain: [
      'A sender cannot tell a lost packet from a slow one. All it knows is that no acknowledgement has come yet. So it waits, and after a while it guesses.',
      'TCP starts with a timer of 1 second and adjusts it once it has seen some round trips. Over 3 km of water that timer runs out with nothing lost. Each early copy costs airtime and can spoil the reply already on its way.',
      'Work out the reply time first. It is two crossings, plus the packet’s airtime, plus 0.08 s for a short acknowledgement, plus 0.5 s for the far modem to think. For 3,000 m and 125 bytes at 1,000 bits per second that is 4 + 1 + 0.08 + 0.5 = 5.58 s.',
      'Then wait 20% longer, here 6.7 s. Range and sound speed both drift, and a little patience is cheaper than a collision.',
      'Set a limit as well. After four copies with no answer the link is probably down, and sending more only drains the battery.',
      'Sometimes it is the acknowledgement that gets lost. Then a second copy is the right thing to send. The receiver sees the same sequence number and throws it away.',
    ],
    equation: [
      't_{\\rm reply}=\\frac{2d}{c}+\\frac{8B}{R}+0.08+0.5',
      'Reply time equals twice the distance over sound speed, plus airtime for B bytes at R bits per second, plus 0.08 seconds for the acknowledgement and 0.5 seconds of processing.',
    ],
    predict: {
      ask: 'The earliest reply is due after 5.58 s. Nautilus has waited 3 s and heard nothing. What does that tell you?',
      choices: [
        { text: 'The packet was lost', why: 'Nothing could have come back yet. A perfect link would be silent at 3 s too.' },
        { text: 'Nothing at all', right: true, why: 'Yes. Silence means something only after a reply was due.' },
        { text: 'The acknowledgement was lost', why: 'At 3 s the far modem has barely received the packet, so it may not have sent one.' },
      ],
    },
    steps: [
      'Press Run. Count the needless copies, the ones sent while a good reply was on its way.',
      'Fix `replyTime`. It counts only one crossing.',
      'In `sendAgain`, compare the wait with 1.2 times the reply time.',
      'Refuse if the packet has been acknowledged or if four copies have gone out. Submit.',
    ],
    hints: [
      'Three things have to be true before you send again. Join them with &&.',
      'An exclamation mark means not, so `!acked` is true while there is no acknowledgement.',
      '`return !acked && copies < mostCopies && waited > 1.2 * reply;`',
    ],
    cause: { text: 'If the reply time is about 2 s short, only one crossing is counted. Go back to', lesson: 'l12' },
    gained: 'Nautilus can now tell patience from failure.',
    task: {
      kind: 'code',
      file: 'retry.cpp',
      starter: cc`const double bps = 1000;     // modem data rate, bits per second
const int mostCopies = 4;    // give up after this many

// Earliest time a reply can be back, in seconds after sending starts.
// 1,500 m/s, 0.08 s for the acknowledgement and 0.5 s of processing.
double replyTime(double range, int bytes) {
  return range / 1500 + 8.0 * bytes / bps + 0.08 + 0.5;
}

// Should Nautilus send this packet again now?
// waited: seconds since the last copy. reply: from replyTime.
// copies: how many have gone out. acked: true once it has been acknowledged.
// Wait 20% longer than the reply time.
bool sendAgain(double waited, double reply, int copies, bool acked) {
  return waited > 1;
}
`,
      solution: cc`const double bps = 1000;     // modem data rate, bits per second
const int mostCopies = 4;    // give up after this many

// Earliest time a reply can be back, in seconds after sending starts.
// 1,500 m/s, 0.08 s for the acknowledgement and 0.5 s of processing.
double replyTime(double range, int bytes) {
  return 2 * range / 1500 + 8.0 * bytes / bps + 0.08 + 0.5;
}

// Should Nautilus send this packet again now?
// waited: seconds since the last copy. reply: from replyTime.
// copies: how many have gone out. acked: true once it has been acknowledged.
// Wait 20% longer than the reply time.
bool sendAgain(double waited, double reply, int copies, bool acked) {
  return !acked && copies < mostCopies && waited > 1.2 * reply;
}
`,
      harness: cc`#include "check.hpp"
#include "retry.cpp"
#include <cstdint>

// The same made-up losses on every computer. Each roll is from 0 up to 1.
struct Dice {
  std::uint32_t state;
  double roll() { state = state * 1664525u + 1013904223u; return (state >> 8) / 16777216.0; }
};
struct Totals { int copies = 0, needless = 0, confirmed = 0; };
// A simple teaching model. 20 packets of 125 bytes over 3 km, one at a time.
// A quarter of the packets are lost, and a quarter of the acknowledgements.
static Totals trial() {
  Dice dice{16};
  Totals all;
  for (int p = 0; p < 20; ++p) {
    std::vector<double> replies;
    double last = 0;
    int copies = 0;
    bool acked = false;
    for (int k = 0; k <= 240 && !acked; ++k) {
      double now = 0.25 * k;
      for (double r : replies) acked = acked || r <= now;
      if (acked) break;
      if (k > 0 && !sendAgain(now - last, replyTime(3000, 125), copies, acked)) continue;
      if (!replies.empty()) ++all.needless;
      ++copies;
      last = now;
      bool there = dice.roll() >= 0.25, back = dice.roll() >= 0.25;
      if (there && back) replies.push_back(now + 5.58);
    }
    all.copies += copies;
    all.confirmed += acked;
  }
  return all;
}
int main() {
  using namespace masc;
  Totals t = trial();
  std::cout << "Reply due after " << replyTime(3000, 125) << " s on the 3 km link\n20 packets: " << t.copies << " copies sent, " << t.needless << " of them needless, "
            << t.confirmed << " packets confirmed\n";
  if (!submitting()) return 0;
  expect("Reply time over 3 km", replyTime(3000, 125), 5.58, " s", "The packet has to get there and the reply has to get back. Count both crossings.");
  expect("Reply time over 150 m", replyTime(150, 0), 0.78, " s", "0.2 s for two crossings, then 0.08 s and 0.5 s.");
  auto ask = [](const std::string& name, double waited, double reply, int copies, bool acked, bool want, const std::string& advice) {
    bool got = sendAgain(waited, reply, copies, acked);
    check(name, got == want, text(waited) + " s waited, reply due at " + text(reply) + " s: " + (got ? "sends again" : "stays quiet"), advice);
  };
  ask("Waits while a reply could be coming", 5, 5.58, 1, false, false, "No reply can be back yet.");
  ask("Allows 20% extra", 6.5, 5.58, 1, false, false, "Wait for more than 1.2 times the reply time, which is 6.7 s here.");
  ask("Sends again once it is overdue", 7, 5.58, 1, false, true, "The reply is late, so send another copy.");
  ask("A short link retries sooner", 1, 0.78, 2, false, true, "Use the reply time you are given, not a fixed wait.");
  ask("An acknowledged packet is finished", 60, 5.58, 1, true, false, "Check acked first.");
  ask("A fourth copy is allowed", 60, 5.58, 3, false, true, "Three have gone out and the limit is four.");
  ask("A fifth copy is not", 60, 5.58, 4, false, false, "Stop when copies reaches mostCopies.");
  check("No needless copies in the trial", t.needless == 0, text(t.needless) + " needless out of " + text(t.copies), "These were sent while a good reply was on its way.");
  check("The trial gets its packets through", t.confirmed == 20, text(t.confirmed) + " of 20 confirmed", "With these losses, every packet gets through within four copies. Send again once the reply is overdue.");
}
`,
    },
  },
  {
    id: 'masc-154',
    will: 'You’ll make a busy link carry new observations first instead of old news.',
    matters: 'This matters because a link that is always behind can show you where Nautilus was six minutes ago and call it now.',
    minutes: '15–20',
    needs: ['masc-026', 'masc-030', 'masc-034'],
    success: 'Each report sent is the newest observation waiting, nothing over 60 s old goes out, and an empty queue is safe.',
    watch: 'How much slower is the link between the two fast networks?',
    after: 'The slow link sets the sustainable rate. An acoustic modem can accumulate old reports while the computer keeps generating new ones.',
    explain: [
      'When reports are made faster than the link can carry them, a queue grows. Changing the order does not make the link faster. It only decides what gets through.',
      'Sending the oldest first is fair, and on a busy link it means everything arrives late. Here Nautilus makes a report every 5 s and the link takes one every 15 s. After ten minutes the report being sent is more than six minutes old.',
      'Your rules are these. An observation, such as a temperature, goes before telemetry, such as battery voltage. Within each kind, the newest goes first. Anything over 60 s old is stale and is not sent.',
      'Nothing is thrown away on board. The log keeps every report, and you can read it once Nautilus is recovered.',
      'A full router usually drops the packets that arrive last and keeps the old ones. For a file that is fine, because you need every byte. For a live picture of the sea it is the wrong way round.',
      'Strict priority has a price. While fresh observations keep coming, telemetry never gets a turn. A real mission would save it a place now and then.',
    ],
    predict: {
      ask: 'The queue holds a temperature that is 50 s old and a battery reading that is 2 s old. Which goes first under these rules?',
      choices: [
        { text: 'The temperature', right: true, why: 'Yes. It is an observation and it is still under 60 s old.' },
        { text: 'The battery reading, because it is newer', why: 'Age decides only between two of the same kind. Observations go before telemetry.' },
        { text: 'Neither', why: 'Both are fresh enough. Only reports over 60 s old are refused.' },
      ],
    },
    steps: [
      'Press Run. Your line lies on the dashed one, because the starter sends the oldest first. See how old the reports get.',
      'Fix `goesBefore`. Compare the kinds first, and the times only if the kinds match.',
      'In `pickNext`, skip a report that is over 60 s old.',
      'Submit. The queues are in mixed order, and one is empty.',
    ],
    hints: [
      'A bigger time means a newer report.',
      'If one is an observation and the other is not, the answer is whether a is the observation.',
      '`if (a.observation != b.observation) { return a.observation; } return a.time > b.time;` and, in the loop, `bool fresh = now - queue[i].time <= oldest;`',
    ],
    cause: { text: 'If a stale report gets sent when nothing else is waiting, the age test is missing or comes too late. Go back to', lesson: 'masc-026' },
    gained: 'Nautilus can now keep you up to date on a link that is too slow for everything.',
    task: {
      kind: 'code',
      file: 'queue.cpp',
      plot: { x: 'Seconds', y: 'Age when sent, s', lines: ['Your choice', 'Oldest first'] },
      starter: cc`#include <vector>

struct Report {
  double time;        // seconds since launch, when it was made
  bool observation;   // true for science, false for telemetry
};

const double oldest = 60;   // seconds. Older than this is stale.

// Should a be sent before b? Observations go before telemetry.
// Two of the same kind go newest first.
bool goesBefore(Report a, Report b) {
  return a.time < b.time;
}

// Returns the place in the queue of the report to send now, or -1 to send nothing.
int pickNext(const std::vector<Report>& queue, double now) {
  int best = -1;
  for (int i = 0; i < (int)queue.size(); i++) {
    if (best == -1 || goesBefore(queue[i], queue[best])) {
      best = i;
    }
  }
  return best;
}
`,
      solution: cc`#include <vector>

struct Report {
  double time;        // seconds since launch, when it was made
  bool observation;   // true for science, false for telemetry
};

const double oldest = 60;   // seconds. Older than this is stale.

// Should a be sent before b? Observations go before telemetry.
// Two of the same kind go newest first.
bool goesBefore(Report a, Report b) {
  if (a.observation != b.observation) {
    return a.observation;
  }
  return a.time > b.time;
}

// Returns the place in the queue of the report to send now, or -1 to send nothing.
int pickNext(const std::vector<Report>& queue, double now) {
  int best = -1;
  for (int i = 0; i < (int)queue.size(); i++) {
    bool fresh = now - queue[i].time <= oldest;
    if (fresh && (best == -1 || goesBefore(queue[i], queue[best]))) {
      best = i;
    }
  }
  return best;
}
`,
      harness: cc`#include "check.hpp"
#include "queue.cpp"

int main() {
  using namespace masc;
  // A simple teaching model. A report every 5 s, turn about, and room to send one every 15 s.
  std::vector<Report> yours, plain;
  double last = 0, lastPlain = 0, worst = 0;
  for (int t = 0; t <= 600; ++t) {
    if (t % 5 == 0) {
      Report r{(double)t, t % 10 == 0};
      yours.push_back(r);
      plain.push_back(r);
    }
    if (t % 15 != 2) continue;
    lastPlain = t - plain.front().time;
    plain.erase(plain.begin());
    int i = pickNext(yours, t);
    if (i < 0 || i >= (int)yours.size()) continue;
    last = t - yours[i].time;
    worst = std::fmax(worst, last);
    yours.erase(yours.begin() + i);
    row(t, last, lastPlain);
  }
  std::string words = "The oldest report you sent was " + text(worst) + " s old. Oldest first ends up " + text(lastPlain) + " s behind.";
  std::cout << "A report every 5 s, and the link takes one every 15 s\n" << words << '\n';
  say(words);
  if (!submitting()) return 0;
  auto test = [](const std::string& name, const std::vector<Report>& queue, double now, int want, const std::string& advice) {
    int got = pickNext(queue, now);
    auto tell = [&](int i) {
      if (i < 0 || i >= (int)queue.size()) return std::string("nothing");
      return std::string(queue[i].observation ? "the observation" : "the telemetry") + " from " + text(queue[i].time) + " s";
    };
    check(name, got == want, "at " + text(now) + " s you sent " + tell(got) + ", expected " + tell(want), advice);
  };
  test("The newest observation goes first", {{10, true}, {50, true}, {30, true}}, 60, 1, "A bigger time is newer.");
  test("Science before telemetry", {{40, true}, {58, false}}, 60, 0, "Compare the kinds before the times.");
  test("Telemetry listed first still waits", {{58, false}, {57, false}, {20, true}}, 60, 2, "The place in the queue should not matter.");
  test("Stale science gives way to fresh telemetry", {{10, true}, {90, false}}, 100, 1, "The observation is 90 s old, so skip it.");
  test("Exactly 60 s is still fresh", {{40, true}}, 100, 0, "Only reports over 60 s old are stale.");
  test("Nothing fresh, nothing sent", {{5, true}, {12, false}, {20, true}}, 100, -1, "Every report is over 60 s old. Leave best at -1.");
  test("An empty queue", {}, 100, -1, "With nothing waiting, return -1.");
  test("The newest telemetry when there is no science", {{71, false}, {88, false}, {80, false}}, 100, 1, "Two of the same kind go newest first.");
}
`,
    },
  },
  {
    id: 'policy',
    will: 'You’ll choose which pair of sensors to run, and how to send their readings, on a link of fixed size.',
    matters: 'This matters because the best sensor is no help if its data cannot fit, or arrives too late to act on.',
    minutes: '20–25',
    needs: ['masc-030', 'masc-148', 'masc-154'],
    success: 'You refuse plans that do not fit in 80 bits per second, work out the delay of the rest, and pick the one worth most.',
    watch: 'MOLA can map the seabed and record video. Which observations would you summarise for a slow link, and which would you keep on board?',
    after: 'MBARI adapts its sensor suite to the mission. Nautilus also has a transmission limit. At 80 bits per second, ten seconds buys 800 bits or 100 bytes. Choose a useful pair of readings that fits.',
    explain: [
      'Nautilus has power for two sensors at once. It takes a reading every 10 s, and the link carries 80 bits per second. A plan names the pair, how much you value one reading, how many bytes it takes, and how many readings go in each packet. That last number is the batch.',
      'First ask whether the plan fits. Each packet also has 16 bytes of overhead. The average load is the bits in a packet divided by the time it takes to fill one. At more than 80 bits per second the queue grows for ever.',
      'Then ask how late the data is. The first reading in a batch waits for all the others. Add the airtime, then 1 s for 1,500 m of water.',
      'Take 12 bytes a reading. One per packet is 224 bits, so 22.4 bits per second and a delay of 0 + 2.8 + 1 = 3.8 s. Twelve per packet is only 10.7 bits per second, but the first reading is 127 s old on arrival.',
      'Batching saves overhead and costs freshness. You make the same trade on a network when you wait to fill a large packet. There the wait is milliseconds.',
      'Last, worth is value ÷ (1 + delay ÷ 60). A reading a minute old counts for half. That is a choice made for this lesson. Another mission would choose differently.',
    ],
    equation: [
      '\\text{load}=\\frac{8(nB+16)}{10n}\\qquad \\text{delay}=10(n-1)+\\frac{8(nB+16)}{80}+1',
      'Load is the bits in a packet of n readings of B bytes, plus 16 bytes of overhead, over 10 n seconds. Delay is the wait for the batch, plus airtime, plus one second of travel.',
    ],
    predict: {
      ask: 'A plan sends 8 readings in each packet, one reading every 10 s. How long does the first reading wait before the packet can go?',
      choices: [
        { text: '80 s', why: 'The first reading is there at the start. Only the seven after it have to be waited for.' },
        { text: '10 s', why: 'That is the gap between two readings. The packet needs all eight.' },
        { text: '70 s', right: true, why: 'Yes. Seven more readings at 10 s each.' },
      ],
    },
    steps: [
      'Press Run. The starter picks the camera. Compare its load with the 80 bits per second the link can carry.',
      'Make `fits` compare the average load with the capacity.',
      'Add the wait for the batch to `delay`.',
      'In `choose`, keep the plan with the highest worth among those that fit. Submit.',
    ],
    hints: [
      '`packetBits` is written for you. Both `fits` and `delay` need it.',
      'A batch of n readings takes 10 × n seconds to fill. The first one waits for n − 1 more.',
      '`return packetBits(p) / (p.batch * every) <= capacity;` and `(p.batch - 1) * every + packetBits(p) / capacity + 1` and, in the loop, `fits(plans[i]) && (best == -1 || worth(plans[i]) > worth(plans[best]))`',
    ],
    cause: { text: 'If a plan that is too big gets chosen, fits is not tested inside the loop. For keeping the best so far, go back to', lesson: 'masc-154' },
    gained: 'Nautilus can now weigh a better sensor against a faster answer.',
    task: {
      kind: 'code',
      file: 'plan.cpp',
      starter: cc`#include <string>
#include <vector>

const double capacity = 80;   // bits per second the link can carry
const double every = 10;      // seconds between readings

struct Plan {
  std::string sensors;
  double value;   // how much one fresh reading is worth to us
  int bytes;      // size of one reading from both sensors
  int batch;      // readings in each packet
};

// Bits in one packet, with 16 bytes of overhead.
double packetBits(Plan p) {
  return 8.0 * (p.batch * p.bytes + 16);
}

// True if the average load is no more than the link can carry.
bool fits(Plan p) {
  return true;
}

// Age of the first reading in a packet when it arrives, in seconds.
// It waits for the rest of the batch, then there is airtime and 1 s of travel.
double delay(Plan p) {
  return packetBits(p) / capacity + 1;
}

// What a reading is worth after that delay. One minute late counts for half.
double worth(Plan p) {
  return p.value / (1 + delay(p) / 60);
}

// Place of the plan that fits and is worth most, or -1 if none fits.
int choose(const std::vector<Plan>& plans) {
  int best = -1;
  for (int i = 0; i < (int)plans.size(); i++) {
    if (best == -1 || plans[i].value > plans[best].value) {
      best = i;
    }
  }
  return best;
}
`,
      solution: cc`#include <string>
#include <vector>

const double capacity = 80;   // bits per second the link can carry
const double every = 10;      // seconds between readings

struct Plan {
  std::string sensors;
  double value;   // how much one fresh reading is worth to us
  int bytes;      // size of one reading from both sensors
  int batch;      // readings in each packet
};

// Bits in one packet, with 16 bytes of overhead.
double packetBits(Plan p) {
  return 8.0 * (p.batch * p.bytes + 16);
}

// True if the average load is no more than the link can carry.
bool fits(Plan p) {
  return packetBits(p) / (p.batch * every) <= capacity;
}

// Age of the first reading in a packet when it arrives, in seconds.
// It waits for the rest of the batch, then there is airtime and 1 s of travel.
double delay(Plan p) {
  return (p.batch - 1) * every + packetBits(p) / capacity + 1;
}

// What a reading is worth after that delay. One minute late counts for half.
double worth(Plan p) {
  return p.value / (1 + delay(p) / 60);
}

// Place of the plan that fits and is worth most, or -1 if none fits.
int choose(const std::vector<Plan>& plans) {
  int best = -1;
  for (int i = 0; i < (int)plans.size(); i++) {
    if (fits(plans[i]) && (best == -1 || worth(plans[i]) > worth(plans[best]))) {
      best = i;
    }
  }
  return best;
}
`,
      harness: cc`#include "check.hpp"
#include "plan.cpp"

static std::string load(const Plan& p) { return masc::text(std::round(8.0 * (p.batch * p.bytes + 16) / p.batch) / 10) + " bits/s"; }
int main() {
  using namespace masc;
  // Made-up values and sizes, for comparing plans. They do not describe real instruments.
  const std::vector<Plan> plans = {
    {"CTD and oxygen", 6, 12, 1}, {"CTD and oxygen", 6, 12, 12}, {"CTD and chlorophyll", 8, 24, 1}, {"CTD and camera", 10, 120, 1}, {"CTD and camera", 10, 120, 8}};
  std::cout << "The link carries 80 bits per second\n";
  for (const Plan& p : plans)
    std::cout << p.sensors << ", " << p.batch << " a packet: load " << load(p) << (fits(p) ? ", fits" : ", does not fit") << ", delay " << delay(p) << " s, worth " << std::round(worth(p) * 100) / 100 << '\n';
  int pick = choose(plans);
  auto name = [](const std::vector<Plan>& list, int i) {
    return i < 0 || i >= (int)list.size() ? std::string("no plan") : list[i].sensors + ", " + text(list[i].batch) + " a packet";
  };
  std::cout << "Chosen: " << name(plans, pick) << '\n';
  if (!submitting()) return 0;
  auto fit = [](const std::string& title, Plan p, bool want, const std::string& advice) {
    bool got = fits(p);
    check(title, got == want, "load " + load(p) + ", you said it " + (got ? "fits" : "does not fit"), advice);
  };
  fit("A big reading sent alone does not fit", {"", 9, 90, 1}, false, "84.8 bits per second is more than 80.");
  fit("The same reading in pairs fits", {"", 9, 90, 2}, true, "Two share one lot of overhead, and the packet has 20 s to go out.");
  fit("Exactly full still fits", {"", 5, 84, 1}, true, "80 bits per second is no more than 80. Use <=.");
  expect("Delay with one reading a packet", delay({"", 6, 12, 1}), 3.8, " s", "No wait, 2.8 s of airtime and 1 s of travel.");
  expect("Delay with twelve readings a packet", delay({"", 6, 12, 12}), 127, " s", "The first reading waits for eleven more, 10 s apart.");
  auto best = [&](const std::string& title, const std::vector<Plan>& list, int want, const std::string& advice) {
    int got = choose(list);
    check(title, got == want, "chose " + name(list, got) + ", expected " + name(list, want), advice);
  };
  best("The best of the five plans", plans, 2, "The camera never fits. Among the rest, compare worth and not value.");
  best("A late treasure loses to a fresh fact", {{"Sonar pair", 10, 4, 30}, {"CTD pair", 3, 4, 1}}, 1, "The first plan is 304.6 s late, so it is worth 1.6. Compare worth.");
  best("Nothing fits", {{"Camera", 10, 300, 1}, {"Video", 20, 900, 4}}, -1, "Leave best at -1 when no plan fits.");
  best("The first plan does not fit", {{"Camera", 50, 300, 1}, {"CTD pair", 2, 10, 1}, {"Oxygen pair", 4, 10, 1}}, 2, "Test fits for every plan, the first one included.");
  best("No plans at all", {}, -1, "With an empty list, return -1.");
}
`,
    },
  },
  {
    id: 'masc-156',
    will: 'You’ll write the sender that gets a whole set of observations across a lossy acoustic link.',
    matters: 'This matters because Nautilus is useful only if its science gets back to the boat.',
    minutes: '20–30',
    needs: ['masc-038', 'masc-153', 'l12'],
    success: 'Every observation arrives on three different loss patterns, with no copy sent while a good reply is on its way.',
    watch: 'When can the radio in the swimming example transmit data?',
    after: 'Radio contact at the surface and sound underwater have different constraints. Measure useful deliveries before trading battery life for retries.',
    explain: [
      'This puts the module together. You know how long a reply takes, when to try again and why early copies do harm. Now you’ll write a class that remembers where it is up to.',
      'The method is called stop and wait. Send one observation, then stay quiet. If its acknowledgement comes, move on to the next. If the timer runs out first, send the same one again.',
      'The link here is 1,500 m. An observation takes 0.4 s to send and 1 s to cross. Its acknowledgement takes 0.1 s and another 1 s. So the reply time is 2.5 s, and with 20% extra the timer is 3 s.',
      'Take care with acknowledgements. Move on only if the number matches the observation you are waiting for. A second acknowledgement for the last one must not skip the next.',
      'The losses come from a generator with a fixed seed, so they are the same on every run. If the result changes, your code changed it.',
      'TCP sends many packets before the first reply, which hides a long delay. Stop and wait is slower. It suits a modem that cannot listen while it sends.',
    ],
    predict: {
      ask: 'The observation arrives, but its acknowledgement is lost. What should the sender do?',
      choices: [
        { text: 'Move on, because the boat has it', why: 'The sender cannot know that. To Nautilus this looks the same as a lost observation.' },
        { text: 'Send the same one again after the timer', right: true, why: 'Yes. The boat sees a number it already has, ignores the copy and acknowledges it again.' },
        { text: 'Wait until the acknowledgement turns up', why: 'It was lost, so it never will. The sender would wait for ever.' },
      ],
    },
    steps: [
      'Press Run. The empty sender delivers nothing in ten minutes.',
      'Store the two inputs in the constructor, with the timer at 1.2 times the reply time. Make `done` true when every observation is acknowledged.',
      'Write `next`. It stays quiet when everything is done, or while the timer is running. Otherwise it sends the current observation and restarts the timer.',
      'Write `acknowledged`, run until the chart reaches 12, then submit.',
    ],
    hints: [
      'Keep four facts: how many there are, which one you are on, whether you are waiting, and when you last sent.',
      'In `next`, return −1 if `done()`, and return −1 if `waiting && now - lastSent < timer`. After that, set waiting and lastSent and return current.',
      'In `acknowledged`: `if (number == current) { current = current + 1; waiting = false; }`',
    ],
    cause: { text: 'If copies are sent too early, look at the timer. Go back to', lesson: 'masc-153' },
    gained: 'Nautilus can now bring its observations home over a link that loses nearly a third of what it is given.',
    task: {
      kind: 'code',
      file: 'sender.cpp',
      plot: { x: 'Seconds', y: 'Count', lines: ['Observations delivered', 'Copies sent'] },
      starter: cc`// Sends numbered observations one at a time and waits for each acknowledgement.
class Sender {
 public:
  // count is how many observations there are. They are numbered from 0.
  // reply is the reply time in seconds. The timer should be 20% longer.
  Sender(int count, double reply) {
  }

  // Called four times a second with the time in seconds.
  // Returns the number of the observation to send now, or -1 to stay quiet.
  int next(double now) {
    return -1;
  }

  // Called when an acknowledgement for this observation arrives.
  void acknowledged(int number) {
  }

  // True when every observation has been acknowledged.
  bool done() {
    return false;
  }

 private:
  int total = 0;          // how many observations there are
  int current = 0;        // the one being sent
  bool waiting = false;   // true while the timer is running
  double lastSent = 0;    // seconds
  double timer = 0;       // seconds to wait before sending again
};
`,
      solution: cc`// Sends numbered observations one at a time and waits for each acknowledgement.
class Sender {
 public:
  // count is how many observations there are. They are numbered from 0.
  // reply is the reply time in seconds. The timer should be 20% longer.
  Sender(int count, double reply) {
    total = count;
    timer = 1.2 * reply;
  }

  // Called four times a second with the time in seconds.
  // Returns the number of the observation to send now, or -1 to stay quiet.
  int next(double now) {
    if (done()) {
      return -1;
    }
    if (waiting && now - lastSent < timer) {
      return -1;
    }
    waiting = true;
    lastSent = now;
    return current;
  }

  // Called when an acknowledgement for this observation arrives.
  void acknowledged(int number) {
    if (number == current) {
      current = current + 1;
      waiting = false;
    }
  }

  // True when every observation has been acknowledged.
  bool done() {
    return current >= total;
  }

 private:
  int total = 0;          // how many observations there are
  int current = 0;        // the one being sent
  bool waiting = false;   // true while the timer is running
  double lastSent = 0;    // seconds
  double timer = 0;       // seconds to wait before sending again
};
`,
      harness: cc`#include "check.hpp"
#include "sender.cpp"
#include <cstdint>

// The same made-up losses on every computer. Each roll is from 0 up to 1.
struct Dice {
  std::uint32_t state;
  double roll() { state = state * 1664525u + 1013904223u; return (state >> 8) / 16777216.0; }
};
struct Flight { int number; double lands, answer; bool there, back, landed, answered; };
struct Result { int delivered = 0, copies = 0, needless = 0, strange = 0; double seconds = 600; bool finished = false; };
// A simple teaching model. 1,500 m, 0.4 s of data, 0.1 s of acknowledgement, steps of a quarter of a second.
static Result trial(int count, double loss, std::uint32_t seed, bool show) {
  Sender sender(count, 2.5);
  Dice dice{seed};
  Result r;
  std::vector<int> got(count, 0);
  std::vector<Flight> sent;
  for (int k = 0; k <= 2400; ++k) {
    double now = 0.25 * k;
    for (Flight& f : sent) {
      if (!f.landed && now >= f.lands) {
        f.landed = true;
        if (f.there && got[f.number]++ == 0) ++r.delivered;
      }
      if (!f.answered && now >= f.answer) {
        f.answered = true;
        if (f.there && f.back) sender.acknowledged(f.number);
      }
    }
    if (show && k % 4 == 0) masc::row(now, r.delivered, r.copies);
    if (sender.done()) {
      r.finished = true;
      r.seconds = now;
      break;
    }
    int number = sender.next(now);
    if (number == -1) continue;
    ++r.copies;
    if (number < 0 || number >= count) {
      ++r.strange;
      continue;
    }
    for (const Flight& f : sent)
      if (!f.answered && f.there && f.back) {
        ++r.needless;
        break;
      }
    bool there = dice.roll() >= loss, back = dice.roll() >= loss;
    sent.push_back({number, now + 1.4, now + 2.5, there, back, false, false});
  }
  return r;
}
int main() {
  using namespace masc;
  Result a = trial(12, 0.3, 7, true);
  std::string words = text(a.delivered) + " of 12 observations delivered with " + text(a.copies) + " copies, " + (a.finished ? "finished at " + text(a.seconds) + " s." : "not finished after 600 s.");
  std::cout << "1,500 m link that loses 3 packets in 10\n" << words << '\n';
  say(words);
  if (!submitting()) return 0;
  Result clean = trial(12, 0, 1, false), b = trial(8, 0.4, 2027, false), c = trial(20, 0.25, 99, false);
  auto tell = [](const Result& r, int count) { return text(r.delivered) + " of " + text(count) + " delivered, " + text(r.copies) + " copies, " + (r.finished ? "finished at " + text(r.seconds) + " s" : "not finished"); };
  check("A clean link needs one copy each", clean.finished && clean.delivered == 12 && clean.copies == 12, tell(clean, 12), "With nothing lost, 12 observations should take 12 copies. Move on when the acknowledgement comes.");
  check("All 12 arrive with 30% loss", a.finished && a.delivered == 12, tell(a, 12), "Send the same observation again when the timer runs out.");
  check("All 8 arrive with 40% loss", b.finished && b.delivered == 8, tell(b, 8), "Keep trying until each one is acknowledged.");
  check("All 20 arrive with 25% loss", c.finished && c.delivered == 20, tell(c, 20), "Use the count given to the constructor.");
  int needless = clean.needless + a.needless + b.needless + c.needless, strange = clean.strange + a.strange + b.strange + c.strange;
  check("No needless copies", a.copies > 0 && needless == 0 && strange == 0, text(needless) + " sent while a good reply was coming, " + text(strange) + " with a number that does not exist", "Wait for the timer, which is 1.2 times the reply time.");
  double each = a.seconds / (a.copies > 0 ? a.copies : 1);
  check("It does not sit idle", a.finished && each <= 5, text(std::round(each * 100) / 100) + " s for each copy", "Start the next one as soon as the acknowledgement comes, and retry when the timer runs out.");
  Sender quiet(2, 2.5);
  int first = quiet.next(10), early = quiet.next(12.75), late = quiet.next(13.25);
  check("The timer is 20% longer than the reply", first == 0 && early == -1 && late == 0, "sent " + text(first) + ", then " + text(early) + " after 2.75 s and " + text(late) + " after 3.25 s", "With a reply time of 2.5 s the timer is 3 s, counted from the last copy.");
  Sender twice(3, 2.5);
  twice.next(0);
  twice.acknowledged(0);
  twice.acknowledged(0);
  int after = twice.next(2.5);
  check("A repeated acknowledgement is ignored", after == 1, "next to go is number " + text(after) + ", expected 1", "Move on only when the number matches the one you are waiting for.");
  Sender none(0, 2.5);
  check("Nothing to send", none.done() && none.next(0) == -1, none.done() ? "done at once" : "never done", "With a count of 0 the sender is done from the start.");
}
`,
    },
  },
]
