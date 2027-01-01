import { useLayoutEffect, useRef } from 'react'
import { EditorView, basicSetup } from 'codemirror'
import { EditorState } from '@codemirror/state'
import { keymap, hoverTooltip } from '@codemirror/view'
import { cpp } from '@codemirror/lang-cpp'
import { oneDark } from '@codemirror/theme-one-dark'
import { completeFromList } from '@codemirror/autocomplete'
import { indentSelection, indentWithTab } from '@codemirror/commands'
import { setDiagnostics, type Diagnostic } from '@codemirror/lint'
import { header } from './program'
const entries = header
  .split('\n')
  .filter((s) => s.startsWith('  ') && /^  (double|void) /.test(s))
  .map((s) => ({
    label: s.trim().split(/[ (]/)[1],
    detail: s.trim().split('{')[0],
    info: s.trim(),
    type: 'method',
  }))
export default function Editor(props: {
  file: string
  value: string
  change: (v: string) => void
  build: () => void
  save: () => void
  log: string
  readOnly?: boolean
  explain: (s: string) => void
}) {
  const box = useRef<HTMLDivElement>(null),
    latest = useRef(props),
    editor = useRef<EditorView | null>(null)
  latest.current = props
  useLayoutEffect(() => {
    const lang = cpp()
    const view = (editor.current = new EditorView({
      parent: box.current!,
      doc: props.value,
      extensions: [
        basicSetup,
        lang,
        oneDark,
        EditorView.lineWrapping,
        EditorView.contentAttributes.of({ 'aria-label': 'C++ source', spellcheck: 'false' }),
        EditorState.readOnly.of(!!props.readOnly),
        EditorView.editable.of(!props.readOnly),
        keymap.of([
          indentWithTab,
          {
            key: 'Mod-s',
            run: () => {
              latest.current.save()
              return true
            },
          },
          {
            key: 'Mod-Enter',
            run: () => {
              latest.current.build()
              return true
            },
          },
        ]),
        lang.language.data.of({ autocomplete: completeFromList(entries) }),
        hoverTooltip((view, pos) => {
          const word = view.state.wordAt(pos)
          const method = word && entries.find((e) => e.label === view.state.sliceDoc(word.from, word.to))
          if (!method || !word) return null
          return {
            pos: word.from,
            end: word.to,
            create() {
              const dom = document.createElement('div')
              dom.textContent = method.info
              return { dom }
            },
          }
        }),
        EditorView.updateListener.of((u) => {
          if (u.docChanged && latest.current.value !== u.state.doc.toString())
            latest.current.change(u.state.doc.toString())
        }),
      ],
    }))
    return () => view.destroy()
  }, [props.file, props.readOnly])
  useLayoutEffect(() => {
    const view = editor.current!
    if (view.state.doc.toString() !== props.value)
      view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: props.value } })
  }, [props.value])
  useLayoutEffect(() => {
    const v = editor.current!,
      d: Diagnostic[] = []
    for (const m of props.log.matchAll(/([\w.]+cpp):(\d+):(\d+): (error|warning): (.+)/g)) {
      if (m[1] !== props.file || +m[2] > v.state.doc.lines || +m[2] < 1) continue
      const line = v.state.doc.line(+m[2]),
        from = Math.min(line.to, line.from + Number(m[3]) - 1)
      d.push({ from, to: Math.min(from + 1, line.to), severity: m[4] as 'error', message: m[5] })
    }
    v.dispatch(setDiagnostics(v.state, d))
  }, [props.log, props.file])
  return (
    <>
      <div className="editArea" ref={box} />
      <div className="editActions">
        <button
          onClick={() => {
            const v = editor.current!,
              { from, to } = v.state.selection.main
            props.explain(v.state.sliceDoc(from, to) || v.state.doc.lineAt(from).text)
          }}
        >
          Explain line
        </button>
        <button
          disabled={props.readOnly}
          onClick={() => {
            const v = editor.current!
            v.dispatch({ selection: { anchor: 0, head: v.state.doc.length } })
            indentSelection(v)
            v.focus()
          }}
        >
          Format
        </button>
        <small>⌘ / Ctrl ↵ to run</small>
      </div>
    </>
  )
}
