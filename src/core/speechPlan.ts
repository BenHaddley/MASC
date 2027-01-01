import shorts from './explainers.json' with { type: 'json' }
import { fieldNotes } from './fieldNotes.ts'
import type { CoreLesson } from './lessons.ts'
import { row } from './catalogue.ts'
import runs from './scenes.json' with { type: 'json' }
const archive = runs as Record<string, { say?: string }>
export const sentences = (s: string) => s.split(/(?<=[.!?])\s+(?=[A-Z0-9“‘])/).filter(Boolean)
const script: Record<string, string[]> = {
  l2: [
    'Look at the two legs of the route from Nautilus. Travel thirty metres east and then forty metres north. Those moves are perpendicular. A vehicle that can steer diagonally can save distance.',
    'Draw a direct course from the start to the waypoint. Pythagoras tells us to add the squares of the legs, then take a square root. The C plus plus function hypot accepts those two legs in metres.',
    'Reflect the waypoint across the north line. The bearing changes sides. The two squares stay the same. Watch the arrival circle grow from forty five to fifty five metres. When does the vehicle count as arrived?',
  ],
  f1: [
    'First locate the sensor. A surface robot can carry a radio and send readings as it goes. A surface hull alone cannot take a camera through an underwater opening.',
    'Follow the yellow cable to the remotely operated vehicle. The tether carries instructions one way and camera data the other. A pilot can react immediately. The cable can also snag.',
    'Now follow Nautilus. This autonomous underwater vehicle has no tether. It chooses its own next action from a plan and measurements. Store the detailed survey on board and bring it to the surface. Which mission needs a live pilot?',
  ],
  f4: [
    'The yellow mark is the command. We want ninety degrees. The turquoise pointer shows a measured seventy degrees. Subtract the measurement from the command. The twenty degree error calls for a turn to starboard.',
    'Each degree of heading error requests point six degrees of rudder. Twenty times point six gives twelve degrees. The rudder turns the vehicle. Measure the heading again before giving the next command.',
    'When the compass reaches eighty four degrees, six degrees of error remain. The same gain now asks for only three point six degrees of rudder. The correction eases. A controller that never measures again would keep turning.',
  ],
  l12: [
    'Nautilus sends a short acoustic request to a second modem, three kilometres away. First ignore the time for sending bits. Watch only the time for the sound wave to travel through water.',
    'Three thousand metres divided by fifteen hundred metres per second gives two seconds. The request just arrived. Even with an immediate response, the reply has to cross the same distance.',
    'Watch the three second timeout. At that instant the reply is still halfway home. Adding more bits makes the total wait longer. A radio signal travels far faster, even if its bit rate is the same.',
  ],
}
const short = (s: string, n: number) => {
  let result = ''
  for (const part of sentences(s)) {
    if (result && (result + part).split(/\s+/).length > n) break
    result += ' ' + part
  }
  return result.trim()
}
export function track(l: CoreLesson) {
  if (fieldNotes[l.id]) return fieldNotes[l.id]
  if (script[l.id]) return script[l.id]
  const a = l.explain,
    trial = archive[l.id]
  const result = trial?.say && !trial.say.includes('|') ? short(trial.say, 28) : ''
  return [
    short(a[0], 43),
    short(a[Math.min(1, a.length - 1)], 46),
    result ? result + ' ' + short(l.steps[0], 22) : short(a.at(-1)!, 38) + ' ' + short(l.steps[0], 18),
  ]
}

export function material(l: CoreLesson) {
  return [
    row(l.id)!.title,
    l.will,
    l.matters,
    'How it works',
    ...l.explain.flatMap(sentences),
    l.predict.ask,
    ...l.predict.choices.map((c) => c.text),
    l.success,
    ...l.steps,
    ...track(l),
    ...((shorts as Record<string, { steps: string[][] }>)[l.id]?.steps || []).map((parts) => parts.join('. ')),
  ].map((t) => t.replaceAll(String.fromCharCode(96), '').trim())
}
