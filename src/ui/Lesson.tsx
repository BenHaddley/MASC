import { practicum } from '../laboratory/map'
import { Explainer } from '../core/Explainer'
import { assessments } from '../content/assessment'
import { unit } from '../course'
import { Flow } from './Diagram'
import { steps } from '../course'
import { useEffect, useState, useRef } from 'react'
import {
  ArrowRight,
  ArrowLeft,
  Check,
  Bookmark,
  Clock3,
  Headphones,
  NotebookPen,
  GraduationCap,
  Maximize2,
  Minimize2,
  Play,
  BookOpen,
  ChevronRight,
  Download,
  Volume2,
  TextSelect,
  CircleHelp,
  SlidersHorizontal,
  ExternalLink,
} from 'lucide-react'
import { cc, goby, ocw, terms, videos, setup } from '../content/resources'
import { lessons, modules, pad, href, references, type Lesson } from '../course'
import { signal, get, save, toggle, useStudent, go } from '../store'
import { Code, Equation, External, Modal } from './common'
import { ReaderSettings } from './Player'
import { Simulator } from './Sim'
const dict = Object.keys(terms).sort((a, b) => b.length - a.length)
const re = new RegExp(
  '(?<![A-Za-z0-9_])(' + dict.join('|').replaceAll('+', '\\+') + ')(?![A-Za-z0-9_])',
  'gi',
)
export function Meaning({ term }: { term: string }) {
  return (
    <button
      className="term"
      onClick={() =>
        signal(
          'term',
          dict.find((x) => x.toLowerCase() === term.toLowerCase()),
        )
      }
    >
      {term}
    </button>
  )
}
function Rich({ text }: { text: string }) {
  const seen = new Set<string>()
  return (
    <>
      {text.split(re).map((part, i) => {
        if (i % 2 === 0 || seen.has(part)) return part
        seen.add(part)
        return <Meaning key={i} term={part} />
      })}
    </>
  )
}

