import { useEffect, useState } from 'react'
import { download } from '../store'
import { useCore } from './shelf'

export function ProjectBackup() {
  const { core } = useCore()
  const [message, say] = useState('')
  const [busy, setBusy] = useState(false)
  const [undo, allow] = useState(false)
  const [branch, active] = useState('')
  const [file, choose] = useState<File>()
  useEffect(() => {
    void import('./archive')
      .then((m) => m.canUndo())
      .then(allow)
      .catch(() => allow(false))
  }, [])
  useEffect(() => {
    void import('../laboratory/storage')
      .then((m) => m.load())
      .then(({ desk }) => active(desk.projects[desk.index].branch))
      .catch(() => active(''))
  }, [core.project?.id, busy])
  async function perform(action: 'save' | 'restore' | 'undo') {
    setBusy(true)
    try {
      const service = await import('./archive')
      if (action === 'save') {
        download('masc-nautilus-project.json', await service.archive(core))
        say('Project backup prepared.')
      } else {
        await service.replaceProject(core, action === 'restore' ? await file!.text() : undefined)
        allow(true)
        choose(undefined)
        say(action === 'restore' ? 'Project imported. The previous project is available below.' : 'Previous project restored.')
      }
    } catch {
      say(
        action === 'save'
          ? 'Unable to read the laboratory. Export the path separately.'
          : 'Could not restore that project. Check the file and available browser storage.',
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <section id="backup">
      <h2>Your work</h2>
      <p>
        MASC-01 · {core.project?.id.slice(0, 8)} {branch && '· Lab branch ' + branch} · {Object.keys(core.passed).length}{' '}
        assessed lessons
      </p>
      <p>
        A project backup includes the original reader, your listening position, course files, lab branches and recorded trials.
        Wait for the lab to save and close other MASC tabs first.
      </p>
      <fieldset disabled={busy}>
        <legend>Project backup</legend>
        <div className="row">
          <button onClick={() => perform('save')}>Export project</button>
          <button onClick={() => download('masc-nautilus-path.json', core)}>Export path only</button>
          {undo && <button onClick={() => perform('undo')}>Undo last restore</button>}
        </div>
        <p>
          <label>
            Import project or path{' '}
            <input
              type="file"
              accept=".json"
              onChange={(e) => {
                choose(e.target.files?.[0])
                e.target.value = ''
              }}
            />
          </label>
        </p>
        {file && (
          <p>
            Restore {file.name}? This replaces the current work and keeps one undo copy. A path-only file leaves the lab and
            reader in place. <button onClick={() => perform('restore')}>Restore backup</button>{' '}
            <button onClick={() => choose(undefined)}>Cancel</button>
          </p>
        )}
      </fieldset>
      {message && <p role="status">{message}</p>}
    </section>
  )
}
