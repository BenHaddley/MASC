import text from './content/steps.txt?raw'

export const steps: Record<string, string[]> = Object.fromEntries(
  text
    .trim()
    .split('\n')
    .map((row) => {
      const [id, ...parts] = row.split('|')
      return [id, parts]
    }),
)
import { books, ocw, upstream, goby, npl, thorp } from './content/resources'
export const sims = {
  nav: 'Vehicle navigation',
  db: 'MOOS messaging',
  acoustic: 'Acoustic link',
  fleet: 'Multi-vehicle operations',
  front: 'Ocean front tracking',
}
export type Sim = keyof typeof sims
export type Lesson = {
  id: string
  lab: number
  sim: Sim
  video: string
  title: string
  mod: number
  idx: number
  raw: string
  body: string[]
  goal: string
  task: string[]
  q: string[]
  short: string[]
  summary: string
  diagram: string[]
  minutes: number
}
export function parse(raw: string, mod: number, idx: number): Lesson {
  const [head, ...body] = raw.trim().split('\n').filter(Boolean)
  const [[id, lab, sim, video], title] = [head.split(' | ')[0].split(' '), head.split(' | ')[1]]
  const one = (c: string) => body.find((s) => s.startsWith(c + ' '))!.slice(2)
  const split = (c: string) => one(c).split(' | ')
  return {
    id,
    lab: Number(lab) || 0,
    sim: sim as Sim,
    video,
    title,
    mod,
    idx,
    raw,
    body,
    goal: one('+'),
    task: split('~'),
    q: split('?'),
    short: split('!'),
    summary: one('='),
    diagram: split(':'),
    minutes: Math.ceil((raw + steps[id].join(' ')).split(/\s+/).length / 125) + 1,
  }
}
export const lessons: Lesson[] = []
for (const [path, md] of Object.entries(
  import.meta.glob<string>('./content/*.md', { eager: true, query: '?raw', import: 'default' }),
).sort(([a], [b]) => a.localeCompare(b))) {
  for (const block of md.split(/^## /m).slice(1))
    lessons.push(parse(block, Number(path.split('/').at(-1)!.slice(0, 2)), lessons.length))
}
export const modules = books.map((title, i) => ({ title, i, units: lessons.filter((l) => l.mod === i) }))
export const unit = (id: string) => lessons.find((l) => l.id === id) ?? lessons[0]
export const pad = (s: number) => String(s).padStart(2, '0')
export const href = (l: Lesson) => '#/lesson/' + l.id
export const simsList = Object.keys(sims) as Sim[]
export function references(l: Lesson) {
  const n = l.lab,
    k = n >= 22 ? 16 : n >= 18 ? 15 : n >= 14 ? 14 : n >= 12 ? 12 : n >= 9 ? 9 : n
  const r = [
    ['MIT 2.S998 · ' + (n ? 'Lab index' : 'Syllabus'), ocw + 'pages/' + (n ? 'labs' : 'syllabus') + '/'],
  ]
  if (n > 1)
    r.push([
      'Original handout · ' + (k === 15 ? 'Front estimation' : k === 16 ? 'In-water study' : 'Lab ' + k),
      ocw + 'resources/mit2_s998s12_lab' + pad(k) + '/',
    ])
  else r.push(['Session calendar', ocw + 'pages/calendar/'])
  for (const i of new Set([n, k]))
    if ([3, 4, 5, 6, 7, 9, 12, 15].includes(i))
      r.push(['Lab ' + i + ' update', ocw + 'pages/labs/lab-' + i + '-updates/'])
  if (/^b\d/.test(l.id))
    r.push([
      'MOOS Basics tutorial',
      ocw +
        'pages/moos-basics/' +
        [
          '',
          'launching-the-moosdb',
          'scoping-the-moosdb',
          'poking-the-moosdb',
          'launching-a-mission-with-pantler',
          'scripted-pokes-to-the-moosdb',
          'a-simple-example-with-pxrelay',
        ][+l.id[1]] +
        '/',
    ])
  if (n === 7)
    r.push(
      ['Relay and shore examples', ocw + 'resources/lab07-mid-sln/'],
      ['Mission templates', ocw + 'resources/lab07miss_files/'],
    )
  if (l.sim === 'acoustic')
    r.push(
      ['Mackenzie · Sound speed', npl],
      ['Stojanovic · Transmission loss', thorp],
      ['Goby 3 manual', goby],
    )
  if (['modem', 'goby', 'codec'].includes(l.id))
    r.push(
      ['Goby 3 source', 'https://github.com/GobySoft/goby3'],
      ['Goby 3 working examples', 'https://github.com/GobySoft/goby3-examples'],
    )
  if (n > 0) r.push(['Pinned MOOS-IvP tree', upstream])
  return r
}