export function Video({ id }: { id: string }) {
  const [active, set] = useState(false)
  const [key, title, author, goal, desc, watch, question, duration, stamp] = videos[id]
  const vimeo = /^\d+$/.test(key)
  const url = vimeo ? 'https://vimeo.com/' + key : 'https://www.youtube.com/watch?v=' + key
  const embed = vimeo
    ? 'https://player.vimeo.com/video/' + key + '?dnt=1&autoplay=1'
    : 'https://www.youtube-nocookie.com/embed/' + key + '?autoplay=1'
  useEffect(() => {
    function close() {
      set(false)
    }
    window.addEventListener('masc-unload-video', close)
    return () => window.removeEventListener('masc-unload-video', close)
  }, [])
  return (
    <section className="video panel">
      <small>
        {author}
        {duration ? ' · ' + duration : ''}
      </small>
      <h3 data-read="video">{title}</h3>
      <p data-read="video">
        {desc} {goal}
      </p>
      {vimeo && (
        <p className="muted">
          Vimeo may restrict embedded playback. Open the original on Vimeo or use the narrated diagram
          above and the mission controls below.
        </p>
      )}
      {active && (
        <iframe
          title={title}
          allowFullScreen
          allow="autoplay; fullscreen; picture-in-picture"
          src={embed}
        />
      )}
      <div className="row">
        <button
          className="primary"
          onPointerDown={() => signal('pause')}
          onClick={() => {
            signal('pause')
            set(!active)
          }}
        >
          {active ? (
            'Close video'
          ) : (
            <>
              <Play />
              Watch here
            </>
          )}
        </button>
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          onClick={() => {
            signal('pause')
            set(false)
          }}
        >
          Open {vimeo ? 'Vimeo' : 'YouTube'} <ExternalLink size={15} />
        </a>
      </div>
      {stamp && <p>{stamp}</p>}
      <p data-read="video">
        <strong>Watch for</strong> · {watch}
      </p>
      <p data-read="video">
        <strong>After viewing</strong> · {question}
      </p>
    </section>
  )
}
export function Question({
  l,
  short = false,
  exam = false,
  transfer,
  onScore,
}: {
  l: Lesson
  short?: boolean
  exam?: boolean
  transfer?: string[]
  onScore?: (ok: boolean) => void
}) {
  const user = useStudent(),
    key = l.id + '/' + (exam ? 'exam-' : '') + (transfer ? 'case' : short ? 'write' : 'choice')
  const [input, type] = useState(''),
    [answer, set] = useState<undefined | boolean>()
  const q = transfer || (short ? l.short : l.q)
  function check(value: string) {
    const right = q[1].trim().toLowerCase(),
      v = value.trim().toLowerCase()
    const ok = right === v || (v !== '' && Number.isFinite(+right) && Math.abs(+v - +right) < 1e-7)
    set(ok)
    type(value)
    const old = user.scores[key]
    save({
      scores: {
        ...user.scores,
        [key]: { ok, tries: (old?.tries || 0) + 1, misses: (old?.misses || 0) + Number(!ok) },
      },
    })
    onScore?.(ok)
  }
  const opts = q.slice(1, -1),
    shift = (l.idx + 1 + (exam ? 1 : 0)) % opts.length
  return (
    <section className="check panel">
      <small>
        {transfer ? 'Mission calculation' : short ? 'Short answer' : 'Choose one'}
        {user.scores[key] ? ' · ' + user.scores[key].tries + ' attempts' : ''}
      </small>
      <h3 data-read="question">{q[0]}</h3>
      {short ? (
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault()
            check(input)
          }}
        >
          <input
            placeholder="Your answer"
            aria-label={q[0]}
            required
            value={input}
            onChange={(e) => {
              type(e.target.value)
              set(undefined)
            }}
          />
          <button className="primary" disabled={!input.trim()}>
            Check
          </button>
        </form>
      ) : (
        <div className="stack">
          {[...opts.slice(shift), ...opts.slice(0, shift)].map((o, i) => (
            <button
              className={input === o ? (answer ? 'right' : 'wrong') : ''}
              onClick={() => check(o)}
              key={o}
            >
              <b>{'ABC'[i]}</b>
              <span data-read="option">{o}</span>
            </button>
          ))}
        </div>
      )}
      {answer !== undefined && (
        <p role="status" className={answer ? 'yes' : 'no'}>
          <strong>{answer ? 'Correct. ' : 'Review this. '}</strong>
          {!answer && <>The answer is {q[1]}. </>}
          {q.at(-1)}{' '}
          {!answer && (
            <button
              onClick={() => {
                set(undefined)
                type('')
              }}
            >
              Retry
            </button>
          )}
        </p>
      )}
      {exam && <a href={href(l)}>Revise {l.title}</a>}
    </section>
  )
}
export function Exam({ m }: { m: number }) {
  const mod = modules[m]
  const [answers, set] = useState<Record<string, boolean>>({}),
    [version, bump] = useState(0)
  const [revise, ...caseQuestion] = assessments[m]
  const total = mod.units.length * 2 + 1,
    values = Object.values(answers)
  return (
    <div className="sheet">
      <small className="eyebrow">Module {pad(m)} · Examination</small>
      <h1>{mod.title}</h1>
      <div className="panel row spread">
        <strong>
          {values.filter(Boolean).length} / {total} correct · {values.length} attempted
        </strong>
        <button
          onClick={() => {
            set({})
            bump(version + 1)
          }}
        >
          Restart exam
        </button>
      </div>
      {mod.units.flatMap((l) =>
        [false, true].map((b) => (
          <Question
            key={l.id + String(b) + version}
            l={l}
            short={b}
            exam
            onScore={(ok) => set({ ...answers, [l.id + String(b)]: ok })}
          />
        )),
      )}
      <h2>Independent mission problem</h2>
      <Question
        key={'case' + version}
        l={unit(revise)}
        exam
        short
        transfer={caseQuestion}
        onScore={(ok) => set({ ...answers, case: ok })}
      />
      {values.length === total && (
        <div className="panel">
          <h2>Exam result · {Math.round((values.filter(Boolean).length * 100) / total)}%</h2>
          <a href="#/progress">Review progress and missed topics</a>
        </div>
      )}
    </div>
  )
}
export function Notes({ l }: { l: Lesson }) {
  const user = useStudent()
  return (
    <div className="notes">
      <h3 className="row">
        <NotebookPen />
        Lesson notes
      </h3>
      <textarea
        rows={5}
        placeholder="Write a note…"
        aria-label="Lesson notes"
        value={user.notes[l.id] || ''}
        onChange={(e) => save({ notes: { ...user.notes, [l.id]: e.target.value } })}
      />
      <small>Saved on this device</small>
    </div>
  )
}
const marks = [
  'Both agents complete their planned route or a documented replan and return within 4 m of their own launches.',
  'Each log contains timestamped valid measurements and at least one estimated crossing.',
  'The adaptive trial changes a route after detecting a boundary.',
  'Both agents share observations. Account for delayed delivery during an outage.',
  'Alpha records a sensor gap, excludes invalid measurements and resumes sampling.',
  'Report the revision, baseline, settings, timeline, errors, distances and a limitation. Defend a design decision with data.',
]
function Extra({ name }: { name: string }) {
  const [idx, set] = useState(0),
    [evidence, check] = useState<string[]>([])
  const user = useStudent()
  if (name === 'setup')
    return (
      <div className="panel">
        <label>
          Platform
          <select value={idx} onChange={(e) => set(+e.target.value)}>
            {setup.map(([k], i) => (
              <option key={k} value={i}>
                {k}
              </option>
            ))}
          </select>
        </label>
        <p data-read="setup">{setup[idx][1]}</p>
        <Code lang="bash" code={setup[idx][2]} />
        <External url="#/resources">Installation notes</External>
      </div>
    )
  if (name === 'goby')
    return (
      <div className="panel">
        <h3>Current software path</h3>
        <p data-read="setup">
          Use Debian stable or an Ubuntu LTS release. Check the{' '}
          <External url={goby}>Goby 3 package guide</External> for your architecture and configure the
          release repository and its signing key first. On a system without apt-key, use the
          distribution’s scoped keyring procedure. Never bypass signature checking. Inspect the candidate
          before installing the libraries and tools.
        </p>
        <Code
          lang="bash"
          code={
            'apt-cache policy libgoby3-dev goby3-apps\nsudo apt install libgoby3-dev goby3-apps\ndpkg-query -W goby3-apps'
          }
        />
        <p data-read="setup">
          A missing candidate means stop and check the release codename and package source. The final
          query prints the installed version. The historical Lion USB driver is unnecessary here.
        </p>
      </div>
    )
  return (
    <section className="panel">
      <h3>
        {name === 'capstone' ? 'Milestones' : 'Capstone assessment'} · {user.rubric.length} / 6
      </h3>
      {marks.map((m, i) => (
        <label className="flag" key={i}>
          <input
            type="checkbox"
            checked={user.rubric.includes(i)}
            onChange={(e) =>
              save({
                rubric: e.target.checked ? [...user.rubric, i] : user.rubric.filter((x) => x !== i),
              })
            }
          />
          <span data-read="mark">{m}</span>
        </label>
      ))}
      <p>
        Check the evidence in a paired browser mission report. Compare the three trials yourself before
        signing off.
      </p>
      <input
        aria-label="Assess mission report"
        type="file"
        accept=".json"
        onChange={async (e) => {
          try {
            const data = JSON.parse(await e.target.files![0].text())
            const a = data.vehicles
            if (a.length !== 2) throw Error()
            const ok = [
              a.every((b: any) => b.state === 'home' && b.remaining < 4),
              a.every((b: any) => b.observations.length > 0 && b.crossings.length > 0),
              a.some((b: any) => b.replans > 0 && b.crossings.length > 0) && data.settings.adaptive,
              a.every((b: any) => b.received > 0 && b.sent > 0) &&
                data.events.some((s: string) => s.includes('Link restored')),
              a[0].invalid > 0 &&
                a[0].observations.some(
                  (r: any, j: number) => j > 0 && r.t - a[0].observations[j - 1].t > 1,
                ),
            ]
            check(ok.map((b, i) => `${i + 1} · ${b ? 'Evidence found' : 'Review this milestone'}`))
          } catch {
            check(['Choose a two-vehicle mission.json from the browser.'])
          }
        }}
      />
      <div role="status">
        {evidence.map((s) => (
          <p key={s}>{s}</p>
        ))}
      </div>
    </section>
  )
}
function Body({ l }: { l: Lesson }) {
  return l.body.map((line, i) => {
    const content = line.slice(2)
    if (/^[+~!?=] /.test(line)) return null
    if (line.startsWith('###'))
      return (
        <h3 data-read="heading" key={i}>
          {line.slice(4)}
        </h3>
      )
    if (line.startsWith(':')) return <Flow key={i} lesson={l} />
    if (line.startsWith('^')) return <Extra key={i} name={content} />
    if (line.startsWith('$')) return <Equation key={i} text={content} />
    if (line.startsWith('@')) {
      const k = content.indexOf(' | ')
      return (
        <Code
          key={i}
          lang={content.slice(0, k)}
          code={content
            .slice(k + 3)
            .replace(/(?<!\\)\\n/g, '\n')
            .replaceAll('\\\\n', '\\n')}
        />
      )
    }
    if (line.startsWith('>'))
      return (
        <aside key={i} className="worked">
          <strong>Worked example</strong>
          <p data-read="example">
            <Rich text={content} />
          </p>
        </aside>
      )
    return (
      <div className="prose" key={i}>
        <p data-read="prose">
          <Rich text={line} />
        </p>
        <button
          title="Read from this paragraph"
          aria-label="Read from this paragraph"
          onClick={(e) => signal('read', e.currentTarget.previousElementSibling)}
        >
          <Volume2 size={16} />
        </button>
      </div>
    )
  })
}
export function CourseCredit() {
  return (
    <div className="credit">
      Adapted and expanded from <External url={ocw}>MIT OpenCourseWare 2.S998</External> · Michael
      Benjamin and Henrik Schmidt, Spring 2012. Independent study under{' '}
      <External url={cc}>CC BY-NC-SA 4.0</External>. Videos and linked third-party works retain their own
      terms.
    </div>
  )
}
export function LessonPage({ l, focus, onFocus }: { l: Lesson; focus: boolean; onFocus: () => void }) {
  const user = useStudent(),
    p = user.pref,
    book = user.bookmarks.includes(l.id),
    done = user.done.includes(l.id)
  const before = lessons[l.idx - 1],
    after = lessons[l.idx + 1]
  const [settings, open] = useState(false),
    [tab, select] = useState('Outline'),
    [active, mark] = useState('intro')
  const article = useRef<HTMLElement>(null)
  const sections = [
    ['intro', 'Overview'],
    ['concept', 'Core concepts'],
    ['video', 'Video lesson'],
    ['experiment', 'Simulation'],
    ['task', 'Practical exercise'],
    ['check', 'Knowledge check'],
    ['wrap', 'Summary & sources'],
  ]
  const words = dict.filter((t) => l.raw.toLowerCase().includes(t.toLowerCase())).slice(0, 15)
  const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ block: 'start' })
  useEffect(() => {
    const el = article.current!
    const update = () => {
      const rect = el.getBoundingClientRect()
      const anchor =
        sections
          .filter(([k]) => (document.getElementById(k)?.getBoundingClientRect().top ?? 999) < 155)
          .at(-1)?.[0] ?? 'intro'
      mark(anchor)
      const u = get(),
        fraction = Math.max(
          u.read[l.id] || 0,
          Math.min(
            1,
            Math.max(0, (-rect.top + 100) / Math.max(1, rect.height - window.innerHeight + 200)),
          ),
        )
      if (Math.abs((u.read[l.id] || 0) - fraction) > 0.005 || u.anchors[l.id] !== anchor)
        save({ read: { ...u.read, [l.id]: fraction }, anchors: { ...u.anchors, [l.id]: anchor } })
    }
    const saved = get().anchors[l.id]
    if (saved && saved !== 'intro')
      requestAnimationFrame(() => {
        if (!el.querySelector('.speaking')) jump(saved)
      })
    let t = 0
    function schedule() {
      clearTimeout(t)
      t = window.setTimeout(update, 170)
    }
    window.addEventListener('scroll', schedule)
    return () => {
      window.removeEventListener('scroll', schedule)
      clearTimeout(t)
    }
  }, [l.id])
  const outline = (
    <div className="outline">
      {sections.map(([id, t]) => (
        <button key={id} className={active === id ? 'active' : ''} onClick={() => jump(id)}>
          {t}
        </button>
      ))}
    </div>
  )
  function complete() {
    if (!done) toggle('done', l.id)
    const u = get()
    save({ read: { ...u.read, [l.id]: 1 } })
    go(after ? href(after) : '#/progress')
  }
  return (
    <div className={'reading ' + (p.contrast ? 'strong' : '')}>
      <article ref={article} style={{ fontSize: p.size, lineHeight: p.leading, maxWidth: p.width }}>
        <div className="row spread" id="intro">
          <a href="#/" className="crumb">
            {pad(l.mod)} · {modules[l.mod].title}
          </a>
          <div className="row tools">
            <button
              className="icon"
              title="Bookmark"
              aria-label="Bookmark"
              aria-pressed={book}
              onClick={() => toggle('bookmarks', l.id)}
            >
              <Bookmark fill={book ? 'currentColor' : 'none'} />
            </button>
            <button
              className="icon"
              title="Reading preferences"
              aria-label="Reading preferences"
              onClick={() => open(true)}
            >
              <SlidersHorizontal />
            </button>
            <button className="icon" aria-label="Focus mode" title="Focus mode" onClick={onFocus}>
              {focus ? <Minimize2 /> : <Maximize2 />}
            </button>
          </div>
        </div>
        <h1 data-read="title">{l.title}</h1>
        <a href={'#/learn/'+l.id} className="button">Interactive lesson and assignment →</a>
        <div className="row facts">
          <span>
            {l.lab ? 'Lab ' + pad(l.lab) : 'Supplement'} · {pad(l.idx + 1)} / {lessons.length}
          </span>
          <span>
            <Clock3 />
            {l.minutes} min read
          </span>
          <span>{l.lab ? '25–60' : '10–20'} min practice</span>
        </div>
        <div className="row actions">
          <button className="primary" onClick={() => signal('play')}>
            <Headphones />
            Listen
          </button>
          <button onMouseDown={(e) => e.preventDefault()} onClick={() => signal('selection')}>
            <TextSelect />
            Read selection
          </button>
          <button onClick={() => signal('read', article.current!.querySelector('h1'))}>
            <Play />
            From start
          </button>
        </div>
        <details className="smallOutline">
          <summary>Lesson outline and notes</summary>
          {outline}
          <Notes l={l} />
        </details>
        <div className="learn">
          <strong>What you’ll learn</strong>
          <p data-read="goal">{l.goal}</p>
          <small>
            Before you start ·{' '}
            {before ? <a href={href(before)}>{before.title}</a> : 'No prior experience required'}
          </small>
        </div>
        <Explainer id={l.id} />
        <h2 id="concept" data-read="heading">
          Why it matters
        </h2>
        <Body l={l} />
        <a className="labLink" href={'#/lab/' + practicum[l.id]}>
          <GraduationCap /> Nautilus practicum · {practicum[l.id]} <ArrowRight />
        </a>
        {['f4', 'l2', 'objects', 'l6', 'l15', 'l16', 'zig', 'l26'].includes(l.id) && (
          <a href="#/lab/heading" className="labLink">
            <GraduationCap />
            Open the 3D heading control lab <ArrowRight />
          </a>
        )}
        <h2 id="video" data-read="heading">
          Watch and compare
        </h2>
        <Video id={l.video} />
        <h2 id="experiment" data-read="heading">
          Try it on the simulator
        </h2>
        <Simulator sim={l.sim} />
        <h2 id="task" data-read="heading">
          Practical exercise
        </h2>
        <p data-read="task">{l.task[0]}</p>
        <a className="kit" href="./masc-labs.zip" download>
          <Download />
          Download the lab kit
        </a>
        {['First hint', 'Second hint', 'Worked solution and expected result'].map((t, i) => (
          <details key={t}>
            <summary>{t}</summary>
            <p>{l.task[i + 1]}</p>
          </details>
        ))}
        <aside className="worked trouble">
          <strong>Troubleshooting</strong>
          <p data-read="trouble">{l.task[4]}</p>
        </aside>
        <h2 id="check" data-read="heading">
          Knowledge check
        </h2>
        <Question l={l} />
        <Question l={l} short />
        <h3 data-read="heading">Apply it on a mission</h3>
        <p data-read="mission">{steps[l.id][3]}</p>
        <h2 id="wrap" data-read="heading">
          What to take away
        </h2>
        <p data-read="summary">{l.summary}</p>
        <div className="sources">
          <h3>Original references</h3>
          {references(l).map(([name, url]) => (
            <div data-read="ref" data-speech={name} key={name}>
              <External url={url}>{name}</External>
              <span className="sr" data-read="url">
                {url}
              </span>
            </div>
          ))}
          <CourseCredit />
        </div>
        <div className="row spread finish">
          <button onClick={() => toggle('done', l.id)}>
            {done ? <Check /> : <BookOpen />}
            {done ? 'Completed · undo' : 'Mark complete'}
          </button>
          <button className="primary" onClick={complete}>
            {after ? 'Complete & continue' : 'Finish course'}
            <ArrowRight />
          </button>
        </div>
        <div className="row spread links">
          {before && (
            <a href={href(before)}>
              <ArrowLeft size={14} /> Previous
            </a>
          )}
          {after && (
            <a href={href(after)}>
              Next · {after.title} <ChevronRight size={14} />
            </a>
          )}
        </div>
        {after?.mod !== l.mod && (
          <a href={'#/exam/' + l.mod} className="labLink">
            Take the module exam <ArrowRight />
          </a>
        )}
      </article>
      {!focus && (
        <aside className="rail">
          <div className="row tabs">
            {['Outline', 'Notes', 'Glossary'].map((t) => (
              <button className={tab === t ? 'active' : ''} key={t} onClick={() => select(t)}>
                {t}
              </button>
            ))}
          </div>
          {tab === 'Outline' ? (
            outline
          ) : tab === 'Notes' ? (
            <Notes l={l} />
          ) : (
            <div className="gloss">
              {words.map((t) => (
                <Meaning key={t} term={t} />
              ))}
            </div>
          )}
          {tab !== 'Notes' && <Notes l={l} />}
          <a className="kit" href="#/resources">
            <CircleHelp />
            Reference library
          </a>
        </aside>
      )}
      {settings && (
        <Modal title="Reading preferences" close={() => open(false)}>
          <ReaderSettings />
        </Modal>
      )}
    </div>
  )
}
