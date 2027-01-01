import './dashboard.css'
import { ArrowRight, CheckCircle2, Circle } from 'lucide-react'
import { useCore, usePath } from './shelf'
import {offers,dateNumber} from './calendar'
import { rows, row, strands } from './catalogue'
import { lesson } from './lessons'
import { day, streak, badges } from './study'
import { intros, originals } from './videos'
import { stamp } from './segment'
const skills = [
  ['First compilation', 'bench'],
  ['Manual propulsion', 'masc-010'],
  ['Sensor acquisition', 'masc-034'],
  ['MOOS developer', 'l4'],
  ['Heading held', 'f4'],
  ['Depth controller', 'masc-106'],
  ['Autonomous navigator', 'alpha'],
  ['Acoustic link', 'l12'],
  ['Fleet coordinator', 'competition'],
  ['Oceanographer', 'adapt'],
  ['Mission commander', 'defence'],
]
export default function Dashboard() {
  const { core, save, message } = useCore()
  const { done, next } = usePath(),
    l = lesson(next.id)!,
    module = strands[next.mod]
  const count = rows.filter((r) => r.mod === next.mod && done.has(r.id)).length
  const recent = Object.entries(core.passed).sort((a, b) => (b[1].tested||b[1].at).localeCompare(a[1].tested||a[1].at))
  const today = recent.filter(([, p]) => day(new Date(p.at)) === day()).length
  const video = intros[l.id]
  const revision = rows.filter(
    ({ id }) => core.reviewed?.[id] === false || (core.scores?.[id]?.latest ?? 0) < (core.scores?.[id]?.total ?? 0),
  )
  const practice=core.practice?.hiddenDay!==dateNumber()&&offers(core).length
  const notes = rows.filter((r) => core.notes?.[r.id]?.trim())
  return (
    <section className="coursePanel" aria-label="Nautilus dashboard">
      <div className="hero">
        <div className="eyebrow">
          <b />
          MASC-01 · NAUTILUS
        </div>
        <h1>Marine Autonomy, Sensing and Communications</h1>
        <div className="row pathNumbers">
          <span>
            {rows.length} lessons · {done.size} complete ({Math.round((100 * done.size) / rows.length)}%)
          </span>
          <span>{core.xp} XP</span>
          <span>{streak(core)} day streak</span>
        </div>
        <a href={'#/learn/' + l.id} className="button primary">
          Continue Learning <ArrowRight />
        </a>
      </div>
      {!!practice&&<p><a href="#/learn">Optional review · {practice} {practice===1?'skill':'skills'} to revisit</a></p>}
      {message && <p role="status">{message}</p>}
      <div className="today">
        <section>
          <small>
            Module {next.mod} · {module.title} · {count}/{module.count}
          </small>
          <h2>
            <a href={'#/learn/' + l.id}>{next.title}</a>
          </h2>
          <p>{l.will}</p>
          <a className="nextFilm" href={'#/learn/' + l.id}>
            ▶{' '}
            {originals[l.id] ? 'MASC demonstration' : video.creator + ' · ' + stamp(video.endSeconds - video.startSeconds).slice(3)}{' '}
            <span> / {l.minutes} min lesson</span>
          </a>
          <div className="row">
            <a href="#/learn">Course map</a> · {recent.length} assignments passed · {rows.length - recent.length} left
          </div>
          <label>
            Today · {today} passed{' '}
            <select value={core.goal || 0} onChange={(e) => save((c) => ({ ...c, goal: +e.target.value }))}>
              <option value={0}>Set a daily goal</option>
              {[1, 2, 3, 5].map((n) => (
                <option key={n} value={n}>
                  {n} per day
                </option>
              ))}
            </select>
          </label>
          {!!core.goal && <progress value={today} max={core.goal} aria-label="Today’s goal" />}
        </section>
        <section>
          <div className="row spread">
            <h2>Nautilus capabilities</h2>
            <a href="#/lab">Open lab</a>
          </div>
          <div className="systems">
            {skills.map(([label, id]) => (
              <a href={'#/learn/' + id} key={id} title={row(id)?.title}>
                {core.passed[id] ? <CheckCircle2 size={16} aria-label="Implemented" /> : <Circle size={16} aria-label="To learn" />}
                {label}
              </a>
            ))}
          </div>
          {recent[0]&&<p>Last pass · <a href={'#/learn/'+recent[0][0]}>{row(recent[0][0])?.title}</a> · {recent[0][1].revision}</p>}
          <a href="#/learn">Course map, bookmarks and backups</a>
        </section>
      </div>
      <details className="logbook">
        <summary>
          Engineering notebook · {notes.length} notes · {revision.length} to revisit
        </summary>
        <div className="today">
          <section>
            <h3>Review after your last attempt</h3>
            {!revision.length && <p>No missed checks to review.</p>}
            {revision.map((r) => (
              <p key={r.id}>
                <a href={'#/learn/' + r.id}>{r.title}</a>{' '}
                {core.scores?.[r.id] && ' · Best ' + core.scores[r.id].best + '/' + core.scores[r.id].total}
              </p>
            ))}
            <h3>Recent missions</h3>
            {!recent.length && <p>Submit a successful assignment to log your first result.</p>}
            {recent.slice(0, 5).map(([id, p]) => (
              <p key={id}>
                <a href={'#/learn/' + id}>{row(id)?.title}</a> · {new Date(p.at).toLocaleDateString()}
              </p>
            ))}
            {badges(core).map((name) => (
              <p key={name}>✓ {name} complete</p>
            ))}
          </section>
          <section>
            <h3>My observations</h3>
            {!notes.length && <p>Use the notebook below an assignment to save your predictions and findings here.</p>}
            {notes.map((r) => (
              <p key={r.id}>
                <a href={'#/learn/' + r.id}>{r.title}</a>
                <br />
                {core.notes?.[r.id]}
              </p>
            ))}
          </section>
        </div>
      </details>
      <a className="muted" href="#/review">Review proposed video clips</a>
    </section>
  )
}
