import { launch, integrate, type Hydrodynamics } from './engineering.ts'
import { connect, type Signals } from './program.ts'
import { sequence, lines, cross } from './missions.ts'
import {
  type Config,
  type Point,
  dt,
  clip,
  wrap,
  dist,
  bearing,
  hull,
  move,
  optics,
  Instruments,
  environment,
  balance,
  random,
} from './model.ts'
export type Frame = Signals
export type Trial = { id: string; c: Config }
export type Log = { t: number; msg: string; boat: number }
export type Report = { seed: number; passed: boolean; detail: string; expected: string; advice: string }
export const round = (n: number) => Math.round(n * 100) / 100
export type Delta = {
  route?: Point[]
  manual?: Signals
  fault?: number
  apps?: string[]
  poke?: Signals
  control?: Partial<Config>
}
export class Boat {
  a = hull()
  hydro?: Hydrodynamics
  calls = 0
  elapsed = 0
  memory?: WebAssembly.Memory
  trimMotor = 0.36
  m: Signals = {}
  u: Signals = {}
  db: Signals = {}
  custom: Signals = {}
  active = ''
  depthBid?: number
  priority = 0
  n = 0
  x = 0
  y = 0
  id: string
  slot: number
  c: Config
  sense: Instruments
  code: () => void = () => {}
  prints: string[] = []
  numbers: number[] = []
  logs: Log[] = []
  samples: Frame[] = []
  route: Point[] = []
  at = 0
  manual: Signals | null = null
  effort: Signals = {}
  history: Frame[] = []
  bad = false
  enabledIds: Set<string>
  planned = false
  divided = false
  taken = false
  refined = false
  detected = 999
  reached = 0
  failed = false

  gradient = 0
  lastFilter?: Frame
  sampleCount = 0
  nextSample = 0
  tx?: number
  size = 16
  packets: Frame[] = []
  separation = 1000
  mailAt = 0
  received = 0
  inbox = 0
  peer?: Boat
  rng: () => number
  duty: Signals = {}
  wantsReturn = false
  outbound = 0
  origin: Point

  bus: Signals[] = []

