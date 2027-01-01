// Module 0, Marine robotics fundamentals. Simple experiments, before any code.
// The numbers match the Nautilus lab: 120 kg, 150 N of thrust, 600 Wh. They are teaching values, not a real vehicle's.
import type { Control, CoreLesson, Settings, Trial } from '../lessons.ts'
import type { Check } from '../report.ts'
const num = (v: unknown) => (v === '' || v === undefined ? NaN : Number(v))
const near = (v: unknown, want: number, by: number) => Math.abs(num(v) - want) <= by
const fixed = (v: number, d = 1) => +v.toFixed(d)
const check = (name: string, ok: boolean, detail: string, advice: string): Check => ({ name, ok, detail, advice })
const given = (v: unknown) => (v === '' || v === undefined || v === 'Choose' ? 'no answer' : String(v))
const choose = (id: string, label: string, options: string[]): Control => ({ id, label, options: ['Choose', ...options], value: 'Choose' })
const number = (id: string, label: string, unit?: string): Control => ({ id, label, number: true, unit })
const picked = (name: string, a: Settings, id: string, want: string, advice: string) => check(name, a[id] === want, given(a[id]), advice)

/** Vertical motion from 5 m. net is lift minus weight, in kg. */
export function float(net: number) {
  let depth = 5
  let down = 0
  const rows = [[0, depth]]
  for (let i = 1; i <= 600; i++) {
    down += (0.05 * (-9.81 * net - 88 * down - 20 * down * Math.abs(down))) / (1.35 * 120)
    depth = Math.min(10, Math.max(0, depth + 0.05 * down))
    if (depth === 0 || depth === 10) down = 0
    if (i % 10 === 0) rows.push([i * 0.05, depth])
  }
  return rows
}
/** Speed over time from rest at a fixed thrust, 0 to 1. */
export function drive(thrust: number) {
  let v = 0
  const rows = [[0, 0]]
  for (let i = 1; i <= 1200; i++) {
    v += (0.05 * (150 * thrust - 24 * v * v)) / (1.1 * 120)
    if (i % 20 === 0) rows.push([i * 0.05, v])
  }
  return rows
}
export const steady = (thrust: number) => Math.sqrt((150 * thrust) / 24)
/** Heading over time at a fixed speed and rudder. */
export function turn(speed: number, rudder: number) {
  let heading = 0
  let rate = 0
  let fin = 0
  const rows = [[0, 0]]
  for (let i = 1; i <= 200; i++) {
    fin += (0.05 * (rudder - fin)) / 0.18
    rate += (0.05 * (42 * fin * Math.min(1, speed ** 2 / 1.6) - rate)) / 0.78
    heading += 0.05 * rate
    if (i % 4 === 0) rows.push([i * 0.05, heading])
  }
  return rows
}
const phases = ['Launch', 'Transit', 'Sample', 'Return', 'Recovery']
const platforms = ['AUV', 'ROV', 'USV']
const jobs: Record<string, { text: string; best: string; why: Record<string, string> }> = {
  section: {
    text: 'Temperature along 5 km, 60 m down',
    best: 'AUV',
    why: {
      AUV: 'It reaches 60 m and covers 5 km on its own battery. It stores the data and sends it after surfacing.',
      ROV: 'It reaches 60 m, but the ship has to follow it along all 5 km with the cable out.',
      USV: 'It covers 5 km easily, but it floats, so its sensors stay near the surface.',
    },
  },
  video: {
    text: 'Live video of a mooring 40 m below a ship',
    best: 'ROV',
    why: {
      AUV: 'It reaches the mooring, but it has no cable. Sound is too slow for live video.',
      ROV: 'It reaches the mooring, and the cable carries power down and live video up.',
      USV: 'It has a radio link, but it cannot get down to the mooring.',
    },
  },
  week: {
    text: 'Surface temperature every hour for a week',
    best: 'USV',
    why: {
      AUV: 'Its battery lasts hours, not a week.',
      ROV: 'A ship would have to stay with it for the whole week.',
      USV: 'It floats in the air and the water, so it can recharge from the sun and report by radio.',
    },
  },
}
const missions: [string, string][][] = [
  [['Oxygen along an 8 km line, 100 m down', 'AUV'], ['A pilot needs to see a valve 30 m below the ship, live', 'ROV'], ['Wave height reported every 10 minutes for a month', 'USV']],
  [['Close, live inspection of a cable, with the ship overhead', 'ROV'], ['Surface salinity across a bay, sent as it is measured', 'USV'], ['A map of the seabed under sea ice, with no ship above', 'AUV']],
  [['Air and water temperature at the surface for two weeks', 'USV'], ['Salinity at 80 m along 6 km, results needed tonight', 'AUV'], ['Pick up a dropped tool while a pilot watches', 'ROV']],
]
const order = (s: Settings) => phases.map((_, i) => String(s['p' + i]))
const wrongStep = (s: Settings) => order(s).findIndex((p, i) => p !== phases[i])
const blocked: Record<string, string> = {
  Launch: 'Nautilus can only be launched once, at the start.',
  Transit: 'It can only travel to the site after it has been launched.',
  Sample: 'It is not at the site yet, or it has already left.',
  Return: 'There is nothing to bring home until it has sampled.',
  Recovery: 'The boat cannot lift it out until it has come back.',
}
const events: [string, string][] = [
  ['Nautilus is in the water and its checks have passed', 'Transit'],
  ['It reaches the survey site', 'Sample'],
  ['The battery falls to its reserve while sampling', 'Return'],
  ['The last planned sample is stored', 'Return'],
  ['It is on the surface beside the boat', 'Recovery'],
]
const trace = (command: number, measured: number, gain: number) => {
  const error = command - measured
  const rudder = Math.max(-1, Math.min(1, gain * error))
  const rows = turn(1.5, rudder).slice(0, 6).map(([t, h]) => [t, measured + h])
  return { error, rudder, rows, next: rows.at(-1)![1] }
}
const loops = [[150, 125, 0.03], [200, 230, 0.02], [45, 20, 0.04], [300, 310, 0.05], [120, 20, 0.02]]
const links: [string, (d: number) => boolean, string][] = [
  ['GPS position', (d) => d < 0.1, 'Satellite signals stop at the surface.'],
  ['Wi-Fi and radio', (d) => d < 0.1, 'Radio fades out within centimetres of seawater.'],
  ['Depth from pressure', () => true, 'The sensor is on the hull and needs no link.'],
  ['Temperature', () => true, 'The sensor is on the hull and needs no link.'],
  ['Acoustic modem', (d) => d >= 1, 'Sound carries for kilometres, once the modem is well under the surface.'],
]
const dives = [12, 6, 18, 3, 9]
const trips = [
  { battery: 600, survey: 120, transit: 1, move: 120, reserve: 30 },
  { battery: 500, survey: 100, transit: 0.5, move: 100, reserve: 20 },
  { battery: 600, survey: 90, transit: 2, move: 60, reserve: 25 },
  { battery: 800, survey: 150, transit: 1, move: 110, reserve: 30 },
  { battery: 450, survey: 75, transit: 1, move: 90, reserve: 40 },
]
const longest = (t: (typeof trips)[0]) => (t.battery * (1 - t.reserve / 100) - t.transit * t.move) / t.survey
function outing(hours: number): { rows: number[][]; left: number } {
  const t = trips[0]
  const rows: number[][] = []
  let energy = t.battery
  const end = t.transit + hours
  for (let i = 0; i <= 60; i++) {
    const at = (end * i) / 60
    const travel = Math.min(at, 0.5) + Math.max(0, at - 0.5 - hours)
    energy = t.battery - travel * t.move - (at - travel) * t.survey
    rows.push([at, Math.max(0, (100 * energy) / t.battery), t.reserve])
  }
  return { rows, left: (100 * energy) / t.battery }
}
const signs = [[2, 5], [4, 1.5], [3.5, 3.5], [1, 4], [5, 2]]
const pairs = [20, 15, 25, 10, 22]
const speeds = [[0.6, 1.2], [0.4, 1.2], [0.5, 1], [0.3, 1.2], [0.3, 0.6]]
const ran = (runs: Settings[], name: string, test: (s: Settings) => boolean, detail: string, advice: string) => {
  const ok = runs.some(test)
  return check(name, ok, ok ? detail : 'not run yet', advice)
}
export const tank: CoreLesson[] = [
  {
    id: 'f1',
    will: 'You’ll choose the right kind of marine robot for a job and say how its data gets home.',
    matters: 'This matters because Nautilus is only worth sending when nothing simpler can do the work.',
    minutes: '5–10',
    needs: [],
    success: 'You match three jobs to a platform, and explain how an AUV returns its measurements.',
    watch: 'Which robot gets power and live instructions through a cable?',
    after: 'Osaka distinguishes a crewed submersible, an ROV and an AUV. Here we add a fourth option, the uncrewed surface vessel, for jobs that do not require a dive.',
    explain: [
      'There are three common kinds. An AUV, or autonomous underwater vehicle, swims under its own power with no cable and follows a plan. Nautilus is an AUV. An ROV, or remotely operated vehicle, is joined to a ship by a cable and a person steers it. A USV, or uncrewed surface vehicle, is a robot boat.',
      'Two questions settle most choices. Where does the sensor have to be, and how soon do you need the data?',
      'Seawater rapidly weakens ordinary radio signals. At 60 m, this AUV stores its video for a radio upload after it surfaces. While submerged it can pass short messages by sound.',
      'A tether can carry power down to an ROV and live video back to the ship. A USV can keep its radio antenna above water and carry solar panels. Its hull sensors sample near the surface.',
    ],
    predict: {
      ask: 'You need temperature along a 5 km line, 60 m down. Why not send a robot boat?',
      choices: [
        { text: 'It cannot travel 5 km', why: 'Distance is easy for a boat. Look at where its sensor is.' },
        { text: 'Its sensors stay near the surface', right: true, why: 'Yes. The job is at 60 m and the boat floats.' },
        { text: 'It cannot send its data', why: 'A boat has the best link of the three, because its radio is in the air.' },
      ],
    },
    steps: [
      'Choose the temperature job and run each of the three platforms. Read what limits each one.',
      'Try the other two jobs.',
      'Match the three new jobs below, then submit.',
    ],
    hints: [
      'Start with depth. If the sensor has to be deep, the boat is out.',
      'If someone needs to see live pictures from below, there has to be a cable.',
      'Deep and far with no ship is an AUV. Deep and live is an ROV. Surface and long is a USV.',
    ],
    cause: { text: 'If a live job went to the AUV, remember that water blocks radio. Read How it works again and submit the new questions.' },
    gained: 'You know what Nautilus is for, and when to send something else.',
    task: {
      kind: 'rig',
      controls: [
        { id: 'platform', label: 'Platform', options: platforms, value: 'USV' },
        { id: 'job', label: 'Job', options: Object.values(jobs).map((j) => j.text), value: jobs.section.text },
      ],
      run: (s) => {
        const j = Object.values(jobs).find((j) => j.text === s.job)!
        return { say: `${s.platform}: ${j.why[String(s.platform)]}`, facts: [['Suits this job', s.platform === j.best ? 'Yes' : 'No']] }
      },
      ask: (n) => ({
        text: 'Choose a platform for each job.',
        items: [
          ...missions[n % 3].map(([text], i) => choose('m' + i, text, platforms)),
          choose('home', 'How does an AUV return a full data set from 60 m?', ['By radio while it is deep', 'It stores it and sends it after surfacing', 'Down its cable']),
        ],
      }),
      judge: (runs, a, n) => [
        ran(runs, 'You compared all three', () => platforms.every((p) => runs.some((r) => r.platform === p && r.job === jobs.section.text)), 'AUV, ROV and USV tried', 'Run each platform on the temperature job.'),
        ...missions[n % 3].map(([text, best], i) => picked(text, a, 'm' + i, best, 'Ask where the sensor has to be, and whether the data is needed live.')),
        picked('How the data gets home', a, 'home', 'It stores it and sends it after surfacing', 'An AUV has no cable, and radio does not reach 60 m.'),
      ],
      worked: (n) => ({
        runs: platforms.map((platform) => ({ platform, job: jobs.section.text })),
        answers: { ...Object.fromEntries(missions[n % 3].map(([, best], i) => ['m' + i, best])), home: 'It stores it and sends it after surfacing' },
      }),
    },
  },
  {
    id: 'masc-002',
    will: 'You’ll find the five parts of Nautilus you’ll use most.',
    matters: 'This matters because every command you write later moves one of them or reads from one.',
    minutes: '5–10',
    needs: ['f1'],
    success: 'You pick the right part for five jobs, without the names showing.',
    watch: 'As the AUV takes shape, which end carries the propeller? Where do you see the instruments?',
    after: 'The outline starts at the stern with the propeller and fins. Hull sections join, then the view turns to show the instruments underneath. Nautilus has a different instrument layout. Use the propeller to orient yourself before identifying the five parts.',
    explain: [
      'Nautilus is a tube 2 m long and 0.3 m across. The pressure housing is the sealed middle section. It keeps the batteries and computer dry and has to resist the water pressing in from all sides.',
      'The propeller is at the stern, which is the back. It pushes water backwards, so the vehicle goes forwards.',
      'The rudder is an upright fin just ahead of the propeller. It turns Nautilus left or right. The stern planes are flat fins at the same place. They tip the nose up or down. None of these fins does anything useful unless water is flowing past.',
      'The CTD is the main science sensor. The letters stand for conductivity, temperature and depth. It sits near the bow, the front, so it meets water that the vehicle has not stirred up.',
      'Port is left and starboard is right, looking forwards.',
    ],
    predict: {
      ask: 'Nautilus is stopped and you move the rudder fully across. What happens?',
      choices: [
        { text: 'It turns on the spot', why: 'The rudder works by deflecting moving water. With no flow there is almost no force.' },
        { text: 'Almost nothing', right: true, why: 'Yes. A fin needs water moving past it. You’ll test this soon.' },
        { text: 'It dives', why: 'Diving uses the flat stern planes, and they need flow as well.' },
      ],
    },
    steps: [
      'Press each part of the drawing and read what it does.',
      'Press Start the questions. The names are hidden. Choose the part for each job.',
      'Then open the 3D inspector and find the same five parts on the model.',
    ],
    hints: [
      'Front and back first. The bow is on the left of the drawing.',
      'The upright fin turns the vehicle left and right. The flat ones tip it up and down.',
      'From bow to stern: CTD, pressure housing, then the fins, then the propeller.',
    ],
    cause: { text: 'If you mixed up the two kinds of fin, think about which way each one pushes water. For what an AUV is, go back to', lesson: 'f1' },
    gained: 'You can now name the parts that your code will drive.',
    task: { kind: 'parts' },
  },
  {
    id: 'masc-003',
    will: 'You’ll load ballast into Nautilus and predict whether it rises or sinks.',
    matters: 'This matters because a vehicle that is far too light or too heavy wastes its battery fighting to stay level.',
    minutes: '5–10',
    needs: ['masc-002'],
    success: 'You have made it rise, sink and hover, and can predict the direction for a load you have not tried.',
    watch: 'Which face of the submerged box feels a stronger push?',
    after: 'The bottom feels the greater pressure. The upward force left after adding all the pushes is buoyancy. Keep that force fixed and try changing the ballast.',
    explain: [
      'Two forces act on a vehicle that is not moving. Gravity pulls it down with its weight. Buoyancy pushes it up with a force equal to the weight of the water it takes the place of.',
      'If the push up is bigger, it rises. If the weight is bigger, it sinks. If they match, it stays where it is. That is called neutral buoyancy.',
      'This test starts with 3 kg of spare lift. Ballast is extra weight, often lead. Add 1 kg and there are 2 kg of lift left. Add 5 kg and it is 2 kg too heavy.',
      'As soon as it moves, drag builds up and it settles to a steady speed instead of going faster and faster.',
      'Real AUVs are set slightly light, so they float up if everything fails. Nautilus keeps 0.18 kg of lift for that reason. Here water density is the same at every depth. In the sea it is not.',
    ],
    predict: {
      ask: 'Nautilus has 3 kg of spare lift. You add 4 kg of ballast and let go at 5 m. Which way does it start to move?',
      choices: [
        { text: 'Up', why: '3 kg of lift against 4 kg of ballast leaves it 1 kg too heavy.' },
        { text: 'Down', right: true, why: 'Yes. It is now 1 kg heavier than the water it displaces.' },
        { text: 'It hovers', why: 'It would hover with exactly 3 kg of ballast.' },
      ],
    },
    steps: [
      'Run with no ballast and read the depth chart. Down the page is deeper.',
      'Find a load that makes it sink and one that makes it hover.',
      'Answer the two questions about a different load, then submit.',
    ],
    hints: [
      'Take the ballast away from the spare lift. The sign of the answer gives the direction.',
      'It hovers when nothing is left over.',
      'If the lift is 2 kg and the ballast is 5 kg, it is 3 kg too heavy and sinks.',
    ],
    cause: { text: 'If the direction is backwards, you took the lift from the ballast. For the parts that hold air, go back to', lesson: 'masc-002' },
    gained: 'You can now trim Nautilus so it takes little effort to stay at depth.',
    task: {
      kind: 'rig',
      controls: [{ id: 'ballast', label: 'Ballast', min: 0, max: 6, step: 0.5, value: 0, unit: ' kg' }],
      plot: { x: 'Seconds', y: 'Height, m (0 is the surface)', lines: ['Nautilus'] },
      run: (s) => {
        const net = 3 - num(s.ballast)
        const rows = float(net)
        const end = rows.at(-1)![1]
        return {
          rows: rows.map(([t, d]) => [t, -d]),
          say: net === 0 ? 'It hovers at 5 m.' : `It ${net > 0 ? 'rises' : 'sinks'}, from 5 m to ${end === 0 ? 'the surface' : end === 10 ? 'the floor at 10 m' : fixed(end) + ' m'}.`,
          facts: [['Lift left over', fixed(net) + ' kg']],
        }
      },
      ask: (n) => ({
        text: `Another vehicle has ${signs[n % 5][0]} kg of spare lift. You add ${signs[n % 5][1]} kg of ballast.`,
        items: [choose('way', 'Which way does it start to move?', ['Up', 'Down', 'It hovers']), number('even', 'How much ballast would make it hover?', 'kg')],
      }),
      judge: (runs, a, n) => {
        const [lift, load] = signs[n % 5]
        return [
          ran(runs, 'You made it rise', (s) => num(s.ballast) < 3, 'done', 'Run with less than 3 kg of ballast.'),
          ran(runs, 'You made it sink', (s) => num(s.ballast) > 3, 'done', 'Run with more than 3 kg of ballast.'),
          ran(runs, 'You made it hover', (s) => num(s.ballast) === 3, 'done', 'Find the load that leaves no lift over.'),
          picked('Direction of the other vehicle', a, 'way', lift > load ? 'Up' : lift < load ? 'Down' : 'It hovers', 'Compare the ballast with the spare lift.'),
          check('Ballast to hover', near(a.even, lift, 0.05), given(a.even) + ' kg', 'It hovers when the ballast equals the spare lift.'),
        ]
      },
      worked: (n) => ({ runs: [{ ballast: 0 }, { ballast: 5 }, { ballast: 3 }], answers: { way: signs[n % 5][0] > signs[n % 5][1] ? 'Up' : signs[n % 5][0] < signs[n % 5][1] ? 'Down' : 'It hovers', even: signs[n % 5][0] } }),
    },
  },
  {
    id: 'masc-004',
    will: 'You’ll compare two thrust settings and see why Nautilus stops speeding up.',
    matters: 'This matters because going twice as fast costs far more than twice the thrust.',
    minutes: '5–10',
    needs: ['masc-003'],
    success: 'You can say which setting ends up faster, and predict the speed for four times the thrust.',
    watch: 'When the arrows become equal, does the skydiver stop moving or stop accelerating?',
    after: 'The skydiver keeps moving when air resistance balances weight. For Nautilus, turn the force diagram sideways. The propeller supplies thrust and the water resists motion. Compare the speeds at which drag balances two different thrust settings.',
    explain: [
      'Thrust is the push from the propeller, in newtons. Full thrust on Nautilus is 150 N. Drag is the water pushing back.',
      'At the start there is no drag, so all the thrust goes into speeding up. As speed rises, drag rises too. When drag equals thrust nothing is left over, and the speed stays steady. It has not run out of power. The two forces balance.',
      'For a vehicle this size, drag grows with the square of speed. Twice the speed meets four times the drag. Turn that round, and four times the thrust gives only twice the speed.',
      'In this model drag in newtons is 24 times speed squared. At 40% thrust, 60 N, the balance is at about 1.6 m/s. Check it: 24 × 1.58 × 1.58 is 60.',
      'A tiny particle creeping through water can experience drag proportional to speed. Our quadratic model describes Nautilus at survey speeds. Compare both predictions when you double the speed.',
    ],
    equation: ['v=\\sqrt{\\frac{T}{24}}', 'Steady speed v in metres per second equals the square root of thrust T in newtons divided by 24.'],
    predict: {
      ask: 'At 20% thrust Nautilus settles at 1.1 m/s. About how fast will it go at 80%?',
      choices: [
        { text: '4.5 m/s', why: 'That assumes speed grows in step with thrust. Drag grows faster than speed.' },
        { text: '2.2 m/s', right: true, why: 'Yes. Four times the thrust gives twice the speed.' },
        { text: '1.1 m/s', why: 'More thrust does make it faster, just less than you might hope.' },
      ],
    },
    steps: [
      'Run with the two settings given. Look at where each line goes flat.',
      'Set the second one to four times the first and compare the steady speeds.',
      'Answer the questions, then submit.',
    ],
    hints: [
      'Compare the flat parts of the lines, not the steep parts.',
      'Drag goes up with speed times speed. So what number, times itself, makes four?',
      'Four times the thrust gives twice the steady speed.',
    ],
    cause: { text: 'If your speed is four times too big, you treated drag as growing in step with speed. For balanced forces, go back to', lesson: 'masc-003' },
    gained: 'You can now pick a speed for Nautilus and know what it costs in thrust.',
    task: {
      kind: 'rig',
      controls: [
        { id: 'a', label: 'First thrust', min: 10, max: 100, step: 5, value: 30, unit: '%' },
        { id: 'b', label: 'Second thrust', min: 10, max: 100, step: 5, value: 50, unit: '%' },
      ],
      plot: { x: 'Seconds', y: 'Speed, m/s', lines: ['First', 'Second'] },
      run: (s) => {
        const [a, b] = [drive(num(s.a) / 100), drive(num(s.b) / 100)]
        return { rows: a.map(([t, v], i) => [t, v, b[i][1]]), say: `After 60 s the first runs at ${fixed(a.at(-1)![1], 2)} m/s and the second at ${fixed(b.at(-1)![1], 2)} m/s.` }
      },
      ask: (n) => ({
        text: `At ${pairs[n % 5]}% thrust Nautilus settles at ${fixed(steady(pairs[n % 5] / 100), 2)} m/s.`,
        items: [number('fast', `What speed does it settle at with ${pairs[n % 5] * 4}% thrust?`, 'm/s'), choose('balance', 'At a steady speed, thrust is', ['more than drag', 'equal to drag', 'less than drag'])],
      }),
      judge: (runs, a, n) => [
        ran(runs, 'You compared two settings', (s) => num(s.a) !== num(s.b), 'done', 'Run with two different thrusts.'),
        ran(runs, 'You tried four times the thrust', (s) => num(s.b) === 4 * num(s.a) || num(s.a) === 4 * num(s.b), 'done', 'Set one thrust to four times the other, such as 20% and 80%.'),
        check('Steady speed at four times the thrust', near(a.fast, 2 * steady(pairs[n % 5] / 100), 0.08), given(a.fast) + ' m/s', 'Four times the thrust gives twice the speed.'),
        picked('Forces at a steady speed', a, 'balance', 'equal to drag', 'If thrust were larger it would still be speeding up.'),
      ],
      worked: (n) => ({ runs: [{ a: 20, b: 80 }], answers: { fast: fixed(2 * steady(pairs[n % 5] / 100), 2), balance: 'equal to drag' } }),
    },
  },
  {
    id: 'masc-005',
    will: 'You’ll give Nautilus the same rudder command at rest and while moving.',
    matters: 'This matters because a slow vehicle hardly steers, and a current can carry it where it likes.',
    minutes: '5–10',
    needs: ['masc-002', 'masc-004'],
    success: 'You have seen the rudder do nothing at rest, and can say how much stronger it gets with speed.',
    watch: 'What does the rudder do to the water, and what pushes the ship sideways?',
    after: 'The video shows a ship’s rudder. Nautilus has the same kind of fin, and two more lying flat to change its pitch.',
    explain: [
      'A rudder is a fin that swings. While water flows past, an angled fin turns some of it aside. That makes the pressure higher on one side than the other, and the stern is pushed sideways. So the vehicle turns.',
      'Take away the flow and there is nothing to turn aside. At rest, full rudder does almost nothing.',
      'The force grows with the square of speed. At twice the speed the same angle gives about four times the turning force. This model follows that rule up to about 1.3 m/s, where the turn rate reaches its limit.',
      'On Nautilus the command goes from −1 to 1. Positive turns to starboard, which is right, and the heading goes up. Negative turns to port.',
      'That is why a survey is planned with a minimum speed. Slow right down and you lose steering before you lose anything else.',
    ],
    predict: {
      ask: 'Nautilus is stopped. You command full starboard rudder for 10 seconds. How far does it turn?',
      choices: [
        { text: 'A full circle', why: 'That is possible at speed. At rest there is no water moving past the fin.' },
        { text: 'About 90°', why: 'The fin needs moving water to push against.' },
        { text: 'It does not turn', right: true, why: 'Yes. No flow, no force.' },
      ],
    },
    steps: [
      'Run with speed 0 and the rudder fully across.',
      'Keep the same rudder, set a speed of 0.6 m/s and run again. Then double the speed.',
      'Answer the questions, then submit.',
    ],
    hints: [
      'The command is the same each time. Only the flow over the fin changes.',
      'Work out how many times faster it is going, then multiply that number by itself.',
      'Three times the speed gives nine times the turning force.',
    ],
    cause: { text: 'If you answered 2 for double the speed, remember that this force grows with speed squared, as drag did in', lesson: 'masc-004' },
    gained: 'You know the slowest Nautilus can go and still steer.',
    task: {
      kind: 'rig',
      controls: [
        { id: 'speed', label: 'Speed', min: 0, max: 1.2, step: 0.1, value: 0, unit: ' m/s' },
        { id: 'rudder', label: 'Rudder command', min: -1, max: 1, step: 0.1, value: 1 },
      ],
      plot: { x: 'Seconds', y: 'Heading change, °', lines: ['Nautilus'] },
      run: (s) => {
        const rows = turn(num(s.speed), num(s.rudder))
        const by = rows.at(-1)![1]
        return { rows, say: Math.abs(by) < 0.5 ? 'It does not turn.' : `It turns ${fixed(Math.abs(by), 0)}° to ${by > 0 ? 'starboard' : 'port'} in 10 s.` }
      },
      ask: (n) => ({
        text: 'The rudder is held at the same angle.',
        items: [
          number('times', `How many times stronger is the turn at ${speeds[n % 5][1]} m/s than at ${speeds[n % 5][0]} m/s?`, 'times'),
          choose('rest', 'With full rudder and no speed, Nautilus', ['turns slowly', 'does not turn', 'turns the other way']),
          choose('sign', 'A rudder command of −0.5 while moving turns it', ['to port', 'to starboard']),
        ],
      }),
      judge: (runs, a, n) => {
        const [slow, fast] = speeds[n % 5]
        const still = runs.filter((s) => num(s.speed) === 0 && num(s.rudder) !== 0)
        return [
          ran(runs, 'You tried the rudder at rest', () => still.length > 0, 'done', 'Run with speed 0 and the rudder across.'),
          ran(runs, 'You tried the same rudder while moving', (s) => num(s.speed) > 0 && still.some((r) => r.rudder === s.rudder), 'done', 'Change only the speed and run again.'),
          check('How the turn grows with speed', near(a.times, (fast / slow) ** 2, 0.3), given(a.times) + ' times', 'Divide the two speeds, then multiply the answer by itself.'),
          picked('Rudder at rest', a, 'rest', 'does not turn', 'Look at your run with speed 0.'),
          picked('Direction of a negative command', a, 'sign', 'to port', 'Positive is starboard. Try a negative command in the tank.'),
        ]
      },
      worked: (n) => ({ runs: [{ speed: 0, rudder: 1 }, { speed: 0.6, rudder: 1 }], answers: { times: fixed((speeds[n % 5][1] / speeds[n % 5][0]) ** 2), rest: 'does not turn', sign: 'to port' } }),
    },
  },
  {
    id: 'f2',
    will: 'You’ll follow one compass reading through Nautilus and back to the next reading.',
    matters: 'This matters because everything Nautilus does is this loop, run 20 times a second.',
    minutes: '5–10',
    needs: ['masc-005'],
    success: 'You work out the error, the rudder command and which way the heading moves, for a case you have not seen.',
    watch: 'Which part of the loop turns an observation into a choice?',
    after: 'A program specifies the rules in advance. The choice it makes on a dive still depends on the measurements. Try changing just the sensor value.',
    explain: [
      'The loop has three parts. Sense: the compass gives a heading. Decide: the program compares it with the heading you asked for. Act: the rudder moves. Then the vehicle turns, the compass gives a new reading, and it all happens again.',
      'The difference is called the error. Error is commanded minus measured. If you asked for 90° and the compass says 70°, the error is 20°.',
      'The controller multiplies the error by a number called the gain. With a gain of 0.02, an error of 20° gives a rudder command of 0.4. That is less than halfway across, to starboard.',
      'Commands cannot go past 1 or −1. If the sum gives 2, the rudder goes to 1 and stays there. This is called saturation.',
      'You have used loops like this. Automatic gain control in a receiver measures its output and corrects its input. A vehicle is slower to respond, because it has mass and the water has to push it round.',
    ],
    equation: ['r=K(h_{\\rm command}-h_{\\rm measured})', 'Rudder r equals gain K times the commanded heading minus the measured heading, kept between minus 1 and 1.'],
    predict: {
      ask: 'You command 90° and the compass reads 110°. What should the rudder do?',
      choices: [
        { text: 'Turn to starboard', why: 'Starboard makes the heading bigger, and it is already past 90°.' },
        { text: 'Turn to port', right: true, why: 'Yes. The error is −20°, so the command is negative.' },
        { text: 'Stay centred', why: 'That is right only when the error is zero.' },
      ],
    },
    steps: [
      'Run with the values given. Read the chain from compass to rudder to next heading.',
      'Set the measured heading past the command and run again. See what happens to the sign.',
      'Work out the chain for the new case below, then submit.',
    ],
    hints: [
      'Do one step at a time. Error first, then multiply by the gain.',
      'Keep the sign of the error. It tells the rudder which way to go.',
      'If the multiplication gives more than 1, the command is 1. If it gives less than −1, it is −1.',
    ],
    cause: { text: 'If the sign is wrong, you took the command from the measurement. For which way a command turns Nautilus, go back to', lesson: 'masc-005' },
    gained: 'You can now explain every rudder movement Nautilus makes.',
    task: {
      kind: 'rig',
      controls: [
        { id: 'command', label: 'Commanded heading', min: 30, max: 330, step: 5, value: 90, unit: '°' },
        { id: 'measured', label: 'Compass reading', min: 30, max: 330, step: 5, value: 70, unit: '°' },
        { id: 'gain', label: 'Gain', min: 0.01, max: 0.05, step: 0.01, value: 0.02 },
      ],
      plot: { x: 'Seconds', y: 'Heading, °', lines: ['Nautilus'] },
      run: (s) => {
        const t = trace(num(s.command), num(s.measured), num(s.gain))
        return {
          rows: t.rows,
          say: `One second later the compass reads ${fixed(t.next)}°.`,
          facts: [['Sense', `${s.measured}°`], ['Error', `${fixed(t.error)}°`], ['Rudder command', String(fixed(t.rudder, 2))]],
        }
      },
      ask: (n) => {
        const [c, m, k] = loops[n % 5]
        return {
          text: `The command is ${c}°, the compass reads ${m}° and the gain is ${k}.`,
          items: [number('error', 'Error', '°'), number('rudder', 'Rudder command'), choose('next', 'The next heading will be', ['higher', 'lower', 'the same'])],
        }
      },
      judge: (runs, a, n) => {
        const [c, m, k] = loops[n % 5]
        const t = trace(c, m, k)
        return [
          ran(runs, 'You ran a turn to starboard', (s) => num(s.command) > num(s.measured), 'done', 'Run with the compass below the command.'),
          ran(runs, 'You ran a turn to port', (s) => num(s.command) < num(s.measured), 'done', 'Run with the compass above the command.'),
          check('The error', near(a.error, t.error, 0.01), given(a.error) + '°', 'Commanded minus measured. Keep the sign.'),
          check('The rudder command', near(a.rudder, t.rudder, 0.011), given(a.rudder), Math.abs(k * t.error) > 1 ? 'Multiply by the gain, then remember the limit of 1.' : 'Multiply the error by the gain.'),
          picked('The next heading', a, 'next', t.error > 0 ? 'higher' : 'lower', 'A positive command turns to starboard, and the heading goes up.'),
        ]
      },
      worked: (n) => {
        const t = trace(loops[n % 5][0], loops[n % 5][1], loops[n % 5][2])
        return { runs: [{ command: 90, measured: 70, gain: 0.02 }, { command: 90, measured: 110, gain: 0.02 }], answers: { error: t.error, rudder: fixed(t.rudder, 2), next: t.error > 0 ? 'higher' : 'lower' } }
      },
    },
  },
  {
    id: 'masc-007',
    will: 'You’ll dive Nautilus and see which measurements and links it loses.',
    matters: 'This matters because underwater it has to work without the two things most robots rely on, GPS and radio.',
    minutes: '5–10',
    needs: ['f1', 'f2'],
    success: 'You can say what still works at a given depth, and how Nautilus reports from there.',
    watch: 'When a hull is submerged, which part of the vehicle must reach the air to receive a GPS fix?',
    after: 'The antenna can reach the air even while the hull is submerged. GPS provides a position. Sending that position to shore needs a separate link. Decide which link Nautilus can use at each depth.',
    explain: [
      'Water soaks up radio waves. At the frequency Wi-Fi uses, a signal fades out within centimetres, and salt makes it worse. GPS signals from satellites are fainter still, so they stop at the surface.',
      'That means Nautilus gets a position fix only when it is up. Once it dives, it has to work out where it is from its speed, heading and time. The estimate slowly drifts away from the truth.',
      'Sensors on the hull are not affected. Pressure gives depth, and the CTD gives temperature, as long as the sensor is in the water. Those readings are stored on board.',
      'Sound does travel well in water. An acoustic modem sends short messages for kilometres, slowly. It needs to be properly under the surface, where waves and bubbles do not get in the way.',
      'So there is a trade. At the surface you get position and fast data. Below it you get the measurements you came for.',
    ],
    predict: {
      ask: 'Nautilus is at 10 m. Which of these still works?',
      choices: [
        { text: 'GPS', why: 'Satellite signals do not reach below the surface.' },
        { text: 'Depth from pressure', right: true, why: 'Yes. The sensor is on the hull, so it needs no signal from outside.' },
        { text: 'Wi-Fi to the boat', why: 'Radio at that frequency fades out within centimetres of water.' },
      ],
    },
    steps: [
      'Run at the surface and read the list.',
      'Run at 1 m, then deeper. Note what changes and what does not.',
      'Answer for the depth below, then submit.',
    ],
    hints: [
      'Ask whether the measurement needs a signal from outside the water.',
      'Sensors bolted to the hull do not care how deep they are, within their limits.',
      'At depth, GPS and radio are gone. Pressure, temperature and the acoustic modem still work.',
    ],
    cause: { text: 'If you chose radio at depth, remember why an AUV stores its data. Go back to', lesson: 'f1' },
    gained: 'You know what Nautilus can and cannot tell you while it is under water.',
    task: {
      kind: 'rig',
      controls: [{ id: 'depth', label: 'Depth', min: 0, max: 20, step: 1, value: 0, unit: ' m' }],
      run: (s) => {
        const d = num(s.depth)
        const on = links.filter(([, works]) => works(d))
        return { say: `At ${d} m, ${on.length} of ${links.length} are available.`, facts: links.map(([name, works, why]) => [name, (works(d) ? 'Available. ' : 'Not available. ') + why]) }
      },
      ask: (n) => ({
        text: `Nautilus is at ${dives[n % 5]} m.`,
        items: [
          ...links.slice(0, 4).map(([name], i) => choose('l' + i, name, ['Available', 'Not available'])),
          choose('tell', 'How can it send a short message now?', ['Wi-Fi', 'Acoustic modem', 'GPS']),
        ],
      }),
      judge: (runs, a, n) => [
        ran(runs, 'You checked at the surface', (s) => num(s.depth) === 0, 'done', 'Run at 0 m.'),
        ran(runs, 'You checked under water', (s) => num(s.depth) > 0, 'done', 'Run at any depth below the surface.'),
        ...links.slice(0, 4).map(([name, works, why], i) => picked(name, a, 'l' + i, works(dives[n % 5]) ? 'Available' : 'Not available', why)),
        picked('Sending a message from depth', a, 'tell', 'Acoustic modem', 'Sound is the only one of these that carries through water.'),
      ],
      worked: (n) => ({ runs: [{ depth: 0 }, { depth: 10 }], answers: { ...Object.fromEntries(links.slice(0, 4).map(([, works], i) => ['l' + i, works(dives[n % 5]) ? 'Available' : 'Not available'])), tell: 'Acoustic modem' } }),
    },
  },
  {
    id: 'masc-008',
    will: 'You’ll choose how long Nautilus can survey and still get home with energy to spare.',
    matters: 'This matters because a vehicle that runs flat on the way back may never be found.',
    minutes: '10–15',
    needs: ['masc-004'],
    success: 'You have found a survey that is too long, one that is safe, and worked out the limit for another mission.',
    watch: 'All three battery packs are rated at 100 amp-hours. Which other number on the label changes how much energy they store?',
    after: 'Amp-hours measure charge. Multiply by nominal voltage to estimate energy. At 12 V, 100 Ah gives 1,200 Wh. At 24 V it gives 2,400 Wh. Nautilus starts with a smaller energy budget. Set aside the return trip and a reserve before spending any of it on surveying.',
    explain: [
      'Power is how fast energy is used, in watts. Energy is the amount used, in watt-hours, Wh. A 120 W load for 2 hours uses 240 Wh.',
      'The battery has to cover three things. The trip out and back, the survey, and a reserve you never plan to touch. The reserve is for currents, a missed pick-up or a battery that is colder and weaker than you expected.',
      'Work backwards. Say the battery holds 600 Wh and the reserve is 30%, which is 180 Wh. That leaves 420 Wh. The trips take an hour in all at 120 W, so take away 120. There are 300 Wh left for the survey. At 120 W that is 2.5 hours.',
      'Going right up to the limit is allowed by this sum. In practice, leave a bit more, since a current against you on the way home costs extra.',
    ],
    equation: ['t=\\frac{B(1-r)-E_{\\rm travel}}{P}', 'Survey time t equals battery energy B times one minus the reserve fraction r, minus the travel energy, all divided by survey power P.'],
    predict: {
      ask: 'The battery holds 600 Wh. You plan for a 30% reserve. How much energy can the whole mission use?',
      choices: [
        { text: '600 Wh', why: 'That leaves nothing for a current or a late pick-up.' },
        { text: '180 Wh', why: 'That is the reserve itself, the part you keep.' },
        { text: '420 Wh', right: true, why: 'Yes. 70% of 600 is 420, for the trips and the survey together.' },
      ],
    },
    steps: [
      'Run with a 3.5 hour survey. Look at where the line ends compared with the reserve.',
      'Find a survey time that gets home above the reserve.',
      'Work out the longest safe survey for the new mission, then submit. Do not cut it by more than 15%.',
    ],
    hints: [
      'Take the reserve off the battery first.',
      'Then take off the energy for travelling. What is left is for the survey.',
      'Divide what is left by the survey power in watts. The answer is in hours.',
    ],
    cause: { text: 'If your answer is too long, check that you took away both the reserve and the travel. For why speed costs power, go back to', lesson: 'masc-004' },
    gained: 'You can now plan a mission that Nautilus will come back from.',
    task: {
      kind: 'rig',
      controls: [{ id: 'hours', label: 'Survey time', min: 0.5, max: 4, step: 0.1, value: 3.5, unit: ' h' }],
      plot: { x: 'Hours', y: 'Battery, %', lines: ['Battery', 'Reserve'] },
      run: (s) => {
        const o = outing(num(s.hours))
        return {
          rows: o.rows,
          say: o.left <= 0 ? 'The battery is flat before Nautilus gets home.' : `It gets home with ${fixed(o.left, 0)}% left. ${o.left + 1e-9 >= 30 ? 'The reserve is untouched.' : 'That breaks into the 30% reserve.'}`,
          facts: [['Battery', '600 Wh'], ['Survey', '120 W'], ['Travel', '1 h in all, 120 W']],
        }
      },
      ask: (n) => {
        const t = trips[(n + 1) % 5]
        return {
          text: `Battery ${t.battery} Wh, reserve ${t.reserve}%. Travel takes ${t.transit} h in all at ${t.move} W. The survey uses ${t.survey} W.`,
          items: [number('hours', 'Longest safe survey', 'hours')],
        }
      },
      judge: (runs, a, n) => {
        const most = longest(trips[(n + 1) % 5])
        return [
          ran(runs, 'You saw a survey that was too long', (s) => outing(num(s.hours)).left + 1e-9 < 30, 'done', 'Run a survey that ends below the reserve.'),
          ran(runs, 'You found a safe one', (s) => outing(num(s.hours)).left + 1e-9 >= 30, 'done', 'Shorten the survey until it gets home with 30% or more.'),
          check('It keeps the reserve', num(a.hours) > 0 && num(a.hours) <= most + 0.02, given(a.hours) + ' h', 'Take the reserve and the travel away before you divide.'),
          check('It uses the time available', num(a.hours) >= most * 0.85, given(a.hours) + ' h', 'This leaves a lot of survey undone. Work out the limit again.'),
        ]
      },
      worked: (n) => ({ runs: [{ hours: 3.5 }, { hours: 2.5 }], answers: { hours: fixed(longest(trips[(n + 1) % 5]) - 0.005, 2) } }),
    },
  },
  {
    id: 'masc-009',
    will: 'You’ll put the phases of a mission in order and decide what moves Nautilus from one to the next.',
    matters: 'This matters because Nautilus has nobody to ask once it is under water.',
    minutes: '5–10',
    needs: ['masc-007', 'masc-008'],
    success: 'The mission runs through all five phases, and you know which event ends each one.',
    watch: 'Which two links disappear when the submarine has to proceed on its own?',
    after: 'Without radio or GPS, the next transition has to be decided on board. Its mission is a list of steps, and so is yours. You’ll decide what ends each one.',
    explain: [
      'A mission is split into phases, and Nautilus is always in exactly one of them. Launch: it is in the water and runs its checks. Transit: it travels to the site. Sample: it surveys. Return: it comes home. Recovery: it is on the surface, waiting to be lifted out.',
      'A phase ends when something happens, not when someone says so. Arriving at the site ends Transit. Storing the last sample ends Sample. These events have to be things Nautilus can measure for itself.',
      'Some events cut a phase short. If the battery falls to its reserve during Sample, it goes straight to Return with whatever it has. It does not finish the survey first.',
      'A protocol works the same way. A connection is opening, open or closing, and each message moves it to an allowed next state. Anything else is an error.',
      'Later you’ll write this as a switch in C++.',
    ],
    predict: {
      ask: 'Nautilus is sampling and the battery falls to its reserve. There are two samples to go. What should it do?',
      choices: [
        { text: 'Finish the two samples, then return', why: 'That uses the energy it needs to get home.' },
        { text: 'Go to Return now', right: true, why: 'Yes. The reserve is for the trip home, and a partial survey is better than a lost vehicle.' },
        { text: 'Go to Recovery', why: 'It is still at the site. It has to travel back first.' },
      ],
    },
    steps: [
      'Run the order given. It stops at the first phase that is not allowed.',
      'Fix one phase at a time until the mission reaches Recovery.',
      'Say what each event leads to, then submit.',
    ],
    hints: [
      'Where is Nautilus at the end of each phase? The next one has to start there.',
      'Everything before sampling gets it to the site. Everything after gets it home.',
      'Launch, Transit, Sample, Return, Recovery.',
    ],
    cause: { text: 'If the low battery led to the wrong place, think about what the reserve is for. Go back to', lesson: 'masc-008' },
    gained: 'Nautilus now has a mission plan that always ends with it back at the boat.',
    task: {
      kind: 'rig',
      controls: ['Launch', 'Sample', 'Transit', 'Recovery', 'Return'].map((value, i) => ({ id: 'p' + i, label: `Phase ${i + 1}`, options: phases, value })),
      run: (s) => {
        const bad = wrongStep(s)
        return {
          say: bad < 0 ? 'Mission complete. Nautilus is back on the boat.' : `Stopped at phase ${bad + 1}, ${order(s)[bad]}. ${blocked[order(s)[bad]]}`,
          facts: order(s).map((p, i) => [`${i + 1}. ${p}`, bad < 0 || i < bad ? 'Done' : i === bad ? 'Not allowed here' : 'Not reached']),
        }
      },
      ask: (n) => ({ text: 'Which phase does each event lead to?', items: [0, 2, 4].map((k) => choose('e' + k, events[(n + k) % 5][0], phases)) }),
      judge: (runs, a, n) => [
        ran(runs, 'The mission runs to the end', (s) => wrongStep(s) < 0, 'done', 'Fix the phase where it stopped, then run again.'),
        ...[0, 2, 4].map((k) => picked(events[(n + k) % 5][0], a, 'e' + k, events[(n + k) % 5][1], 'Think about where Nautilus is and what it has to do next.')),
      ],
      worked: (n) => ({ runs: [Object.fromEntries(phases.map((p, i) => ['p' + i, p]))], answers: Object.fromEntries([0, 2, 4].map((k) => ['e' + k, events[(n + k) % 5][1]])) }),
    },
  },
  {
    id: 'masc-010',
    will: 'You’ll pilot Nautilus through two underwater gates and back to the surface.',
    matters: 'This matters because steering by hand shows you what your controller will have to do.',
    minutes: '10–15',
    needs: ['masc-005', 'masc-009'],
    success: 'You pass both gates in order, surface, and save a replay that carries the ID MASC-01.',
    watch: 'How does the pilot make the ROV move up or down?',
    after: 'The left control turns the nose or moves the vehicle forward. The right control changes pitch. In the tank, combine thrust and pitch to pass through each gate. Level out before the next one.',
    explain: [
      'You give one command at a time, and it holds for 2 seconds. Nautilus moves at a steady 1 m/s. You can turn to port or starboard, and tip the nose down or up.',
      'Nothing happens at once. The rudder takes a moment to move, then the vehicle takes about a second to start turning, and it carries on a little after you stop. So turn early, and straighten up before you are lined up.',
      'The chart has two views. One looks down from above. The other looks from the side, so you can see depth. A gate counts only if you go through at the right place and the right depth.',
      'The replay saves your commands along with the vehicle ID and the track. Anyone can run the same commands and get the same path, because the model has no luck in it. That is how you’ll prove later results.',
      'There is no current here. Later there will be.',
    ],
    predict: {
      ask: 'You are turning to starboard and your nose now points at the gate. What should you do?',
      choices: [
        { text: 'Keep turning until you are through', why: 'You would swing past the gate. It carries on turning for a moment even after you stop.' },
        { text: 'Straighten up now', why: 'Close, but it keeps turning for about a second after you centre the rudder.' },
        { text: 'You should have straightened up a little earlier', right: true, why: 'Yes. The vehicle lags behind the command, so act early.' },
      ],
    },
    steps: [
      'Give a few commands and watch both views. Press Start again whenever you like.',
      'Go through gate 1, then gate 2. Both are marked with their depth.',
      'Come up until the depth is under 0.5 m.',
      'Save the replay, then submit.',
    ],
    hints: [
      'Get down to 4 m first, while you go straight. Then deal with the turn.',
      'One Dive command tips the nose, and it comes level again on its own when you choose Level.',
      'If you miss a gate, start again. Short corrections work better than long ones.',
    ],
    cause: { text: 'If you swing from side to side, you are correcting too late. For how the rudder behaves, go back to', lesson: 'masc-005' },
    gained: 'Nautilus has finished its first mission, and you have the replay to prove it.',
    task: { kind: 'pilot' },
  },
]
/** The pilot model. One command lasts two seconds. */
export type Order = { rudder: number; planes: number }
export type Spot = { t: number; east: number; north: number; depth: number; heading: number; pitch: number }
export const gates = [
  { east: 14, north: 0, depth: 4 },
  { east: 26, north: -8, depth: 4 },
]
export function pilot(orders: Order[]): Spot[] {
  const s = { t: 0, east: 0, north: 0, depth: 0, heading: 90, pitch: 0 }
  let [rate, fin, plane] = [0, 0, 0]
  const path: Spot[] = [{ ...s }]
  for (const o of orders)
    for (let i = 0; i < 40; i++) {
      fin += (0.05 * (o.rudder - fin)) / 0.18
      plane += (0.05 * (o.planes - plane)) / 0.22
      rate += (0.05 * (15 * fin - rate)) / 0.78
      s.heading += 0.05 * rate
      s.pitch += 0.05 * (25 * plane - s.pitch)
      const [h, p] = [(s.heading * Math.PI) / 180, (s.pitch * Math.PI) / 180]
      s.east += 0.05 * Math.cos(p) * Math.sin(h)
      s.north += 0.05 * Math.cos(p) * Math.cos(h)
      s.depth = Math.min(8, Math.max(0, s.depth - 0.05 * Math.sin(p)))
      s.t += 0.05
      if (i % 4 === 3) path.push({ ...s })
    }
  return path
}
/** Which gates were passed, in order, and when. Within 2 m across and 1.5 m of its depth. */
export function passed(path: Spot[]) {
  const times: number[] = []
  for (const p of path) {
    const g = gates[times.length]
    if (g && Math.hypot(p.east - g.east, p.north - g.north) < 2 && Math.abs(p.depth - g.depth) < 1.5) times.push(p.t)
  }
  return times
}
export type Replay = { vehicle: string; mission: string; orders: Order[]; path: Spot[] }
export const replay = (orders: Order[]): Replay => ({ vehicle: 'MASC-01', mission: 'First tank mission', orders, path: pilot(orders) })
export function flown(orders: Order[], saved: Replay | undefined): Check[] {
  const path = pilot(orders)
  const times = passed(path)
  const last = path.at(-1)!
  const same = !!saved && saved.orders.length === orders.length && JSON.stringify(pilot(saved.orders).at(-1)) === JSON.stringify(last)
  return [
    check('Gate 1', times.length > 0, times.length > 0 ? `passed at ${fixed(times[0], 0)} s` : 'not passed', 'Go through its centre within 2 m, at about 4 m deep.'),
    check('Gate 2', times.length > 1, times.length > 1 ? `passed at ${fixed(times[1], 0)} s` : 'not passed', 'Pass gate 1 first, then turn for gate 2 at the same depth.'),
    check('Back at the surface', times.length > 1 && last.depth < 0.5, fixed(last.depth) + ' m deep', 'After the second gate, choose Rise until the depth is under 0.5 m.'),
    check('Replay saved', same, same ? `vehicle ${saved!.vehicle}, ${saved!.orders.length} commands` : 'no replay of this run', 'Press Save replay after your last command.'),
  ]
}
export const partList: [string, string, string, string][] = [
  ['CTD', 'Small sensor at the bow', 'Measures conductivity, temperature and depth in water the vehicle has not disturbed.', 'Measures the water'],
  ['Pressure housing', 'Long sealed tube in the middle', 'Keeps the batteries and computer dry against the pressure outside.', 'Keeps the electronics dry'],
  ['Rudder', 'Upright fin near the stern', 'Turns the vehicle to port or starboard when water flows past.', 'Turns it left and right'],
  ['Stern planes', 'Flat fin near the stern', 'Tips the nose up or down when water flows past.', 'Tips the nose up and down'],
  ['Propeller', 'Blades at the very back', 'Pushes water backwards, so the vehicle moves forwards.', 'Pushes it forwards'],
]
export type { Trial }
