// The same CSV files used for the final Python assessment and checked against
// the native C++ survey. Keep independent clocks for each vehicle.
import logs from './modules/expedition.logs.json' with { type: 'json' }

export type Fix = { vehicle: string; time: number; east: number; north: number; temperature: number | null }
function decode(csv: string) {
  const tracks = new Map<string, Fix[]>()
  for (const row of csv.trim().split('\n').slice(2)) {
    const [vehicle, time, east, north, , value, flag] = row.split(',')
    const track = tracks.get(vehicle) ?? []
    const temperature = flag === 'good' && value !== '' ? Number(value) : null
    track.push({ vehicle, time: Number(time), east: Number(east), north: Number(north), temperature })
    tracks.set(vehicle, track)
  }
  const paths = Array.from(tracks.values())
  const end = Math.max(...paths.map((track) => track.at(-1)!.time))
  const missing = [
    ...new Set(
      paths
        .flat()
        .filter((p) => p.temperature === null)
        .map((p) => p.time),
    ),
  ].sort((a, b) => a - b)
  return { paths, end, missing }
}
export const surveys = {
  'masc-187': decode(logs.baseline['baseline.csv']),
  'masc-188': decode(logs.adaptive['adaptive.csv']),
}
export type SurveyId = keyof typeof surveys
export const isSurvey = (id: string): id is SurveyId => id === 'masc-187' || id === 'masc-188'
export const front = logs.baseline['truth.csv']
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => {
    const [east, north] = line.split(',').map(Number)
    return { east, north }
  })
export const plan = Array.from({ length: 5 }, (_, index) =>
  (index % 2 ? [260, 40] : [40, 260]).map((north) => ({ east: 20 + 90 * index, north })),
)
  .flat()
  .concat({ east: 20, north: 20 })
export function surveyFrame(id: SurveyId, elapsed: number) {
  const ref = surveys[id]
  const time = Math.floor(Math.max(0, Math.min(ref.end, elapsed)) / 5 + 1e-8) * 5
  const tracks = ref.paths.map((path) => {
    const trail = path.filter((sample) => sample.time <= time)
    return { trail, fix: trail.at(-1)!, ended: path.at(-1)!.time < time }
  })
  return {
    time,
    tracks,
    missing: tracks.reduce((n, row) => n + row.trail.filter((p) => p.temperature === null).length, 0),
  }
}
