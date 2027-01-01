import { type Task } from './curriculum.ts'
import { sequence } from './missions.ts'
// Each pair gives a controlled perturbation and an observation to interpret before changing code.
const experiments: Record<string, [string, string, string]> = {
  startup: [
    'The computer enters startup before any actuator update. There are 20 controller ticks in the first second, but just one boot event.',
    'Print twice and count the lines. Try removing one closing quote and compare the compiler location with the actual mistake.',
    'Reset and launch again. Distinguish a fresh startup from a resumed pause by counting the messages.',
  ],
  sensors: [
    'At 3 m the absolute pressure is approximately 101.325 + 3 × 10.055 = 131.49 kPa. A depth reading is already converted to metres.',
    'Add 0.2 m of pressure bias and compare the startup reading against the depth gauge.',
    'Subtract the true launch depth from each reading. Does the sign change across repeated seeds? Separate systematic error from noise.',
  ],
  propulsion: [
    'At 0.4 command, expected thrust is 60 N. The motor reaches about 63% of this after one 0.4 s time constant.',
    'Set motor efficiency to 0.64. The speed ratio should approach √0.64 = 0.8 for the same motor fraction.',
    'If RPM rises but speed is low, compare actuator efficiency and current. Current changes ground track even at constant water speed.',
  ],
  steering: [
    'Port is left looking along the nose. In the chart convention starboard is positive, so a right turn takes north toward east.',
    'Cut the motor command in a branch. Compare right turns after a running start and from rest.',
    'Plot yaw and rudder on separate rows. If their steady signs differ, clear Rudder reversed before retuning.',
  ],
  conditional: [
    'The branch boundary belongs to one side of your comparison. Equality at 2.0 m differs between < and ≤.',
    'Start at exactly 2 m. Add 0.08 m noise. Observe how often the motor switches when the measured depth crosses the boundary.',
    'Introduce separate on and off thresholds 0.2 m apart. Memory of the last command prevents rapid switching.',
  ],
  loop: [
    'A measured value belongs to an earlier instant. A 0.1 s delay spans two control calls at 20 Hz.',
    'Increase DVL latency to 0.6 s. Compare the largest excursion above your threshold.',
    'If changing the display speed changes the sequence of simulated samples, check the seed and compare by mission time.',
  ],
  functions: [
    'A method can return a number without moving hardware. Separating calculation and actuation lets you test them independently.',
    'Pass 359° and 1° to your method and print the answers. Equal gains should give opposite signs and nearly equal magnitudes.',
    'A missing return on one branch is an error. A method declared inside a struct must be called on an instance unless static.',
  ],
  gates: [
    'At a speed of 1.5 m/s, the first 5 m takes at least 3.33 s. Motor lag increases the time.',
    'Try starting half a metre east with heading 355°. Record the signed offset at all three northings.',
    'Compare offsets at the gates. Alternating signs of increasing magnitude point to over-correction or delay.',
  ],
  publisher: [
    'A publisher places a named value in the local community. The CTD samples twice per second, while your hook runs 20 times. Ten posts may represent one reading.',
    'Rename WATER_TEMP to SEA_TEMP and look for both names under Variables. Restore the required topic.',
    'A healthy CTD can coexist with a missing report. Check Telemetry and the exact case of the channel.',
  ],
  reporter: [
    'Position has two coordinates. NAV_X is east and NAV_Y is north. A stationary registration test at the origin cannot separate missing data from valid zero.',
    'Start 4 m west. Remove NAV_X registration. Restore it and rerun while keeping the same initial position.',
    'Compare REPORT_X with NAV_X across the entire run. A difference only while moving suggests delay.',
  ],
  depth: [
    'Downward thrust raises the depth value. A dive plane changes pitch and needs forward motion, whereas a tunnel thruster works at rest.',
    'Set a target one metre below the current depth. Double the trim margin from 0.18 to 0.36 kg. Calculate the extra 0.021 thrust fraction needed.',
    'Steady depth error after the transient points to an uncompensated force. Rapid alternating commands suggest a noisy velocity signal.',
  ],
  speed: [
    'Feedforward estimates the motor demand at equilibrium. Feedback corrects the part the drag model misses.',
    'Compare the time needed to reach 90% of a 1.6 m/s request at 100% and 85% efficiency.',
    'A motor fraction pinned at one cannot command more thrust. Lower the setpoint before trying a larger gain.',
  ],
  pid: [
    'With 10° of constant error over four 0.05 s calls, the integral grows by 2 degree seconds. At integral gain 0.01 that adds 0.02 rudder.',
    'Record a run at zero integral gain. Increase the gain and introduce a compass offset. Compare the measurement and truth after the controller settles.',
    'Integral action cannot repair the sensor itself. It may drive measured error to zero while true heading remains wrong.',
  ],
  navigation: [
    'The capture circle prevents the vehicle from chasing an exact point forever. At 1.6 m/s a radius of 2.4 m allows about 1.5 s of straight travel.',
    'In Planner, change the middle vertex to create a sharper turn. Compare commanded bearing, yaw rate and cross-track error.',
    'If the estimated track reaches a goal while the true one misses, investigate measurement drift before increasing steering gain.',
  ],
  behavior: [
    'Separate a behaviour activation condition from its output. On the first leg the desired vertical state is shallow even while heading changes.',
    'Record the transition from index zero to one. Compare timestamps for priority, desired depth and measured depth.',
    'If priority changes but depth does not, trace the chain from target through vertical thrust to the pressure sensor.',
  ],
  fleet: [
    'With a five-second stagger and 1.6 m/s cruise, the nominal lead is 8 m before allowing for acceleration and course differences.',
    'Give B a different charge. Save a checkpoint, then use it as the second build and remove the departure delay only on A.',
    'If both traces begin together, inspect the vehicle ID. Each copy has separate static variables despite using the same source.',
  ],
  survey: [
    'Four 20 m lanes give 80 m of useful straight track. Turns and approach increase the distance and energy cost.',
    'Draw a concave outline. Compare the intersections at the same northing and watch the transit between disjoint intervals.',
    'Look for short legs that are comparable to the turning diameter. A waypoint sequence does not guarantee a feasible turn.',
  ],
  sampling: [
    'With a 3 m radius the isolated footprint has area π × 3² ≈ 28.3 m². Multiplying by the sample count double-counts overlaps.',
    'Increase the interval from one to five seconds. At 1.6 m/s the nominal separation rises to 8 m.',
    'Inspect the unsurveyed cells. Along-track gaps call for faster sampling. Parallel strips between legs call for smaller line spacing.',
  ],
  acoustic: [
    'A 12-byte report needs 96 / 500 = 0.192 s on air. At 500 m add 0.333 s before reception. The first arrival is about 0.525 s after emission.',
    'Reduce the rate to 24 bit/s. A 12-byte report now occupies four seconds. Compare queued and delivered counts.',
    'Set loss to one, then restore it. Only a received sequence change can confirm delivery. An empty transmitter queue cannot.',
  ],
  collaboration: [
    'Two independent plans can duplicate coverage. With four horizontal lanes, a two-way split should assign two to each vehicle.',
    'Inject Peer failure at launch. At 22 seconds compare remaining endpoints and the first reassignment event.',
    'Use the coverage map to distinguish an unvisited lane from a missed packet. Reassigning an entire completed region wastes energy.',
  ],
  filter: [
    'A window of ten samples at 2 Hz represents five seconds. A window of ten control calls represents only half a second.',
    'Plot temperature against position. Increase CTD noise and compare raw and smoothed values at the steepest part of the crossing.',
    'Excess smoothing moves the apparent front downstream. Reset or reinitialise after a gap to avoid fitting the entire outage as one jump.',
  ],
  front: [
    'For a temperature change from 14.1 to 15.3 °C over 1.5 m, the estimated gradient is 0.8 °C/m. Travelling the reverse direction reverses the sign.',
    'Move the front east at 0.04 m/s. Evaluate the centre at the detection time before comparing it with the first report.',
    'A large gradient at a turn may be caused by a very small denominator. Reject stationary measurements and evaluate the time gap.',
  ],
  adaptive: [
    'A second station 4 m along the estimated front samples its continuity. The detour has a time and energy cost.',
    'Compare a saved fixed survey with the adapted one. Count observations inside a two-metre band about the front.',
    'If the vehicle keeps visiting one region, check that each detection inserts at most one refinement.',
  ],
  expedition: [
    'At 150 W for 120 seconds the nominal cost is 5 Wh. Compare that estimate with measured consumption before accepting a reserve for the return leg.',
    'Rerun with a different seed and stronger tide. Keep the source fixed. Locate the last valid sample before the outage and the first valid one after it.',
    'Use Replay to distinguish survey completion, a return request and actual arrival. Document any delay between these events and explain the vehicle reserve.',
  ],
}
export function walkthrough(t: Task) {
  const extra = experiments[t.id]
  if (!extra) return t.steps
  const [model, trial, diagnosis] = extra
  const prior = [...sequence(t.id)].filter((k) => k !== t.id && !['startup', 'sensors'].includes(k))
  const view =
    t.module === 2
      ? 'MOOS'
      : t.module === 6
        ? 'Channel'
        : t.module === 5
          ? 'Planner'
          : t.module >= 7
            ? 'Science'
            : t.module === 3
              ? 'Graphs'
              : 'Instruments'
  return [
    t.steps[0],
    model,
    prior.length
      ? 'Check Files before you start. This task also uses ' +
        prior.join(', ') +
        '. Confirm the earlier checks still pass before changing their outputs.'
      : 'Open vehicle.hpp in Files. Locate the method you will call and check the return type. Go back to ' +
        t.id +
        '.cpp before typing.',
    t.steps[1],
    t.steps.length > 3
      ? t.steps[2]
      : 'Write the change in ' +
        t.id +
        '.cpp. Use Explain line on a selected expression. Predict which displayed value will change first.',
    'Compile, then Build & Run. Read the first compiler diagnostic before the later ones. A failed compilation preserves the working text.',
    'Open ' + view + '. ' + t.steps[t.steps.length - 1],
    trial,
    diagnosis,
    'Record a run before resetting. Keep one condition fixed and change the other. Use Replay to compare timestamps with the earlier trial.',
    'Restore nominal test conditions. Assess runs two seeded trials. Read the measured value, target and error explanation for each. Correct one issue and repeat.',
    'Open Notebook and record your prediction, observed result and remaining uncertainty. A passing test creates a checkpoint in Versions. Continue with these same source files.',
  ]
}
