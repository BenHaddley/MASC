import { profile } from './missions'
import { controller } from './cruise'
import { load, persist, snapshot, type Project, type Version } from './storage'
export type PassingController = { revision: string; source: string }
export function missionCopy(p: Project, result: PassingController): Version {
  return {
    ...snapshot(p),
    id: 'heading',
    c: profile('heading', { ...p.c, pilot: true }),
    files: { ...p.files, [controller]: result.source },
    title: 'Heading lesson · ' + result.revision,
    date: new Date().toISOString(),
    description: 'Passed the Nautilus path heading checks. Run Assess in the laboratory for the full plant.',
    stable: false,
  }
}
export async function keepController(result: PassingController) {
  const { desk } = await load()
  const current = desk.projects[desk.index]
  const copy = missionCopy(current, result)
  if (current.versions.some((v) => v.title === copy.title)) return
  current.versions.unshift(copy)
  await persist(desk)
}
