import { resume } from './study'
// The one copy of path progress in the page, shared by the header, the home page and the lessons.
import { useSyncExternalStore } from 'react'
import { useStudent } from '../store'
import { blank, finished, KEY, open, type Core } from './progress'
import { row, rows } from './rows'
type Shelf = { core: Core; message: string }
const unsaved = 'This browser is not saving. Export your work before you leave.'
const listeners = new Set<() => void>()
export function adoptPath(core: Core) {
  shelf={core,message:''}
  listeners.forEach(f=>f())
}
let shelf: Shelf | undefined
function get() {
  if (!shelf) {
    try {
      const { core, note } = open(localStorage, rows.map((r) => r.id))
      shelf = { core, message: note }
    } catch {
      shelf = { core: blank(), message: unsaved }
    }
  }
  return shelf
}
function save(change: (c: Core) => Core) {
  const core = change(get().core)
  let { message } = get()
  try {
    localStorage.setItem(KEY, JSON.stringify(core))
  } catch {
    message = unsaved
  }
  shelf = { core, message }
  listeners.forEach((f) => f())
}
const subscribe = (f: () => void) => {
  listeners.add(f)
  return () => listeners.delete(f)
}
export const useCore = () => ({ ...useSyncExternalStore(subscribe, get), save })
/** Finished lessons, with original lessons finished since the page loaded, and the next one to do. */
export function usePath() {
  const { core } = useCore()
  const original = useStudent().done.filter((id) => row(id))
  const done = new Set([...finished(core), ...original])
  const before = new Set([...core.credited, ...original])
  return { done, before, next: resume({...core,credited:[...before]}), percent: Math.round((100 * done.size) / rows.length) }
}
