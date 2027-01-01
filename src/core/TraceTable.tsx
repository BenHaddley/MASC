import { useState } from 'react'
export function TraceTable({
  rows,
  headings,
  index,
  select,
}: {
  rows: number[][]
  headings: string[]
  index: number
  select: (i: number) => void
}) {
  const [open, toggle] = useState(false)
  if (!rows.length) return null
  const start = Math.max(0, Math.min(rows.length - 11, index - 5))
  return (
    <details className="traceRead" onToggle={(e) => toggle(e.currentTarget.open)}>
      <summary>Inspect numerical samples</summary>
      {open && (
        <>
          <div className="row">
            <button disabled={!index} onClick={() => select(index - 1)}>
              Previous sample
            </button>
            <button disabled={index >= rows.length - 1} onClick={() => select(index + 1)}>
              Next sample
            </button>
            <span>
              Sample {index + 1} of {rows.length}
            </span>
          </div>
          <input
            type="range"
            min="0"
            max={rows.length - 1}
            value={index}
            aria-label="Selected sample"
            onChange={(e) => select(+e.target.value)}
          />
          <div tabIndex={0} role="region" aria-label="Trace readings">
            <table>
              <thead>
                <tr>
                  {headings.map((name, i) => (
                    <th key={i}>{name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.slice(start, start + 11).map((r, n) => (
                  <tr key={n} aria-current={start + n === index ? 'true' : undefined}>
                    {headings.map((_, i) => (
                      <td key={i}>{Number.isFinite(r[i]) ? +r[i].toFixed(5) : 'Gap'}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </details>
  )
}
