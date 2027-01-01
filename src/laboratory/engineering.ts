// Adapted from Thor I. Fossen's PythonVehicleSimulator (MIT). See public/licenses/PythonVehicleSimulator.txt.
// State at the hull origin, axes forward, starboard and down. SI units except shaft rpm.
import { clip, rad, environment, account, type Hull, type Config } from './model.ts'
import type { Signals } from './program.ts'
const { PI, sin, cos, sqrt, abs, log, atan2, exp } = Math
const rho = 1026,
  gravity = 9.81
export const substep = 0.01
export const remus = {
  length: 1.6,
  diameter: 0.19,
  mass: (4 / 3) * PI * rho * 0.8 * 0.095 ** 2,
  cgZ: 0.02,
  trim: 0,
  cd: 0.42,
  finArea: 0.0133,
  rudder: 15 * rad,
  stern: 15 * rad,
  rpm: 1525,
  servo: 0.1,
  motor: 1,
}
export function nautilus(c: Config): typeof remus {
  const { length, diameter, trim, cgZ, cd, finArea } = c
  return {
    length,
    diameter,
    mass: c.mass + c.payload,
    trim,
    cgZ,
    cd,
    finArea,
    rudder: 30 * rad,
    stern: 25 * rad,
    rpm: 1900,
    servo: 0.18,
    motor: 0.4,
  }
}
export class Hydrodynamics {
  params: typeof remus
  eta = [0, 0, 0, 0, 0, 0]
  nu = [0, 0, 0, 0, 0, 0]
  actual = [0, 0, 0]
  rates = [0, 0, 0, 0, 0, 0]
  acceleration = [0, 0, 0, 0, 0, 0]
  thrust = 0
  drag = 0
  lift = 0
  mass: number[]
  added: number[]
  rollDamping: number
  pitchDamping: number
  area: number
  cd0: number
  constructor(params: typeof remus) {
    this.params = params
    const { mass: m, length, diameter, cgZ: z, cd } = params
    if (!(length > diameter && diameter > 0 && m > 0 && z > 0 && cd > 0 && params.finArea > 0))
      throw Error('Check hull dimensions, mass, CG, fin area and drag coefficient.')
    const a = length / 2,
      b = diameter / 2,
      Ix = 0.4 * m * b * b,
      Iy = (m * (a * a + b * b)) / 5
    this.area = 0.7 * length * diameter
    this.cd0 = (cd * PI * b * b) / this.area
    const e = sqrt(1 - (b / a) ** 2),
      ln = log((1 + e) / (1 - e))
    const alpha = ((2 * (1 - e * e)) / e ** 3) * (0.5 * ln - e),
      beta = 1 / e ** 2 - ((1 - e * e) / (2 * e ** 3)) * ln
    const k = (e ** 4 * (beta - alpha)) / ((2 - e * e) * (2 * e * e - (2 - e * e) * (beta - alpha)))
    const surge = (m * alpha) / (2 - alpha),
      sway = (m * beta) / (2 - beta)
    this.added = [surge, sway, sway, 0.3 * Ix, k * Iy, k * Iy]
    this.mass = [m, m, m, Ix + m * z * z, Iy + m * z * z, Iy].map((d, i) => d + this.added[i])
    this.rollDamping = 0.6 * sqrt((m * gravity * z) / this.mass[3])
    this.pitchDamping = 1.6 * sqrt((m * gravity * z) / this.mass[4])
  }
  step(command: number[], current = 0, bearing = 0, vertical = 0, efficiency = 1) {
    const {
      mass: m,
      length,
      diameter,
      cgZ: z,
      trim,
      finArea,
      rudder,
      stern,
      rpm,
      servo,
      motor,
    } = this.params
    const [, , , phi, theta, psi] = this.eta
    const c = cos(phi),
      s = sin(phi),
      ct = cos(theta),
      st = sin(theta)
    if (ct < 0.12)
      throw Error('Pitch outside the Euler model envelope. Reduce stern plane deflection and reset.')
    const uc = current * cos(bearing - psi),
      vc = current * sin(bearing - psi)
    const [U, V, w, p, q, r] = this.nu,
      u = U - uc,
      v = V - vc
    const uv2 = u * u + w * w,
      uh2 = u * u + v * v,
      speed = sqrt(uv2 + v * v)
    const R = clip(this.actual[0], -rudder, rudder),
      S = clip(this.actual[1], -stern, stern),
      N = clip(this.actual[2], -rpm, rpm)
    const n = N / 60,
      d = 0.14,
      advance = n > 0 ? (0.944 * speed) / (d * 0.6632) : 0
    const prop = rho * d ** 4 * abs(n) * efficiency
    this.thrust = 0.9 * prop * (0.4566 * n + (0.1798 - 0.4566) * advance)
    const torque = (prop * d * (0.07 * n + (0.0312 - 0.07) * advance)) / 10
    const Y = -0.5 * rho * uh2 * finArea * 0.5 * R,
      Z = -0.5 * rho * uv2 * finArea * 0.7 * S

    // Lift and drag in flow axes. Resolve into body axes before summing forces.
    const ar = diameter ** 2 / this.area,
      alpha = atan2(w, u)
    const cl = ((PI * ar) / (1 + sqrt(1 + (ar / 2) ** 2))) * alpha
    const pressure = 0.5 * rho * uv2 * this.area
    const D = pressure * (this.cd0 + cl ** 2 / (PI * 0.7 * ar)),
      L = pressure * cl
    this.drag = D * cos(alpha) - L * sin(alpha) - Y * R - Z * S
    this.lift = -D * sin(alpha) - L * cos(alpha)
    // Tabulated Hoerner interpolation at beam/(2*draught) = 0.5.
    const cy = 1.2108 + ((0.5 - 0.4933) / (0.5585 - 0.4933)) * (1.0836 - 1.2108),
      dx = length / 20
    let cross = 0,
      moment = 0
    for (let i = 0; i < 20; i++) {
      const x = -length / 2 + dx * (i + 0.5),
        flow = v + x * r
      const strip = -0.5 * rho * diameter * cy * abs(flow) * flow * dx
      cross += strip
      moment += x * strip
    }
    // C(nu_r) nu_r from linear & angular momentum. Suppress the same
    // added-mass pitch and yaw couplings as remus100.dynamics.
    const M = this.mass,
      A = this.added,
      h = m * z
    const lx = m * u + h * q,
      ly = m * v - h * p,
      lz = m * w
    const jx = M[3] * p - h * v,
      jy = M[4] * q + h * u,
      jz = M[5] * r
    const coriolis = [
      q * lz - r * ly,
      r * lx - p * (lz + A[2] * w),
      p * (ly + A[1] * v) - q * lx,
      v * lz - w * ly + q * jz - r * jy,
      w * lx - u * lz + r * jx - p * jz,
      u * ly - v * lx + p * jy - q * jx,
    ]
    const buoy = trim * gravity,
      weight = m * gravity * z,
      slow = exp(-3 * speed) / 20
    const f = [
      this.thrust - this.drag + buoy * st - M[0] * slow * u,
      Y + cross - buoy * ct * s - M[1] * slow * v,
      Z + vertical + this.lift - buoy * ct * c - (M[2] * w) / 20,
      torque - weight * ct * s - M[3] * this.rollDamping * p,
      (length / 2) * Z - weight * st - M[4] * this.pitchDamping * q,
      (-length / 2) * Y + moment - M[5] * r,
    ].map((value, i) => value - coriolis[i])
    // Solve M a = f. Only surge/pitch and sway/roll have nonzero off-diagonals.
    const a = M[0] * M[4] - h * h,
      b = M[1] * M[3] - h * h
    this.acceleration = [
      (M[4] * f[0] - h * f[4]) / a + r * vc,
      (M[3] * f[1] + h * f[3]) / b - r * uc,
      f[2] / M[2],
      (M[1] * f[3] + h * f[1]) / b,
      (M[0] * f[4] - h * f[0]) / a,
      f[5] / M[5],
    ]
    this.actual = [
      R + ((command[0] - R) * substep) / servo,
      S + ((command[1] - S) * substep) / servo,
      N + ((command[2] - N) * substep) / motor,
    ]
    for (let i = 0; i < 6; i++) this.nu[i] += this.acceleration[i] * substep
    // PVS mainLoop advances pose with the new body velocities and old angles.
    const [x, y, down, P, Q, T] = this.nu
    const horizontal = ct * x + st * (s * y + c * down),
      lateral = c * y - s * down,
      turn = (s * Q + c * T) / ct
    this.rates = [
      cos(psi) * horizontal - sin(psi) * lateral,
      sin(psi) * horizontal + cos(psi) * lateral,
      -st * x + ct * (s * y + c * down),
      P + st * turn,
      c * Q - s * T,
      turn,
    ]
    for (let i = 0; i < 6; i++) this.eta[i] += substep * this.rates[i]
    if (!this.nu.every((value) => Number.isFinite(value) && abs(value) < 100))
      throw Error('Dynamics outside model limits. Check vehicle dimensions and control settings.')
  }
}

