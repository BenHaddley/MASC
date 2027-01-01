import { useLayoutEffect, useRef } from 'react'
import { EditorView, basicSetup } from 'codemirror'
import { keymap } from '@codemirror/view'
import { cpp } from '@codemirror/lang-cpp'
import { python } from '@codemirror/lang-python'
import { oneDark } from '@codemirror/theme-one-dark'
import { setDiagnostics, type Diagnostic } from '@codemirror/lint'
type Props = { file: string; value: string; log: string; change: (v: string) => void; run: () => void }
export default function Editor(props: Props) {
  const box = useRef<HTMLDivElement>(null)
  const latest = useRef(props)
  const view = useRef<EditorView | null>(null)
  latest.current = props
  useLayoutEffect(() => {
    const v = (view.current = new EditorView({
      parent: box.current!,
      doc: props.value,
      extensions: [
        // Tab is left alone so the keyboard can leave the editor.
        keymap.of([{ key: 'Mod-Enter', run: () => (latest.current.run(), true) }]),
        basicSetup,
        props.file.endsWith('.py') ? python() : /\.(c|h)(pp)?$/.test(props.file) ? cpp() : [],
        // A darker ground keeps comments readable.
        EditorView.theme({ '&, & .cm-gutters': { backgroundColor: '#0c1a27' } }, { dark: true }),
        oneDark,
        EditorView.lineWrapping,
        EditorView.contentAttributes.of({ 'aria-label': (props.file.endsWith('.py') ? 'Python code, ' : /\.(c|h)(pp)?$/.test(props.file) ? 'C++ code, ' : 'Text, ') + props.file, spellcheck: 'false', tabindex: '0' }),
        EditorView.updateListener.of((u) => u.docChanged && latest.current.change(u.state.doc.toString())),
      ],
    }))
    return () => v.destroy()
  }, [props.file])
  useLayoutEffect(() => {
    const v = view.current!
    if (v.state.doc.toString() !== props.value)
      v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: props.value } })
  }, [props.value])
  useLayoutEffect(() => {
    const v = view.current!
    const found: Diagnostic[] = []
    for (const m of props.log.matchAll(/(?:^|[\s/])([\w.]+):(\d+):(\d+): (error|warning): (.+)/g)) {
      if (m[1] !== props.file || +m[2] < 1 || +m[2] > v.state.doc.lines) continue
      const line = v.state.doc.line(+m[2])
      const from = Math.min(line.to, line.from + +m[3] - 1)
      found.push({ from, to: Math.min(from + 1, line.to), severity: m[4] as 'error', message: m[5] })
    }
    const at = [...props.log.matchAll(/File "([\w.]+)", line (\d+)/g)].filter((m) => m[1] === props.file).at(-1)
    if (at && +at[2] <= v.state.doc.lines) {
      const line = v.state.doc.line(+at[2])
      found.push({ from: line.from, to: line.to, severity: 'error', message: props.log.trim().split('\n').at(-1)! })
    }
    v.dispatch(setDiagnostics(v.state, found))
  }, [props.log, props.file])
  return <div className="codeBox" ref={box} />
}
