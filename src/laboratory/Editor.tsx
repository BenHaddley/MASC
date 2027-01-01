import { useLayoutEffect, useRef } from 'react'
import { EditorView, basicSetup } from 'codemirror'
import { EditorState } from '@codemirror/state'
import { keymap, hoverTooltip } from '@codemirror/view'
import { cpp } from '@codemirror/lang-cpp'
import { HighlightStyle, syntaxHighlighting, indentUnit } from '@codemirror/language'
import { tags } from '@lezer/highlight'
import { openSearchPanel } from '@codemirror/search'
import '@fontsource-variable/jetbrains-mono'
const colors = HighlightStyle.define([
  {
    tag: [
      tags.keyword,
      tags.definitionKeyword,
      tags.processingInstruction,
      tags.standard(tags.typeName),
    ],
    color: '#d6a1f2',
  },
  { tag: [tags.typeName, tags.definition(tags.variableName)], color: '#91dff1' },
  {
    tag: [tags.name, tags.operator, tags.punctuation, tags.function(tags.variableName)],
    color: '#e1edf6',
  },
  { tag: tags.variableName, color: '#bce6f3' },
  { tag: tags.number, color: '#ffae43' },
  { tag: tags.comment, color: '#92ce55' },
  { tag: [tags.string, tags.angleBracket], color: '#ffb375' },
])
export type CodeTools = {
  jump: (n: number, select?: boolean) => void
  search: () => void
  format: () => void
  selected: () => string
}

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
  tools: React.RefObject<CodeTools | null>
  project: string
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
        syntaxHighlighting(colors),
        indentUnit.of('  '),
        EditorView.theme({}, { dark: true }),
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
    const key = 'MASC-position:' + props.project + ':' + props.file
    const doc = view.state.doc
    const jump = (n: number, select = false) => {
      const l = view.state.doc.line(Math.min(view.state.doc.lines, Math.max(1, n)))
      view.dispatch({
        selection: { anchor: l.from, head: select ? l.to : l.from },
        scrollIntoView: true,
      })
    }
    try {
      const offset = localStorage.getItem(key)
      if (offset !== null)
        view.dispatch({
          selection: { anchor: Math.min(doc.length, Math.max(0, Number(offset) || 0)) },
          scrollIntoView: true,
        })
      else if (props.file === 'heading_controller.cpp') jump(14)
    } catch {}
    function storeCursor() {
      try {
        localStorage.setItem(key, String(view.state.selection.main.head))
      } catch {}
    }
    window.addEventListener('pagehide', storeCursor)
    props.tools.current = {
      jump,
      search: () => openSearchPanel(view),
      selected: () => {
        const { from, to } = view.state.selection.main
        return view.state.sliceDoc(from, to) || view.state.doc.lineAt(from).text
      },
      format: () => {
        if (props.readOnly) return
        view.dispatch({ selection: { anchor: 0, head: view.state.doc.length } })
        indentSelection(view)
        view.focus()
      },
    }
    return () => {
      storeCursor()
      window.removeEventListener('pagehide', storeCursor)
      props.tools.current = null
      view.destroy()
    }
  }, [props.file, props.readOnly, props.project])
  useLayoutEffect(() => {
    const view = editor.current!
    if (view.state.doc.toString() !== props.value)
      view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: props.value } })
  }, [props.value])
  useLayoutEffect(() => {
    const v = editor.current!,
      d: Diagnostic[] = []
    for (const m of props.log.matchAll(/([\w.]+(?:cpp|hpp|h)):(\d+):(\d+): (error|warning): (.+)/g)) {
      if (m[1] !== props.file || +m[2] > v.state.doc.lines || +m[2] < 1) continue
      const line = v.state.doc.line(+m[2]),
        from = Math.max(line.from, Math.min(line.to - 1, line.from + Number(m[3]) - 1))
      d.push({ from, to: Math.min(from + 1, line.to), severity: m[4] as 'error', message: m[5] })
    }
    v.dispatch(setDiagnostics(v.state, d))
  }, [props.log, props.file])
  return <div className="editArea" ref={box} />
}
