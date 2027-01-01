import { useEffect, useRef, useState } from 'react'
import { Play } from 'lucide-react'
import { download } from '../store'
import { useCore } from './shelf'
import Editor from './Editor'
import { run, dispose } from './runner'
import { pythonCheck } from './riverGuide'
import { riverCsv, type Pair } from './riverMission'

const starter = `def in_band(north, boundary):
    # The survey includes both edges of the band.
    return abs(north - boundary) < 2
`
const reference = pythonCheck.slice(pythonCheck.indexOf('def in_band('), pythonCheck.indexOf('def summarise('))
// Both the offline and browser versions use the same three unittest cases.
const harness = `import unittest
from check_river import CheckSurvey
suite = unittest.defaultTestLoader.loadTestsFromTestCase(CheckSurvey)
result = unittest.TextTestRunner(verbosity=2).run(suite)
print("@check|River tests|" + str(int(result.testsRun == 3 and result.wasSuccessful())) + "|Three checks|Read the first failure.")
`
export function RiverPython({ pair }: { pair: Pair }) {
  const { core, save } = useCore()
  const code = core.riverCode ?? starter
  const [busy, setBusy] = useState('')
  const [result, show] = useState<{ ok: boolean; log: string; code: string }>()
  const live = useRef(true)
  const running = useRef(false)
  useEffect(() => {
    live.current = true
    return () => {
      live.current = false
      dispose()
    }
  }, [])
  const file = pythonCheck.replace(reference, () => code + '\n\n')
  const current = code === result?.code ? result : undefined
  async function test() {
    if (running.current) return
    running.current = true
    show(undefined)
    setBusy('Starting Python')
    try {
      const a = await run({ 'main.py': harness, 'check_river.py': file, 'river.csv': riverCsv(pair) }, '', (phase) => {
        if (live.current) setBusy(phase)
      })
      if (!live.current) return
      if (a.kind === 'ran')
        show({ ok: a.report.checks.length === 1 && a.report.checks[0].ok, log: a.report.text, code })
      else show({ ok: false, log: a.log, code })
    } catch (err) {
      if (live.current) show({ ok: false, log: String(err), code })
    } finally {
      running.current = false
      if (live.current) setBusy('')
    }
  }
  return (
    <section className="rvPython" aria-label="Survey coding exercise">
      <h3>Repair the boundary test</h3>
      <p>
        A unit test checks one rule with known inputs. The rule here includes a sample exactly two metres away on either
        side of the front. Predict the result for north = −2 and boundary = 0. Run the starter, inspect the failed
        assertion and change the comparison.
      </p>
      <p>
        <code>abs</code> measures distance without its sign. <code>return</code> hands a true or false result to the
        counter. The third test reads the CSV from this run and scores both routes with your function.
      </p>
      <Editor
        file="check_river.py"
        value={code}
        change={(text) => {
          show(undefined)
          save((c) => ({ ...c, riverCode: text }))
        }}
        log={current?.log || ''}
        run={test}
      />
      <div className="rvFiles">
        <button className="rvPrimary" disabled={!!busy} onClick={test}>
          <Play size={14} />
          Run Python tests
        </button>
        <button onClick={() => download('check_river.py', file)}>Download my version</button>
      </div>
      <div role="status">
        {busy
          ? busy + '…'
          : current?.ok
            ? 'All three Python tests passed. Check the two counts against the report.'
            : current
              ? 'Review your function. ' +
                (current.log.includes('test_boundary')
                  ? 'The test checks equality at both edges. Does your operator include equality?'
                  : 'Start with the first Python error below.')
              : 'Your draft is kept with this project. Running code has no effect on XP.'}
      </div>
      {current && <pre aria-label="Python output">{current.log}</pre>}
    </section>
  )
}
