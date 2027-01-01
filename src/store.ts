import { useSyncExternalStore } from 'react'
import { lessons, modules, unit } from './course'
export const defaults = {
  voice: '',
  rate: 1,
  volume: 1,
  pitch: 1,
  scroll: true,
  auto: true,
  manual: false,
  skipCode: true,
  skipEquation: false,
  skipUrl: true,
  skipRefs: true,
  size: 18,
  leading: 1.78,
  width: 730,
  contrast: false,
}
export type Prefs = typeof defaults
type MapOf<T> = Record<string, T>
export const fresh = {
  version: 1,
  current: 'f1',
  done: [] as string[],
  bookmarks: [] as string[],
  notes: {} as MapOf<string>,
  read: {} as MapOf<number>,
  listen: {} as MapOf<number>,
  positions: {} as MapOf<number>,
  anchors: {} as MapOf<string>,
  scores: {} as MapOf<{ ok: boolean; tries: number; misses: number }>,
  cards: {} as MapOf<{ due: number; days: number }>,
  seconds: 0,
  dark: false,
  pref: defaults,
  controller: '',
  rubric: [] as number[],
}
export type Student = typeof fresh
const key = 'masc-progress-1'
export function decodeReader(json: string): Student {
  const obj = JSON.parse(json)
  if (
    !obj ||
    obj.version !== 1 ||
    !Array.isArray(obj.done) ||
    !lessons.some((l) => l.id === obj.current)
  )
    throw Error('Choose a MASC progress export.')
  const state = structuredClone(fresh)
  for (const [k, example] of Object.entries(state)) {
    const v = obj[k]
    if (v === undefined) continue
    if (Array.isArray(example)) {
      if (
        !Array.isArray(v) ||
        v.some((x) => (k === 'rubric' ? typeof x !== 'number' : typeof x !== 'string'))
      )
        throw Error('Invalid list')
    } else if (typeof example === 'object') {
      if (!v || typeof v !== 'object' || Array.isArray(v)) throw Error('Invalid settings')
      for (const [name, item] of Object.entries(v)) {
        if (k === 'pref') {
          if (typeof item !== typeof defaults[name as keyof Prefs]) throw Error('Invalid preference')
        } else if (k === 'scores' || k === 'cards') {
          if (
            !item ||
            typeof item !== 'object' ||
            (k === 'cards'
              ? typeof (item as any).due !== 'number'
              : typeof (item as any).ok !== 'boolean')
          )
            throw Error('Invalid activity')
        } else if (typeof item !== (['notes', 'anchors'].includes(k) ? 'string' : 'number'))
          throw Error('Invalid entry')
      }
    } else if (typeof v !== typeof example) throw Error('Invalid data')
    Object.assign(state, { [k]: v })
  }
  state.pref = { ...defaults, ...state.pref }
  return state
}
let user: Student = structuredClone(fresh)
export let volatile = false
try {
  const raw = localStorage.getItem(key)
  if (raw) user = decodeReader(raw)
} catch {
  volatile = true
}
const listeners = new Set<() => void>()
const subscribe = (cb: () => void) => {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}
export const get = () => user
export const useStudent = () => useSyncExternalStore(subscribe, get)
export function save(delta: Partial<Student>) {
  user = { ...user, ...delta }
  try {
    localStorage.setItem(key, JSON.stringify(user))
  } catch {
    volatile = true
  }
  listeners.forEach((f) => f())
}
export const restore = (value: string) => save(decodeReader(value))
export function adoptReader(reader:Student) {
  user=reader
  volatile=false
  listeners.forEach(f=>f())
}
export function pref(delta: Partial<Prefs>) {
  save({ pref: { ...user.pref, ...delta } })
}
export function toggle(kind: 'done' | 'bookmarks', id: string) {
  const items = user[kind]
  save({ [kind]: items.includes(id) ? items.filter((x) => x !== id) : [...items, id] })
}
export function suggested() {
  const current = unit(user.current)
  return user.done.includes(current.id)
    ? (lessons.find((l) => l.idx > current.idx && !user.done.includes(l.id)) ??
        lessons.find((l) => !user.done.includes(l.id)) ??
        current)
    : current
}
export function results() {
  return {
    labs: Array.from({ length: 26 }, (_, i) => i + 1).filter((n) =>
      lessons.filter((l) => l.lab === n).every((l) => user.done.includes(l.id)),
    ),
    revision: lessons.filter((l) =>
      Object.entries(user.scores).some(([key, s]) => key.startsWith(l.id + '/') && !s.ok),
    ),
    complete: Math.round((user.done.length / lessons.length) * 100),
    mods: modules.filter((m) => m.units.every((l) => user.done.includes(l.id))).length,
  }
}
export function download(name: string, value: unknown) {
  const a = document.createElement('a')
  a.download = name
  a.href = URL.createObjectURL(
    new Blob([typeof value === 'string' ? value : JSON.stringify(value, null, 2)], {
      type: 'application/octet-stream',
    }),
  )
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
export function go(path: string) {
  location.hash = path
}
export function signal(name: string, detail?: unknown) {
  window.dispatchEvent(new CustomEvent('masc-' + name, { detail }))
}
