// A practice terminal. The small commands, git and cmake are imitations written for this course.
// c++ and the programs it makes are real: the page passes in Clang, and the tests pass in the computer's own compiler.
import type { Check } from './report.ts'
/** Text, a built program, or null for a directory. Paths are absolute. */
export type Item = string | Uint8Array | null
export type Tree = Record<string, Item>
export type Commit = { id: string; message: string; files: Tree }
export type Repo = { root: string; commits: Commit[]; index: Tree }
export type Entry = { at: string; line: string; out: string; code: number }
export type Shell = { cwd: string; tree: Tree; repos: Repo[]; log: Entry[]; open?: string }
export type Tool = {
  cc: (args: string[], files: Tree) => Promise<{ log: string; out?: Record<string, Uint8Array> }>
  exec: (program: Uint8Array, input: string) => Promise<{ out: string; code: number }>
}
/** A command to type, or a file to save in the editor. */
export type Step = string | { file: string; text: string }
export type ShellTask = {
  kind: 'shell'
  cwd: string
  files: Tree
  /** Commands that set the scene, such as earlier commits. The student does not see them. */
  before?: Step[]
  judge: (s: Shell, go: (line: string) => Promise<Entry>) => Promise<Check[]>
  worked: Step[]
}
export const HOME = '/home/student'
type Out = { out?: string; err?: string; code?: number }
const bad = (err: string, code = 1): Out => ({ err, code })
const lines = (t: string) => (t === '' ? [] : t.replace(/\n$/, '').split('\n'))
const join = (l: string[]) => (l.length ? l.join('\n') + '\n' : '')
export function resolve(cwd: string, p: string) {
  const parts: string[] = []
  for (const x of ((p.startsWith('/') ? '' : cwd + '/') + p).replace(/^\/?~(?=\/|$)/, HOME).split('/'))
    if (x === '..') parts.pop()
    else if (x && x !== '.') parts.push(x)
  return '/' + parts.join('/')
}
const at = (s: Shell, p: string) => resolve(s.cwd, p.startsWith('~') ? HOME + p.slice(1) : p)
const parent = (p: string) => p.slice(0, p.lastIndexOf('/')) || '/'
const base = (p: string) => p.slice(p.lastIndexOf('/') + 1)
const inside = (dir: string, p: string) => p.startsWith(dir === '/' ? '/' : dir + '/')
const isDir = (s: Shell, p: string) => p === '/' || s.tree[p] === null
const children = (s: Shell, dir: string) => Object.keys(s.tree).filter((p) => parent(p) === dir).sort()
/** From one folder to a path, the short way. */
function relative(from: string, to: string) {
  const [a, b] = [from, to].map((p) => p.split('/').filter(Boolean))
  while (a.length && a[0] === b[0]) a.shift(), b.shift()
  return [...a.map(() => '..'), ...b].join('/') || '.'
}
export function begin(t: ShellTask): Shell {
  const tree: Tree = {}
  for (const [p, v] of Object.entries(t.files)) {
    for (let d = parent(p); d !== '/'; d = parent(d)) tree[d] = null
    tree[p] = v
  }
  for (let d = t.cwd; d !== '/'; d = parent(d)) tree[d] = null
  return { cwd: t.cwd, tree, repos: [], log: [] }
}
export function save(s: Shell, file: string, text: string) {
  s.tree[at(s, file)] = text
}
/** Text only. Built programs are made again after a reload. */
export const pack = (s: Shell) => JSON.stringify(s, (_, v) => (v instanceof Uint8Array ? undefined : v))
export async function play(s: Shell, steps: Step[], tool: Tool) {
  for (const x of steps)
    if (typeof x === 'string') await enter(s, x, tool)
    else save(s, x.file, x.text)
}
type Word = { text: string; quoted: boolean }
function words(line: string): Word[] | string {
  const list: Word[] = []
  let now: Word | undefined
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (c === '"' || c === "'") {
      const end = line.indexOf(c, i + 1)
      if (end < 0) return 'A quote was opened and not closed.'
      now ??= { text: '', quoted: true }
      now.quoted = true
      now.text += line.slice(i + 1, end)
      i = end
    } else if (/\s/.test(c)) {
      if (now) list.push(now)
      now = undefined
    } else {
      const op = ['&&', '>>', '|', '>', ';'].find((o) => line.startsWith(o, i))
      if (op) {
        if (now) list.push(now)
        now = undefined
        list.push({ text: op, quoted: false })
        i += op.length - 1
      } else (now ??= { text: '', quoted: false }).text += c
    }
  }
  return now ? [...list, now] : list
}
const split = (w: Word[], ...ops: string[]) => {
  const parts: { op: string; words: Word[] }[] = [{ op: '', words: [] }]
  for (const x of w)
    if (!x.quoted && ops.includes(x.text)) parts.push({ op: x.text, words: [] })
    else parts.at(-1)!.words.push(x)
  return parts
}
const pattern = (glob: string) => new RegExp('^' + glob.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]') + '$')
function spread(s: Shell, w: Word) {
  if (w.quoted || !/[*?]/.test(w.text)) return [w.text]
  const found = Object.keys(s.tree).filter((p) => pattern(at(s, w.text)).test(p)).sort()
  return found.length ? found.map((p) => (w.text.startsWith('/') ? p : relative(s.cwd, p))) : [w.text]
}
/** Run one line: commands joined by && or ;, pipes, and > or >> into a file. */
export async function enter(s: Shell, line: string, tool: Tool): Promise<Entry> {
  const where = s.cwd
  s.open = undefined
  let [shown, code] = ['', 0]
  const list = words(line.trim())
  if (typeof list === 'string') [shown, code] = [list + '\n', 2]
  else
    for (const { op, words: w } of split(list, '&&', ';')) {
      if (op === '&&' && code) continue
      if (!w.length) continue
      let input = ''
      for (const { words: part } of split(w, '|')) {
        const cut = part.findIndex((x) => !x.quoted && (x.text === '>' || x.text === '>>'))
        const argv = (cut < 0 ? part : part.slice(0, cut)).flatMap((x) => spread(s, x))
        const r: Out = argv.length ? await command(s, argv, input, tool) : bad('A command is missing here.', 2)
        ;[input, code] = [r.out ?? '', r.code ?? 0]
        if (r.err) shown += r.err.replace(/\n?$/, '\n')
        if (cut >= 0) {
          const file = part[cut + 1]?.text
          const to = at(s, file ?? '')
          if (!file || isDir(s, to) || !isDir(s, parent(to))) [shown, code] = [shown + `${file ?? '>'}: cannot write there\n`, 1]
          else s.tree[to] = (part[cut].text === '>>' ? String(s.tree[to] ?? '') : '') + input
          input = ''
        }
      }
      shown += input
    }
  const entry = { at: where, line: line.trim(), out: shown.replace(/\n$/, ''), code }
  if (entry.line !== 'clear') s.log.push(entry)
  return entry
}
const installed = ['c++', 'clang++', 'g++', 'git', 'cmake', 'make', 'resolve-config']
const help = `pwd                 show where you are
ls [-l] [folder]    list files          cd folder      move. cd .. goes up
cat file            print a file        edit file      open a file in the editor
grep word file      lines with a word   wc -l          count lines
head, tail, sort    parts of a file     find . -name x search for a file
mkdir, cp, mv, rm   make, copy, move, delete           echo words > file   write a file
which tool          is it installed?    history        what you have typed
git init, status, add, commit, log, diff, show, restore
c++ files -o name   compile with Clang, then run it with ./name
cmake -S . -B build and then cmake --build build
a | b               send the output of a into b`
const flags = (argv: string[], takes: string[] = []) => {
  const on: Record<string, string | true> = {}
  const rest: string[] = []
  for (let i = 1; i < argv.length; i++) {
    const a = argv[i]
    if (takes.includes(a)) on[a] = argv[++i] ?? ''
    else if (/^-\d+$/.test(a)) on['-n'] = a.slice(1)
    else if (a.startsWith('--') && a.length > 2) on[a.split('=')[0]] = a.includes('=') ? a.slice(a.indexOf('=') + 1) : true
    else if (a.startsWith('-') && a.length > 1 && a !== '--') for (const c of a.slice(1)) on['-' + c] = true
    else if (a !== '--') rest.push(a)
  }
  return { on, rest }
}
async function command(s: Shell, argv: string[], input: string, tool: Tool): Promise<Out> {
  const [name] = argv
  const { on, rest } = flags(argv, name === 'head' || name === 'tail' ? ['-n'] : [])
  const text = (p: string): string | Out => {
    const v = s.tree[at(s, p)]
    return isDir(s, at(s, p)) ? bad(`${name}: ${p}: this is a directory`) : v === undefined ? bad(`${name}: ${p}: no such file`) : typeof v === 'string' ? v : bad(`${name}: ${p}: this is a program, not text`)
  }
  /** The named files, or what came down the pipe. */
  const read = (names: string[]): { name: string; text: string }[] | Out => {
    if (!names.length) return [{ name: '', text: input }]
    const all: { name: string; text: string }[] = []
    for (const n of names) {
      const t = text(n)
      if (typeof t !== 'string') return t
      all.push({ name: n, text: t })
    }
    return all
  }
  switch (name) {
    case 'help': return { out: help + '\n' }
    case 'pwd': return { out: s.cwd + '\n' }
    case 'clear': s.log = []; return {}
    case 'echo': return { out: argv.slice(1).join(' ') + '\n' }
    case 'history': return { out: join(s.log.map((e, i) => `${String(i + 1).padStart(4)}  ${e.line}`)) }
    case 'cd': {
      const to = at(s, rest[0] ?? '~')
      if (!isDir(s, to)) return bad(s.tree[to] === undefined ? `cd: ${rest[0]}: no such directory` : `cd: ${rest[0]}: this is a file`)
      s.cwd = to
      return {}
    }
    case 'ls': {
      const list: string[] = []
      for (const p of rest.length ? rest : ['.']) {
        const to = at(s, p)
        if (!isDir(s, to) && s.tree[to] === undefined) return bad(`ls: ${p}: no such file or directory`)
        const items = isDir(s, to) ? children(s, to).filter((x) => on['-a'] || !base(x).startsWith('.')) : [to]
        if (rest.length > 1) list.push(p + ':')
        for (const x of items) {
          const v = s.tree[x]
          const mark = base(x) + (v === null ? '/' : v instanceof Uint8Array ? '*' : '')
          list.push(on['-l'] ? `${v === null ? 'directory' : v instanceof Uint8Array ? 'program  ' : 'file     '} ${String(v === null ? '' : v!.length).padStart(8)}  ${mark}` : mark)
        }
      }
      return { out: join(list) }
    }
    case 'cat': {
      const r = read(rest)
      return Array.isArray(r) ? { out: r.map((f) => f.text.replace(/([^\n])$/, '$1\n')).join('') } : r
    }
    case 'head':
    case 'tail': {
      const n = Number(on['-n'] ?? 10)
      const r = read(rest)
      return Array.isArray(r) ? { out: join(r.flatMap((f) => (name === 'head' ? lines(f.text).slice(0, n) : n ? lines(f.text).slice(-n) : []))) } : r
    }
    case 'sort': {
      const r = read(rest)
      return Array.isArray(r) ? { out: join(r.flatMap((f) => lines(f.text)).sort((a, b) => (on['-n'] ? parseFloat(a) - parseFloat(b) : a < b ? -1 : a > b ? 1 : 0))) } : r
    }
    case 'wc': {
      const r = read(rest)
      if (!Array.isArray(r)) return r
      const count = (t: string) => [on['-l'] || !(on['-w'] || on['-c']) ? t.split('\n').length - 1 : -1, on['-w'] || !(on['-l'] || on['-c']) ? t.split(/\s+/).filter(Boolean).length : -1, on['-c'] || !(on['-l'] || on['-w']) ? t.length : -1].filter((n) => n >= 0)
      return { out: join(r.map((f) => [...count(f.text), f.name].join(' ').trim())) }
    }
    case 'grep': {
      const [p, ...names] = rest
      if (p === undefined) return bad('grep: give it a word to look for, such as grep WARN dive.log', 2)
      let find: RegExp
      try {
        find = new RegExp(on['-E'] ? p : p.replace(/[+?(){}|]/g, '\\$&'), on['-i'] ? 'i' : '')
      } catch {
        return bad(`grep: ${p}: this pattern is not complete`, 2)
      }
      const r = read(names)
      if (!Array.isArray(r)) return r
      const found = r.map((f) => ({ f, hits: lines(f.text).map((l, i) => [i + 1, l] as const).filter(([, l]) => find.test(l) !== !!on['-v']) }))
      const tag = (f: { name: string }) => (names.length > 1 ? f.name + ':' : '')
      const out = on['-c'] ? found.map(({ f, hits }) => tag(f) + hits.length) : found.flatMap(({ f, hits }) => hits.map(([n, l]) => tag(f) + (on['-n'] ? n + ':' : '') + l))
      return { out: join(out), code: found.some((x) => x.hits.length) ? 0 : 1 }
    }
    case 'find': {
      const i = argv.indexOf('-name')
      const [from, want] = [argv[1]?.startsWith('-') || !argv[1] ? '.' : argv[1], i > 0 ? argv[i + 1] : '*']
      const root = at(s, from)
      if (!isDir(s, root)) return bad(`find: ${from}: no such directory`)
      const hits = Object.keys(s.tree).filter((p) => inside(root, p) && !/\/\.git(\/|$)/.test(p) && pattern(want ?? '*').test(base(p))).sort()
      return { out: join(hits.map((p) => (from.startsWith('/') ? p : from.replace(/\/$/, '') + '/' + relative(root, p)))) }
    }
    case 'mkdir':
    case 'touch': {
      if (!rest.length) return bad(`${name}: give it a name`)
      for (const p of rest) {
        const to = at(s, p)
        if (name === 'mkdir' && on['-p']) for (let d = to; d !== '/'; d = parent(d)) s.tree[d] ??= null
        else if (!isDir(s, parent(to))) return bad(`${name}: ${p}: the folder above it does not exist`)
        else if (name === 'mkdir' && s.tree[to] !== undefined) return bad(`mkdir: ${p}: already exists`)
        else if (s.tree[to] === undefined) s.tree[to] = name === 'mkdir' ? null : ''
      }
      return {}
    }
    case 'rm': {
      for (const p of rest) {
        const to = at(s, p)
        if (s.tree[to] === undefined) { if (on['-f']) continue; return bad(`rm: ${p}: no such file or directory`) }
        if (isDir(s, to) && !on['-r']) return bad(`rm: ${p}: this is a directory. Use rm -r to delete it and everything inside`)
        if (to === s.cwd || inside(to, s.cwd)) return bad(`rm: ${p}: you are inside it`)
        for (const x of Object.keys(s.tree)) if (x === to || inside(to, x)) delete s.tree[x]
      }
      return rest.length ? {} : bad('rm: give it a name')
    }
    case 'cp':
    case 'mv': {
      const [from, dest] = rest
      if (rest.length !== 2) return bad(`${name}: give it two names, from and to`)
      const a = at(s, from)
      const b = isDir(s, at(s, dest)) ? at(s, dest + '/' + base(a)) : at(s, dest)
      if (s.tree[a] === undefined) return bad(`${name}: ${from}: no such file or directory`)
      if (isDir(s, a) && name === 'cp' && !on['-r'] && !on['-R']) return bad(`cp: ${from}: this is a directory. Use cp -r`)
      if (!isDir(s, parent(b)) || inside(a, b)) return bad(`${name}: ${dest}: cannot write there`)
      for (const x of Object.keys(s.tree).filter((x) => x === a || inside(a, x))) {
        s.tree[b + x.slice(a.length)] = s.tree[x]
        if (name === 'mv' && a !== b) delete s.tree[x]
      }
      return {}
    }
    case 'which': return rest[0] && installed.includes(rest[0]) ? { out: `/usr/bin/${rest[0]}\n` } : bad(`${rest[0] ?? 'which'} not found`)
    case 'edit': {
      const t = rest[0] ? text(rest[0]) : bad('edit: give it a file name, such as edit notes.txt')
      if (typeof t !== 'string' && s.tree[at(s, rest[0] ?? '')] !== undefined) return t
      if (!rest[0] || !isDir(s, parent(at(s, rest[0])))) return bad(rest[0] ? `edit: ${rest[0]}: the folder does not exist` : (t as Out).err!)
      s.tree[at(s, rest[0])] ??= ''
      s.open = at(s, rest[0])
      return { out: `Opened ${rest[0]} in the editor below.\n` }
    }
    case 'resolve-config': return settings(s, rest[0])
    case 'git': return git(s, argv.slice(1))
    case 'make': return cmake(s, ['--build', '.'], tool)
    case 'cmake': return cmake(s, argv.slice(1), tool)
    case 'c++':
    case 'clang++':
    case 'g++': return build(s, argv.slice(1), tool)
  }
  if (name.includes('/')) {
    const p = s.tree[at(s, name)]
    if (p === undefined) return bad(`${name}: no such file`, 127)
    if (!(p instanceof Uint8Array)) return bad(p === null ? `${name}: this is a directory` : `${name}: this is not a program. Compile it first`, 126)
    const r = await tool.exec(p, input)
    return { out: r.out.replace(/([^\n])$/, '$1\n'), code: r.code }
  }
  const here = s.tree[at(s, name)]
  return bad(here instanceof Uint8Array ? `${name}: command not found. To run a program in this folder, type ./${name}` : `${name}: command not found`, 127)
}
/** Compile in the folder the student is in. Folders above it are included when a path needs them. */
async function build(s: Shell, args: string[], tool: Tool): Promise<Out> {
  const isPath = (a: string, i: number) => !a.startsWith('-') && !['-std', '-D'].includes(args[i - 1] ?? '')
  const up = Math.max(0, ...args.map((a) => a.replace(/^-I/, '')).filter((a) => a.startsWith('..')).map((a) => a.split('/').filter((x) => x === '..').length))
  const root = resolve(s.cwd, '../'.repeat(up))
  const move = (p: string) => (up ? relative(root, at(s, p)) : p)
  const files: Tree = Object.fromEntries(Object.entries(s.tree).filter(([p]) => inside(root, p) && !/\/\.git(\/|$)/.test(p)).map(([p, v]) => [relative(root, p), v]))
  const sent = args.map((a, i) => (a.startsWith('-I') && a.length > 2 ? '-I' + move(a.slice(2)) : isPath(a, i) ? move(a) : a))
  // The course is written in C++17. Some compilers start from an older standard.
  if (sent.length && !sent.includes('--version') && !sent.some((a) => a.startsWith('-std'))) sent.push('-std=c++17')
  if (!sent.includes('-o') && !sent.includes('-c') && !sent.includes('--version') && sent.length) sent.push('-o', move('a.out'))
  const r = await tool.cc(sent, files)
  for (const [p, v] of Object.entries(r.out ?? {})) s.tree[resolve(root, p)] = v
  return { err: r.log.trim(), code: r.out ? 0 : 1 }
}
async function cmake(s: Shell, args: string[], tool: Tool): Promise<Out> {
  if (args[0] === '--version') return { out: 'cmake version 3.30, practice imitation\n' }
  const after = (f: string) => (args.includes(f) ? args[args.indexOf(f) + 1] : args.find((a) => a.startsWith(f) && a.length > 2)?.slice(f.length))
  const cached = (dir: string) => /^CMAKE_HOME_DIRECTORY=(.+)$/m.exec(String(s.tree[dir + '/CMakeCache.txt'] ?? ''))?.[1]
  const fail = (t: string) => bad('CMake Error' + t)
  function plan(source: string) {
    const text = s.tree[source + '/CMakeLists.txt']
    if (typeof text !== 'string') return fail(`: The source directory "${source}" does not appear to contain CMakeLists.txt.`)
    const clean = text.replace(/#.*$/gm, '')
    const p = { name: '', files: [] as string[], flags: [] as string[], project: false }
    const vars: Record<string, string> = {}
    for (const m of clean.matchAll(/(\w+)\s*\(([^)]*)\)/g)) {
      const a = m[2].replace(/\$\{(\w+)\}/g, (_, k) => vars[k] ?? '').split(/\s+/).filter(Boolean)
      const row = clean.slice(0, m.index).split('\n').length
      const stop = (t: string) => fail(` at CMakeLists.txt:${row} (${m[1]}):\n  ${t}`)
      switch (m[1].toLowerCase()) {
        case 'cmake_minimum_required': break
        case 'project': p.project = true; vars.PROJECT_NAME = a[0]; break
        case 'set': vars[a[0]] = a.slice(1).join(' '); break
        case 'add_executable':
          if (a.length < 2) return stop('Give the program a name, then its source files.')
          ;[p.name, ...p.files] = a
          for (const f of p.files) if (s.tree[resolve(source, f)] === undefined) return stop(`Cannot find source file:\n\n    ${f}`)
          break
        case 'target_include_directories':
          if (a[0] !== p.name) return stop(`Cannot specify include directories for target "${a[0]}" which is not built by this project.`)
          p.flags.push(...a.slice(2).map((d) => '-I' + resolve(source, d)))
          break
        default: return fail(` at CMakeLists.txt:${row}:\n  Unknown CMake command "${m[1]}", or one this practice terminal does not have.`)
      }
    }
    if (!p.project) return fail(': CMakeLists.txt needs a project() line.')
    if (vars.CMAKE_CXX_STANDARD) p.flags.push('-std=c++' + vars.CMAKE_CXX_STANDARD)
    return p
  }
  if (args[0] === '--build') {
    const dir = at(s, args[1] ?? '.')
    const source = cached(dir)
    if (!source) return fail(`: ${args[1] ?? '.'} is not a build folder yet. Run cmake -S . -B build first.`)
    const p = plan(source)
    if (!('name' in p)) return p as Out
    if (!p.name) return { out: 'Nothing to build. CMakeLists.txt has no add_executable line.\n' }
    const was = s.cwd
    s.cwd = source
    const r = await build(s, [...p.flags.map((f) => (f.startsWith('-I') ? '-I' + relative(source, f.slice(2)) : f)), ...p.files, '-o', relative(source, dir + '/' + p.name)], tool)
    s.cwd = was
    const steps = p.files.map((f, i) => `[${String(Math.round((100 * (i + 1)) / (p.files.length + 1))).padStart(3)}%] Building CXX object ${f}.o`)
    return r.code ? { ...r, out: join(steps.slice(0, 1)) } : { out: join([...steps, `[100%] Linking CXX executable ${p.name}`, `[100%] Built target ${p.name}`]), err: r.err }
  }
  const loose = args.find((a, i) => !a.startsWith('-') && !['-S', '-B', '-G'].includes(args[i - 1]))
  const source = at(s, after('-S') ?? (loose && !cached(at(s, loose)) ? loose : loose ? cached(at(s, loose))! : '.'))
  const dir = at(s, after('-B') ?? '.')
  const p = plan(source)
  if (!('name' in p)) return p as Out
  for (let d = dir; d !== '/'; d = parent(d)) s.tree[d] ??= null
  s.tree[dir + '/CMakeCache.txt'] = `# Written by cmake. Do not edit.\nCMAKE_HOME_DIRECTORY=${source}\n`
  return { out: `-- The CXX compiler is Clang\n-- Configuring done\n-- Generating done\n-- Build files have been written to: ${dir}\n` }
}
/** Prints each setting, with file paths worked out from the folder the config file is in. */
function settings(s: Shell, file?: string): Out {
  const from = at(s, file ?? '')
  if (!file || typeof s.tree[from] !== 'string') return bad(file ? `resolve-config: ${file}: no such file` : 'resolve-config: give it a config file')
  let missing = 0
  const out = lines(s.tree[from] as string).filter((l) => l.includes('=') && !l.startsWith('#')).map((l) => {
    const [k, v] = [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]
    if (!v.includes('/')) return `${k.padEnd(10)} ${v}`
    const to = resolve(parent(from), v)
    const there = typeof s.tree[to] === 'string'
    if (!there) missing++
    return `${k.padEnd(10)} ${to}  ${there ? 'found' : 'MISSING'}`
  })
  return { out: join([...out, missing ? `${missing} missing. Paths start from the folder that holds ${base(from)}.` : 'All files found.']), code: missing ? 1 : 0 }
}
/** Line by line differences, by longest common run. */
export function changes(a: string, b: string): [' ' | '-' | '+', string][] {
  const [x, y] = [lines(a), lines(b)]
  const n = Array.from({ length: x.length + 1 }, () => new Array<number>(y.length + 1).fill(0))
  for (let i = x.length - 1; i >= 0; i--) for (let j = y.length - 1; j >= 0; j--) n[i][j] = x[i] === y[j] ? n[i + 1][j + 1] + 1 : Math.max(n[i + 1][j], n[i][j + 1])
  const list: [' ' | '-' | '+', string][] = []
  let [i, j] = [0, 0]
  while (i < x.length || j < y.length)
    if (i < x.length && j < y.length && x[i] === y[j]) list.push([' ', x[i++]]), j++
    else if (i < x.length && (j >= y.length || n[i + 1][j] >= n[i][j + 1])) list.push(['-', x[i++]])
    else list.push(['+', y[j++]])
  return list
}
function patch(name: string, a: Item | undefined, b: Item | undefined): string[] {
  const head = [`diff --git a/${name} b/${name}`, a === undefined ? '--- /dev/null' : `--- a/${name}`, b === undefined ? '+++ /dev/null' : `+++ b/${name}`]
  if (a instanceof Uint8Array || b instanceof Uint8Array) return [head[0], 'Binary files differ']
  const list = changes((a as string) ?? '', (b as string) ?? '')
  const keep = list.map((_, i) => list.slice(Math.max(0, i - 3), i + 4).some(([k]) => k !== ' '))
  const out = [...head]
  let [left, right] = [1, 1]
  list.forEach(([k, l], i) => {
    if (keep[i] && !keep[i - 1]) {
      const end = keep.indexOf(false, i)
      const part = list.slice(i, end < 0 ? undefined : end)
      out.push(`@@ -${left},${part.filter(([q]) => q !== '+').length} +${right},${part.filter(([q]) => q !== '-').length} @@`)
    }
    if (keep[i]) out.push(k + l)
    if (k !== '+') left++
    if (k !== '-') right++
  })
  return out
}
function hash(t: string) {
  let [a, b] = [0x811c9dc5, 0x1234567]
  for (let i = 0; i < t.length; i++) {
    a = Math.imul(a ^ t.charCodeAt(i), 0x01000193)
    b = Math.imul(b ^ t.charCodeAt(i), 0x5bd1e995)
  }
  return ((a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16)).slice(0, 7)
}
/** The files git would look at, by path from the repository. */
export function work(s: Shell, r: Repo): Tree {
  const rules = lines(String(s.tree[r.root + '/.gitignore'] ?? '')).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'))
  const skip = (p: string) => rules.some((l) => (l.endsWith('/') ? ('/' + p).includes('/' + l.replace(/^\//, '')) : pattern(l.replace(/^\//, '')).test(p) || pattern(l).test(base(p))))
  return Object.fromEntries(
    Object.entries(s.tree).filter(([p, v]) => v !== null && inside(r.root, p)).map(([p, v]) => [relative(r.root, p), v] as const).filter(([p]) => !p.startsWith('.git/') && !skip(p)),
  )
}
export const repoAt = (s: Shell, dir: string) => s.repos.filter((r) => (r.root === dir || inside(r.root, dir)) && s.tree[r.root + '/.git'] === null).sort((a, b) => b.root.length - a.root.length)[0]
const differ = (a: Tree, b: Tree) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((p) => a[p] !== b[p] && !(a[p] instanceof Uint8Array && b[p] instanceof Uint8Array && a[p].length === b[p].length)).sort()
/** What is staged, changed and untracked. */
export function state(s: Shell, r: Repo) {
  const now = work(s, r)
  const head = r.commits.at(-1)?.files ?? {}
  return { staged: differ(head, r.index), changed: differ(r.index, now).filter((p) => p in r.index), untracked: Object.keys(now).filter((p) => !(p in r.index)).sort(), head, now }
}
function git(s: Shell, args: string[]): Out {
  const [verb] = args
  const { on, rest } = flags(args, ['-m', '-am', '-s', '--source'])
  if (!verb || verb === 'help') return { out: 'git init, status, add, commit, log, diff, show, restore\n' }
  if (verb === '--version') return { out: 'git version 2.45, practice imitation\n' }
  if (verb === 'init') {
    if (rest.length) return bad('git init: in this practice terminal, go into the folder first, then type git init')
    if (s.tree[s.cwd + '/.git'] === null) return { out: `Reinitialized existing Git repository in ${s.cwd}/.git/\n` }
    s.tree[s.cwd + '/.git'] = null
    s.repos = [...s.repos.filter((r) => r.root !== s.cwd), { root: s.cwd, commits: [], index: {} }]
    return { out: `Initialized empty Git repository in ${s.cwd}/.git/\n` }
  }
  const r = repoAt(s, s.cwd)
  if (!r) return bad('fatal: not a git repository (or any of the parent directories): .git', 128)
  const st = state(s, r)
  const last = r.commits.at(-1)
  const find = (x: string) => {
    const up = /^(HEAD|main)(?:~(\d*)|(\^+))?$/.exec(x)
    if (up) return r.commits.at(-1 - (up[2] !== undefined ? Number(up[2] || 1) : (up[3]?.length ?? 0)))
    return x.length >= 4 ? r.commits.find((c) => c.id.startsWith(x)) : undefined
  }
  const pick = (names: string[], all: string[]): string[] | Out => {
    const list: string[] = []
    for (const n of names) {
      const to = relative(r.root, at(s, n))
      const hits = to === '.' ? all : all.filter((p) => p === to || p.startsWith(to + '/'))
      if (!hits.length && to !== '.') return bad(`error: pathspec '${n}' did not match any file(s) known to git`)
      list.push(...hits)
    }
    return list
  }
  const set = (t: Tree, p: string, v: Item | undefined) => void (v === undefined ? delete t[p] : (t[p] = v))
  switch (verb) {
    case 'status': {
      const word = (p: string, a: Tree, b: Tree) => (!(p in a) ? 'new file:   ' : !(p in b) ? 'deleted:    ' : 'modified:   ') + p
      const part = (title: string, list: string[]) => (list.length ? ['', title, ...list.map((l) => '        ' + l)] : [])
      return {
        out: join([
          'On branch main', ...(last ? [] : ['', 'No commits yet']),
          ...part('Changes to be committed:', st.staged.map((p) => word(p, st.head, r.index))),
          ...part('Changes not staged for commit:', st.changed.map((p) => word(p, r.index, st.now))),
          ...part('Untracked files:', st.untracked),
          ...(st.staged.length + st.changed.length + st.untracked.length ? [] : ['nothing to commit, working tree clean']),
        ]),
      }
    }
    case 'add': {
      if (on['-A'] || on['--all']) rest.push(r.root)
      if (!rest.length) return bad('Nothing specified, nothing added.')
      const list = pick(rest, [...new Set([...Object.keys(st.now), ...Object.keys(r.index)])])
      if (!Array.isArray(list)) return list
      for (const p of list) set(r.index, p, st.now[p])
      return {}
    }
    case 'commit': {
      const message = on['-m'] ?? on['-am']
      if (typeof message !== 'string' || !message) return bad('Add a message, like this: git commit -m "What changed and why"')
      if ('-am' in on || on['-a']) for (const p of st.changed) set(r.index, p, st.now[p])
      const list = differ(st.head, r.index)
      if (!list.length) return bad(st.changed.length || st.untracked.length ? 'Nothing is staged. Use git add first.' : 'nothing to commit, working tree clean')
      const files = { ...r.index }
      const id = hash((last?.id ?? '') + message + JSON.stringify(Object.entries(files).sort(([a], [b]) => (a < b ? -1 : 1)).map(([p, v]) => [p, typeof v === 'string' ? v : v?.length])))
      r.commits.push({ id, message, files })
      return { out: `[main ${last ? '' : '(root-commit) '}${id}] ${message}\n ${list.length} file${list.length > 1 ? 's' : ''} changed\n` }
    }
    case 'log': {
      if (!last) return bad("fatal: your current branch 'main' does not have any commits yet", 128)
      const n = Number(on['-n'] ?? 99)
      const list = [...r.commits].reverse().slice(0, n)
      return { out: join(list.flatMap((c, i) => (on['--oneline'] ? [`${c.id} ${c.message}`] : [...(i ? [''] : []), `commit ${c.id}${i ? '' : ' (HEAD -> main)'}`, '', '    ' + c.message]))) }
    }
    case 'diff': {
      const revs: Commit[] = []
      const names = rest.flatMap((x) => (/^[\w~^]+\.\.[\w~^]+$/.test(x) ? x.split('..') : [x])).filter((x) => { const c = find(x); if (c) revs.push(c); return !c })
      const [a, b] = revs.length > 1 ? [revs[0].files, revs[1].files] : revs.length ? [revs[0].files, st.now] : on['--staged'] || on['--cached'] ? [st.head, r.index] : [r.index, st.now]
      const all = differ(a, b).filter((p) => revs.length > 1 || p in a || on['--staged'] || on['--cached'])
      const list = names.length ? pick(names, [...new Set([...Object.keys(a), ...Object.keys(b)])]) : all
      if (!Array.isArray(list)) return list
      return { out: join(all.filter((p) => list.includes(p)).flatMap((p) => patch(p, a[p], b[p]))) }
    }
    case 'show': {
      const [rev, file] = (rest[0] ?? 'HEAD').split(':')
      const c = find(rev)
      if (!c) return bad(`fatal: bad revision '${rev}'`, 128)
      if (file !== undefined) return file in c.files ? { out: String(c.files[file]) } : bad(`fatal: path '${file}' does not exist in '${rev}'`, 128)
      const old = r.commits[r.commits.indexOf(c) - 1]?.files ?? {}
      return { out: join([`commit ${c.id}`, '', '    ' + c.message, '', ...differ(old, c.files).flatMap((p) => patch(p, old[p], c.files[p]))]) }
    }
    case 'checkout':
    case 'restore': {
      const given = on['--source'] ?? on['-s']
      const names = [...rest]
      let from: Commit | undefined
      if (typeof given === 'string') from = find(given)
      else if (verb === 'checkout' && names.length > 1) from = find(names.shift()!)
      if (!from && (given || (verb === 'checkout' && !args.includes('--')))) return bad(typeof given === 'string' ? `fatal: could not resolve ${given}` : 'In this practice terminal, use git restore.')
      if (!names.length) return bad('fatal: you must specify path(s) to restore', 128)
      const staged = !!on['--staged'] || !!on['-S']
      const source = from?.files ?? (staged ? st.head : r.index)
      const list = pick(names, staged && !from ? [...new Set([...Object.keys(r.index), ...Object.keys(source)])] : Object.keys(source))
      if (!Array.isArray(list)) return list
      for (const p of list) {
        if (staged) set(r.index, p, source[p])
        if (!staged || on['--worktree'] || on['-W']) set(s.tree, r.root + '/' + p, source[p])
      }
      return {}
    }
  }
  return bad(['push', 'pull', 'clone', 'fetch', 'remote'].includes(verb) ? `git ${verb}: this practice terminal has no network, so nothing leaves this page` : `git ${verb} is not in this practice terminal. Type git help for the ones that are`)
}
