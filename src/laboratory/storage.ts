import { sources, task } from './curriculum.ts'
import { defaults, spec, type Config } from './model.ts'
import type { Files } from './program.ts'
import type { Report, Frame, Log } from './engine.ts'
export type Snapshot = {
  peer?: { name: string; files: Files }
  name: string
  files: Files
  c: Config
  id: string
  passed: string[]
  checks: string[]
  notes: Files
}
export type Version = Snapshot & { title: string; description: string; date: string; stable: boolean }
export type RecordRun = {
  date: string
  version: string
  source: Snapshot
  history: Frame[]
  route?: Config['route']
  packets?: Frame[]
  logs: Log[]
  reports: Report[]
  samples: Frame[]
}
export type Project = Snapshot & {
  lastBuild?: Snapshot
  instruction?: Record<string, number>
  versions: Version[]
  runs: RecordRun[]
  branch: string
}
export type Store = { schema: 2; projectId?:string; projects: Project[]; index: number; mode: string; advanced: boolean }
export function create(): Store {
  return {
    schema: 2,
    mode: 'Guided',
    advanced: false,
    index: 0,
    projects: [
      {
        name: 'MASC-01 Nautilus',
        files: sources(),
        c: structuredClone(defaults),
        id: 'inspection',
        passed: [],
        checks: [],
        notes: {},
        versions: [],
        runs: [],
        branch: 'main',
      },
    ],
  }
}
export function snapshot(p: Project): Snapshot {
  const { peer, name, files, c, id, passed, checks, notes } = p
  return { peer, name, files, c, id, passed, checks, notes }
}
function requireThat(v: unknown): asserts v {
  if (!v) throw Error('Unreadable Nautilus record')
}
function numbers(row: unknown) {
  return (
    row && typeof row === 'object' && Object.values(row).every((v) => v == null || Number.isFinite(v))
  )
}
function validateSnapshot(p: Snapshot) {
  requireThat(
    p &&
      typeof p.name === 'string' &&
      p.files &&
      typeof p.files === 'object' &&
      Object.values(p.files).every((v) => typeof v === 'string'),
  )
  requireThat(
    typeof p.notes === 'object' &&
      p.notes &&
      Object.values(p.notes).every((v) => typeof v === 'string'),
  )
  for (const a of [p.passed, p.checks])
    requireThat(Array.isArray(a) && a.every((k) => typeof k === 'string'))
  p.files = { ...sources(), ...p.files }
  p.id = task(p.id).id
  const c = { ...defaults, ...p.c, hardware: { ...defaults.hardware, ...p.c?.hardware } }
  for (const k of Object.keys(spec) as (keyof typeof spec)[]) requireThat(Number.isFinite(c[k]))
  requireThat(typeof c.engineering === 'boolean' && [5, 10, 20].includes(c.controlHz))
  requireThat(Number.isInteger(c.site) && c.site >= 0 && c.site <= 5)
  if (p.peer) {
    requireThat(
      typeof p.peer.name === 'string' &&
        p.peer.files &&
        Object.values(p.peer.files).every((v) => typeof v === 'string'),
    )
    p.peer.files = { ...sources(), ...p.peer.files }
  }
  for (const a of [c.apps, c.subscriptions, c.hooks])
    requireThat(
      Array.isArray(a) && a.every((k) => typeof k === 'string' && /^[a-zA-Z_0-9]{1,50}$/.test(k)),
    )
  for (const a of [c.polygon, c.route])
    requireThat(
      Array.isArray(a) &&
        a.length <= 64 &&
        a.every(
          (pt) =>
            Array.isArray(pt) &&
            pt.length === 2 &&
            pt.every((v) => Number.isFinite(v) && Math.abs(v) <= 100),
        ),
    )
  for (const [k, v] of Object.entries(c.hardware)) {
    requireThat(Object.hasOwn(defaults.hardware, k) && typeof v?.failed === 'boolean')
    for (const key of [
      'hz',
      'noise',
      'latency',
      'watts',
      'limit',
      'bias',
      'drift',
      'accuracy',
    ] as const)
      requireThat(Number.isFinite(v[key]))
  }
  p.c = c
  return p
}
export function migrate(raw: Store): Store {
  requireThat(
    raw &&
      [1, 2].includes(raw.schema) &&
      Array.isArray(raw.projects) &&
      Number.isInteger(raw.index) &&
      raw.projects[raw.index],
  )
  const seed = create()
  for (const p of raw.projects) {
    requireThat(p?.files && typeof p.name === 'string')
    Object.assign(p, { ...seed.projects[0], ...p })
    validateSnapshot(p)
    if (p.lastBuild) validateSnapshot(p.lastBuild)
    requireThat(Array.isArray(p.versions) && Array.isArray(p.runs) && typeof p.branch === 'string')
    for (const v of p.versions) {
      validateSnapshot(v)
      requireThat([v.title, v.date, v.description].every((k) => typeof k === 'string'))
    }
    for (const r of p.runs) {
      requireThat(
        r &&
          typeof r.date === 'string' &&
          typeof r.version === 'string' &&
          Array.isArray(r.reports) &&
          Array.isArray(r.logs),
      )
      validateSnapshot(r.source)
      for (const a of [r.history, r.samples])
        requireThat(Array.isArray(a) && a.length <= 10000 && a.every(numbers))
      requireThat(
        r.logs.every((l) => typeof l.msg === 'string' && Number.isFinite(l.t)) &&
          r.reports.every((v) => typeof v.detail === 'string'),
      )
      if (r.route)
        requireThat(
          Array.isArray(r.route) &&
            r.route.every((pt) => Array.isArray(pt) && pt.length === 2 && pt.every(Number.isFinite)),
        )
    }
  }
  return { ...seed, ...raw, schema: 2 }
}
async function open() {
  return new Promise<IDBDatabase>((ok, fail) => {
    const request = indexedDB.open('MASC-Nautilus', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('desk')
    request.onsuccess = () => ok(request.result)
    request.onerror = () => fail(request.error)
  })
}
let db: IDBDatabase
export async function projectDatabase() {
  return db ??= await open()
}
export async function load() {
  db ??= await open()
  const read = (key: string) =>
    new Promise<Store | undefined>((ok, fail) => {
      const r = db.transaction('desk').objectStore('desk').get(key)
      r.onsuccess = () => ok(r.result)
      r.onerror = () => fail(r.error)
    })
  const s = await read('current')
  if (s === undefined) {
    const backup = await read('backup')
    return backup
      ? { desk: migrate(backup), message: 'Recovered backup' }
      : { desk: create(), message: 'New vehicle' }
  }
  try {
    return { desk: migrate(s), message: 'Saved' }
  } catch {
    const backup = await read('backup')
    if (!backup) throw Error('Corrupt project and no backup')
    return { desk: migrate(backup), message: 'Recovered backup' }
  }
}
export function persist(s: Store) {
  return new Promise<void>((ok, fail) => {
    if (!db) {
      fail(Error('IndexedDB unavailable'))
      return
    }
    const t = db.transaction('desk', 'readwrite')
    const o = t.objectStore('desk')
    const r = o.get('current')
    r.onsuccess = () => {
      if (r.result)
        try {
          migrate(r.result)
          o.put(r.result, 'backup')
        } catch {
          /* retain usable backup */
        }
      o.put(s, 'current')
    }
    t.oncomplete = () => ok()
    t.onabort = () => fail(t.error)
  })
}
