import { fileOf, tasks } from './curriculum.ts'
export type Files = Record<string, string>
export type Signals = Record<string, number>
export const inputs = {
  getHeading: 'NAV_HEADING',
  getDepth: 'NAV_DEPTH',
  getSpeed: 'NAV_SPEED',
  getBatteryLevel: 'BATTERY',
  getTemperature: 'TEMP',
  getSalinity: 'SALINITY',
  getPressure: 'PRESSURE',
  getYawRate: 'GYRO',
  getVerticalSpeed: 'VZ',
  getEast: 'NAV_X',
  getNorth: 'NAV_Y',
  getTargetHeading: 'DESIRED_HEADING',
  getTargetDepth: 'DESIRED_DEPTH',
  getTargetSpeed: 'DESIRED_SPEED',
  time: 'TIME',
  dt: 'DT',
  gain: 'KP',
  integralGain: 'KI',
  derivativeGain: 'KD',
  bearing: 'BEARING',
  range: 'RANGE',
  index: 'INDEX',
  id: 'ID',
  teamSize: 'TEAM',
  valid: 'CTD_OK',
  distanceToPeer: 'SEPARATION',
  inbox: 'MAIL',
  received: 'RX',
  home: 'HOME',
  returning: 'RETURN',
  complete: 'COMPLETE',
  gradient: 'GRADIENT',
  channelFree: 'CLEAR',
  fault: 'FAULT',
  remaining: 'REMAINING',
  getPitch: 'PITCH',
  getRoll: 'ROLL',
  getAltitude: 'ALTITUDE',
  getAcceleration: 'ACCEL',
  getOxygen: 'OXYGEN',
  getTurbidity: 'TURBIDITY',
  getConductivity: 'CONDUCTIVITY',
}
export const outputs = {
  setPropeller: 'MOTOR',
  setScienceLights: 'LIGHTS',
  setScanAngle: 'SCAN',
  setRudder: 'RUDDER',
  setDivePlanes: 'PLANES',
  setVerticalThrust: 'THRUST',
  setHeading: 'DESIRED_HEADING',
  setSpeed: 'DESIRED_SPEED',
  setDepth: 'DESIRED_DEPTH',
  setIntegral: 'INTEGRAL',
  planSurvey: 'PLAN',
  estimate: 'FILTER',
  classify: 'CLASS',
  setPriority: 'PRIORITY',
  correctEast: 'FIX_X',
  correctNorth: 'FIX_Y',
}
export const header = `#pragma once
extern "C" double readChannel(const char*);
extern "C" void writeChannel(const char*, double);
extern "C" void printText(const char*);
extern "C" void printNumber(double);
extern "C" int active(int);
inline double clamp(double x, double lo, double hi) { return x < lo ? lo : (x > hi ? hi : x); }
inline double magnitude(double x) { return x < 0 ? -x : x; }
inline double wrap(double x) {
  while (x > 180) x -= 360;
  while (x < -180) x += 360;
  return x;
}
struct Vehicle {
  void print(const char* text) { printText(text); }
  void print(double number) { printNumber(number); }
  double subscribe(const char* key) { return readChannel(key); }
  void publish(const char* key, double value) { writeChannel(key, value); }
${Object.entries(inputs)
  .map(([k, v]) => `  double ${k}() { return readChannel("${v}"); }`)
  .join('\n')}
${Object.entries(outputs)
  .map(([k, v]) => `  void ${k}(double value) { writeChannel("${v}", value); }`)
  .join('\n')}
  void advance() { writeChannel("ADVANCE", 1); }
  void sample() { writeChannel("SAMPLE", 1); }
  void send(double value, int bytes=16) { writeChannel("BYTES", bytes); writeChannel("TX", value); }
  void adapt() { writeChannel("ADAPT", 1); }
  void recover() { writeChannel("RETURN", 1); }
  void takeOver() { writeChannel("TAKEOVER", 1); }
};
`
// Virtual defaults are overridden only by pre-existing student files.
export const support: Files = {
  'sensors.hpp': `#pragma once
#include "vehicle.hpp"
struct WaterSample {
  double depth_m, temperature_C, salinity;
  bool valid;
};
inline WaterSample readWater(Vehicle& auv) {
  return {auv.getDepth(), auv.getTemperature(), auv.getSalinity(), auv.valid() != 0};
}
`,
  'actuators.hpp': `#pragma once
#include "vehicle.hpp"
namespace Nautilus {
constexpr double rudderLimitDeg = 30;
constexpr double planeLimitDeg = 25;
constexpr double maxRPM = 1900;
inline void illuminate(Vehicle& auv, double fraction, double degrees) {
  auv.setScienceLights(clamp(fraction, 0, 1));
  auv.setScanAngle(clamp(degrees, -65, 65));
}
}
`,
  'depth_controller.cpp': '#include "depth.cpp" // Edit depth.cpp to keep previous course work.\n',
}
// Planning and sensing precede guidance. Guidance supplies setpoints before control.
const phases = [
  'startup',
  'sensors',
  'publisher',
  'reporter',
  'collaboration',
  'survey',
  'filter',
  'front',
  'adaptive',
  'expedition',
  'navigation',
  'behavior',
  'fleet',
]
export const order = [
  ...phases,
  ...tasks
    .slice(1)
    .map((t) => t.id)
    .filter((k) => !phases.includes(k)),
]
export function projectEntry(pilot = false, cruise = false) {
  const control = `#include <cmath>
namespace HeadingLab {
  struct Vehicle: ::Vehicle {
    // Rudder angle in degrees. The hardware port accepts a fraction of full travel.
    void setRudder(double degrees) { ::Vehicle::setRudder(degrees / 30.0); }
  };
  [[maybe_unused]] const double target = 90; // Default plot reference when no target is exported
  namespace Student {
  #include "heading_controller.cpp"
  void run() {
    Vehicle auv;
    ${cruise ? 'auv.setHeading(target);' : '// Navigation supplies DESIRED_HEADING.'}
    update(auv);
  }
}
}
void heading(Vehicle&) { HeadingLab::Student::run(); }`
  return `#include "vehicle.hpp"
#include "sensors.hpp"
#include "actuators.hpp"
${order.map((id) => (pilot && id === 'heading' ? control : `#include "${id === 'depth' ? 'depth_controller.cpp' : fileOf(id)}"`)).join('\n')}
extern "C" void controller_init() {
  Vehicle v;
  if (active(0)) startup(v);
  if (active(1)) sensors(v);
}
extern "C" void controller_update() {
  Vehicle v;
${order
  .slice(2)
  .map((id, i) => `  if (active(${i + 2})) ${id}(v);`)
  .join('\n')}
}
// Native clients and legacy runners may also use a single tick entry.
extern "C" void tick() {
  static bool started = false;
  if (!started) { started = true; controller_init(); }
  controller_update();
}
`
}
export const entry = projectEntry()
export const isSource = (s: string) =>
  /^[a-zA-Z_][a-zA-Z0-9_]{0,55}\.(cpp|hpp|h)$/.test(s) &&
  !['host.cpp', 'main.cpp', 'vehicle.hpp'].includes(s)
export const args = [
  'clang++',
  'main.cpp',
  '-std=c++17',
  '-ffreestanding',
  '-fno-exceptions',
  '-fno-rtti',
  '-nostdlib',
  '-O1',
  '-Wall',
  '-Werror=return-type',
  '-fno-color-diagnostics',
  '-Wl,--no-entry,--export=tick,--export=controller_init,--export=controller_update,--export=__wasm_call_ctors,--initial-memory=262144,--max-memory=524288,--allow-undefined',
  '-o',
  'student.wasm',
]
export async function compile(
  run: import('@yowasp/clang').Command,
  files: Files,
  pilot = false,
  cruise = false,
) {
  const vfs: Files = { ...support, 'vehicle.hpp': header, 'main.cpp': projectEntry(pilot, cruise) }
  for (const [name, src] of Object.entries(files)) if (isSource(name)) vfs[name] = src
  if (JSON.stringify(vfs).length > 128000) throw Error('Reduce source to under 128 kB.')
  let log = ''
  const decoder = new TextDecoder()
  try {
    const out = await run(args, vfs, {
      stderr: (b) => {
        if (b && log.length < 12000) log += decoder.decode(b)
      },
      fetchProgress: () => {},
    })
    const bytes = out?.['student.wasm']
    if (!(bytes instanceof Uint8Array)) throw Error('No program produced.')
    const mod = await WebAssembly.compile(new Uint8Array(bytes))
    for (const i of WebAssembly.Module.imports(mod)) {
      if (
        i.module !== 'env' ||
        i.kind !== 'function' ||
        ![
          'readChannel',
          'writeChannel',
          'printText',
          'printNumber',
          'active',
          'sin',
          'cos',
          'atan2',
          'sqrt',
          'pow',
          'fmod',
          'remainder',
          'exp',
          'tan',
          'fabs',
          'floor',
          'round',
          'log',
          'log10',
          'exp2',
          'atan',
          'asin',
          'acos',
          'ceil',
          'trunc',
          'hypot',
        ].includes(i.name)
      )
        throw Error(
          'Unsupported external function ' + i.name + '. Check its definition in vehicle.hpp.',
        )
    }
    return { mod, log }
  } catch (e) {
    throw Error(log || String(e))
  }
}
export type Port = {
  read: (k: string) => number
  write: (k: string, n: number) => void
  print: (s: string | number) => void
  active: (id: string) => boolean
}
export function connect(mod: WebAssembly.Module, port: Port) {
  let instance: WebAssembly.Instance
  const decode = new TextDecoder()

  function name(p: number) {
    const mem = (instance.exports.memory as WebAssembly.Memory).buffer
    const b = new Uint8Array(mem, p, Math.min(100, mem.byteLength - p)),
      n = b.indexOf(0)
    const str = decode.decode(n < 0 ? b : b.subarray(0, n))

    return str
  }
  instance = new WebAssembly.Instance(mod, {
    env: {
      ...Object.fromEntries(
        [
          'sin',
          'cos',
          'atan2',
          'sqrt',
          'pow',
          'exp',
          'tan',
          'floor',
          'log',
          'log10',
          'exp2',
          'atan',
          'asin',
          'acos',
          'ceil',
          'trunc',
          'hypot',
        ].map((k) => [k, Math[k as 'sin']]),
      ),
      fabs: Math.abs,
      round: (v: number) => Math.sign(v) * Math.round(Math.abs(v)),
      remainder: (a: number, b: number) => {
        const r = a % b,
          twice = 2 * Math.abs(r),
          size = Math.abs(b)
        return twice > size || (twice === size && Math.abs(a % (2 * b)) > size)
          ? r - Math.sign(r) * size
          : r
      },
      fmod: (a: number, b: number) => a % b,
      active: (i: number) => Number(port.active(order[i])),
      readChannel: (p: number) => port.read(name(p)),
      writeChannel: (p: number, n: number) => {
        if (!Number.isFinite(n) || Math.abs(n) > 1e10)
          throw Error('Invalid value for ' + name(p) + '. Check division and initialisation.')
        port.write(name(p), n)
      },
      printText: (p: number) => {
        port.print(name(p))
      },
      printNumber: (n: number) => port.print(n),
    },
  })
  let started = false
  const exports = instance.exports
  const step = () => {
    if (!started) {
      started = true
      ;(exports.__wasm_call_ctors as () => void)()
      ;(exports.controller_init as () => void)()
    }
    ;(exports.controller_update as () => void)()
  }
  step.memory = exports.memory as WebAssembly.Memory
  return step
}
