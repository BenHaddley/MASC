import { Simulation, round, type Report, type Trial } from './engine.ts'
import { wrap, dist } from './model.ts'
import { coverage, profile } from './missions.ts'
import { task } from './curriculum.ts'
export function assess(trial: Trial, mod: WebAssembly.Module, index: number) {
  const id = trial.id,
    m = task(id).module,
    c = profile(id, trial.c)
  c.seed = 23 + index * 42
  c.heading = index ? 330 : 15
  c.depth = index ? 3 : 1
  if (id === 'gates') c.heading = index ? 355 : 5
  if (m === 2) c.east = index ? 5 : -4
  if (m >= 3) {
    c.depth = index ? 5 : 2
    c.demand = index ? 2 : 4
    c.heading = index ? 335 : 50
    c.target = index ? 10 : 350
    c.current = index ? 0.06 : -0.04
    c.efficiency = index ? 0.85 : 1
  }
  if (id === 'heading' || id === 'pid') {
    c.kp = trial.c.kp
    c.ki = trial.c.ki
    c.kd = trial.c.kd
  }
  if (id === 'collaboration' && index) c.fault = 15
  if (m === 8) c.hardware.CTD.noise = 0.11
  if (m === 9) {
    c.current = index ? -0.08 : 0.08
    c.tide = 0.08
    c.fault = 14
  }
  c.speed = index ? 1.35 : 1.6
  if (c.cruise) {
    c.heading = index ? 225 : 45
    c.current = 0
    c.efficiency = 1
  }
  const sim = new Simulation({ id, c }, mod)
  const b = sim.boats[0],
    initial = b.frame()
  const duration =
    m >= 5
      ? 220
      : m === 4 || ['navigation', 'behavior'].includes(id)
        ? 105
        : m === 3 || id === 'gates'
          ? 35
          : 8
  for (let sec = 0; sec < duration; sec++) {
    sim.step(20)
    if (
      sec > 30 &&
      b.route.length &&
      sim.boats.every((v) => v.failed || v.at === v.route.length) &&
      (!['expedition'].includes(id) || b.wantsReturn)
    )
      break
  }
  const h = b.history,
    tail = h.slice(c.cruise ? -50 : -20)
  const worst = (key: string) => Math.max(...tail.map((v) => Math.abs(v[key])))
  const done = b.reached >= 4 && b.reached === b.route.length
  const helmed = !!b.effort.heading && !!b.effort.depth && !!b.effort.speed
  const data = sim.boats.flatMap((v) => v.samples)
  const covered = m >= 5 ? coverage(c, data).percent : 0
  const delivered = b.packets.filter(
    (p) => p.done && p.success && Math.abs(p.value - p.temp) < 0.15,
  ).length
  const turns = worst('error'),
    dive = worst('de')
  const insight = task(id).hints[0]
  const a = b.a
  function result(ok: boolean, detail: string, expected: string, advice: string): Report {
    return {
      seed: c.seed,
      passed: !!ok && !b.bad && (m < 3 || sim.boats.some((v) => !!v.effort[id])),
      detail,
      expected,
      advice: b.bad ? 'Battery depleted or outside ±120 m.' : advice,
    }
  }
  switch (id) {
    case 'startup':
      return result(
        b.prints.length === 1,
        b.prints.join(' ') || 'No message',
        'One message',
        'Print once in startup().',
      )
    case 'sensors':
      return result(
        [initial.NAV_DEPTH, initial.NAV_HEADING, initial.TEMP].every(
          (x, i) => Math.abs(x - b.numbers[i]) < 0.01,
        ),
        b.numbers.map(round).join(', ') || 'No numbers',
        'Depth, compass, CTD within 0.01',
        'Print the instrument values individually in order.',
      )
    case 'propulsion':
      return result(
        Math.abs(a.motor - 0.4) < 0.02 && a.speed > 1 && b.effort.propulsion >= 150,
        round(a.motor * 100) + '% · ' + round(a.speed) + ' m/s',
        '40 ± 2% and > 1 m/s',
        'Apply the command every tick. Check efficiency.',
      )
    case 'steering':
      return result(
        !!b.effort.steering && wrap(a.h - c.heading) > 25,
        round(wrap(a.h - c.heading)) + '°',
        'Right turn > 25°',
        'Check motor output and rudder sign.',
      )
    case 'conditional':
      return result(
        index ? a.speed > 1 : a.speed < 0.05,
        round(a.speed) + ' m/s at ' + c.depth + ' m',
        index ? 'Drive > 1 m/s' : 'Remain below 0.05 m/s',
        insight,
      )
    case 'loop':
      return result(
        b.effort.loop > 100 && Math.abs(a.speed - 0.8) < 0.2,
        round(a.speed) + ' m/s',
        '0.8 ± 0.2 m/s',
        insight,
      )
    case 'functions':
      return result(
        !!b.effort.functions && Math.abs(wrap(a.h)) < 4,
        round(a.h) + '°',
        'North ± 4°',
        insight,
      )
    case 'gates': {
      const hits = c.route.filter(
        ([x, y]) => Math.abs((h.find((v) => v.y >= y)?.x ?? 100) - x) < 1.5,
      ).length
      return result(hits === 3 && !!b.effort.gates, hits + ' gates', '3 with offset < 1.5 m', insight)
    }
    case 'publisher':
    case 'reporter': {
      const k = id === 'publisher' ? 'WATER_TEMP' : 'REPORT_X'
      const matches = h.filter(
        (v) => Math.abs(v[k] - v[id === 'publisher' ? 'TEMP' : 'NAV_X']) < 0.2,
      ).length
      return result(
        matches >= 27 && b.effort[id] >= 120,
        matches + ' matching reports',
        '≥ 27 / 32 readings within 0.2',
        insight,
      )
    }
    case 'heading':
    case 'pid': {
      const pid = id !== 'pid' || h.some((v) => Math.abs(v.INTEGRAL) > 1)
      return result(
        turns < 4 && pid && a.speed > 0.5,
        round(turns) + '° peak final error',
        '< 4° for 5 s at speed' + (id === 'pid' ? ' with integral trace' : ''),
        'Inspect rudder sign, saturation and speed. ' + insight,
      )
    }
    case 'depth':
      return result(
        turns < 4 && dive < 0.3,
        round(dive) + ' m · ' + round(turns) + '°',
        '< 0.3 m and heading < 4°',
        insight,
      )
    case 'speed': {
      const err = Math.abs(a.speed - c.speed)
      return result(
        helmed && err < 0.2 && dive < 0.3,
        round(err) + ' m/s error',
        '< 0.2 m/s with depth hold',
        insight,
      )
    }
    case 'navigation':
    case 'behavior': {
      const arb =
        id === 'navigation' ||
        (h.some((v) => v.PRIORITY === 50 && v.DESIRED_DEPTH === 2) &&
          h.some((v) => v.PRIORITY === 80 && v.DESIRED_DEPTH === 4))
      return result(
        helmed && done && arb && dive < 0.5,
        b.reached + ' arrivals · ' + round(dive) + ' m depth error',
        '4 arrivals within 3.6 m and depth within 0.5 m' +
          (id === 'behavior' ? ' with both priorities' : ''),
        insight,
      )
    }
    case 'fleet': {
      const peer = sim.boats[1],
        sep = Math.min(...h.map((v) => v.SEPARATION))
      return result(
        done && peer.reached >= 4 && peer.history[18].speed < 0.05 && sep > 2,
        b.reached + ' + ' + peer.reached + ' · separation ' + round(sep) + ' m',
        '4 each, staggered and > 2 m apart',
        insight,
      )
    }
    case 'survey':
      return result(
        b.planned && done,
        b.reached + '/' + b.route.length + ' stops',
        'Visit all generated stops, at least four',
        insight,
      )
    case 'sampling':
      return result(
        data.length >= 30 && covered >= 70 && done,
        data.length + ' samples · ' + round(covered) + '%',
        '≥ 30 samples and 70% coverage',
        insight,
      )
    case 'acoustic':
      return result(
        delivered >= 3 && b.packets.length <= 1 + b.n / 40,
        delivered + ' of ' + b.packets.length + ' delivered',
        '≥ 3 accurate reports, mean interval ≥ 2 s',
        insight,
      )
    case 'collaboration':
      return result(
        b.divided && b.received > 0 && (!index || b.taken) && covered >= 65 && done,
        round(covered) + '% · ' + b.received + ' received · ' + (b.taken ? 'reassigned' : 'shared'),
        '≥ 65%, mail received and peer legs recovered if needed',
        insight,
      )
    case 'filter': {
      const rmse = Math.sqrt(h.reduce((s, v) => s + (v.field - v.FILTER) ** 2, 0) / h.length)
      const smooth = h
        .slice(1)
        .some(
          (v, i) =>
            v.TEMP === h[i].TEMP &&
            Math.abs(v.FILTER - v.TEMP) > 0.005 &&
            Math.abs(v.FILTER - h[i].FILTER) > 0.0001,
        )
      return result(
        smooth && rmse < 0.7,
        round(rmse) + ' °C RMS error',
        'Filtered trace within 0.7 °C RMS',
        insight,
      )
    }
    case 'front':
    case 'adaptive':
      return result(
        b.detected < 4 && (id === 'front' || (b.refined && done)),
        round(b.detected) + ' m · ' + b.reached + ' visits',
        'First detection < 4 m' + (id === 'adaptive' ? ' and visit the revised route' : ''),
        insight,
      )
    case 'expedition': {
      const home = dist([a.x, a.y], b.origin)
      const valid =
        b.samples.some((s) => s.t < 8) &&
        b.samples.some((s) => s.t > 22) &&
        !b.samples.some((s) => s.t >= 8 && s.t < 22)
      const passed =
        helmed &&
        b.planned &&
        done &&
        b.wantsReturn &&
        home < 4 &&
        b.refined &&
        b.detected < 4 &&
        delivered >= 3 &&
        valid &&
        covered >= 65 &&
        a.battery > 15 &&
        dive < 0.5 &&
        !!b.effort.reporter
      return result(
        passed,
        b.reached +
          '/' +
          b.route.length +
          ' visits · ' +
          round(covered) +
          '% · ' +
          delivered +
          ' delivered · front ' +
          round(b.detected) +
          ' m · home ' +
          round(home) +
          ' m · ' +
          round(a.battery) +
          '% remaining',
        'All visits, 65% coverage, valid samples around outage, ≥ 3 packets, front and home < 4 m, depth error < 0.5 m, reserve > 15%',
        'Check reports, controller traces and CTD validity. ' + insight,
      )
    }
    default:
      throw Error('No automatic test for this task.')
  }
}
