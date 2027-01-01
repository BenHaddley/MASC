// Independent, single-translation-unit check before connecting to a simulated hull.
import { runClang } from '@yowasp/clang'
import assert from 'node:assert/strict'
const source = `#include "instrument.hpp"
extern "C" double rudder(double bearing) {
  static unsigned samples = 0;
  ++samples;
  return gain * (bearing - compass()) + samples;
}`
const args = [
  'clang++',
  'probe.cpp',
  '-std=c++17',
  '-ffreestanding',
  '-nostdlib',
  '-Wl,--no-entry,--allow-undefined,--export=rudder',
  '-o',
  'probe.wasm',
]
const files = {
  'probe.cpp': source,
  'instrument.hpp': 'extern "C" double compass(); constexpr double gain = 0.6;',
}
const { 'probe.wasm': binary } = await runClang(args, files, { fetchProgress() {} })
const { instance } = await WebAssembly.instantiate(binary, { env: { compass: () => 75 } })
const commands = [instance.exports.rudder(90), instance.exports.rudder(90)]
assert.deepEqual(commands, [10, 11])
console.log('WebAssembly bytes', binary.length, 'successive commands', commands)
