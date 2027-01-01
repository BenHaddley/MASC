// Module 11, Underwater acoustics. Lessons 135 to 146.
// Underwater levels are in dB re 1 micropascal. Source levels are given at 1 m.
import type { CoreLesson } from '../lessons.ts'
const cc = String.raw
export const acoustics: CoreLesson[] = [
  {
    id: 'masc-135',
    will: 'You’ll work out how much sooner a sound reaches Nautilus through water than through air.',
    matters: 'This matters because every acoustic range Nautilus measures is a travel time multiplied by a speed.',
    minutes: '10–15',
    needs: ['masc-022', 'masc-031'],
    success: 'Your functions give the right travel time for water, air and a cold lake, and the right head start at three distances.',
    watch: 'A single pulse returns as an echo. How many times did it travel the distance between hull and seabed?',
    after: 'For an echo, sound travels down and back. For the first calculation here it travels one way. Use the same path length in air and water so that only the speed changes.',
    explain: [
      'Sound is a pressure wave. Each bit of water pushes the next, so the push travels a long way while the water itself hardly moves. Water is much harder to squeeze than air, and that makes the push move on faster.',
      'Two speeds are used here. Air at about 15 °C carries sound at 340 m/s. Typical seawater carries it at 1,500 m/s. Both are round figures. A later lesson works out the water speed from temperature, salt and depth.',
      'Travel time in seconds is distance in metres divided by speed in metres per second. For 1,500 m that is 1 second in water and 4.41 seconds in air. The water path wins by 3.41 seconds, and that gap is the head start.',
      'You are used to radio. It crosses 1,500 m in 5 microseconds, so you can usually treat it as instant. Sound in water is about 200,000 times slower than that. It is fast for a sound and very slow for a signal.',
      'Radio would win if it could get through. Seawater conducts electricity and soaks most radio up within metres, so sound is what is left.',
    ],
    equation: ['t=\\frac{d}{v}', 'Travel time t in seconds equals distance d in metres divided by speed v in metres per second.'],
    predict: {
      ask: 'A boat bangs its hull 3,000 m away. Nautilus is listening under water. How long does the bang take to arrive?',
      choices: [
        { text: '2 seconds', right: true, why: 'Yes. 3,000 ÷ 1,500 is 2.' },
        { text: '8.8 seconds', why: 'That is 3,000 ÷ 340, the time through air. Nautilus hears the sound that came through the water.' },
        { text: 'No time at all', why: 'That is how radio seems over 3 km. Sound in water takes seconds.' },
      ],
    },
    steps: [
      'Press Run. Read the time for 3,000 m of water. Sound covers 1,500 m each second, so decide whether that time makes sense.',
      'Fix `travelTime`. Run again and check both times.',
      'Make `headStart` return the air time minus the water time.',
      'Submit. Your functions are tested with other distances and with a cold lake.',
    ],
    hints: [
      'A longer distance should give a longer time. In the starter it gives a shorter one.',
      'Distance goes on top. `headStart` needs two calls to `travelTime`, one for each speed.',
      '`return metres / speed;` and `return travelTime(metres, airSpeed) - travelTime(metres, waterSpeed);`',
    ],
    cause: { text: 'If the times are right and only the head start fails, you have used one speed instead of two. For calling a function twice, go back to', lesson: 'masc-031' },
    gained: 'Nautilus can now turn a distance into an acoustic travel time.',
    task: {
      kind: 'code',
      file: 'travel.cpp',
      starter: cc`const double airSpeed = 340;      // m/s, air at about 15 C
const double waterSpeed = 1500;   // m/s, typical seawater

// One-way travel time in seconds.
double travelTime(double metres, double speed) {
  return speed / metres;
}

// How many seconds sooner a sound arrives through water than through air.
double headStart(double metres) {
  return travelTime(metres, airSpeed);
}
`,
      solution: cc`const double airSpeed = 340;      // m/s, air at about 15 C
const double waterSpeed = 1500;   // m/s, typical seawater

// One-way travel time in seconds.
double travelTime(double metres, double speed) {
  return metres / speed;
}

// How many seconds sooner a sound arrives through water than through air.
double headStart(double metres) {
  return travelTime(metres, airSpeed) - travelTime(metres, waterSpeed);
}
`,
      harness: cc`#include "check.hpp"
#include "travel.cpp"

int main() {
  using namespace masc;
  std::cout << "3,000 m through water: " << travelTime(3000, 1500) << " s\n3,000 m through air: " << travelTime(3000, 340)
            << " s\nHead start for the water path: " << headStart(3000) << " s\n";
  if (!submitting()) return 0;
  expect("3,000 m of water", travelTime(3000, 1500), 2, " s", "Divide distance by speed.");
  expect("3,000 m of air", travelTime(3000, 340), 8.82353, " s", "Use the speed you are given, not a fixed one.");
  expect("A cold lake at 1,420 m/s", travelTime(710, 1420), 0.5, " s", "Use the speed you are given, not a fixed one.");
  expect("No distance takes no time", travelTime(0, 1500), 0, " s", "Zero metres should give zero seconds. Check which number is on top.");
  expect("Head start over 1,500 m", headStart(1500), 3.41176, " s", "Take the water time away from the air time.");
  expect("Head start over 51 m", headStart(51), 0.116, " s", "0.15 s in air and 0.034 s in water. Take one from the other.");
  expect("No head start at zero distance", headStart(0), 0, " s", "With no distance, both sounds arrive at once.");
}
`,
    },
  },
  {
    id: 'masc-136',
    will: 'You’ll work out how long one cycle of a sonar ping is, and how far apart to put the hydrophones that hear it.',
    matters: 'This matters because the spacing of Nautilus’s hydrophones is set by the wavelength they listen for.',
    minutes: '10–15',
    needs: ['masc-020', 'masc-135'],
    success: 'You get the right wavelength for a 12 kHz and a 120 kHz ping, and half of it for the spacing.',
    watch: 'What counts as one complete cycle, and what does 60 hertz tell you?',
    after: 'At a fixed speed, doubling the number of cycles per second halves the distance one cycle occupies. Now put the wave in seawater.',
    explain: [
      'Frequency is how many cycles pass each second, in hertz (Hz). Wavelength is the length of one cycle, in metres. In one second the wave covers its own speed, and all of that second’s cycles have to fit in that distance. So wavelength is speed divided by frequency.',
      'The sum needs hertz. Sonar is usually described in kilohertz (kHz), and 1 kHz is 1,000 Hz. Forget to convert and your answer is 1,000 times too long.',
      'Take a 12 kHz ping at 1,500 m/s. 1,500 ÷ 12,000 is 0.125 m. At 120 kHz it is 0.0125 m, ten times shorter.',
      'You already know a wave that long. Wi-Fi at 2.4 GHz is also 0.125 m, because its speed and its frequency are both 200,000 times higher. Rules that depend on wavelength carry over. Hydrophones are underwater microphones. Set them half a wavelength apart in a row and they can tell direction, like the elements of an antenna array.',
      'The comparison stops at data rate. A Wi-Fi channel is 20 MHz wide. A 12 kHz sonar has a few kHz to work with.',
    ],
    equation: ['\\lambda=\\frac{v}{f}', 'Wavelength lambda in metres equals speed v in metres per second divided by frequency f in hertz.'],
    predict: {
      ask: 'A sonar changes from 12 kHz to 24 kHz in the same water. What happens to the wavelength?',
      choices: [
        { text: 'It doubles', why: 'That treats them as rising together. The speed has not changed, so more cycles means shorter ones.' },
        { text: 'It stays the same', why: 'The speed stays the same. That is why the wavelength has to change.' },
        { text: 'It halves', right: true, why: 'Yes. Twice as many cycles share the same distance, so each one is half as long.' },
      ],
    },
    steps: [
      'Press Run. The starter says one cycle of a 12 kHz ping is 125 m long. Find the unit that was not converted.',
      'Fix `wavelength` so it works from kilohertz. Compare the two pings.',
      'Make `spacing` return half a wavelength. Call `wavelength` from inside it.',
      'Submit.',
    ],
    hints: [
      'The comment says kilohertz. The sum needs cycles per second.',
      'Multiply kilohertz by 1,000 before you divide. Keep that part in brackets.',
      '`return speed / (kilohertz * 1000);` and `return wavelength(kilohertz, speed) / 2;`',
    ],
    cause: { text: 'If every answer is out by 1,000, it is the kilohertz. For keeping track of units, go back to', lesson: 'masc-020' },
    gained: 'Nautilus can now match its hydrophone spacing to the ping it wants to hear.',
    task: {
      kind: 'code',
      file: 'wavelength.cpp',
      starter: cc`// Length of one cycle, in metres.
// kilohertz is the frequency in kHz. speed is the speed of sound in m/s.
double wavelength(double kilohertz, double speed) {
  return speed / kilohertz;
}

// Gap between neighbouring hydrophones, half a wavelength, in metres.
double spacing(double kilohertz, double speed) {
  return 0;
}
`,
      solution: cc`// Length of one cycle, in metres.
// kilohertz is the frequency in kHz. speed is the speed of sound in m/s.
double wavelength(double kilohertz, double speed) {
  return speed / (kilohertz * 1000);
}

// Gap between neighbouring hydrophones, half a wavelength, in metres.
double spacing(double kilohertz, double speed) {
  return wavelength(kilohertz, speed) / 2;
}
`,
      harness: cc`#include "check.hpp"
#include "wavelength.cpp"

int main() {
  using namespace masc;
  for (double f : {12.0, 120.0})
    std::cout << f << " kHz ping: wavelength " << wavelength(f, 1500) << " m, hydrophones " << spacing(f, 1500) << " m apart\n";
  if (!submitting()) return 0;
  auto test = [](const std::string& name, double got, double millimetres, const std::string& advice) {
    check(name, nearly(got * 1000, millimetres, 0.02), text(got * 1000) + " mm, expected " + text(millimetres) + " mm", advice);
  };
  test("12 kHz in seawater", wavelength(12, 1500), 125, "Turn kilohertz into hertz before dividing.");
  test("120 kHz in seawater", wavelength(120, 1500), 12.5, "Ten times the frequency gives a tenth of the wavelength.");
  test("12 kHz in slower water", wavelength(12, 1440), 120, "Use the speed you are given.");
  test("A 20 Hz whale call", wavelength(0.02, 1500), 75000, "0.02 kHz is 20 Hz. 1,500 divided by 20 is 75 m.");
  test("The foot-long wave in the video", wavelength(1.13, 344.424), 304.8, "This one is in air, at 1,130 feet per second. Use the speed you are given.");
  test("Hydrophones for 12 kHz", spacing(12, 1500), 62.5, "Return half the wavelength.");
  test("Hydrophones for 40 kHz in cooler water", spacing(40, 1480), 18.5, "Call wavelength with the same two inputs, then halve it.");
}
`,
    },
  },
  {
    id: 'masc-137',
    will: 'You’ll turn sound pressures into decibels and move a level from the air scale to the water scale.',
    matters: 'This matters because a level with no reference, or the wrong one, can be 26 dB out without looking strange.',
    minutes: '10–15',
    needs: ['masc-031', 'masc-136'],
    success: 'The same pressure gives 120 dB on the water scale and 94 dB on the air scale, and you can go from one to the other.',
    watch: 'Which pressure is the reference for underwater sound? Why does a decibel value need a reference?',
    after: 'Use one micropascal for water and twenty micropascals for air. Changing the reference changes the reported level even if the measured pressure stays the same.',
    explain: [
      'A decibel (dB) compares two things. It says how many times bigger one pressure is than another, on a scale that squeezes huge ratios into small numbers. Alone it means nothing. You have to say what you compared with, and that is the reference.',
      'For pressure, the level is `20 * std::log10(pressure / reference)`. log10 asks what power of ten a number is. Both pressures are RMS, a kind of average, in micropascals (µPa). One pascal is 1,000,000 µPa.',
      'Underwater the reference is 1 µPa. In air it is 20 µPa. So one pascal is 120 dB re 1 µPa, and the same pressure is 94 dB re 20 µPa. The gap between the scales is always 26 dB.',
      'You have used this in radio. dBm means compared with one milliwatt. That sum has a 10 in front because it compares powers. Pressure is like voltage. Power grows with its square, which turns the 10 into 20.',
      'Moving the reference does not make water and air equal. For the same pressure, a wave in water carries about 36 dB less power. Never compare a ship in dB re 1 µPa with a jet in dB re 20 µPa.',
    ],
    equation: ['L=20\\log_{10}\\frac{p}{p_0}', 'Level L in decibels equals 20 times the base ten logarithm of pressure p divided by reference pressure p zero.'],
    predict: {
      ask: 'One ping has ten times the pressure of another. Both are measured in dB re 1 µPa. How far apart are the levels?',
      choices: [
        { text: '10 dB', why: 'That is the rule for ten times the power. Ten times the pressure is a hundred times the power.' },
        { text: '20 dB', right: true, why: 'Yes. log10 of 10 is 1, and 20 × 1 is 20.' },
        { text: 'It depends on the reference', why: 'Both use the same reference, so it cancels. Only the ratio of the two pressures is left.' },
      ],
    },
    steps: [
      'Press Run. One pascal should be 120 dB re 1 µPa. Compare that with what you get.',
      'Fix the number in front of the logarithm in `level`.',
      'Make `toWaterReference` add the gap between the two references. You can work the gap out by calling `level`.',
      'Submit.',
    ],
    hints: [
      'The starter uses the version for power. These inputs are pressures.',
      'The gap is the level of 20 µPa measured against 1 µPa.',
      '`return 20 * std::log10(pressure / reference);` and `return airLevel + level(airReference, waterReference);`',
    ],
    cause: { text: 'If every level is half what it should be, the 10 is still there. For returning a value from a function, go back to', lesson: 'masc-031' },
    gained: 'Nautilus can now report a sound level that another lab can use.',
    task: {
      kind: 'code',
      file: 'level.cpp',
      starter: cc`#include <cmath>

const double waterReference = 1;   // micropascals
const double airReference = 20;    // micropascals

// Level in dB of an RMS pressure. Both inputs are in micropascals.
double level(double pressure, double reference) {
  return 10 * std::log10(pressure / reference);
}

// airLevel is in dB re 20 micropascals.
// Returns the level of the same pressure in dB re 1 micropascal.
double toWaterReference(double airLevel) {
  return airLevel;
}
`,
      solution: cc`#include <cmath>

const double waterReference = 1;   // micropascals
const double airReference = 20;    // micropascals

// Level in dB of an RMS pressure. Both inputs are in micropascals.
double level(double pressure, double reference) {
  return 20 * std::log10(pressure / reference);
}

// airLevel is in dB re 20 micropascals.
// Returns the level of the same pressure in dB re 1 micropascal.
double toWaterReference(double airLevel) {
  return airLevel + level(airReference, waterReference);
}
`,
      harness: cc`#include "check.hpp"
#include "level.cpp"

int main() {
  using namespace masc;
  std::cout << "One pascal is 1,000,000 micropascals.\nWater scale: " << level(1e6, 1) << " dB re 1 uPa\nAir scale: " << level(1e6, 20)
            << " dB re 20 uPa\n94 dB re 20 uPa moved to the water scale: " << toWaterReference(94) << " dB re 1 uPa\n";
  if (!submitting()) return 0;
  double water = level(1, 1), air = level(20, 20);
  check("The reference itself is 0 dB", nearly(water, 0) && nearly(air, 0), text(water) + " dB and " + text(air) + " dB", "Divide the pressure by the reference you are given, then take the logarithm.");
  expect("One pascal on the water scale", level(1e6, 1), 120, " dB", "Pressure needs 20 in front, not 10.");
  expect("One pascal on the air scale", level(1e6, 20), 93.9794, " dB", "Divide by the reference you are given.");
  expect("Below the reference is negative", level(0.5, 1), -6.0206, " dB", "Half the reference should give about -6 dB.");
  expect("Twice the pressure adds 6 dB", level(400, 1) - level(200, 1), 6.0206, " dB", "Pressure needs 20 in front, not 10.");
  auto moved = [](const std::string& name, double from, double want) {
    double got = toWaterReference(from);
    check(name, nearly(got, want, 0.05), text(got) + " dB re 1 uPa, expected " + text(want), "Add the level of 20 micropascals measured against 1 micropascal, which is 26 dB.");
  };
  moved("94 dB in air terms", 94, 120.021);
  moved("0 dB in air terms", 0, 26.0206);
}
`,
    },
  },
  {
    id: 'masc-138',
    will: 'You’ll turn a hydrophone recording into a chart with a true time axis and a true pressure axis.',
    matters: 'This matters because Nautilus records only a list of voltages, and nobody can read a pitch or a level from those.',
    minutes: '10–15',
    needs: ['masc-035', 'masc-137'],
    success: 'The chart runs for 2 ms and peaks at 3 Pa, and you can read a tone’s frequency from two crests.',
    watch: 'What can passive sonar hear, and what does it never do?',
    after: 'The video explains listening but shows no measurements. You’ll work with the numbers a hydrophone gives you while it listens.',
    explain: [
      'A hydrophone is an underwater microphone. Inside is a crystal that makes a small voltage when sound squeezes it or lets it stretch. A recorder measures that voltage thousands of times a second and keeps a list of numbers.',
      'A waveform chart turns the list into a picture. Time runs along the bottom. Sound pressure in pascals (Pa) goes up the side, measured from the pressure of still water. Zero means no sound at that moment. Below zero means the water is stretched.',
      'You have to work out both axes. Sample number i was taken i ÷ rate seconds after the start. At 96,000 samples a second, sample 48 is at 0.0005 s, which is 0.5 ms. Voltage divided by sensitivity gives pressure. At 2 mV per pascal, 5 mV means 2.5 Pa.',
      'It is the same with an oscilloscope. If the timebase or the probe setting is wrong, the shape looks fine and every number you read off it is wrong.',
      'With true axes you can read the tone. Crests 0.5 ms apart mean 2,000 cycles a second, or 2,000 Hz.',
    ],
    equation: ['t=\\frac{1000\\,i}{R}\\qquad p=\\frac{V}{S}', 'Time t in milliseconds equals 1,000 times sample number i divided by rate R. Pressure p in pascals equals voltage V in millivolts divided by sensitivity S.'],
    predict: {
      ask: 'The hydrophone gives −4 mV. Its sensitivity is 2 mV per pascal. What is the sound pressure?',
      choices: [
        { text: '2 Pa', why: 'The size is right and the sign is lost. The water is stretched at that moment, not squeezed.' },
        { text: '−8 Pa', why: 'That multiplies. Each pascal makes 2 mV, so 4 mV needs only 2 Pa.' },
        { text: '−2 Pa', right: true, why: 'Yes. −4 ÷ 2. The pressure is 2 Pa below still water.' },
      ],
    },
    steps: [
      'Press Run. Read where the chart ends and how high it peaks. The real recording is 2 ms long and peaks at 3 Pa.',
      'Fix `timeOf` so it gives milliseconds, and watch the bottom axis change.',
      'Fix `pressureOf` with the sensitivity.',
      'Write `frequencyFrom`, check it against two crests on the chart, then submit.',
    ],
    hints: [
      'The starter plots sample numbers and raw millivolts. Each needs one division.',
      'i ÷ rate is in seconds, so multiply by 1,000. The time from one crest to the next is one cycle.',
      '`return 1000.0 * i / rate;` then `return millivolts / sensitivity;` then `return 1000 / (nextCrest - firstCrest);`',
    ],
    cause: { text: 'If the peaks are too tall by a fixed factor, the sensitivity is missing. For correcting a sensor, go back to', lesson: 'masc-035' },
    gained: 'Nautilus can now show what its hydrophone heard, in units anyone can check.',
    task: {
      kind: 'code',
      file: 'hydrophone.cpp',
      plot: { x: 'Time, ms', y: 'Sound pressure, Pa', lines: ['Your waveform', 'Still water'] },
      starter: cc`// Time of sample number i, in milliseconds after the recording starts.
// rate is how many samples are taken each second.
double timeOf(int i, double rate) {
  return i;
}

// Sound pressure in pascals, above or below still water.
// sensitivity is how many millivolts the hydrophone makes for each pascal.
double pressureOf(double millivolts, double sensitivity) {
  return millivolts;
}

// Frequency in hertz, from the times of two neighbouring crests in milliseconds.
double frequencyFrom(double firstCrest, double nextCrest) {
  return 0;
}
`,
      solution: cc`// Time of sample number i, in milliseconds after the recording starts.
// rate is how many samples are taken each second.
double timeOf(int i, double rate) {
  return 1000.0 * i / rate;
}

// Sound pressure in pascals, above or below still water.
// sensitivity is how many millivolts the hydrophone makes for each pascal.
double pressureOf(double millivolts, double sensitivity) {
  return millivolts / sensitivity;
}

// Frequency in hertz, from the times of two neighbouring crests in milliseconds.
double frequencyFrom(double firstCrest, double nextCrest) {
  return 1000 / (nextCrest - firstCrest);
}
`,
      harness: cc`#include "check.hpp"
#include "hydrophone.cpp"

int main() {
  using namespace masc;
  // A made-up recording: a steady 2,000 Hz tone, 96,000 samples a second, 2 mV per pascal.
  const double pi = 3.14159265358979323846;
  double end = 0, peak = 0;
  for (int i = 0; i <= 192; ++i) {
    double millivolts = 6 * std::sin(2 * pi * i / 48);
    end = timeOf(i, 96000);
    double p = pressureOf(millivolts, 2);
    if (p > peak) peak = p;
    row(end, p, 0);
  }
  std::string words = "The chart ends at " + text(end) + " ms and peaks at " + text(peak) + " Pa.";
  std::cout << words << "\nTwo crests, samples 12 and 60, give " << frequencyFrom(timeOf(12, 96000), timeOf(60, 96000)) << " Hz\n";
  say(words);
  if (!submitting()) return 0;
  expect("Sample 48 at 96,000 a second", timeOf(48, 96000), 0.5, " ms", "Divide by the rate to get seconds, then multiply by 1,000.");
  expect("Sample 300 at 8,000 a second", timeOf(300, 8000), 37.5, " ms", "Use the rate you are given.");
  expect("The first sample is at zero", timeOf(0, 96000), 0, " ms", "Sample number 0 is the start of the recording.");
  expect("5 mV at 2 mV per pascal", pressureOf(5, 2), 2.5, " Pa", "Divide the voltage by the sensitivity.");
  expect("A negative voltage is a negative pressure", pressureOf(-3, 0.5), -6, " Pa", "Keep the sign. The water is stretched here.");
  expect("Crests 0.5 ms apart", frequencyFrom(0.125, 0.625), 2000, " Hz", "One cycle is the second time minus the first. Divide 1,000 by it.");
  expect("Crests 4 ms apart, later on", frequencyFrom(10, 14), 250, " Hz", "Use the gap between the crests, not the time since the start.");
}
`,
    },
  },
  {
    id: 'masc-139',
    will: 'You’ll measure how far a beacon stands above the noise, first in a quiet sea and then as a ship goes by.',
    matters: 'This matters because Nautilus can lose its beacon without moving, if the sea around it gets louder.',
    minutes: '10–15',
    needs: ['masc-031', 'masc-137'],
    success: 'The same 95 dB beacon stands 15 dB above a quiet sea and 9 dB below the noise when the ship is closest.',
    watch: 'Can you still distinguish the call when a ship passes the hydrophone?',
    after: 'Compare the sound you care about with the background in the same frequency band. A louder background leaves less margin for detection.',
    explain: [
      'Ambient noise is everything the hydrophone hears that is not your signal. Wind, rain, snapping shrimp and distant ships all add to it. It changes with the hour and the place.',
      'What counts is how far the signal stands above the noise. Both are levels in dB re 1 µPa, so you subtract. A 95 dB beacon over 80 dB of noise has a margin of 15 dB. In radio you call this signal-to-noise ratio. Many receivers need about 10 dB.',
      'Two noises do not add as decibels. Turn each level into a power with `std::pow(10, a / 10)`, which means 10 raised to a ÷ 10. Add the powers, then turn the sum back with `10 * std::log10(sum)`. Two noises of 80 dB make 83 dB, not 160.',
      'This assumes the noises are unrelated and that every level covers the same band of frequencies. As in radio, a wider band lets in more noise.',
      'One thing is different. A radio is often limited by noise from its own electronics. A hydrophone is usually limited by the sea, so a better amplifier will not help.',
    ],
    equation: ['N=10\\log_{10}\\left(10^{a/10}+10^{b/10}\\right)', 'Total noise N equals 10 times the base ten logarithm of ten to the power a over ten, plus ten to the power b over ten.'],
    predict: {
      ask: 'The background is 80 dB re 1 µPa. A ship adds another 80 dB re 1 µPa. What is the total?',
      choices: [
        { text: '83 dB', right: true, why: 'Yes. Twice the power is 3 dB more.' },
        { text: '160 dB', why: 'That adds the logarithms. 160 dB would be 100 million times more power, not twice as much.' },
        { text: '80 dB', why: 'The ship adds as much power as was there already, so the total has to rise.' },
      ],
    },
    steps: [
      'Press Run. Look at the noise line on the chart. Two levels near 80 dB should not make 160.',
      'Fix `together` so it adds powers.',
      'Make `margin` return the signal minus the noise. Read how far the beacon drops as the ship passes.',
      'Submit.',
    ],
    hints: [
      'Decibels are logarithms. Undo the logarithm, add, then take it again.',
      '`std::pow(10, a / 10)` is the power for level a. You need the same for b.',
      '`return 10 * std::log10(std::pow(10, a / 10) + std::pow(10, b / 10));` and `return signal - noise;`',
    ],
    cause: { text: 'If two equal noises give 86 dB, you used 20 where these powers need 10. Go back to', lesson: 'masc-137' },
    gained: 'Nautilus can now tell a weak beacon from a noisy sea.',
    task: {
      kind: 'code',
      file: 'noise.cpp',
      plot: { x: 'Seconds', y: 'Level, dB re 1 µPa', lines: ['All the noise', 'Beacon'] },
      starter: cc`#include <cmath>

// Every level is in dB re 1 micropascal, in the receiver's band.

// The level of two unrelated noises heard at once.
double together(double a, double b) {
  return a + b;
}

// How far the signal stands above the noise, in dB. Negative means below it.
double margin(double signal, double noise) {
  return signal;
}
`,
      solution: cc`#include <cmath>

// Every level is in dB re 1 micropascal, in the receiver's band.

// The level of two unrelated noises heard at once.
double together(double a, double b) {
  return 10 * std::log10(std::pow(10, a / 10) + std::pow(10, b / 10));
}

// How far the signal stands above the noise, in dB. Negative means below it.
double margin(double signal, double noise) {
  return signal - noise;
}
`,
      harness: cc`#include "check.hpp"
#include "noise.cpp"

int main() {
  using namespace masc;
  // A simple teaching model. A ship of 150 dB re 1 uPa at 1 m, in the receiver's band,
  // passes 200 m from Nautilus at 10 m/s. Its sound spreads as a sphere.
  double closest = 0;
  for (int t = 0; t <= 600; t += 10) {
    double metres = std::hypot(200, 10.0 * (t - 300));
    double noise = together(80, 150 - 20 * std::log10(metres));
    row(t, noise, 95);
    if (t == 300) closest = noise;
  }
  auto tidyLevel = [](double v) { return text(std::round(v * 10) / 10); };
  double quiet = margin(95, 80), loud = margin(95, closest);
  std::string words = "Margin in a quiet sea: " + tidyLevel(quiet) + " dB. Margin with the ship at its closest: " + tidyLevel(loud) + " dB.";
  std::cout << "Beacon 95 dB, background 80 dB, both re 1 uPa\n" << words << '\n';
  say(words);
  if (!submitting()) return 0;
  expect("A 95 dB beacon in a quiet sea", margin(95, 80), 15, " dB", "Take the noise level away from the signal level.");
  expect("Two equal noises", together(80, 80), 83.0103, " dB", "Add powers, not decibels. Twice the power is 3 dB more.");
  expect("A ship over the background", together(80, 104), 104.017, " dB", "The louder noise sets the level and the quiet one adds very little.");
  expect("A faint noise adds almost nothing", together(90, 50), 90.0004, " dB", "50 dB is 10,000 times less power than 90 dB.");
  double one = together(70, 76), two = together(76, 70);
  check("The order does not matter", nearly(one, 76.9732) && nearly(two, 76.9732), text(one) + " dB and " + text(two) + " dB, expected 76.9732 dB", "Treat both noises the same way.");
  expect("The same beacon with the ship", margin(95, together(80, 104)), -9.01726, " dB", "Take the combined noise away from the signal.");
  expect("A signal under the noise is negative", margin(60, 72), -12, " dB", "Signal minus noise, in that order.");
}
`,
    },
  },
  {
    id: 'masc-140',
    will: 'You’ll plot how much level a ping loses as it spreads out.',
    matters: 'This matters because the loss sets how far Nautilus can be from the boat and still be heard.',
    minutes: '10–15',
    needs: ['masc-025', 'masc-137'],
    success: 'The loss is 0 dB at 1 m and rises 20 dB for each ten times in range, until the seabed gets in the way. Then it rises 10 dB.',
    watch: 'Where does the same amount of wave energy go when the radius doubles?',
    after: 'A spherical wave covers four times the area at twice the range. Boundaries and absorption can change that ideal result in the ocean.',
    explain: [
      'A small source in open water sends sound out as a growing sphere. The area of a sphere grows with the square of its radius. At twice the range the same energy covers four times the area, and the level drops by 6 dB.',
      'Source levels are given at 1 m, so loss is counted from there. It is 20 × log10(range), with range in metres. That is 0 dB at 1 m, 20 dB at 10 m and 40 dB at 100 m.',
      'In shallow water the sphere soon meets the surface and the seabed. After that sound can only spread sideways, like a growing cylinder. Each ten times in range now costs 10 dB. In this ideal model the change comes where range equals water depth. Real water changes over gradually.',
      'In 100 m of water, a receiver 1,000 m away loses 40 dB getting to 100 m, then 10 dB more. That is 50 dB. A sphere all the way would lose 60.',
      'Radio path loss starts with the same 20 log of distance. Its extra frequency term comes from the size of the receiving antenna. Spreading has no frequency in it. Underwater, frequency costs you in another way, which is the next lesson.',
    ],
    equation: [
      'L=\\begin{cases}20\\log_{10}r & r\\le D\\\\20\\log_{10}D+10\\log_{10}(r/D) & r>D\\end{cases}',
      'Loss L equals 20 log of range r, up to water depth D. Beyond that, it is 20 log of D plus 10 log of r over D.',
    ],
    predict: {
      ask: 'The water is 2,000 m deep. Nautilus moves from 100 m to 200 m from the source. How does the spreading loss change?',
      choices: [
        { text: '3 dB more', why: 'That is the cylinder rule. At 200 m in deep water the sound is still spreading as a sphere.' },
        { text: '6 dB more', right: true, why: 'Yes. Four times the area, and 20 × log10(2) is 6.' },
        { text: 'Twice as many dB', why: 'Doubling the range adds a fixed 6 dB. It goes from 40 dB to 46 dB, not to 80.' },
      ],
    },
    steps: [
      'Press Run. The dashed line is a sphere all the way. Compare the two lines at 100 m, where they should meet.',
      'Make the loss spherical as far as the water depth.',
      'Beyond the water depth, add 10 dB for each ten times in range.',
      'Return 0 when the range is under 1 m, then submit.',
    ],
    hints: [
      'You need an if. The two parts use different numbers in front of the logarithm.',
      'The second part starts from the loss at the water depth, then adds 10 × log10(range ÷ depth).',
      'After the two ifs, finish with `return 20 * std::log10(waterDepth) + 10 * std::log10(range / waterDepth);`',
    ],
    cause: { text: 'If the loss jumps where the range passes the water depth, the second part is not starting from the first. For if, go back to', lesson: 'masc-025' },
    gained: 'Nautilus can now estimate how much weaker a ping gets with range.',
    task: {
      kind: 'code',
      file: 'spreading.cpp',
      plot: { x: 'Range, m', y: 'Loss, dB', lines: ['Your loss', 'Sphere all the way'] },
      starter: cc`#include <cmath>

// Spreading loss in dB, counted from 1 m away from the source.
// range and waterDepth are in metres. Closer than 1 m, the loss is 0.
double spreadingLoss(double range, double waterDepth) {
  return 10 * std::log10(range);
}
`,
      solution: cc`#include <cmath>

// Spreading loss in dB, counted from 1 m away from the source.
// range and waterDepth are in metres. Closer than 1 m, the loss is 0.
double spreadingLoss(double range, double waterDepth) {
  if (range < 1) {
    return 0;
  }
  if (range <= waterDepth) {
    return 20 * std::log10(range);
  }
  return 20 * std::log10(waterDepth) + 10 * std::log10(range / waterDepth);
}
`,
      harness: cc`#include "check.hpp"
#include "spreading.cpp"

int main() {
  using namespace masc;
  // An ideal model. Nothing is absorbed, and the surface and seabed reflect everything.
  for (int i = 0; i <= 100; ++i) {
    double r = i == 0 ? 1 : 10 * i;
    row(r, spreadingLoss(r, 100), 20 * std::log10(r));
  }
  std::string words = "In 100 m of water you lose " + text(spreadingLoss(100, 100)) + " dB by 100 m and " + text(spreadingLoss(1000, 100)) + " dB by 1,000 m. A sphere all the way would lose 60 dB.";
  std::cout << words << '\n';
  say(words);
  if (!submitting()) return 0;
  expect("No loss at 1 m", spreadingLoss(1, 1000), 0, " dB", "Levels are counted from 1 m, and log10 of 1 is 0.");
  expect("10 m in deep water", spreadingLoss(10, 1000), 20, " dB", "A sphere needs 20 in front of the logarithm.");
  expect("Twice the range in deep water", spreadingLoss(200, 1000) - spreadingLoss(100, 1000), 6.0206, " dB", "Both ranges are less than the depth, so both are still a sphere.");
  expect("Range equal to the depth", spreadingLoss(50, 50), 33.9794, " dB", "The sphere lasts as far as the water depth.");
  expect("500 m in 50 m of water", spreadingLoss(500, 50), 43.9794, " dB", "Start from the loss at 50 m, then add 10 dB for ten times the range.");
  expect("5,000 m in 20 m of water", spreadingLoss(5000, 20), 50, " dB", "Use the water depth you are given.");
  expect("Closer than 1 m", spreadingLoss(0.2, 50), 0, " dB", "A negative loss would mean the sea made the ping louder. Return 0 under 1 m.");
}
`,
    },
  },
  {
    id: 'masc-141',
    will: 'You’ll compare how much sound the sea soaks up at 10 kHz and at 50 kHz.',
    matters: 'This matters because Nautilus’s modem has to trade data rate against range, and absorption sets the price.',
    minutes: '15–20',
    needs: ['masc-136', 'masc-140'],
    success: 'Over 2 km the 50 kHz ping loses about 33 dB more than the 10 kHz one, and both match the published formula.',
    watch: 'Which two dissolved chemicals add to the loss in seawater, and up to what frequency does each one matter?',
    after: 'The video lists the causes without numbers. Your formula has one term for each of them.',
    explain: [
      'Spreading thins the energy out. Absorption is different. It turns sound into heat on the way, and it does so much faster at high frequency.',
      'Absorption is given in dB per kilometre, so a path of 2 km loses twice as much as a path of 1 km. You add it to the spreading loss. Spreading uses metres and absorption uses kilometres, so watch the units.',
      'You’ll use Thorp’s formula from 1967, in its usual metric form. Its first term is boric acid, the second is magnesium sulfate and the third is the water’s own viscosity. It was fitted to seawater near 4 °C at about 1,000 m, so treat it as an estimate elsewhere.',
      'At 10 kHz it gives 1.19 dB per km. At 50 kHz it gives 17.5 dB per km. Over 2 km that is 2.4 dB against 34.9 dB.',
      'Radio has it far worse. In seawater a 10 kHz radio wave loses about 3.5 dB every metre. In clear air Wi-Fi loses almost nothing this way, so your link budgets could ignore it. Underwater it decides which frequencies you can use.',
    ],
    equation: [
      'a=\\frac{0.11f^2}{1+f^2}+\\frac{44f^2}{4100+f^2}+0.000275f^2+0.003',
      'Absorption a in dB per kilometre is the sum of four terms. Each of the first three uses frequency f squared, with f in kilohertz.',
    ],
    predict: {
      ask: 'Absorption at 50 kHz is 17.5 dB per km. How much is absorbed over 200 m?',
      choices: [
        { text: '3,500 dB', why: 'That multiplies by 200. The figure is for each kilometre, so 200 m has to go in as 0.2.' },
        { text: '17.5 dB', why: 'That is a whole kilometre. 200 m is a fifth of it.' },
        { text: '3.5 dB', right: true, why: 'Yes. 17.5 × 0.2. Spreading loss comes on top of that.' },
      ],
    },
    steps: [
      'Press Run. Read the loss at 2,000 m. It is far beyond anything a modem could cope with, so a unit must be wrong.',
      'In `pathLoss`, convert metres to kilometres for the absorption part.',
      'In `absorption`, compare `f2` with the equation above and fix it.',
      'Make `extraLoss` compare the two frequencies, then submit.',
    ],
    hints: [
      'There is one fault in each of the first two functions. Neither is in the long line.',
      'f2 should be the frequency times itself. Divide metres by 1,000 for the absorption part only.',
      '`double f2 = kilohertz * kilohertz;` and `+ absorption(kilohertz) * metres / 1000` and `return pathLoss(metres, high) - pathLoss(metres, low);`',
    ],
    cause: { text: 'If the absorption is right and the path is wrong, check the spreading part too. Go back to', lesson: 'masc-140' },
    gained: 'Nautilus can now choose a frequency that will still be heard at the range it needs.',
    task: {
      kind: 'code',
      file: 'absorption.cpp',
      plot: { x: 'Range, m', y: 'Loss, dB', lines: ['50 kHz', '10 kHz'] },
      starter: cc`#include <cmath>

// Absorption in dB per kilometre, by Thorp's formula (1967). Frequency is in kHz.
double absorption(double kilohertz) {
  double f2 = kilohertz;   // frequency squared
  return 0.11 * f2 / (1 + f2) + 44 * f2 / (4100 + f2) + 0.000275 * f2 + 0.003;
}

// Loss over a whole path in dB. Spreads as a sphere from 1 m, with absorption on top.
double pathLoss(double metres, double kilohertz) {
  return 20 * std::log10(metres) + absorption(kilohertz) * metres;
}

// How many more dB the higher frequency loses over the same path.
double extraLoss(double metres, double low, double high) {
  return 0;
}
`,
      solution: cc`#include <cmath>

// Absorption in dB per kilometre, by Thorp's formula (1967). Frequency is in kHz.
double absorption(double kilohertz) {
  double f2 = kilohertz * kilohertz;   // frequency squared
  return 0.11 * f2 / (1 + f2) + 44 * f2 / (4100 + f2) + 0.000275 * f2 + 0.003;
}

// Loss over a whole path in dB. Spreads as a sphere from 1 m, with absorption on top.
double pathLoss(double metres, double kilohertz) {
  return 20 * std::log10(metres) + absorption(kilohertz) * metres / 1000;
}

// How many more dB the higher frequency loses over the same path.
double extraLoss(double metres, double low, double high) {
  return pathLoss(metres, high) - pathLoss(metres, low);
}
`,
      harness: cc`#include "check.hpp"
#include "absorption.cpp"

int main() {
  using namespace masc;
  for (int i = 0; i <= 100; ++i) {
    double r = i == 0 ? 1 : 40 * i;
    row(r, pathLoss(r, 50), pathLoss(r, 10));
  }
  auto whole = [](double v) { return text(std::round(v * 10) / 10); };
  std::string words = "At 2,000 m the 10 kHz ping has lost " + whole(pathLoss(2000, 10)) + " dB and the 50 kHz ping has lost " + whole(pathLoss(2000, 50)) + " dB.";
  std::cout << "Absorption at 10 kHz: " << absorption(10) << " dB per km\nAbsorption at 50 kHz: " << absorption(50) << " dB per km\n" << words << '\n';
  say(words);
  if (!submitting()) return 0;
  expect("Absorption at 10 kHz", absorption(10), 1.18703, " dB per km", "f2 should be the frequency squared.");
  expect("Absorption at 50 kHz", absorption(50), 17.4671, " dB per km", "f2 should be the frequency squared.");
  expect("Absorption at 3 kHz", absorption(3), 0.200849, " dB per km", "f2 should be the frequency squared.");
  expect("2 km at 10 kHz", pathLoss(2000, 10), 68.3947, " dB", "66 dB of spreading and 2.4 dB of absorption. Turn metres into kilometres.");
  expect("100 m at 50 kHz", pathLoss(100, 50), 41.7467, " dB", "40 dB of spreading and a tenth of a kilometre of absorption.");
  check("Almost no loss at 1 m", nearly(pathLoss(1, 10), 0, 0.01), text(pathLoss(1, 10)) + " dB", "One metre is a thousandth of a kilometre.");
  expect("The price of 50 kHz over 2 km", extraLoss(2000, 10, 50), 32.5602, " dB", "Take the loss at the low frequency away from the loss at the high one.");
  expect("The same frequency costs nothing extra", extraLoss(1500, 25, 25), 0, " dB", "Both paths are the same, so the difference is zero.");
}
`,
    },
  },
  {
    id: 'masc-142',
    will: 'You’ll model the speed of sound from temperature, salt and depth, and find out which one matters most.',
    matters: 'This matters because Nautilus turns travel times into ranges, and the speed can change by 40 m/s in one dive.',
    minutes: '15–20',
    needs: ['masc-034', 'masc-135'],
    success: 'Your speeds match a published formula, and you name the main cause of a change in four different places.',
    watch: 'What changes between layers of the ocean that lets sound follow an unusual path?',
    after: 'Use a measured depth profile. Where the sound speed changes, a slanted ray bends, and a minimum can guide the sound.',
    explain: [
      'The speed of sound is not fixed. It rises when water is warmer, saltier or deeper. A sound-speed profile is a chart of speed against depth.',
      'You’ll use Medwin’s formula from 1975. T is temperature in °C. S is salinity, the grams of salt in each kilogram of seawater, about 35 in the open ocean. z is depth in metres. It holds from 0 to 35 °C and down to 1,000 m.',
      'Near 15 °C, one degree warmer adds about 3 m/s. One more gram of salt adds about 1.2 m/s. Another 100 m of depth adds 1.6 m/s.',
      'Check it against someone else’s work. At 25 °C, salinity 35 and 1,000 m it gives 1,550.4 m/s. Mackenzie’s longer formula from 1981 gives 1,550.7.',
      'To find which one caused a change, alter one thing at a time. Take the first water, give it only the new temperature, and see how far the speed moves. Do the same for salt and depth. The biggest move is the main cause.',
      'Air does this to radio a little, by parts in ten thousand. In the sea it can be 3%.',
    ],
    equation: [
      'c=1449.2+4.6T-0.055T^2+0.00029T^3+(1.34-0.010T)(S-35)+0.016z',
      'Sound speed c in metres per second is a base figure plus a temperature part, a salinity part measured from 35, and 0.016 times depth z.',
    ],
    predict: {
      ask: 'Nautilus dives from 20 °C water at the surface to 8 °C water at 100 m. The salt does not change. What happens to the speed of sound?',
      choices: [
        { text: 'It falls, because the water is colder', right: true, why: 'Yes. Temperature takes away about 40 m/s and depth gives back 1.6.' },
        { text: 'It rises, because deeper is faster', why: 'Depth adds only 1.6 m/s over 100 m. Losing 12 degrees takes away about 40 m/s.' },
        { text: 'It stays about the same', why: 'That needs the two effects to be equal. Here one is about 25 times the other.' },
      ],
    },
    steps: [
      'Press Run. The open sea and the river mouth are equally warm but not equally salty. The starter gives them the same speed.',
      'Add the missing part to `soundSpeed`. Check the 25 °C, 1,000 m case against the 1,550.4 above.',
      'Finish `mainCause`. Copy the temperature pattern for salinity and depth, then return the name of the biggest.',
      'Submit.',
    ],
    hints: [
      'The equation has a part with S − 35 in it. The code does not.',
      '`std::fabs` gives the size of a number without its sign. You need three of those sizes, then two ifs.',
      '`Water salty = a; salty.salinity = b.salinity; double bySalinity = std::fabs(soundSpeed(salty) - start);`',
    ],
    cause: { text: 'If mainCause always gives the same answer, check you changed one member of each copy. For structs, go back to', lesson: 'masc-034' },
    gained: 'Nautilus can now predict the speed of sound around it and say why it changed.',
    task: {
      kind: 'code',
      file: 'profile.cpp',
      plot: { x: 'Depth, m', y: 'Speed of sound, m/s', lines: ['Your model', 'If only depth changed'] },
      starter: cc`#include <cmath>
#include <string>

struct Water {
  double temperature;   // degrees Celsius
  double salinity;      // grams of salt per kilogram, about 35 in the open ocean
  double depth;         // metres
};

// Speed of sound in m/s, by Medwin's formula (1975).
double soundSpeed(Water w) {
  double T = w.temperature;
  return 1449.2 + 4.6 * T - 0.055 * T * T + 0.00029 * T * T * T + 0.016 * w.depth;
}

// Which one changes the speed most between water a and water b?
// Returns "temperature", "salinity" or "depth".
std::string mainCause(Water a, Water b) {
  double start = soundSpeed(a);
  Water warm = a;                      // the same water
  warm.temperature = b.temperature;    // with only its temperature changed
  double byTemperature = std::fabs(soundSpeed(warm) - start);
  return "temperature";
}
`,
      solution: cc`#include <cmath>
#include <string>

struct Water {
  double temperature;   // degrees Celsius
  double salinity;      // grams of salt per kilogram, about 35 in the open ocean
  double depth;         // metres
};

// Speed of sound in m/s, by Medwin's formula (1975).
double soundSpeed(Water w) {
  double T = w.temperature;
  return 1449.2 + 4.6 * T - 0.055 * T * T + 0.00029 * T * T * T + (1.34 - 0.010 * T) * (w.salinity - 35) + 0.016 * w.depth;
}

// Which one changes the speed most between water a and water b?
// Returns "temperature", "salinity" or "depth".
std::string mainCause(Water a, Water b) {
  double start = soundSpeed(a);
  Water warm = a;                      // the same water
  warm.temperature = b.temperature;    // with only its temperature changed
  double byTemperature = std::fabs(soundSpeed(warm) - start);
  Water salty = a;
  salty.salinity = b.salinity;
  double bySalinity = std::fabs(soundSpeed(salty) - start);
  Water deep = a;
  deep.depth = b.depth;
  double byDepth = std::fabs(soundSpeed(deep) - start);
  if (byTemperature >= bySalinity && byTemperature >= byDepth) {
    return "temperature";
  }
  if (bySalinity >= byDepth) {
    return "salinity";
  }
  return "depth";
}
`,
      harness: cc`#include "check.hpp"
#include "profile.cpp"

int main() {
  using namespace masc;
  // A simple teaching profile. Mixed water at 20 C to 50 m, then cooling towards 4 C. Salinity 35.
  double slowest = 1e9, at = 0;
  for (int z = 0; z <= 1000; z += 10) {
    double T = z <= 50 ? 20 : 4 + 16 * std::exp(-(z - 50) / 150.0);
    double c = soundSpeed({T, 35, (double)z});
    row(z, c, soundSpeed({20, 35, (double)z}));
    if (c < slowest) slowest = c, at = z;
  }
  std::string words = "Sound is slowest at " + text(at) + " m, where your model gives " + text(std::round(slowest * 10) / 10) + " m/s.";
  std::cout << "Open sea, 15 C, salinity 35: " << soundSpeed({15, 35, 0}) << " m/s\nRiver mouth, 15 C, salinity 5: " << soundSpeed({15, 5, 0})
            << " m/s\nMain cause of the difference: " << mainCause({15, 35, 0}, {15, 5, 0}) << '\n' << words << '\n';
  say(words);
  if (!submitting()) return 0;
  expect("Warm, salty and deep", soundSpeed({25, 35, 1000}), 1550.36, " m/s", "Compare each part with the equation.");
  expect("A cold freshwater lake", soundSpeed({10, 0, 0}), 1446.59, " m/s", "Add the salinity part. It is negative when S is under 35.");
  expect("Seawater at 0 C", soundSpeed({0, 35, 0}), 1449.2, " m/s", "With T at 0 and S at 35, only the first number is left.");
  expect("Cold, deep and a little fresher", soundSpeed({4, 34.5, 800}), 1478.89, " m/s", "Compare each part with the equation.");
  auto cause = [](const std::string& name, Water a, Water b, const std::string& want) {
    std::string got = mainCause(a, b);
    check(name, got == want, "you said " + got, "Change one thing at a time in a copy of a. Compare the sizes, without their signs.");
  };
  cause("Surface to 100 m in summer", {20, 35, 0}, {8, 35, 100}, "temperature");
  cause("Into a river mouth", {15, 35, 2}, {14, 5, 6}, "salinity");
  cause("Deep water down to 1,000 m", {5, 34.5, 400}, {4, 34.9, 1000}, "depth");
  cause("Rising from the deep", {4, 35, 900}, {4.5, 34.8, 200}, "depth");
}
`,
    },
  },
  {
    id: 'l5',
    will: 'You’ll trace a sound path as it bends from one layer of the ocean to the next.',
    matters: 'This matters because Nautilus can be in plain line with the boat and still hear nothing, if the sound bends away.',
    minutes: '15–20',
    needs: ['masc-051', 'masc-142'],
    success: 'The ray bends towards slower water, turns back when it has to, and stays in the slow layer for 8 km.',
    watch: 'What does the skier do on reaching slower snow, and what does sound do in the slow layer?',
    after: 'The video explains the bend with a skier. You’ll work out the angle at each step from the two sound speeds.',
    explain: [
      'Picture the sea as thin flat layers, each with its own speed of sound. A ray is a line that shows which way the wave is going. Its angle here is measured from horizontal. Positive heads down and negative heads up.',
      'Where two layers meet, cos(angle) ÷ speed stays the same. This is Snell’s law. If the next layer is slower, the cosine gets smaller and the ray gets steeper. If it is faster, the ray flattens. Either way it bends towards the slower side.',
      'A ray at 10° in 1,500 m/s water meets a layer at 1,480 m/s. Its cosine is 0.985, and 0.985 × 1,480 ÷ 1,500 is 0.972. The angle with that cosine is 13.7°.',
      'Sometimes the sum gives more than 1. No angle has a cosine that big, so the ray cannot enter. It turns back at the same angle.',
      'You know this from optical fibre, where light is trapped in a slow core. A slow layer in the sea traps sound the same way. The difference is that nobody built it. The layers move with the weather and the season, and so does the path.',
    ],
    equation: [
      '\\cos\\theta_2=\\cos\\theta_1\\,\\frac{c_2}{c_1}',
      'The cosine of the new angle equals the cosine of the old angle times the new speed divided by the old speed.',
    ],
    predict: {
      ask: 'A ray is heading down. It passes from 1,490 m/s water into 1,500 m/s water. Which way does it bend?',
      choices: [
        { text: 'It gets steeper', why: 'That happens going into slower water. This layer is faster.' },
        { text: 'It flattens towards horizontal', right: true, why: 'Yes. It bends back towards the slower water above it.' },
        { text: 'It carries straight on', why: 'That is only true if both speeds are the same. Nothing has to be in the way for sound to bend.' },
      ],
    },
    steps: [
      'Press Run. The starter never changes the angle. See how far the ray gets before it hits the seabed.',
      'Use the equation to get the new cosine, then `std::acos` to turn it into an angle.',
      'If the cosine is more than 1, return the old angle with its sign changed.',
      'Make sure a ray heading up still heads up after it bends. Submit.',
    ],
    hints: [
      '`std::cos` needs radians. Divide the angle by `degrees` going in, and multiply by `degrees` coming out.',
      '`std::acos` never gives a negative answer. If the ray was heading up, put the minus sign back.',
      '`double c = std::cos(angle / degrees) * next / here;` then `if (c > 1) { return -angle; }` and then `double bent = std::acos(c) * degrees;`',
    ],
    cause: { text: 'If the angles are wildly wrong, degrees and radians are mixed up. Go back to', lesson: 'masc-051' },
    gained: 'Nautilus can now tell when sound will follow a layer instead of a straight line.',
    task: {
      kind: 'code',
      file: 'ray.cpp',
      plot: { x: 'Range, m', y: 'Height above the seabed, m', lines: ['Sound ray', 'Slowest water'] },
      starter: cc`#include <cmath>

const double degrees = 57.29577951308232;   // how many in one radian

// angle is in degrees from horizontal. Positive heads down, negative heads up.
// The ray is in a layer with sound speed here, and meets one with sound speed next.
// Returns the angle in the next layer. If the ray cannot enter, returns -angle.
double nextAngle(double angle, double here, double next) {
  return angle;
}
`,
      solution: cc`#include <cmath>

const double degrees = 57.29577951308232;   // how many in one radian

// angle is in degrees from horizontal. Positive heads down, negative heads up.
// The ray is in a layer with sound speed here, and meets one with sound speed next.
// Returns the angle in the next layer. If the ray cannot enter, returns -angle.
double nextAngle(double angle, double here, double next) {
  double c = std::cos(angle / degrees) * next / here;
  if (c > 1) {
    return -angle;
  }
  double bent = std::acos(c) * degrees;
  if (angle < 0) {
    return -bent;
  }
  return bent;
}
`,
      harness: cc`#include "check.hpp"
#include "ray.cpp"
#include <algorithm>

struct Path { double reach; double swing; bool hit; };
// A simple teaching model. 200 m of water in layers 2 m thick, slowest halfway down.
static double speedIn(int layer) { return 1480 + 0.2 * std::fabs(2 * layer + 1 - 100); }
static Path trace(double angle, bool show) {
  int layer = angle >= 0 ? 50 : 49;
  double x = 0, z = 100, swing = 0;
  if (show) masc::row(0, 100, 100);
  while (x < 8000) {
    int way = angle >= 0 ? 1 : -1;
    double slope = std::tan(std::fabs(angle) / 57.29577951308232);
    x += std::min(200.0, 2 / std::max(slope, 1e-9));
    z += 2 * way;
    swing = std::max(swing, std::fabs(z - 100));
    if (show) masc::row(x, 200 - z, 100);
    int beyond = layer + way;
    if (beyond < 0 || beyond > 99) return {x, swing, true};
    double turned = nextAngle(angle, speedIn(layer), speedIn(beyond));
    if (!std::isfinite(turned)) return {x, swing, true};
    if (turned * way > 0) layer = beyond;
    angle = turned;
  }
  return {x, swing, false};
}
int main() {
  using namespace masc;
  Path p = trace(8, true);
  std::string words = p.hit ? "The ray stops at " + text(std::round(p.reach)) + " m, at the edge of the water." : "The ray is still in the slow layer at 8,000 m. It never gets more than " + text(p.swing) + " m from the middle.";
  std::cout << "A ray leaves the slowest water at 8 degrees down.\n10 degrees in 1,500 m/s water becomes " << nextAngle(10, 1500, 1480) << " degrees in 1,480 m/s water.\n" << words << '\n';
  say(words);
  if (!submitting()) return 0;
  expect("Into slower water", nextAngle(10, 1500, 1480), 13.669, " degrees", "The new cosine is the old one times next, divided by here.");
  expect("Into faster water", nextAngle(10, 1500, 1520), 3.67961, " degrees", "Faster water should flatten the ray. Check which speed is on top.");
  expect("The same speed on both sides", nextAngle(25, 1500, 1500), 25, " degrees", "With no change of speed there is no bend.");
  expect("Too flat to get in", nextAngle(10, 1500, 1530), -10, " degrees", "The cosine is more than 1, so return the old angle with its sign changed.");
  expect("Heading up into slower water", nextAngle(-10, 1500, 1480), -13.669, " degrees", "acos gives a positive angle. Put the minus sign back for a ray heading up.");
  expect("Heading up and turned back", nextAngle(-5, 1490, 1500), 5, " degrees", "Changing the sign of -5 gives 5, so the ray now heads down.");
  check("The ray stays in the slow layer", !p.hit && p.swing > 50 && p.swing < 90, (p.hit ? "stopped at " : "reached ") + text(std::round(p.reach)) + " m", "It should bend back each time it gets into faster water.");
}
`,
    },
  },
  {
    id: 'ray',
    will: 'You’ll work out which direction a sound should arrive from when you know where both ends are.',
    matters: 'This matters because Nautilus can check what it hears against where the boat really is.',
    minutes: '10–15',
    needs: ['f3', 'masc-051', 'l5'],
    success: 'Your bearing is right in every quarter of the compass, and your elevation is right for a source above, level or below.',
    watch: 'Which distance runs along the ground? Where is the angle measured from?',
    after: 'The vertical separation is the side opposite the elevation angle. The horizontal range is adjacent. Their ratio is the tangent. For a direct sound arrival use the same length unit on both sides and keep the sign of the vertical separation.',
    explain: [
      'The direct arrival is the sound that came straight from the source, without touching the surface or the seabed. It is usually the first one you hear.',
      'Two angles say where it came from. Bearing is the compass direction to the source, clockwise from north. Elevation is the angle above horizontal, positive up. Depth grows downwards, so a source with a smaller depth than Nautilus is above it.',
      'Say Nautilus is at 20 m and a boat is at the surface, 30 m east and 40 m north. The flat distance is 50 m. The bearing is 36.9° and the elevation is 21.8°.',
      '`std::atan2(up, along)` gives the angle whose slope is up over along, in radians, and it copes with zero. For a compass bearing, east goes first and north second. Its answer runs from −180° to 180°, so add 360 to a negative one.',
      'With a directional radio antenna you mostly care about bearing. Under water the source is often well above or below, so elevation matters as much.',
      'This treats the ray as straight. With a typical change of speed with depth, 1,000 m of range bends the angle by about 0.3°. Over short ranges you can ignore that.',
    ],
    equation: [
      'E=\\operatorname{atan2}(z_{\\rm here}-z_{\\rm source},\\;r)',
      'Elevation E is the angle whose slope is the depth here minus the depth of the source, over the flat distance r.',
    ],
    predict: {
      ask: 'Nautilus is at 30 m. The source is at 80 m. Is the elevation of the arrival positive or negative?',
      choices: [
        { text: 'Positive, because 80 is more than 30', why: 'Depth grows downwards. A bigger depth is further down, and elevation is positive upwards.' },
        { text: 'Zero, because sound spreads every way', why: 'It leaves in every direction, but the part that reaches Nautilus came along one line.' },
        { text: 'Negative, because the source is below', right: true, why: 'Yes. 30 − 80 is −50, so the sound comes up from below.' },
      ],
    },
    steps: [
      'Press Run. The boat is north-east of Nautilus and above it. See whether either angle agrees.',
      'Fix `bearingTo`. North should be 0 and east should be 90.',
      'Bring negative bearings into the range 0 to 360.',
      'Fix the sign in `elevationTo`, then submit.',
    ],
    hints: [
      'On a compass the angle grows from north towards east. In the starter it grows from east towards north.',
      'Store the bearing in a variable, then add 360 if it is under 0.',
      '`double bearing = std::atan2(east, north) * degrees;` and `here.depth - source.depth` for the height.',
    ],
    cause: { text: 'If only some quarters of the compass fail, look at the two inputs to atan2. For bearings, go back to', lesson: 'f3' },
    gained: 'Nautilus can now predict where a sound should come from and notice when it does not.',
    task: {
      kind: 'code',
      file: 'arrival.cpp',
      starter: cc`#include <cmath>

const double degrees = 57.29577951308232;   // how many in one radian

struct Place {
  double east;    // metres
  double north;   // metres
  double depth;   // metres, positive down
};

// Compass direction from here to the source, 0 to 360 degrees clockwise from north.
double bearingTo(Place here, Place source) {
  double east = source.east - here.east;
  double north = source.north - here.north;
  return std::atan2(north, east) * degrees;
}

// Angle of the source above horizontal, in degrees. Negative is below.
double elevationTo(Place here, Place source) {
  double flat = std::hypot(source.east - here.east, source.north - here.north);
  return std::atan2(source.depth - here.depth, flat) * degrees;
}
`,
      solution: cc`#include <cmath>

const double degrees = 57.29577951308232;   // how many in one radian

struct Place {
  double east;    // metres
  double north;   // metres
  double depth;   // metres, positive down
};

// Compass direction from here to the source, 0 to 360 degrees clockwise from north.
double bearingTo(Place here, Place source) {
  double east = source.east - here.east;
  double north = source.north - here.north;
  double bearing = std::atan2(east, north) * degrees;
  if (bearing < 0) {
    bearing = bearing + 360;
  }
  return bearing;
}

// Angle of the source above horizontal, in degrees. Negative is below.
double elevationTo(Place here, Place source) {
  double flat = std::hypot(source.east - here.east, source.north - here.north);
  return std::atan2(here.depth - source.depth, flat) * degrees;
}
`,
      harness: cc`#include "check.hpp"
#include "arrival.cpp"

int main() {
  using namespace masc;
  Place nautilus{0, 0, 20}, boat{30, 40, 0};
  std::cout << "Nautilus is at 20 m. The boat is 30 m east, 40 m north, at the surface.\nBearing " << bearingTo(nautilus, boat)
            << " degrees, elevation " << elevationTo(nautilus, boat) << " degrees\n";
  if (!submitting()) return 0;
  expect("Bearing to the boat", bearingTo(nautilus, boat), 36.8699, " degrees", "East goes first in atan2 and north second.");
  expect("Elevation of the boat", elevationTo(nautilus, boat), 21.8014, " degrees", "The boat is above Nautilus, so this should be positive.");
  expect("A source due west", bearingTo({0, 0, 20}, {-100, 0, 20}), 270, " degrees", "Add 360 to a negative bearing.");
  expect("A source at the same depth", elevationTo({0, 0, 20}, {-100, 0, 20}), 0, " degrees", "No difference in depth means the sound arrives level.");
  expect("A source deeper than Nautilus", elevationTo({0, 0, 20}, {0, -50, 70}), -45, " degrees", "It is below, so the elevation is negative.");
  expect("A source straight above", elevationTo({10, 10, 20}, {10, 10, 0}), 90, " degrees", "The flat distance is zero here. atan2 can cope with that.");
  Place away{100, 100, 30}, other{40, 180, 5};
  expect("Bearing when Nautilus has moved", bearingTo(away, other), 323.13, " degrees", "Measure from where Nautilus is, and add 360 to a negative bearing.");
  expect("Elevation when Nautilus has moved", elevationTo(away, other), 14.0362, " degrees", "Use the difference in both positions and both depths.");
}
`,
    },
  },
  {
    id: 'masc-145',
    will: 'You’ll sort a list of arrivals into new transmissions and echoes off the surface.',
    matters: 'This matters because counting an echo as a new ping gives Nautilus a range that is not there.',
    minutes: '15–20',
    needs: ['masc-030', 'l2', 'ray'],
    success: 'You predict when the surface echo should arrive, and count three transmissions in a list of six arrivals.',
    watch: 'Which copy of the signal arrives first? What makes the reflected copies late?',
    after: 'A reflection from the surface can lengthen an underwater path. Divide the extra metres by the sound speed to predict the extra seconds. Two arrivals can belong to one transmission.',
    explain: [
      'A ping leaves in every direction. Some goes straight to the receiver. Some goes up, bounces off the surface and arrives later. Hearing one ping more than once like this is called multipath.',
      'To find the length of the bounced path, treat the surface as a mirror. The echo seems to come from a copy of the source, the same distance above the water. So where the direct path uses the difference of the two depths, the bounced path uses their sum.',
      'Say the source is at 20 m, the receiver at 30 m and the flat distance is 40 m. The direct path is 41.2 m and the bounced path is 64.0 m. The extra 22.8 m takes 15.2 ms at 1,500 m/s.',
      'That delay is the clue. An arrival 15.2 ms after a ping is its echo. An arrival at any other time is a new transmission.',
      'You have met multipath in Wi-Fi, where 22.8 m is 76 nanoseconds. Here it is 200,000 times longer. At 1,000 bits per second, one echo lands on top of the next 15 bits.',
    ],
    equation: [
      '\\Delta t=\\frac{\\sqrt{r^2+(z_s+z_r)^2}-\\sqrt{r^2+(z_s-z_r)^2}}{c}',
      'The echo delay is the bounced path minus the direct path, divided by sound speed c. Here r is the flat distance, and z s and z r are the depths of source and receiver.',
    ],
    predict: {
      ask: 'The echo should come 15 ms after each ping. Two arrivals are 10 ms apart. What is the second one?',
      choices: [
        { text: 'A new transmission', right: true, why: 'Yes. It does not fit the echo delay, so something else was sent.' },
        { text: 'An echo, because it came so soon', why: 'Soon is not enough. The path fixes the delay at 15 ms, so 10 ms is too early for this echo.' },
        { text: 'The first ping, heard late', why: 'The direct path is the shortest one. Nothing from that ping arrives by it a second time.' },
      ],
    },
    steps: [
      'Press Run. Three pings were sent and six sounds arrived. See how many transmissions the starter counts.',
      'In `echoDelay`, work out the path by way of the surface.',
      'In the loop, skip an arrival that fits the echo delay. Count every other one.',
      'Submit. The lists include a missing echo and a quick second transmission.',
    ],
    hints: [
      '`std::hypot` gives both paths. Only the second input changes, from a difference to a sum.',
      'The gap is `arrivals[i] - last`. It is an echo if the gap is within 0.002 s of delay, and if there has been a ping already.',
      '`bool echo = pings > 0 && std::fabs(arrivals[i] - last - delay) <= 0.002;` then count only `if (!echo)`.',
    ],
    cause: { text: 'If an empty list or the first arrival is counted wrongly, look at how the loop starts. Go back to', lesson: 'masc-030' },
    gained: 'Nautilus can now hear one ping as one ping.',
    task: {
      kind: 'code',
      file: 'echo.cpp',
      starter: cc`#include <cmath>
#include <vector>

// Seconds from the direct arrival to its echo off the surface.
// flat is the horizontal distance. All distances are in metres, at 1,500 m/s.
double echoDelay(double flat, double sourceDepth, double receiverDepth) {
  double direct = std::hypot(flat, sourceDepth - receiverDepth);
  double bounced = direct;
  return (bounced - direct) / 1500;
}

// arrivals holds times in seconds, earliest first. delay is the echo delay.
// Counts transmissions. An arrival within 0.002 s of its echo time is an echo.
int countPings(const std::vector<double>& arrivals, double delay) {
  int pings = 0;
  double last = 0;   // when the latest transmission arrived
  for (int i = 0; i < (int)arrivals.size(); i++) {
    pings = pings + 1;
    last = arrivals[i];
  }
  return pings;
}
`,
      solution: cc`#include <cmath>
#include <vector>

// Seconds from the direct arrival to its echo off the surface.
// flat is the horizontal distance. All distances are in metres, at 1,500 m/s.
double echoDelay(double flat, double sourceDepth, double receiverDepth) {
  double direct = std::hypot(flat, sourceDepth - receiverDepth);
  double bounced = std::hypot(flat, sourceDepth + receiverDepth);
  return (bounced - direct) / 1500;
}

// arrivals holds times in seconds, earliest first. delay is the echo delay.
// Counts transmissions. An arrival within 0.002 s of its echo time is an echo.
int countPings(const std::vector<double>& arrivals, double delay) {
  int pings = 0;
  double last = 0;   // when the latest transmission arrived
  for (int i = 0; i < (int)arrivals.size(); i++) {
    double gap = arrivals[i] - last;
    bool echo = pings > 0 && std::fabs(gap - delay) <= 0.002;
    if (!echo) {
      pings = pings + 1;
      last = arrivals[i];
    }
  }
  return pings;
}
`,
      harness: cc`#include "check.hpp"
#include "echo.cpp"

int main() {
  using namespace masc;
  // Pings sent at 0, 0.1 and 0.25 s from 20 m down. Nautilus is at 30 m, 40 m away.
  // Worked out by hand: the direct sound takes 27.5 ms and its echo comes 15.2 ms later.
  const std::vector<double> heard = {0.0275, 0.0427, 0.1275, 0.1427, 0.2775, 0.2927};
  std::cout << "Timeline, one mark every 5 ms\n";
  std::string line(62, '.');
  for (double t : heard) line[(int)std::round(t * 200)] = '|';
  std::cout << line << "\nEcho expected " << std::round(echoDelay(40, 20, 30) * 10000) / 10 << " ms after each ping\nSix arrivals, "
            << countPings(heard, echoDelay(40, 20, 30)) << " counted as transmissions\n";
  if (!submitting()) return 0;
  auto delay = [](const std::string& name, double flat, double source, double receiver, double want, const std::string& advice) {
    expect(name, echoDelay(flat, source, receiver) * 1000, want, " ms", advice);
  };
  delay("Echo delay at 40 m", 40, 20, 30, 15.2001, "The bounced path uses the sum of the two depths.");
  delay("Echo delay at 300 m", 300, 20, 30, 2.64767, "Far away, the two paths are nearly the same length.");
  delay("Receiver straight below", 0, 10, 50, 13.3333, "40 m direct and 60 m by way of the surface.");
  delay("A source at the surface", 40, 0, 30, 0, "With no depth there is no longer path, so the echo comes at once.");
  auto count = [](const std::string& name, const std::vector<double>& times, int want, const std::string& advice) {
    int got = countPings(times, 0.0152);
    check(name, got == want, "counted " + text(got) + ", expected " + text(want), advice);
  };
  count("Three pings with echoes", heard, 3, "Skip an arrival that comes one echo delay after the latest ping.");
  count("A quick second transmission", {0.03, 0.04}, 2, "A gap of 10 ms does not fit an echo delay of 15.2 ms.");
  count("An echo that never came", {0.5, 1.5, 1.5152}, 2, "Test each gap. Do not skip every second arrival.");
  count("An echo 1.3 ms late", {0.2, 0.2165}, 1, "Allow 0.002 s either side of the expected time.");
  count("The first arrival is never an echo", {0.0152}, 1, "Nothing came before it, so it must be a transmission.");
  count("Silence", {}, 0, "No arrivals means no transmissions.");
}
`,
    },
  },
  {
    id: 'masc-146',
    will: 'You’ll compare measured travel times with predicted ones and find out why they disagree.',
    matters: 'This matters because a slow clock and a wrong sound speed both spoil a range, and each needs a different repair.',
    minutes: '20–30',
    needs: ['masc-034', 'masc-135', 'masc-142'],
    success: 'You recover the true sound speed and the clock error from two trials, and name the cause in five different cases.',
    watch: 'How does the operator lower the portable probe? Why must the vessel stop?',
    after: 'The survey crew measure the water to get its sound speed. You’ll work the speed out from travel times, then see what is left over.',
    explain: [
      'A prediction is range ÷ speed. Measured time minus predicted time is called the residual. One residual tells you something is wrong. It cannot tell you what.',
      'Two common causes leave different marks. If the clocks at the two ends disagree, every time is out by the same amount at any range. If the assumed sound speed is wrong, the residual grows with range.',
      'So run one trial close in and one far out. Divide the extra distance by the extra time. That gives the true speed, because the clock error is in both times and cancels. Then take near range ÷ true speed away from the near time. What is left is the clock error.',
      'Say 300 m takes 0.204 s and 1,500 m takes 1.004 s. The speed is 1,200 ÷ 0.8 = 1,500 m/s. The near trial should take 0.2 s, so the clock error is 0.004 s. That alone is worth 6 m of range.',
      'You have seen clock error in one-way network delays. There, nobody doubts the speed of light in the fibre. Here the speed is in doubt as well.',
      'This assumes clean times and the same water in both trials. With noisy times, use more than two.',
    ],
    equation: [
      'c=\\frac{d_2-d_1}{t_2-t_1}\\qquad e=t_1-\\frac{d_1}{c}',
      'True speed c equals the difference in range over the difference in time. Clock error e equals the near time minus the near range over c.',
    ],
    predict: {
      ask: 'Every measured time is 4 ms late, at 200 m and at 2,000 m alike. What is the likely cause?',
      choices: [
        { text: 'The sound speed is wrong', why: 'That error would be ten times bigger at 2,000 m, because the sound spends ten times as long in the water.' },
        { text: 'The clocks disagree', right: true, why: 'Yes. A clock error adds the same amount at every range.' },
        { text: 'The ranges are ten times too long', why: 'Then the predictions would be far too long, by much more than 4 ms, and not by the same amount each time.' },
      ],
    },
    steps: [
      'Press Run. The chart should show the residual for six trials, and the starter shows none. Write `residual` first.',
      'Look at the line. Decide whether it is flat, sloping from zero, or both.',
      'Write `trueSpeed` and `clockError` from the two trials. Check them against the worked numbers above.',
      'Finish `cause` using the two limits in its comment. Submit.',
    ],
    hints: [
      'Residual is measured minus predicted. `t.seconds` is measured.',
      'For the speed, subtract the ranges and subtract the times, then divide. Use that speed inside `clockError`.',
      '`bool clock = std::fabs(clockError(nearby, distant)) > 0.001;` and `bool speed = std::fabs(trueSpeed(nearby, distant) - assumed) > 5;`',
    ],
    cause: { text: 'If the speed is a little low or high every time, you used one trial instead of the difference between two. For what changes the speed, go back to', lesson: 'masc-142' },
    gained: 'Nautilus can now check its own acoustic ranges and say what needs fixing.',
    task: {
      kind: 'code',
      file: 'compare.cpp',
      plot: { x: 'Range, m', y: 'Milliseconds', lines: ['Measured minus predicted', 'Left after your repair'] },
      starter: cc`#include <cmath>
#include <string>

// One test. The time is one way, by the clocks at each end.
struct Trial {
  double range;     // metres
  double seconds;   // measured
};

// Measured time minus predicted time, in seconds. speed is the assumed sound speed.
double residual(Trial t, double speed) {
  return 0;
}

// The sound speed that fits both trials, in m/s, whatever the clock error is.
double trueSpeed(Trial nearby, Trial distant) {
  return distant.range / distant.seconds;
}

// How late the far clock makes every measurement, in seconds. Negative is early.
double clockError(Trial nearby, Trial distant) {
  return 0;
}

// Returns "clock", "speed", "both" or "none".
// A clock error counts if it is more than 0.001 s, late or early.
// The speed counts if it is more than 5 m/s from the assumed speed, either way.
std::string cause(Trial nearby, Trial distant, double assumed) {
  return "none";
}
`,
      solution: cc`#include <cmath>
#include <string>

// One test. The time is one way, by the clocks at each end.
struct Trial {
  double range;     // metres
  double seconds;   // measured
};

// Measured time minus predicted time, in seconds. speed is the assumed sound speed.
double residual(Trial t, double speed) {
  return t.seconds - t.range / speed;
}

// The sound speed that fits both trials, in m/s, whatever the clock error is.
double trueSpeed(Trial nearby, Trial distant) {
  return (distant.range - nearby.range) / (distant.seconds - nearby.seconds);
}

// How late the far clock makes every measurement, in seconds. Negative is early.
double clockError(Trial nearby, Trial distant) {
  return nearby.seconds - nearby.range / trueSpeed(nearby, distant);
}

// Returns "clock", "speed", "both" or "none".
// A clock error counts if it is more than 0.001 s, late or early.
// The speed counts if it is more than 5 m/s from the assumed speed, either way.
std::string cause(Trial nearby, Trial distant, double assumed) {
  bool clock = std::fabs(clockError(nearby, distant)) > 0.001;
  bool speed = std::fabs(trueSpeed(nearby, distant) - assumed) > 5;
  if (clock && speed) {
    return "both";
  }
  if (clock) {
    return "clock";
  }
  if (speed) {
    return "speed";
  }
  return "none";
}
`,
      harness: cc`#include "check.hpp"
#include "compare.cpp"

// A made-up trial: sound at speed c, heard by a clock that runs late by this many seconds.
static Trial sea(double range, double c, double late) { return {range, range / c + late}; }
int main() {
  using namespace masc;
  // Six made-up measurements. The water is at 1,482 m/s, the clock is 4 ms late and we assumed 1,500 m/s.
  const std::vector<double> ranges = {100, 400, 700, 1000, 1300, 1600};
  Trial first = sea(100, 1482, 0.004), last = sea(1600, 1482, 0.004);
  double speed = trueSpeed(first, last), late = clockError(first, last), worst = 0;
  for (double r : ranges) {
    Trial t = sea(r, 1482, 0.004);
    double left = residual(t, speed) - late;
    worst = std::fmax(worst, std::fabs(left));
    row(r, residual(t, 1500) * 1000, left * 1000);
  }
  auto tenth = [](double v) { return text(std::round(v * 10) / 10 + 0.0); };
  std::string words = "Your fit gives " + tenth(speed) + " m/s and a clock error of " + tenth(late * 1000) + " ms. Cause: " + cause(first, last, 1500) + ".";
  std::cout << "Assumed 1,500 m/s. At 1,600 m the time is out by " << tenth(residual(last, 1500) * 1000) << " ms\n" << words << '\n';
  say(words);
  if (!submitting()) return 0;
  expect("A late arrival has a positive residual", residual({1500, 1.004}, 1500) * 1000, 4, " ms", "Measured minus range divided by speed.");
  expect("An early arrival has a negative residual", residual({1500, 0.98}, 1500) * 1000, -20, " ms", "Measured minus predicted, in that order.");
  expect("Speed from the worked example", trueSpeed({300, 0.204}, {1500, 1.004}), 1500, " m/s", "Divide the extra distance by the extra time.");
  expect("Speed in cold water with a late clock", trueSpeed(sea(200, 1450, 0.01), sea(1000, 1450, 0.01)), 1450, " m/s", "Use the difference between the trials, so the clock error cancels.");
  expect("Clock error from the worked example", clockError({300, 0.204}, {1500, 1.004}) * 1000, 4, " ms", "Take the near range divided by the true speed away from the near time.");
  expect("A clock that runs early", clockError(sea(250, 1520, -0.008), sea(1900, 1520, -0.008)) * 1000, -8, " ms", "Keep the sign. Early is negative.");
  auto name = [](const std::string& title, Trial a, Trial b, const std::string& want, const std::string& advice) {
    std::string got = cause(a, b, 1500);
    check(title, got == want, "you said " + got, advice);
  };
  name("Only the clock is wrong", sea(300, 1500, 0.004), sea(1500, 1500, 0.004), "clock", "The true speed is 1,500 m/s here, as assumed.");
  name("Only the speed is wrong", sea(300, 1470, 0), sea(1500, 1470, 0), "speed", "There is no clock error here, and the speed is 30 m/s out.");
  name("Both are wrong", sea(300, 1530, -0.006), sea(1500, 1530, -0.006), "both", "The clock is early and the speed is high. Ignore the signs when you compare with the limits.");
  name("An early clock counts too", sea(300, 1500, -0.003), sea(1500, 1500, -0.003), "clock", "Use std::fabs so that early and late are treated the same.");
  name("Small errors are ignored", sea(300, 1502, 0.0004), sea(1500, 1502, 0.0004), "none", "0.4 ms and 2 m/s are both inside the limits.");
}
`,
    },
  },
]
