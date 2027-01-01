import { referenceSections } from '../content/handbook'
import { steps } from '../course'
import { useEffect, useState } from 'react'
import {
  ChevronDown,
  ChevronRight,
  ArrowRight,
  BookOpen,
  Library,
  Compass,
  Code2,
  Network,
  Navigation,
  Ship,
  Radar,
  AudioLines,
  Waypoints,
  Thermometer,
  Waves,
  Layers,
  Headphones,
  Search,
  CheckCircle2,
  Circle,
  Download,
  Upload,
  GraduationCap,
  ArrowUpRight,
  Box,
  Map,
} from 'lucide-react'
import { sims, lessons, modules, href, pad, unit, simsList, type Lesson, type Sim } from '../course'
import { library, terms, github, ocw, upstream } from '../content/resources'
import { download, go, save, restore, suggested, useStudent, results, signal } from '../store'
import { rows, strands } from '../core/rows'
import { usePath } from '../core/shelf'
import { CourseCredit, Meaning } from './Lesson'
import { playLesson } from './Player'
import { Code, Equation, External, Modal } from './common'
import { Simulator } from './Sim'
export const moduleIcons = [
  Compass,
  Code2,
  Network,
  Navigation,
  Ship,
  Radar,
  AudioLines,
  Waypoints,
  Thermometer,
  Map,
]
export const simIcons = { nav: Navigation, db: Network, acoustic: AudioLines, fleet: Ship, front: Waves }
export function Ring({ n }: { n: number }) {
  return (
    <svg width="32" height="32" viewBox="0 0 36 36" aria-hidden>
      <circle cx="18" cy="18" r="14" stroke="var(--line)" strokeWidth="4" fill="none" />
      <circle
        cx="18"
        cy="18"
        r="14"
        stroke="var(--teal)"
        strokeWidth="4"
        fill="none"
        pathLength="100"
        strokeDasharray={n + ' 100'}
        transform="rotate(-90 18 18)"
      />
    </svg>
  )
}
export function Units({ index }: { index: number }) {
  const u = useStudent()
  return (
    <div className="units">
      {modules[index].units.map((l) => (
        <a href={href(l)} className={location.hash === href(l) ? 'current' : ''} key={l.id}>
          {u.done.includes(l.id) ? <CheckCircle2 size={16} /> : <Circle size={14} />}
          <span>{l.title}</span>
          <small>{l.minutes} min</small>
        </a>
      ))}
      <a href={'#/exam/' + index}>
        <GraduationCap size={17} />
        Module exam
      </a>
    </div>
  )
}
export function SimLinks() {
  return (
    <div className="simlinks">
      {simsList.map((k) => {
        const Icon = simIcons[k]
        return (
          <a key={k} href={'#/sim/' + k}>
            <Icon />
            {sims[k]}
            <ChevronRight size={16} />
          </a>
        )
      })}
    </div>
  )
}
export function Home() {
  const user = useStudent(),
    path = usePath(),
    next = suggested(),
    started =
      user.done.length ||
      Object.keys(user.read).length ||
      Object.keys(user.listen).length ||
      user.current !== 'f1'
  const [opened, set] = useState<number[]>([])
  return (
    <div className="home">
      <div className="hero">
        <div className="eyebrow">
          <b />
          Marine robotics course
        </div>
        <h1>
          Marine Autonomy,
          <br />
          Sensing and
          <br className="narrowBreak" /> Communications
        </h1>
        <div className="row facts">
          <span>
            <Layers />
            {strands.length} modules
          </span>
          <span>
            <BookOpen />
            {rows.length} lessons
          </span>
          <span>
            <CheckCircle2 />
            {path.done.size} complete
          </span>
        </div>
        <div className="row">
          <a href={'#/learn/' + path.next.id} className="primary button">
            {path.done.size ? 'Continue' : 'Start'} the Nautilus path
            <ArrowRight />
          </a>
          <a href="#/learn" className="button">
            All lessons
          </a>
        </div>
      </div>
      <div className="homeGrid">
        <section>
          <div className="row spread sectionHeading">
            <h2>Original course</h2>
            <button
              className="link"
              onClick={() => set(opened.length === 10 ? [] : modules.map((m) => m.i))}
            >
              {opened.length === 10 ? 'Collapse' : 'Expand'} all
              <ChevronDown size={15} />
            </button>
          </div>
          <p className="muted">
            {modules.length} modules, {lessons.length} lessons and 26 labs that follow the MIT classes. Lessons you finish here count
            towards the Nautilus path.
          </p>
          <div className="row originalStart">
            <a href={href(next)} className="button">
              {started ? 'Continue learning' : 'Start learning'}
              <ArrowRight />
            </a>
            <button onClick={() => playLesson(next)}>
              <Headphones />
              Listen
            </button>
          </div>
          <div className="modules">
            {modules.map(({ title, i, units }) => {
              const Icon = moduleIcons[i],
                completed = units.filter((l) => user.done.includes(l.id)).length
              const isOpen = opened.includes(i),
                a = units[0].lab,
                b = units.at(-1)!.lab
              return (
                <div className={'module panel shade' + i} key={i}>
                  <button
                    aria-expanded={isOpen}
                    className="moduleButton"
                    onClick={() => set(isOpen ? opened.filter((k) => k !== i) : [...opened, i])}
                  >
                    <span className="moduleIcon">
                      <Icon />
                    </span>
                    <div>
                      <small>Module {pad(i)}</small>
                      <h3>{title}</h3>
                      <span>
                        {units.length} lessons <i />{' '}
                        {i ? 'Lab' + (a === b ? ' ' + a : 's ' + a + '–' + b) : 'Getting started'}
                      </span>
                    </div>
                    <span className="count">
                      {completed}/{units.length}
                    </span>
                    <Ring n={(100 * completed) / units.length} />
                    <ChevronDown className={isOpen ? 'up' : ''} />
                  </button>
                  {isOpen && <Units index={i} />}
                </div>
              )
            })}
          </div>
        </section>
        <aside className="sideCards">
          <h2 className="sectionHeading">Practical tools</h2>
          <a className="labAd" href="#/lab">
            <div className="row spread">
              <Box />
              <ArrowUpRight />
            </div>
            <h3>Virtual Robotics Lab</h3>
            <p>Build your own research submarine. Write C++ and test it in the water.</p>
            <span>
              Open lab <ArrowRight size={16} />
            </span>
            <svg viewBox="0 0 180 100" aria-hidden>
              <path
                d="M-4 115C8 43 89 113 97 53S160 57 190 -12"
                fill="none"
                stroke="#47efd8"
                strokeWidth="2"
                strokeDasharray="5 5"
              />
              <circle cx="98" cy="50" r="13" fill="#45ead744" />
              <path d="M100 37l5 21-8-4-9 2Z" fill="#65fff2" />
              <circle cx="156" cy="27" r="4" fill="#ffd34f" />
            </svg>
          </a>
          <div className="panel simcard">
            <div className="row spread">
              <h3>Simulators</h3>
              <a href="#/sim">View all</a>
            </div>
            <SimLinks />
          </div>
          <div className="panel simcard">
            <h3>Study resources</h3>
            <div className="simlinks">
              <a href="#/resources">
                <Library />
                Reference library
                <ChevronRight />
              </a>
              <a href="#/cards">
                <Layers />
                Flashcards
                <ChevronRight />
              </a>
              <a href="./masc-labs.zip" download>
                <Download />
                Lab kit
                <Download />
              </a>
            </div>
          </div>
        </aside>
      </div>
      <CourseCredit />
    </div>
  )
}
function LinkList({ list }: { list: Lesson[] }) {
  return (
    <div className="linklist">
      {list.map((l) => (
        <a key={l.id} href={href(l)}>
          <span>{l.title}</span>
          <ChevronRight size={16} />
        </a>
      ))}
    </div>
  )
}
export function Progress() {
  const [vessel, update] = useState('')
  useEffect(() => {
    import('../laboratory/storage')
      .then((m) => m.load())
      .then(({ desk }) => {
        const p = desk.projects[desk.index]
        update(
          p.name + ' · ' + p.passed.length + ' / 26 milestones · ' + p.versions.length + ' checkpoints',
        )
      })
      .catch(() => update('Local project unavailable'))
  }, [])

  const s = useStudent(),
    path = usePath(),
    r = results(),
    l = unit(s.current),
    next = suggested(),
    q = Object.values(s.scores),
    [feedback, notify] = useState('')
  return (
    <div className="sheet">
      <small className="eyebrow">Personal dashboard</small>
      <h1>My progress</h1>
      <div className="metrics">
        {[
          ['Nautilus path', path.done.size + ' / ' + rows.length],
          ['Original lessons', s.done.length + ' / ' + lessons.length],
          ['Completed labs', r.labs.length + ' / 26'],
          ['Correct now', q.filter((x) => x.ok).length + ' / ' + q.length],
          ['Study time', Math.floor(s.seconds / 60) + 'm ' + (s.seconds % 60) + 's'],
          ['Original modules', r.mods + ' / 10'],
        ].map(([t, v]) => (
          <div className="panel" key={t}>
            <small>{t}</small>
            <h2>{v}</h2>
          </div>
        ))}
      </div>
      <section className="panel">
        <a className="labLink" href="#/lab">
          <Box /> {vessel || 'Virtual Robotics Lab'} <ArrowRight />
        </a>
        <small>Current module · {modules[l.mod].title}</small>
        <h2>{l.title}</h2>
        <p>
          Reading {Math.round((s.read[l.id] || 0) * 100)}% · Listening{' '}
          {Math.round((s.listen[l.id] || 0) * 100)}%
        </p>
        <div className="row">
          <a className="button primary" href={href(next)}>
            Continue learning <ArrowRight />
          </a>
          <button onClick={() => playLesson(l)}>
            <Headphones />
            Listen
          </button>
        </div>
        <p>
          Recommended next ·{' '}
          <a href={href(r.revision[0] || next)}>
            {r.revision[0] ? 'Revisit ' + r.revision[0].title : next.title}
          </a>
        </p>
      </section>
      <section className="panel">
        <h2>Topics for revision</h2>
        {r.revision.length ? (
          <LinkList list={r.revision} />
        ) : (
          <p>Missed questions will appear here until you answer them correctly.</p>
        )}
        <a href="#/cards">Practise flashcards →</a>
      </section>
      <section className="panel">
        <h2>Bookmarks and notes</h2>
        {!s.bookmarks.length && !Object.values(s.notes).some(Boolean) && (
          <p>Bookmark a lesson or add a note to find it here.</p>
        )}
        <LinkList list={s.bookmarks.map(unit)} />
        {lessons
          .filter((x) => s.notes[x.id])
          .map((x) => (
            <div key={x.id}>
              <a href={href(x)}>{x.title}</a>
              <p style={{ whiteSpace: 'pre-wrap' }}>{s.notes[x.id]}</p>
            </div>
          ))}
      </section>
      <section className="panel">
        <h2>Lesson record</h2>
        <p>Completed labs · {r.labs.join(', ') || 'Finish all lessons in a lab to record it here.'}</p>
        {modules.map((m) => (
          <details key={m.i}>
            <summary>{m.title}</summary>
            {m.units.map((u) => {
              const qs = Object.entries(s.scores)
                .filter(([k]) => k.startsWith(u.id + '/'))
                .map(([, v]) => v)
              return (
                <p key={u.id}>
                  <a href={href(u)}>
                    {s.done.includes(u.id) ? '✓ ' : ''}
                    {u.title}
                  </a>
                  <br />
                  <small>
                    Read {Math.round(100 * (s.read[u.id] || 0))}% · Heard{' '}
                    {Math.round(100 * (s.listen[u.id] || 0))}% · Correct {qs.filter((a) => a.ok).length}/
                    {qs.length} · Misses {qs.reduce((t, a) => t + a.misses, 0)}
                  </small>
                </p>
              )
            })}
            <a href={'#/exam/' + m.i}>Take exam →</a>
          </details>
        ))}
      </section>
      <section className="panel">
        <h2>Transfer progress</h2>
        <p>
          Saved in this browser. Export before clearing site data. Import replaces the current record,
          including notes, settings and the standalone heading exercise. Nautilus projects have a
          separate export under Versions in the Virtual Robotics Lab.
        </p>
        <div className="row">
          <button onClick={() => download('masc-progress.json', s)}>
            <Download />
            Export JSON
          </button>
          <label className="button file">
            <Upload />
            Import JSON
            <input
              type="file"
              aria-label="Import JSON"
              accept=".json"
              onChange={async (e) => {
                try {
                  const f = e.target.files?.[0]
                  if (f) {
                    restore(await f.text())
                    notify('Progress restored.')
                  }
                } catch {
                  notify('Invalid MASC export. Existing progress retained.')
                }
              }}
            />
          </label>
        </div>
        <p role="status">{feedback}</p>
      </section>
    </div>
  )
}
export function Cards() {
  const s = useStudent(),
    [flipped, show] = useState(false),
    [all, any] = useState(false),
    [n, inc] = useState(0)
  const due = lessons
    .filter((l) => !s.cards[l.id] || s.cards[l.id].due <= Date.now())
    .sort((a, b) => (s.cards[a.id]?.due || 0) - (s.cards[b.id]?.due || 0))
  const deck = all ? lessons : due
  const l = deck[all ? n % deck.length : 0]
  function rate(easy: boolean) {
    const days = easy ? Math.min(64, (s.cards[l.id]?.days || 0.5) * 2) : 0
    save({ cards: { ...s.cards, [l.id]: { days, due: Date.now() + (days ? days * 86400000 : 60000) } } })
    show(false)
    inc(n + 1)
  }
  return (
    <div className="sheet">
      <small className="eyebrow">Spaced repetition</small>
      <h1>Flashcards</h1>
      <p>
        {due.length} cards due · A remembered answer doubles its interval from one day up to 64 days. A
        missed card returns in a minute.
      </p>
      <button
        onClick={() => {
          any(!all)
          show(false)
        }}
      >
        {all ? 'Review due cards' : 'Practise all cards'}
      </button>
      {l ? (
        <div className="panel flash">
          <small>{modules[l.mod].title}</small>
          <h2>{l.short[0]}</h2>
          {flipped ? (
            <>
              <h3>{l.short[1]}</h3>
              <p>{l.short[2]}</p>
              <div className="row">
                <button onClick={() => rate(false)}>Again · 1 min</button>
                <button className="primary" onClick={() => rate(true)}>
                  Remembered
                </button>
              </div>
            </>
          ) : (
            <button className="primary" onClick={() => show(true)}>
              Show answer
            </button>
          )}
          <a href={href(l)}>Review lesson</a>
        </div>
      ) : (
        <p>All caught up. Return later or practise the full deck.</p>
      )}
    </div>
  )
}
export function Resources({ id }: { id: string }) {
  const category = library[Number(id)] ? Number(id) : 0
  return (
    <div className="sheet">
      <small className="eyebrow">Study resources</small>
      <h1>Reference library</h1>
      <div className="row categories">
        {library.map(([name], i) => (
          <button
            key={name}
            className={category === i ? 'primary' : ''}
            aria-pressed={category === i}
            onClick={() => go('#/resources/' + i)}
          >
            {name}
          </button>
        ))}
      </div>
      <section className="panel">
        <h2>{library[category][0]}</h2>
        <p>{library[category][1]}</p>
        <dl className="lookup">
          {referenceSections[category].map(([name, definition, check]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>
                {definition}
                <small>{check}</small>
              </dd>
            </div>
          ))}
        </dl>
        <h3>{category === 2 ? 'Explore the glossary' : 'Examples and further practice'}</h3>
        {category === 2 && (
          <div className="gloss">
            {Object.keys(terms)
              .sort()
              .map((t) => (
                <Meaning term={t} key={t} />
              ))}
          </div>
        )}
        {library[category][2].split(' ').map((id) => {
          const l = unit(id)
          return (
            <details key={id}>
              <summary>{l.title}</summary>
              <p>{l.goal}</p>
              {l.body
                .filter((t) => t.startsWith('$ ') || t.startsWith('@ '))
                .map((x, i) =>
                  x.startsWith('$') ? (
                    <Equation key={i} text={x.slice(2)} />
                  ) : (
                    <Code
                      key={i}
                      lang={x.slice(2, x.indexOf(' | '))}
                      code={x
                        .slice(x.indexOf(' | ') + 3)
                        .replace(/(?<!\\)\\n/g, '\n')
                        .replaceAll('\\\\n', '\\n')}
                    />
                  ),
                )}
              <p>{l.summary}</p>
              <a href={href(l)}>Read the explanation →</a>
            </details>
          )
        })}
      </section>
      <section className="panel">
        <h2>Files and attribution</h2>
        <a href="./masc-labs.zip" download className="button primary">
          <Download />
          Download lab kit
        </a>
        <div className="linklist">
          {[
            ['Course coverage', github + '/blob/main/COURSE_COVERAGE.md'],
            ['MIT course and labs', ocw + 'pages/labs/'],
            ['Software compatibility', github + '/blob/main/SOFTWARE_COMPATIBILITY.md'],
            ['MOOS-IvP source', upstream],
            ['Content sources', github + '/blob/main/CONTENT_SOURCES.md'],
          ].map(([k, v]) => (
            <External key={k} url={v}>
              {k}
            </External>
          ))}
        </div>
        <CourseCredit />
      </section>
    </div>
  )
}
export function SimsPage({ id }: { id?: Sim }) {
  return (
    <div className="sheet wide">
      <small className="eyebrow">Interactive experiments</small>
      <h1>Simulators</h1>
      <div className="row categories">
        {simsList.map((k) => (
          <a className={'button ' + (id === k ? 'primary' : '')} key={k} href={'#/sim/' + k}>
            {sims[k]}
          </a>
        ))}
      </div>
      {id ? (
        <>
          <Simulator key={id} sim={id} />
          <h2>Related lessons</h2>
          <LinkList list={lessons.filter((l) => l.sim === id)} />
        </>
      ) : (
        <>
          <div className="panel">
            <h2>Choose a simulation</h2>
            <p>
              Start with a single route, then explore messaging, acoustic timing, coordinated surveys and
              ocean boundaries. No hardware required.
            </p>
            <SimLinks />
          </div>
          <a className="labLink" href="#/lab">
            Virtual Robotics Lab · Nautilus
            <ArrowRight />
          </a>
        </>
      )}
    </div>
  )
}
export function SearchModal({ close }: { close: () => void }) {
  const [q, set] = useState(''),
    s = q.trim().toLowerCase()
  const links = library
    .map(([name], i) => ({ name, i }))
    .filter(
      ({ name, i }) =>
        s && (name + ' ' + referenceSections[i].flat().join(' ')).toLowerCase().includes(s),
    )
  const matches = lessons.filter((l) =>
    (modules[l.mod].title + ' Lab ' + l.lab + ' ' + l.raw + ' ' + steps[l.id].join(' '))
      .toLowerCase()
      .includes(s),
  )
  const fresh = s ? rows.filter((r) => (r.title + ' ' + r.evidence + ' ' + strands[r.mod].title).toLowerCase().includes(s)) : []
  const glossary = Object.keys(terms).filter((k) => s && (k + ' ' + terms[k]).toLowerCase().includes(s))
  return (
    <Modal title="Search MASC" close={close}>
      <div className="search">
        <Search />
        <input
          autoFocus
          aria-label="Search course"
          value={q}
          placeholder="Search lessons, terms, code and labs"
          onChange={(e) => set(e.target.value)}
          onKeyDown={(e) => {
            const to = fresh.length ? '#/learn/' + fresh[0].id : matches.length && href(matches[0])
            if (e.key === 'Enter' && to) {
              close()
              go(to)
            }
          }}
        />
      </div>
      <div className="row">
        {glossary.slice(0, 6).map((k) => (
          <button
            key={k}
            onClick={() => {
              close()
              signal('term', k)
            }}
          >
            {k}
          </button>
        ))}
      </div>
      {links.length > 0 && (
        <div className="linklist">
          {links.slice(0, 3).map(({ name, i }) => (
            <a key={i} href={'#/resources/' + i} onClick={close}>
              Reference · {name}
              <ChevronRight />
            </a>
          ))}
        </div>
      )}
      {fresh.length > 0 && (
        <>
          <p>Nautilus path · {fresh.length} {fresh.length === 1 ? 'lesson' : 'lessons'}</p>
          <div className="linklist">
            {fresh.map((r) => (
              <a href={'#/learn/' + r.id} key={r.id} onClick={close}>
                <div>
                  {r.title}
                  <br />
                  <small>{strands[r.mod].title}</small>
                </div>
                <ChevronRight />
              </a>
            ))}
          </div>
        </>
      )}
      <p>{s ? 'Original course · ' + matches.length + (matches.length === 1 ? ' lesson' : ' lessons') : 'Start exploring'}</p>
      <div className="linklist">
        {matches.slice(0, s ? 64 : 6).map((l) => (
          <a href={href(l)} key={l.id} onClick={close}>
            <div>
              {l.title}
              <br />
              <small>
                {modules[l.mod].title}
                {l.lab ? ' · Lab ' + l.lab : ''}
              </small>
            </div>
            <ChevronRight />
          </a>
        ))}
      </div>
    </Modal>
  )
}