  constructor(trial: Trial, slot: number, mod?: WebAssembly.Module) {
    const c = (this.c = structuredClone(trial.c))
    balance(c)
    this.id = trial.id
    this.slot = slot
    this.rng = random(c.seed + 300 + slot)
    this.enabledIds = c.hooks.length ? new Set(c.hooks) : sequence(this.id)
    this.x = c.east + slot * 6
    this.y = c.north
    c.charge = slot ? c.peerCharge : c.charge
    Object.assign(this.a, { x: this.x, y: this.y, z: c.depth, h: c.heading, battery: c.charge })
    if (![5, 10, 20].includes(c.controlHz)) c.controlHz = 20
    if (c.engineering) this.trimMotor = 0.65
    if (c.cruise) Object.assign(this.a, { speed: 1.5, motor: this.trimMotor })
    if (c.engineering) this.hydro = launch(this.a, c)
    this.sense = new Instruments(c.seed + slot)
    // Populate delayed sensor queues while moored before tick zero.
    for (let n = -60; n < 0; n++) this.sense.sense(this.a, c, n)
    this.origin = [this.x, this.y]
    this.route = c.route.map(([x, y]) => [slot ? 6 + x : x, y])
    if (this.id === 'fleet' && !slot) this.route = this.route.map(([x, y]) => [-x, y])
    if (c.fault === 13 && this.route.length) this.route[0][0] += 50
    this.db = {
      DESIRED_HEADING: c.target,
      DESIRED_DEPTH: c.demand,
      DESIRED_SPEED: c.speed,
      DEPLOY: 1,
      RETURN: 0,
    }
    if (mod) {
      const program = connect(mod, {
        active: (id) => this.enabled(id),
        read: (k) => this.read(k),
        write: (k, v) => this.write(k, v),
        print: (v) => {
          if (this.numbers.length < 8 && this.active === 'sensors' && typeof v === 'number')
            this.numbers.push(v)
          if (this.prints.length < 8 && this.active === 'startup' && String(v).trim())
            this.prints.push(String(v))
          this.log(String(v))
        },
      })
      this.code = program
      this.memory = program.memory
    }
    this.observe()
  }
  log(msg: string) {
    if (this.logs.length < 100)
      this.logs.push({ msg: msg.slice(0, 160), boat: this.slot, t: this.n * dt })
  }
  enabled(id: string) {
    if (this.active === 'behavior' && this.depthBid != null) {
      // Two depth objectives, scored by weighted absolute distance. At equal
      // weight the full interval ties, so take the shallower endpoint.
      const survey = this.depthBid,
        rival = this.db.GUARD_DEPTH,
        weight = this.db.GUARD_WEIGHT
      const guard =
        weight > 0 &&
        Number.isFinite(rival) &&
        (weight > this.priority || (weight === this.priority && rival < survey))
      this.custom.SURVEY_DEPTH = survey
      this.custom.GUARD_ACTIVE = +guard
      this.db.DESIRED_DEPTH = guard ? rival : survey
      this.depthBid = undefined
    }
    this.active = id
    if (!this.enabledIds.has(id)) return false
    if (id === 'startup' || id === 'sensors') return !this.n
    if (['publisher', 'reporter', 'acoustic'].includes(id)) return this.c.apps.includes('Telemetry')
    if (
      ['survey', 'navigation', 'behavior', 'collaboration', 'expedition', 'adaptive', 'fleet'].includes(
        id,
      )
    )
      return this.c.apps.includes('Mission')
    return this.c.apps.includes('Control') && this.c.fault !== 9
  }
  read(k: string) {
    if (k === 'SPACING') return this.c.spacing
    if (k === 'TIME') return this.n * dt
    if (k === 'DT') return 1 / this.c.controlHz
    if (k === 'ID') return this.slot
    if (k === 'KP') return this.c.kp
    if (k === 'KI') return this.c.ki
    if (k === 'KD') return this.c.kd
    if (k === 'TEAM') return this.c.pair ? 2 : 1
    if (k === 'NAV_X' && this.c.fault === 7) return 0
    if (
      ['NAV_X', 'NAV_Y', 'NAV_HEADING', 'NAV_SPEED', 'NAV_DEPTH', 'TEMP'].includes(k) &&
      !this.c.subscriptions.includes(k)
    )
      return 0
    return Object.hasOwn(this.db, k) ? this.db[k] : 0
  }
  write(k: string, v: number) {
    if (!/^[A-Z][A-Z_0-9]{0,25}$/.test(k)) return
    const t = this.n * dt
    const point: Point = [this.x, this.y]
    if (k === 'DESIRED_DEPTH' && this.active === 'behavior') {
      this.depthBid = v
    } else if (k === 'PRIORITY') {
      this.custom.PRIORITY = this.priority = clip(v, 0, 1000)
    } else if (k === 'DIVIDE') {
      this.divided = !!v
    } else if (k === 'PLAN') {
      if (!this.planned) {
        this.route = lines(
          this.c.polygon,
          v,
          this.divided && this.peer ? 2 : 1,
          this.divided ? this.slot : 0,
        )
        this.at = 0
        this.planned = true
        this.log('Planned ' + this.route.length + ' endpoints')
      }
    } else if (k === 'ADVANCE') {
      const wp = this.route[this.at]
      if (wp && dist(point, wp) <= 2.8) {
        if (dist([this.a.x, this.a.y], wp) <= 3.6) this.reached++
        this.log('Arrival ' + ++this.at)
      }
    } else if (k === 'RETURN' && v) {
      if (!this.wantsReturn) {
        this.wantsReturn = true
        this.db.RETURN = 1
        this.route.push(this.origin)
        this.db.COMPLETE = 0
        this.db.RANGE = dist(point, this.origin)
        this.db.BEARING = bearing(point, this.origin)
        this.log('Recovery requested')
      }
    } else if (k === 'SAMPLE') {
      if (
        t >= this.nextSample &&
        this.m.CTD_OK &&
        this.m.TEMP != null &&
        this.c.apps.includes('Logger')
      ) {
        this.sampleCount++
        this.samples.push({
          t,
          x: this.x,
          y: this.y,
          z: this.m.NAV_DEPTH,
          temp: this.m.TEMP,
          salinity: this.m.SALINITY,
          pressure: this.m.PRESSURE,
          conductivity: this.m.CONDUCTIVITY,
          oxygen: this.m.OXYGEN,
          turbidity: this.m.TURBIDITY,
          habitat: this.m.HABITAT,
          slot: this.slot,
          filter: this.custom.FILTER,
        })
        this.nextSample = t + Math.max(0.2, this.c.interval)
      }
    } else if (k === 'FILTER') {
      this.custom.FILTER = v
      if (!this.lastFilter || t - this.lastFilter.t >= 0.999) {
        const last = this.lastFilter,
          d = last ? Math.hypot(last.x - this.x, last.y - this.y) : 0
        this.gradient = last && d > 0.5 && t - last.t < 1.1 ? (v - last.v) / d : 0
        this.lastFilter = { x: this.x, y: this.y, t, v }
      }
    } else if (k === 'CLASS') {
      this.db.CLASS = this.custom.CLASS = v
      if (v && this.m.CTD_OK && this.detected === 999) {
        this.detected = Math.abs(this.a.x - environment(this.c, this.a.x, this.a.y, this.a.z, t).front)
        this.log('Front reported at E ' + round(this.x))
      }
    } else if (k === 'ADAPT') {
      if (!this.refined && this.custom.CLASS && this.m.CTD_OK) {
        this.refined = true
        this.route.splice(this.at + 1, 0, [this.x, this.y + 4])
        this.log('Extra station inserted')
      }
    } else if (k === 'TAKEOVER') {
      if (this.peer?.failed && !this.taken) {
        this.taken = true
        this.route.push(...this.peer.route.slice(this.peer.at))
        this.log('Peer legs reclaimed')
      }
    } else if (k === 'BYTES') this.size = clip(Math.round(v), 4, 512)
    else if (k === 'TX') this.tx = v
    else if (k === 'FIX_X') this.x = v
    else if (k === 'FIX_Y') this.y = v
    else if (k === 'SCAN' || k === 'LIGHTS') this.u[k] = k === 'SCAN' ? clip(v, -65, 65) : clip(v, 0, 1)
    else if (['MOTOR', 'RUDDER', 'PLANES', 'THRUST'].includes(k)) {
      this.u[k] = clip(v, k === 'MOTOR' ? 0 : -1, 1)
    } else if (['DESIRED_SPEED', 'DESIRED_DEPTH', 'DESIRED_HEADING', 'DEPLOY', 'RETURN'].includes(k)) {
      this.db[k] = v
    } else if (!Object.hasOwn(this.m, k) && Object.keys(this.custom).length < 80) {
      this.custom[k] = v
    }
    this.effort[this.active] = (this.effort[this.active] || 0) + 1
  }
  observe() {
    const { a, c, n } = this
    const m = (this.m = c.apps.includes('Sensors') ? this.sense.sense(a, c, n) : {})
    if (c.apps.includes('Navigation')) {
      const a = ((m.NAV_HEADING || 0) * Math.PI) / 180
      this.x += (m.DVL_X ?? (m.WATER_SPEED || 0) * Math.sin(a)) * dt
      this.y += (m.DVL_Y ?? (m.WATER_SPEED || 0) * Math.cos(a)) * dt
      if (this.sense.ages.AC_X === n * dt && m['Acoustic fix_OK'] !== 0 && m.AC_X != null) {
        this.x += 0.35 * (m.AC_X - this.x)
        this.y += 0.35 * (m.AC_Y - this.y)
      }
      if (m.GPS_OK && this.sense.ages.GPS_X === n * dt) {
        this.x = m.GPS_X
        this.y = m.GPS_Y
      }
    }
    const here: Point = [this.x, this.y],
      wp = this.route[this.at] || here
    if (!m.CTD_OK) {
      this.gradient = 0
      this.lastFilter = undefined
    }
    this.bus.push({ ...m, NAV_X: this.x, NAV_Y: this.y })
    const mail = this.bus[0]
    if (this.bus.length > (c.fault === 6 ? 20 : 0)) this.bus.shift()
    this.db = {
      ...this.custom,
      ...m,
      NAV_X: this.x,
      NAV_Y: this.y,
      BATTERY: a.battery,
      BEARING: bearing(here, wp),
      RANGE: dist(here, wp),
      COMPLETE: +(this.at >= this.route.length),
      GUARD_WEIGHT: this.db.GUARD_WEIGHT ?? 0,
      GUARD_DEPTH: this.db.GUARD_DEPTH ?? 1,
      DESIRED_HEADING: this.db.DESIRED_HEADING,
      DESIRED_DEPTH: this.db.DESIRED_DEPTH,
      DESIRED_SPEED: this.db.DESIRED_SPEED,
      DEPLOY: this.db.DEPLOY,
      RETURN: this.db.RETURN,
      ...mail,
      INDEX: this.at,
      SPACING: c.spacing,
      REMAINING: this.route.length - this.at,
      HOME: dist(here, this.origin),
      SEPARATION: this.separation,
      FAULT: +!!this.peer?.failed,
      CLEAR: +(n * dt >= this.mailAt),
      GRADIENT: this.gradient,
      MAIL: this.inbox,
      RX: this.received,
    }
    if (c.fault === 8) {
      this.db.NAV_EAST = this.db.NAV_X
      delete this.db.NAV_X
    }
  }
  tick() {
    const t = this.n * dt
    if (this.peer) this.separation = dist([this.x, this.y], [this.peer.x, this.peer.y])
    this.failed = !!(this.slot && this.c.fault === 15 && t >= 22) || this.a.battery <= 0
    if (this.manual) this.u = this.manual
    else if (!this.db.DEPLOY || this.failed) this.u = {}
    else if (this.n % (20 / this.c.controlHz) === 0) {
      this.u = this.c.cruise ? { MOTOR: this.trimMotor } : {}
      this.priority = 0
      const start = performance.now()
      this.code()
      this.elapsed += performance.now() - start
      this.calls++
    }
    if (this.tx != null) {
      const emit = Math.max(t, this.mailAt)
      if (emit - t < 5 && this.packets.length < 2000) {
        const travel = (this.peer ? this.separation : this.c.station) / 1500,
          air = (8 * this.size) / Math.max(1, this.c.bitrate)
        this.mailAt = emit + air
        this.packets.push({
          t,
          emit,
          arrive: this.mailAt + travel + (this.c.fault === 6 ? 1 : 0),
          air,
          travel,
          from: this.slot,
          to: this.peer ? 1 - this.slot : 2,
          bytes: this.size,
          value: this.tx,
          temp: this.m.TEMP,
          success: +(this.rng() >= this.c.loss),
          done: 0,
        })
      }
      this.tx = undefined
    }
    while (this.outbound < this.packets.length && this.packets[this.outbound].arrive <= t) {
      const p = this.packets[this.outbound++]
      p.done = 1
      if (this.peer?.failed) p.success = 0
      if (p.success) {
        const dest = this.peer || this
        dest.inbox = p.value
        dest.received++
      }
    }
    for (const k in this.u) this.duty[k] = (this.duty[k] || 0) + 1

    if (this.c.fault === 10) this.a.battery = this.c.charge = 0
    const power = this.sense.power + optics(this.a, this.u) + (t < this.mailAt ? 22 : 0)
    if (this.hydro) integrate(this.hydro, this.a, this.c, this.u, t, power)
    else move(this.a, this.c, this.u, t, power)
    this.n++
    this.observe()
    this.bad ||= Math.abs(this.a.x) > 120 || Math.abs(this.a.y) > 120 || !this.a.battery
    if (this.n % (this.c.cruise ? 2 : 5) === 0) this.history.push(this.frame())
  }
  frame(): Frame {
    const { a, db, m, c } = this
    return {
      ...a,
      ...m,
      ...db,
      ...this.u,
      rudderDeg: 30 * a.rudder,
      command: 30 * (this.u.RUDDER || 0),
      compassNoise: wrap(m.NAV_HEADING - a.h) || 0,
      latency: this.packets.length ? this.packets.at(-1)!.arrive - this.packets.at(-1)!.t : 0,
      t: this.n * dt,
      error: wrap(db.DESIRED_HEADING - (m.NAV_HEADING ?? 0)),
      de: db.DESIRED_DEPTH - (m.NAV_DEPTH ?? 0),
      rpm: a.motor * 1900,
      uncertainty: Math.hypot(this.x - a.x, this.y - a.y),
      cross: cross(
        [a.x, a.y],
        this.route[this.at - 1] || this.origin,
        this.route[this.at] || this.origin,
      ),
      samples: this.sampleCount,
      wp: this.at,
      field: environment(c, a.x, a.y, a.z, this.n * dt).temp,
    }
  }
}
export class Simulation {
  boats: Boat[]
  trial: Trial
  constructor(trial: Trial, mod?: WebAssembly.Module, manual?: Signals, peerMod?: WebAssembly.Module) {
    this.trial = trial
    this.boats = Array.from(
      { length: trial.c.pair ? 2 : 1 },
      (_, i) => new Boat(trial, i, (i && peerMod) || mod),
    )
    if (this.boats.length > 1) {
      this.boats[0].peer = this.boats[1]
      this.boats[1].peer = this.boats[0]
    }
    if (manual) this.boats[0].manual = manual
  }
  update(d: Delta) {
    for (const b of this.boats) {
      if (d.manual && b.slot === 0) b.manual = d.manual
      if (d.route && !b.slot) {
        b.route = d.route
        b.at = Math.min(b.at, b.route.length)
      }
      if (d.apps) {
        b.c.apps = d.apps
        if (!d.apps.includes('Control')) b.u = {}
      }
      if (d.fault != null) {
        b.c.fault = d.fault
        if (d.fault === 9) b.u = {}
      }
      if (d.control) Object.assign(b.c, d.control)
      if (d.poke) Object.assign(b.db, d.poke)
    }
  }
  step(count: number, stopAtFinish = false) {
    // End on the exact control tick. A fast display may request several steps at once.
    for (let i = 0; i < count; i++) {
      for (const boat of this.boats) boat.tick()
      if (stopAtFinish) {
        const a = this.boats[0]
        if (
          a.n * dt >= a.c.timeout ||
          a.a.battery <= 0 ||
          (a.id === 'expedition' && a.wantsReturn && a.at >= a.route.length)
        ) {
          if (a.n % 5) a.history.push(a.frame())
          return true
        }
      }
    }
    return false
  }
}
