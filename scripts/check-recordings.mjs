// Optional signal test in addition to the hashes and cue counts in audit-videos.
// Requires ffmpeg on PATH. Decode speech locally without audio output or networking.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { rows } from '../src/core/catalogue.ts'
const hz = 8000
let duration = 0,
  passages = 0
for (const { id } of [...rows,{id:'equations'}]) {
  const prefix = 'public/narration/course/' + id
  const cues = JSON.parse(readFileSync(prefix + '.json', 'utf8'))
  const audio = execFileSync(
    'ffmpeg',
    [
      '-nostdin',
      '-v',
      'error',
      '-xerror',
      '-threads',
      '1',
      '-i',
      prefix + '.mp3',
      '-f',
      's16le',
      '-ac',
      '1',
      '-ar',
      String(hz),
      'pipe:1',
    ],
    { maxBuffer: 32 * 1024 * 1024 },
  )
  const seconds = audio.length / (hz * 2)
  assert(Math.abs(seconds - cues.at(-1)) < 0.2, id + ' duration')
  for (let i = 1; i < cues.length; i++) {
    const start = Math.round(cues[i - 1] * hz)
    const end = Math.min(audio.length / 2, Math.round(cues[i] * hz))
    // Require at least 50 ms in aggregate above roughly -40 dBFS.
    let samples = 0
    for (let j = start; j < end; j++) if (Math.abs(audio.readInt16LE(j * 2)) >= 328) samples++
    assert(samples >= hz / 20, id + ' silent passage ' + i)
    passages++
  }
  duration += seconds
  if (passages % 500 < cues.length) console.log(id, passages)
}
console.log(rows.length, 'lessons plus equation track decoded,', passages, 'passages with signal,', Math.round(duration), 'seconds')
