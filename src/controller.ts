// Explicitly limited controller language. Never execute arbitrary JS from the editor.
export const initialBoat = () => ({
  time: 0,
  h: 75,
  rate: 0,
  rudder: 0,
  x: 0,
  y: 0,
  trace: [{ t: 0, h: 75, x: 0, y: 0 }],
})
export type Boat = ReturnType<typeof initialBoat>
type Context = Record<string, number>
type Expr = (env: Context) => number
export function buildController(code: string) {
  if (code.length > 4000) throw Error('Controller is too long for this exercise')
  const src = code.replace(/\/\/[^\n]*/g, '').replace(/^\s*#include\s*(?:<cmath>|"vehicle.hpp")/gm, '')
  const tokens = src.match(/(?:\d+\.?\d*|\.\d+)|[A-Za-z_]\w*|::|[^\s]/g) || []
  let n = 0
  const next = () => tokens[n] || ''
  function take(t: string) {
    if (next() !== t) throw Error('Expected ' + t + ' near ' + (next() || 'end of file'))
    n++
  }
  function syntax(s: string) {
    s.split(' ').forEach(take)
  }
  const names = new Set<string>()
  function expr(level = 0): Expr {
    if (level > 32) throw Error('Expression nesting limit')
    if (level < 2) {
      let left = expr(level + 1)
      while ((level ? ['*', '/'] : ['+', '-']).includes(next())) {
        const op = tokens[n++],
          a = left,
          b = expr(level + 1)
        left = (e) =>
          op === '+' ? a(e) + b(e) : op === '-' ? a(e) - b(e) : op === '*' ? a(e) * b(e) : a(e) / b(e)
      }
      return left
    }
    const v = tokens[n++]
    if (v === '-') {
      const a = expr(2)
      return (e) => -a(e)
    }
    if (v === '(') {
      const a = expr()
      take(')')
      return a
    }
    if (v === 'auv') {
      syntax('. getHeading ( )')
      return (e) => e._heading
    }
    if (v === 'std') {
      syntax(':: remainder (')
      const a = expr()
      take(',')
      const b = expr()
      take(')')
      return (e) => {
        const q = a(e) / b(e),
          f = Math.floor(q)
        return a(e) - b(e) * (q - f === 0.5 ? f + (Math.abs(f) % 2) : Math.round(q))
      }
    }
    if (v && /^\d*\.?\d+$/.test(v)) return () => Number(v)
    if (names.has(v)) return (e) => e[v]
    throw Error('Unknown name or unsupported expression near ' + (v || 'end'))
  }
  const declarations: [string, Expr][] = []
  function declaration() {
    take('double')
    const id = tokens[n++]
    if (!/^[A-Za-z]\w*$/.test(id) || names.has(id)) throw Error('Expected a unique variable name')
    take('=')
    const value = expr()
    take(';')
    names.add(id)
    declarations.push([id, value])
  }
  while (next() === 'constexpr') {
    take('constexpr')
    declaration()
  }
  if (!names.has('target')) throw Error('Define a target in degrees')
  syntax('void update ( Vehicle & auv ) {')
  while (next() === 'double') declaration()
  syntax('auv . setRudder (')
  const command = expr()
  syntax(') ; }')
  if (next()) throw Error('Unexpected code after update')
  function evaluate(h: number) {
    const env = Object.create(null) as Context
    env._heading = h
    for (const [key, get] of declarations) env[key] = get(env)
    const u = command(env)
    if (!Number.isFinite(u) || !Number.isFinite(env.target))
      throw Error('Undefined command. Check division and constants.')
    return { target: env.target, rudder: Math.max(-30, Math.min(30, u)) }
  }
  return { target: evaluate(75).target, evaluate }
}
export function advance(b: Boat, control: ReturnType<typeof buildController>) {
  if (b.time >= 30) return
  b.rudder = control.evaluate(b.h).rudder
  b.rate += (b.rudder - b.rate) * 0.025
  b.h = (b.h + b.rate * 0.05 + 360) % 360
  b.x += 0.075 * Math.sin((b.h * Math.PI) / 180)
  b.y += 0.075 * Math.cos((b.h * Math.PI) / 180)
  b.time = Math.round((b.time + 0.05) * 20) / 20
  b.trace.push({ t: b.time, h: b.h, x: b.x, y: b.y })
}