export function launch(a: Hull, c: Config) {
  const h = new Hydrodynamics(nautilus(c))
  const water = environment(c, a.x, a.y, a.z, 0)
  h.eta = [a.y, a.x, a.z, 0, 0, a.h * rad]
  h.nu[0] = a.speed + water.u * sin(h.eta[5]) + water.v * cos(h.eta[5])
  h.nu[1] = water.u * cos(h.eta[5]) - water.v * sin(h.eta[5])
  h.actual[2] = a.motor * h.params.rpm
  return h
}
export function integrate(h: Hydrodynamics, a: Hull, c: Config, u: Signals, t: number, power: number) {
  const drive = +!!a.battery,
    sign = c.fault === 2 ? -1 : c.fault === 12 ? 5 : 1
  const { rudder, stern, rpm } = h.params
  const cmd = [
    drive * rudder * clip(sign * (u.RUDDER || 0)),
    -drive * stern * clip(u.PLANES || 0),
    drive * rpm * clip(u.MOTOR || 0, 0, 1),
  ]
  const efficiency = clip(c.efficiency, 0, 1.5) * (c.fault === 11 ? 0.35 : 1)
  for (let i = 0; i < 5; i++) {
    const water = environment(c, h.eta[1], h.eta[0], h.eta[2], t + i * substep)
    const current = Math.hypot(water.u, water.v),
      bearing = atan2(water.u, water.v)
    a.thrust += ((clip(u.THRUST || 0) * drive - a.thrust) * substep) / 0.32
    h.step(cmd, current, bearing, 85 * a.thrust, efficiency)
    const [north, east, z, phi, theta, psi] = h.eta
    const depth = clip(z, 0, water.seabed - 0.4)
    if (z !== depth) {
      // Project out world-normal velocity on a perfectly inelastic contact.
      const vz = h.rates[2]
      h.nu[0] += vz * sin(theta)
      h.nu[1] -= vz * cos(theta) * sin(phi)
      h.nu[2] -= vz * cos(theta) * cos(phi)
      h.rates[2] = 0
      h.eta[2] = depth
    }
    a.x = east
    a.y = north
    a.z = depth
    a.speed = h.nu[0] - current * cos(bearing - psi)
    a.sway = h.nu[1] - current * sin(bearing - psi)
    a.shaft = (a.shaft + (substep * h.actual[2] * PI) / 30) % (2 * PI)
    a.distance += substep * Math.hypot(h.rates[0], h.rates[1])
  }
  a.roll = h.eta[3] / rad
  a.pitch = h.eta[4] / rad
  a.h = (((h.eta[5] / rad) % 360) + 360) % 360
  a.north = h.rates[0]
  a.east = h.rates[1]
  a.w = h.rates[2]
  a.p = h.nu[3] / rad
  a.q = h.nu[4] / rad
  a.yaw = h.nu[5] / rad
  a.rudder = h.actual[0] / rudder
  a.planes = -h.actual[1] / stern
  a.motor = h.actual[2] / rpm
  a.ax = h.acceleration[0]
  a.force = h.thrust
  a.drag = h.drag
  a.lift = h.lift
  account(a, c, power, drive)
}
