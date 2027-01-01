import { load, migrate, projectDatabase, type Store } from '../laboratory/storage'
import { get, adoptReader, decodeReader, type Student } from '../store'
import { KEY, OLD, decode, identity, type Core } from './progress'
import { adoptPath } from './shelf'
import { row } from './rows'

type State = { core: Core; reader: Student }
type Archive = State & { format: 'MASC-01'; version: 1; saved: string; desk: Store }
const marker = 'masc-pending-restore'
const rollback = 'previous-student-project'
const journal = 'student-restore-intent'

export async function archive(core: Core): Promise<Archive> {
  const { desk } = await load()
  return {
    format: 'MASC-01',
    version: 1,
    saved: new Date().toISOString(),
    core,
    reader: get(),
    desk: { ...desk, projectId: core.project?.id },
  }
}
function check(data: Archive): Archive {
  if (data?.format !== 'MASC-01' || data.version !== 1) throw Error('Unknown backup format')
  const core = decode(JSON.stringify(data.core))
  core.project ??= identity()
  for (const field of [core.passed, core.checkpoints, core.history, core.scores, core.drafts]) {
    if (Object.keys(field ?? {}).some((id) => !row(id))) throw Error('Unknown lesson')
  }
  if (core.credited.some((id) => !row(id))) throw Error('Unknown credit')
  const desk = migrate(data.desk)
  if (desk.projectId && desk.projectId !== core.project.id) throw Error('This laboratory belongs to another project')
  return { ...data, core, reader: decodeReader(JSON.stringify(data.reader)), desk: { ...desk, projectId: core.project.id } }
}
async function read<T>(key: string): Promise<T | undefined> {
  const db = await projectDatabase()
  return new Promise((resolve, reject) => {
    const req = db.transaction('desk').objectStore('desk').get(key)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}
export async function canUndo() {
  return !!(await read(rollback))
}
function mirror(s: State) {
  localStorage.setItem(KEY, JSON.stringify(s.core))
  localStorage.setItem(OLD, JSON.stringify(s.reader))
}
function publish(s: State) {
  localStorage.removeItem(marker)
  adoptReader(s.reader)
  adoptPath(s.core)
}
// Both browser stores must come from the same revision. The intent survives a
// tab close. The lab transaction changes the journal from "before" to "after"
// atomically with the lab and undo copy. Startup replays it before rendering.
export async function recover() {
  const state = await read<State>(journal)
  if (!state) throw Error('No restore journal')
  mirror(state)
  publish(state)
}
export async function replaceProject(core: Core, text?: string) {
  const before = await archive(core)
  let after: Archive
  if (text === undefined) {
    const undo = await read<Archive>(rollback)
    if (!undo) throw Error('No previous project')
    after = check(undo)
  } else {
    const data = JSON.parse(text)
    // Previous path-only exports did not contain a reader or laboratory.
    after = check(data?.format === undefined ? { ...before, core: { ...data, project: core.project } } : data)
  }
  const db = await projectDatabase()
  const write = (action: (store: IDBObjectStore) => void) =>
    new Promise<void>((ok, fail) => {
      const tx = db.transaction('desk', 'readwrite')
      tx.onabort = () => fail(tx.error)
      tx.oncomplete = () => ok()
      try {
        action(tx.objectStore('desk'))
      } catch (e) {
        tx.abort()
        fail(e)
      }
    })
  await write((o) => o.put({ core: before.core, reader: before.reader }, journal))
  localStorage.setItem(marker, '1')
  try {
    mirror(after)
    await write((o) => {
      o.put(before, rollback)
      o.put(before.desk, 'backup')
      o.put(after.desk, 'current')
      o.put({ core: after.core, reader: after.reader }, journal)
    })
  } catch (error) {
    await recover()
    throw error
  }
  publish(after)
}
