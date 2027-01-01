// A test program prints plain lines. Lines starting with @ carry measurements and results.
export type Check = { name: string; ok: boolean; detail: string; advice: string }
export type Report = { checks: Check[]; series: number[][]; values: Record<string, number>; text: string; say?: string; axes?: string[]; files?: Record<string, string> }
export function read(out: string): Report {
  const r: Report = { checks: [], series: [], values: {}, text: '' }
  for (const line of out.split('\n')) {
    const [kind, ...rest] = line.split('|')
    if (kind === '@check') r.checks.push({ name: rest[0], ok: rest[1] === '1', detail: rest[2] ?? '', advice: rest[3] ?? '' })
    else if (kind === '@row') r.series.push(rest.map(Number))
    else if (kind === '@value') r.values[rest[0]] = Number(rest[1])
    else if (kind === '@axes') r.axes = rest
    else if (kind === '@file') r.files = { ...r.files, [rest[0]]: (r.files?.[rest[0]] ?? '') + rest.slice(1).join('|') + '\n' }
    else if (kind === '@say') r.say = rest.join('|')
    else r.text += line + '\n'
  }
  r.text = r.text.trim()
  return r
}
/** A submission passes only on its own fresh output. No checks means no pass. */
export const good = (r: Report | undefined) => !!r && r.checks.length > 0 && r.checks.every((c) => c.ok)
export async function fingerprint(files: Record<string, string>) {
  const text = JSON.stringify(Object.entries(files).sort(([a], [b]) => a.localeCompare(b)))
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(hash)].slice(0, 6).map((b) => b.toString(16).padStart(2, '0')).join('')
}
