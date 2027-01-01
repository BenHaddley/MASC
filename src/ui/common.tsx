import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Check, Copy, X, ExternalLink } from 'lucide-react'
import Prism from 'prismjs'
import 'prismjs/components/prism-clike'
import 'prismjs/components/prism-c'
import 'prismjs/components/prism-cpp'
import 'prismjs/components/prism-bash'
import 'prismjs/components/prism-python'
import 'prismjs/components/prism-ini'
import katex from 'katex'
import 'katex/dist/katex.min.css'
export function Modal({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className="modal">
        <div className="row spread">
          <h2>{title}</h2>
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function External({ url, children }: { url: string; children: ReactNode }) {
  return (
    <a className="external" href={url} target="_blank" rel="noreferrer">
      {children} <ExternalLink size={14} />
    </a>
  )
}
export function Code({ lang, code }: { lang: string; code: string }) {
  const [result, set] = useState('')
  return (
    <div className="code">
      <div className="row spread">
        <small>
          {(
            { cpp: 'C++', bash: 'Terminal', ini: 'Configuration', python: 'Python' } as Record<
              string,
              string
            >
          )[lang] || lang}
        </small>
        <button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(code)
              set('Copied')
            } catch {
              set('Select and copy')
            }
            setTimeout(() => set(''), 1800)
          }}
        >
          {result === 'Copied' ? <Check size={15} /> : <Copy size={15} />}
          {result || 'Copy'}
        </button>
      </div>
      <pre>
        <code
          data-read="code"
          dangerouslySetInnerHTML={{
            __html: Prism.highlight(code, Prism.languages[lang] || Prism.languages.plaintext, lang),
          }}
        />
      </pre>
    </div>
  )
}
export function Equation({ text, narrate }: { text: string; narrate?:boolean }) {
  const [formula, speech] = text.split(' | ')
  return (
    <div className="formula" role="math" data-read="equation" data-narrate={narrate?'lesson':undefined} data-speech={speech} aria-label={speech}>
      <span
        dangerouslySetInnerHTML={{
          __html: katex.renderToString(formula, {
            displayMode: true,
            throwOnError: false,
            strict: 'ignore',
          }),
        }}
      />
    </div>
  )
}
export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  on,
  unit = '',
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  on: (v: number) => void
  unit?: string
}) {
  return (
    <label className="range">
      <span className="row spread">
        {label}
        <output>
          {+value.toFixed(3)}
          {unit}
        </output>
      </span>
      <input
        type="range"
        aria-label={label}
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => on(+e.target.value)}
      />
    </label>
  )
}
export function Flag({
  label,
  checked,
  on,
}: {
  label: string
  checked: boolean
  on: (v: boolean) => void
}) {
  return (
    <label className="flag">
      <input type="checkbox" checked={checked} onChange={(e) => on(e.target.checked)} />
      {label}
    </label>
  )
}
export const time = (s: number) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0')
