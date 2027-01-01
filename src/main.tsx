import { lazy, Suspense, useEffect, useLayoutEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  PanelLeft,
  ChevronDown,
  LayoutDashboard,
  ChartNoAxesCombined,
  Layers3,
  Search,
  Menu,
  Sun,
  Moon,
  Library,
  Box,
  FlaskConical,
  X,
  Route,
  GraduationCap,
  ArrowUpRight,
} from 'lucide-react'
import { modules, pad, unit, simsList } from './course'
import { terms } from './content/resources'
import { get, save, useStudent, volatile, suggested } from './store'
import { usePath } from './core/shelf'
import { Progress, Home, SimsPage, Resources, Cards, Units, SearchModal, Ring } from './ui/Pages'
import { LessonPage, Exam } from './ui/Lesson'
import Player from './ui/Player'
import { Modal } from './ui/common'
import './style.css'
const Lab = lazy(() => import('./ui/Lab'))
const Station = lazy(() => import('./laboratory/Station'))
const Learn = lazy(() => import('./core/Learn'))
const Review = lazy(() => import('./core/Review'))
const River = lazy(() => import('./core/River'))
const nav = [
  ['', 'Course overview', LayoutDashboard],
  ['learn', 'Nautilus path', Route],
  ['progress', 'My progress', ChartNoAxesCombined],
  ['lab', 'Virtual Robotics Lab', Box],
  ['sim', 'Simulators', FlaskConical],
  ['cards', 'Flashcards', Layers3],
  ['resources', 'Reference library', Library],
] as const
function App() {
  const [hash, route] = useState(location.hash),
    [collapsed, collapse] = useState(false),
    [mobile, drawer] = useState(false),
    [focus, zen] = useState(false),
    [search, find] = useState(false),
    [term, define] = useState('')
  const s = useStudent(),
    path = usePath()
  const [, page = '', id = ''] = hash.split('/')
  const inside = page === 'lesson',
    l = inside ? unit(id) : suggested()
  const [list, expand] = useState<number[]>(inside ? [l.mod] : [])
  useEffect(() => {
    const onRoute = () => {
      route(location.hash)
      drawer(false)
      find(false)
      define('')
      if (!location.hash.startsWith('#/lesson/')) zen(false)
    }
    const keys = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && page !== 'lab') {
        e.preventDefault()
        find(true)
      }
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) {
        drawer(false)
        zen(false)
      }
    }
    const meaning = (e: Event) => define((e as CustomEvent).detail)
    window.addEventListener('masc-term', meaning)
    window.addEventListener('hashchange', onRoute)
    window.addEventListener('keydown', keys)
    const timer = setInterval(() => {
      if (!document.hidden) save({ seconds: get().seconds + 5 })
    }, 5000)
    return () => {
      clearInterval(timer)
      window.removeEventListener('hashchange', onRoute)
      window.removeEventListener('keydown', keys)
      window.removeEventListener('masc-term', meaning)
    }
  }, [page])
  useLayoutEffect(() => {
    document.title = (inside ? l.title : nav.find((n) => n[0] === page)?.[1] || (page === 'review' ? 'Clip review' : page === 'survey' ? 'Charles River survey' : 'Course')) + ' · MASC'
    if (inside) {
      save({ current: l.id })
      expand([l.mod])
    }
    window.scrollTo(0, 0)
    document.querySelector<HTMLElement>('main')?.focus({ preventScroll: true })
  }, [hash])
  useLayoutEffect(() => {
    document.body.dataset.theme = s.dark ? 'dark' : 'light'
  }, [s.dark])
  useEffect(() => {
    if (mobile) document.querySelector<HTMLElement>('.sidebar .closeNav')?.focus()
  }, [mobile])
  if (page === 'survey')
    return <main tabIndex={-1} id="content"><Suspense fallback={<div className="sheet">Opening the river survey…</div>}><River key={id} from={id}/></Suspense></main>
  if (page === 'learn' && id)
    return <main className="courseRoom" tabIndex={-1} id="content"><Suspense fallback={<div className="sheet">Opening your lesson…</div>}><Learn id={id}/></Suspense></main>
  if (page === 'lab' || page === 'heading')
    return (
      <Suspense fallback={<div className="sheet">Loading the robotics lab…</div>}>
        {page === 'heading' ? <Lab /> : <Station id={id} />}
      </Suspense>
    )
  const content = inside ? (
    <LessonPage key={l.id} l={l} focus={focus} onFocus={() => zen(!focus)} />
  ) : page === 'learn' || page === 'review' ? (
    <Suspense fallback={<div className="sheet">Loading…</div>}>
      {page === 'learn' ? <Learn id={id} /> : <Review id={id} />}
    </Suspense>
  ) : page === 'exam' && modules[+id] ? (
    <Exam key={id} m={+id} />
  ) : page === 'sim' ? (
    <SimsPage id={simsList.find((k) => k === id)} />
  ) : page === 'progress' ? (
    <Progress />
  ) : page === 'resources' ? (
    <Resources id={id} />
  ) : page === 'cards' ? (
    <Cards />
  ) : (
    <Home />
  )
  return (
    <div
      className={
        'shell ' +
        (collapsed ? 'collapsed ' : '') +
        (mobile ? 'mobileOpen ' : '') +
        (focus ? 'focus' : '')
      }
    >
      <a
        className="skip"
        href="#content"
        onClick={(e) => {
          e.preventDefault()
          document.querySelector('main')?.focus()
        }}
      >
        Skip to content
      </a>
      {mobile && (
        <button aria-label="Close navigation" className="scrim" onClick={() => drawer(false)} />
      )}
      {!focus && (
        <nav className="sidebar" aria-label="Course navigation">
          <div className="row spread logo">
            <a href="#/" className="brand">
              <img alt="" src="./wave.svg" />
              MASC
            </a>
            <button
              className="icon closeNav"
              aria-label="Hide sidebar"
              onClick={() => {
                drawer(false)
                if (innerWidth > 960) collapse(true)
              }}
            >
              {mobile ? <X /> : <PanelLeft size={19} />}
            </button>
          </div>
          <div className="navScroll">
            {nav.map(([path, name, Icon]) => (
              <a
                key={name}
                href={'#/' + path}
                className={'navItem ' + (page === path ? 'active' : '')}
                onClick={() => drawer(false)}
              >
                <Icon />
                {name}
                {path === 'lab' && <ArrowUpRight size={15} />}
              </a>
            ))}
            <div className="currLabel">Original course</div>
            {modules.map(({ i, title }) => {
              const active = list.includes(i)
              return (
                <div key={i} className={'navMod ' + (inside && l.mod === i ? 'selected' : '')}>
                  <button
                    onClick={() => expand(active ? list.filter((v) => v !== i) : [...list, i])}
                    aria-expanded={active}
                  >
                    <small>{pad(i)}</small>
                    <span>{title}</span>
                    <ChevronDown className={active ? 'up' : ''} size={15} />
                  </button>
                  {active && <Units index={i} />}
                </div>
              )
            })}
          </div>
          <a className="navFoot" href="#/lesson/l26">
            <GraduationCap />
            Final capstone
            <ArrowUpRight size={16} />
          </a>
        </nav>
      )}
      <div className="centre" inert={mobile || undefined}>
        {!focus && (
          <header className="top">
            <button
              className="icon menu"
              aria-label="Show navigation"
              onClick={() => (innerWidth <= 960 ? drawer(true) : collapse(false))}
            >
              <Menu />
            </button>
            <a className="mobileLogo brand" href="#/">
              <img alt="" src="./wave.svg" />
              MASC
            </a>
            <button className="searchButton" onClick={() => find(true)}>
              <Search size={19} />
              <span>Search lessons, labs and terms…</span>
              <kbd aria-hidden="true">⌘ K</kbd>
            </button>
            <div className="topRight row">
              <a href="#/progress">
                <Ring n={path.percent} />
                <strong>{path.percent}%</strong>
                <span> complete</span>
              </a>
              <button
                className="icon"
                title="Theme"
                aria-label={s.dark ? 'Light mode' : 'Dark mode'}
                onClick={() => save({ dark: !s.dark })}
              >
                {s.dark ? <Sun /> : <Moon />}
              </button>
            </div>
          </header>
        )}
        {volatile && (
          <p role="alert">Browser storage unavailable. Export your progress before leaving.</p>
        )}
        <main tabIndex={-1} id="content">
          {content}
        </main>
        {page !== 'learn' && page !== 'review' && (
          <Player key={inside ? l.id : 'home'} lesson={l} inside={inside} />
        )}
      </div>
      {search && <SearchModal close={() => find(false)} />}
      {term && (
        <Modal title={term} close={() => define('')}>
          <p>{terms[term]}</p>
          <button onClick={() => define('')}>Back to reading</button>
        </Modal>
      )}
    </div>
  )
}
const root=createRoot(document.getElementById('root')!)
async function start(){
  let interrupted = false
  try { interrupted = !!localStorage.getItem('masc-pending-restore') } catch { /* private browsing */ }
  if(interrupted){
    try { await (await import('./core/archive')).recover() }
    catch { root.render(<p role="alert">The interrupted restore could not finish. Free some browser storage and reload to retry. Your saved project is still in this browser.</p>); return }
  }
  root.render(<App />)
}
void start()
if (import.meta.env.PROD && 'serviceWorker' in navigator)
  navigator.serviceWorker.register('./sw.js').catch(() => {})
