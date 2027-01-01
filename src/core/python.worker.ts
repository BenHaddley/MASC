// Runs one lesson in real Python. The page can end this worker at any time.
const RUN = `
def masc_run(files, typed):
    import io, os, runpy, shutil, sys, traceback
    home = '/masc'
    # The folder from the last run cannot be deleted while it is the current one.
    os.chdir('/')
    shutil.rmtree(home, ignore_errors=True)
    os.makedirs(home)
    for name, text in files.items():
        with open(home + '/' + name, 'w') as f:
            f.write(text)
    os.chdir(home)
    for name, m in list(sys.modules.items()):
        if (getattr(m, '__file__', None) or '').startswith(home):
            del sys.modules[name]
    if home not in sys.path:
        sys.path.insert(0, home)
    sys.dont_write_bytecode = True
    import importlib
    importlib.invalidate_caches()
    keep = sys.stdin, sys.stdout, sys.stderr
    out = io.StringIO()
    sys.stdin, sys.stdout, sys.stderr = io.StringIO(typed), out, out
    error = ''
    try:
        runpy.run_path('main.py', run_name='__main__')
    except SystemExit:
        pass
    except BaseException as e:
        # Show only the learner's own files, as their computer would.
        t = traceback.TracebackException.from_exception(e)
        mine = [f for f in t.stack if os.path.basename(f.filename) in files and os.path.basename(f.filename) not in ('main.py', 'check.py')]
        t.stack = traceback.StackSummary.from_list(mine)
        error = ''.join(t.format()).replace(home + '/', '')
    finally:
        sys.stdin, sys.stdout, sys.stderr = keep
    return [out.getvalue()[:400000], error]
masc_run
`
let ready: Promise<any> | undefined
async function start(base: string) {
  const plain = self.fetch.bind(self)
  self.fetch = async (at: RequestInfo | URL, how?: RequestInit) => {
    const url = at instanceof Request ? at.url : String(at)
    if (!url.endsWith('pyodide.asm.wasm')) return plain(at, how)
    const r = await plain(url + '.bin')
    if (!r.ok) throw Error('Python could not be downloaded (' + r.status + ').')
    return new Response(r.body!.pipeThrough(new DecompressionStream('gzip')), { headers: { 'content-type': 'application/wasm' } })
  }
  const { loadPyodide } = await import(/* @vite-ignore */ base + 'pyodide.mjs')
  const py = await loadPyodide({ indexURL: base })
  return { py, run: py.runPython(RUN) }
}
self.onmessage = async ({ data }) => {
  const { files, url, input } = data
  try {
    const { py, run } = await (ready ??= start(url))
    self.postMessage({ built: true, log: '' })
    const given = py.toPy(files)
    const answer = run(given, input)
    const [out, error] = answer.toJs()
    answer.destroy()
    given.destroy()
    self.postMessage(error ? { failed: 'run', log: error, out } : { done: true, out })
  } catch (e) {
    ready = undefined
    self.postMessage({ failed: 'run', log: String((e as Error).message ?? e) })
  }
}
