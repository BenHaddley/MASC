import { useLayoutEffect, useRef, type ComponentProps } from 'react'
import type Editor from './Editor'
import * as monaco from 'monaco-editor/editor/editor.api.js'
import EditorWorker from 'monaco-editor/editor/editor.worker.js?worker'
import 'monaco-editor/editor/contrib/find/browser/findController.js'
import 'monaco-editor/editor/contrib/indentation/browser/indentation.js'
import 'monaco-editor/editor/contrib/hover/browser/hoverContribution.js'
import 'monaco-editor/editor/contrib/suggest/browser/suggestController.js'
// @ts-expect-error Monaco ships its Monarch grammar as plain JavaScript.
import { conf, language } from 'monaco-editor/languages/definitions/cpp/cpp.js'
import { header } from './program'

Object.assign(self, { MonacoEnvironment: { getWorker: () => new EditorWorker() } })
monaco.languages.register({ id: 'cpp', extensions: ['.cpp', '.hpp', '.h'] })
monaco.languages.setMonarchTokensProvider('cpp', language)
monaco.languages.setLanguageConfiguration('cpp', conf)
monaco.languages.registerCompletionItemProvider('cpp', {
  triggerCharacters: ['.'],
  provideCompletionItems(model, position) {
    const word = model.getWordUntilPosition(position)
    const range = new monaco.Range(
      position.lineNumber,
      word.startColumn,
      position.lineNumber,
      word.endColumn,
    )
    return {
      suggestions: Array.from(
        header.matchAll(/^  (?:void|double) (\w+)\(([^)]*)\)/gm),
        ([detail, label, args]) => ({
          label,
          detail: detail.trim(),
          kind: monaco.languages.CompletionItemKind.Method,
          range,
          insertText: label + (args ? '($0)' : '()'),
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
        }),
      ),
    }
  },
})
monaco.editor.defineTheme('nautilus', {
  base: 'vs-dark',
  inherit: true,
  rules: [
    { token: 'comment', foreground: '92ce55' },
    { token: 'keyword', foreground: 'd6a1f2' },
    { token: 'string', foreground: 'ffb375' },
    { token: 'number', foreground: 'ffae43' },
    { token: 'identifier', foreground: 'bce6f3' },
  ],
  colors: {
    'editor.background': '#091522',
    'editor.foreground': '#e1edf6',
    'editorLineNumber.foreground': '#a2adbb',
    'editor.lineHighlightBackground': '#174363',
    'editor.lineHighlightBorder': '#174363',
    'editorCursor.foreground': '#22ead9',
    'editor.selectionBackground': '#325577',
  },
})

export default function Monaco(props: ComponentProps<typeof Editor>) {
  const node = useRef<HTMLDivElement>(null),
    latest = useRef(props),
    ref = useRef<monaco.editor.IStandaloneCodeEditor | null>(null)
  latest.current = props
  useLayoutEffect(() => {
    const el = node.current!
    const key = 'MASC-position:' + props.project + ':' + props.file
    const model = monaco.editor.createModel(props.value, 'cpp', monaco.Uri.file('/MASC/' + props.file))
    model.updateOptions({ tabSize: 2, insertSpaces: true })
    const font = () => parseFloat(getComputedStyle(el).fontSize)
    const view = (ref.current = monaco.editor.create(el, {
      model,
      theme: 'nautilus',
      ariaLabel: 'C++ source',
      readOnly: props.readOnly,
      automaticLayout: true,
      minimap: { enabled: false },
      fontSize: font(),
      lineHeight: Math.round(font() * 1.51),
      fontFamily: '"JetBrains Mono Variable", monospace',
      letterSpacing: -0.25,
      autoIndent: 'none',
      autoIndentOnPaste: false,
      wordWrap: 'on',
      wrappingIndent: 'same',
      padding: { top: 10, bottom: 12 },
      folding: false,
      glyphMargin: false,
      scrollBeyondLastLine: false,
      lineNumbersMinChars: 4,
      renderLineHighlight: 'all',
      lineDecorationsWidth: 15,
      overviewRulerLanes: 0,
      guides: { indentation: false },
      scrollbar: { verticalScrollbarSize: 7 },
      fixedOverflowWidgets: true,
      quickSuggestions: false,
      stickyScroll: { enabled: false },
      renderWhitespace: 'none',
    }))
    const observer = new ResizeObserver(() =>
      view.updateOptions({ fontSize: font(), lineHeight: Math.round(font() * 1.51) }),
    )
    observer.observe(el)
    const change = model.onDidChangeContent(() => {
      const value = model.getValue()
      if (value !== latest.current.value) latest.current.change(value)
    })
    const jump = (row: number, select = false) => {
      const n = Math.min(Math.max(row, 1), model.getLineCount())
      view.setSelection(new monaco.Range(n, 1, n, select ? model.getLineMaxColumn(n) : 1))
      view.revealLineInCenterIfOutsideViewport(n)
    }
    const savePosition = () => {
      try {
        localStorage.setItem(key, String(model.getOffsetAt(view.getPosition()!)))
      } catch {}
    }
    try {
      const pos = localStorage.getItem(key)
      if (pos !== null) {
        const point = model.getPositionAt(Number(pos) || 0)
        view.setPosition(point)
        view.revealLineInCenterIfOutsideViewport(point.lineNumber)
      } else if (props.file === 'heading_controller.cpp') jump(14)
    } catch {}
    window.addEventListener('pagehide', savePosition)
    props.tools.current = {
      jump,
      search: () => view.trigger('keyboard', 'actions.find', null),
      selected: () => model.getValueInRange(view.getSelection()!),
      format: () => {
        if (!props.readOnly) view.trigger('keyboard', 'editor.action.reindentlines', null)
      },
    }
    view.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyA, () =>
      view.setSelection(model.getFullModelRange()),
    )
    view.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => latest.current.save())
    view.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => latest.current.build())
    return () => {
      savePosition()
      window.removeEventListener('pagehide', savePosition)
      observer.disconnect()
      props.tools.current = null
      change.dispose()
      view.dispose()
      model.dispose()
      ref.current = null
    }
  }, [props.project, props.file, props.readOnly])
  useLayoutEffect(() => {
    const model = ref.current!.getModel()!
    if (model.getValue() !== props.value) model.setValue(props.value)
    const markers: monaco.editor.IMarkerData[] = []
    for (const [, name, row, col, level, message] of props.log.matchAll(
      /([\w.]+):(\d+):(\d+): (?:fatal )?(error|warning): ([^\n]+)/g,
    )) {
      if (name !== props.file) continue
      const startLineNumber = Number(row),
        startColumn = Number(col)
      markers.push({
        startLineNumber,
        startColumn,
        endLineNumber: startLineNumber,
        endColumn: startColumn + 1,
        message,
        source: 'Clang',
        severity: level === 'error' ? monaco.MarkerSeverity.Error : monaco.MarkerSeverity.Warning,
      })
    }
    monaco.editor.setModelMarkers(model, 'clang', markers)
    node.current!.dataset.diagnostics = String(markers.length)
  }, [props.value, props.file, props.log, props.project, props.readOnly])
  return <div className="editArea engineeringEditor" data-file={props.file} ref={node} />
}
