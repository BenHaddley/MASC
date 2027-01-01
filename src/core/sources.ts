import type { Row } from './rows.ts'
const ocw = 'https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/pages/'
const mit = 'https://oceanai.mit.edu/2.680/'
const webinars = 'https://dosits.org/decision-makers/webinar-series/'
export const references = {
  calendar: [
    'MIT 2.S998 · 2012 calendar',
    ocw + 'calendar/',
    'The session number links the original lecture and laboratory even where handout numbers differ.',
  ],
  labs: [
    'MIT 2.S998 · 2012 lab index',
    ocw + 'labs/',
    'Follow the handout and update links for the original assignments. Session 1 has no handout.',
  ],
  modern: [
    'MIT 2.680 · Spring 2026',
    mit,
    'Compare the current sequence of software development, simulation and field work with the 2012 activities.',
  ],
  moos: [
    'MIT 2.680 · Lab 2, Introduction to MOOS',
    mit + 'pmwiki/pmwiki.php?n=Lab.ClassIntroMOOS',
    'Follow a named variable from the database through uXMS, uPokeDB and pAntler. The course runs a local simulation of this exchange.',
  ],
  helm: [
    'MOOS-IvP manual · MOOS overview',
    'https://oceanai.mit.edu/ivpman/chap/moos_overview/',
    'Trace registrations and mail before enabling helm commands. MASC emulates the database and behaviours.',
  ],
  native: [
    'MOOS-IvP · native source snapshot',
    'https://github.com/moos-ivp/moos-ivp/tree/23ba658a1c0e5ca731a7f1653deadbc1eb523cff',
    'The optional native lab uses a separate installation. Browser processes have no network connection to a vehicle.',
  ],
  rescue: [
    'MIT 2.680 · Spring 2026, Lab 13',
    mit + 'pdfs/lab_class_13_rescue_pt1.pdf',
    'Visit known contacts, allocate each once and compare route cost. MASC uses recoverable instrument packages in a virtual field.',
  ],
  auvc: [
    'AUVC · 2026 introduction',
    'https://blksail-edu.github.io/docs/intro',
    'Use the underwater platform to motivate sensing, Python and ROS 2. Hardware installation is separate.',
  ],
  archive: [
    'AUVC · 2024 archive',
    'https://blksail-edu.github.io/docs/2024/intro',
    'Compare the earlier Python and C++ teaching sequence. Keep version-specific setup with its own vehicle.',
  ],
  syntax: [
    'Bro Code · C++ course',
    'https://www.youtube.com/watch?v=-TkoO8Z07hI',
    'Use the syntax explanation with the short marine programming task. This full course is optional.',
  ],
  shell: [
    'MIT Missing Semester · The Shell, 2020',
    'https://missing.csail.mit.edu/2020/course-shell/',
    'Follow arguments, paths and redirection in the simulated terminal. Its files stay inside this project.',
  ],
  workflow: [
    'MIT Missing Semester · Git, 2020',
    'https://missing.csail.mit.edu/2020/version-control/',
    'Compare working files, commits and history. The browser models a limited Git workflow.',
  ],
  control: [
    'MIT 6.832 · Spring 2022',
    'https://underactuated.mit.edu/Spring2022/',
    'Test how a disturbance changes motion before tackling stability and optimisation.',
  ],
  notes: [
    'Underactuated Robotics · online notes',
    'https://underactuated.mit.edu/',
    'Use the dynamics and feedback chapters for the theory behind reduced-order experiments.',
  ],
  model: [
    'Fossen · Marine craft model',
    'https://www.fossen.biz/html/marineCraftModel.html',
    'Keep body velocities separate from Earth-fixed positions and identify the forces in each balance.',
  ],
  python: [
    'Fossen · Python Vehicle Simulator, 2021 book supplement',
    'https://github.com/cybergalactic/PythonVehicleSimulator/tree/85a47da8d861f715e217d1803539b8eb7fcfe5b6',
    'Use the pinned REMUS example to compare equations and integration under matching inputs. Nautilus is a fictional teaching vehicle.',
  ],
  mss: [
    'NTNU · Marine Systems Simulator',
    'https://www.fossen.biz/MSS/',
    'Compare the reference craft and guidance examples. MATLAB or Octave is separate from the browser lab.',
  ],
  ros: [
    'ROS 2 Jazzy · Understanding topics',
    'https://docs.ros.org/en/jazzy/Tutorials/Beginner-CLI-Tools/Understanding-ROS2-Topics/Understanding-ROS2-Topics.html',
    'Check names and types with ros2 topic list -t. The local teaching API emulates topics and simulation time. It does not run DDS.',
  ],
  sound: [
    'DOSITS · Science of Sound',
    'https://dosits.org/science/',
    'Compare sound speed, signal travel time, level and spreading. The model states which variables are held fixed.',
  ],
  year25: [
    'DOSITS · 2025 webinar archive',
    webinars + '2025-webinar-series/',
    'Look for how instruments measure sound and how field conditions limit interpretation.',
  ],
  year26: [
    'DOSITS · 2026 webinar archive',
    webinars + '2026-webinar-series/',
    'Use the available sessions as field context for acoustic sensing and environmental noise.',
  ],
  goby: [
    'Goby 3 · project documentation',
    'https://gobysoft.org/doc/3.0/',
    'Relate compact messages and link scheduling to underwater autonomy. MASC simulates the channel and data formats.',
  ],
  river: [
    'MIT 2.S998 · field exercises',
    ocw + 'labs/',
    'Compare simulated front estimation with the Charles River work. The browser uses synthetic observations.',
  ],
} as const
type Key = keyof typeof references
const groups: Key[][] = [
  ['auvc', 'archive', 'model'],
  ['shell', 'workflow'],
  ['syntax', 'archive'],
  ['auvc', 'archive'],
  ['model', 'control', 'notes'],
  ['model', 'python', 'mss'],
  ['moos', 'helm', 'native'],
  ['auvc', 'ros', 'moos'],
  ['control', 'notes', 'python'],
  ['model', 'mss', 'auvc'],
  ['helm', 'modern', 'native'],
  ['sound', 'year25', 'year26'],
  ['sound', 'goby', 'year26'],
  ['modern', 'rescue', 'helm'],
  ['river', 'year25', 'control'],
  ['river', 'modern', 'notes'],
  ['river', 'modern', 'python'],
]
export function reading(r: Row) {
  const keys: Key[] = [...groups[r.mod]]
  if (/^l\d+$/.test(r.id)) keys.push('calendar', r.id === 'l1' ? 'modern' : 'labs')
  if (r.id === 'l2') keys.unshift('syntax')
  if (r.id === 'f4') keys.unshift('control')
  if (r.id === 'l12') keys.unshift('sound')
  return Array.from(new Set(keys), (key) => references[key])
}
