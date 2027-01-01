// Reference entries contain the term, its interpretation, and an independent check.
export const referenceSections = [
  [
    [
      'double',
      'A floating-point value such as depth in metres.',
      'Check units and allow a tolerance when comparing results.',
    ],
    [
      'int and bool',
      'Integers count samples. A Boolean has the value true or false.',
      'Eight bits can distinguish 256 patterns, numbered 0 to 255.',
    ],
    [
      'const Vehicle&',
      'A read-only reference to the existing object.',
      'Try assigning a new value to a member through it and read the compiler diagnostic.',
    ],
    [
      'std::stod',
      'Convert text to a double. The optional end position records how much was read.',
      'Reject the trailing m in 30m when the input contract requires a pure number.',
    ],
    [
      'std::remainder',
      'Return the signed residual relative to the nearest multiple.',
      'With 2 − 358 and divisor 360, the residual is +4. Decide how to break a 180° tie.',
    ],
    [
      'override',
      'Ask the compiler to verify a derived method overrides a virtual function.',
      'Remove const from the derived speed signature and inspect the mismatch.',
    ],
  ],
  [
    [
      'pwd and ls -la',
      'Print the working directory and list its contents, including hidden files.',
      'Confirm that base.moos appears before starting the database.',
    ],
    [
      'command -v uXMS',
      'Resolve a program using the current shell environment.',
      'The path should point into your intended build. Empty output suggests checking PATH.',
    ],
    [
      'grep -n RETURN inlet.bhv',
      'Print matching lines with their numbers.',
      'Identify the condition, update variable and end flag.',
    ],
    [
      'diff -u base.moos tide.moos',
      'Show changed lines with context.',
      'A minus marks a removal. Exit status 1 means differences were found.',
    ],
    [
      'tail -n 5 trace.csv',
      'Read the last five simulation samples.',
      'The final timestamp in a completed controller trial is 30 seconds.',
    ],
    [
      'git status --short',
      'List changed paths and staging status.',
      'An empty result means no tracked edits or visible untracked files.',
    ],
  ],
  [
    [
      'Vehicle frame',
      'Axis directions fixed to the hull. Surge is forward motion and yaw is rotation about the vertical axis.',
      'A starboard turn changes heading even if a current carries the vehicle sideways.',
    ],
    [
      'Earth frame',
      'Axes remain fixed to the chart. Distances in this course are local east and north metres.',
      'Look up the origin before combining tracks.',
    ],
    [
      'Observation',
      'A reading tied to an instrument, time and position.',
      'A delayed observation still describes the original location.',
    ],
    [
      'State estimate',
      'A best available inference from observations and a motion model.',
      'Compare a dead-reckoned position against the next independent fix.',
    ],
  ],
  [
    [
      'MOOSDB',
      'Store the latest named values and distribute new postings.',
      'Scope DB_UPTIME and DB_CLIENTS before tracing application logic.',
    ],
    [
      'pAntler',
      'Launch the configured applications from a mission file.',
      'Each Run entry needs a resolvable executable.',
    ],
    [
      'uXMS and uMS',
      'Observe mail in a terminal or the historical graphical scope.',
      'Compare variable, writer, value and timestamp.',
    ],
    [
      'uPokeDB and uTimerScript',
      'Publish a single test or a timed sequence.',
      'Check the message type and source after the poke.',
    ],
    [
      'pXRelay and pLogger',
      'Count incoming updates and preserve a separate history.',
      'A steadily changing tally can coexist with identical repeated inputs.',
    ],
    [
      'pHelmIvP',
      'Combine active behaviour preferences over the decision domain.',
      'Confirm DRIVE, deployment flags and DESIRED_SPEED.',
    ],
    [
      'uSimMarineV22',
      'Advance simulated navigation state from control inputs.',
      'Compare NAV_X and NAV_Y at successive times.',
    ],
    [
      'uFldNodeComms',
      'Model the forwarding of vehicle messages subject to link policy.',
      'Trace local envelope, shore decision and remote reception.',
    ],
  ],
  [
    [
      'Trigonometry',
      'Sine is opposite over hypotenuse. Cosine is adjacent over hypotenuse.',
      'A compass heading of 90° gives full east and zero north speed.',
    ],
    [
      'Radians',
      'One full revolution is 2π radians or 360°.',
      'Multiply degrees by π/180 before calling sin in C++.',
    ],
    [
      'Logarithm',
      'The exponent needed to obtain a number from a given base.',
      'log₂ 8 = 3 counts bits. log₁₀ 100 = 2 counts decades.',
    ],
    [
      'RMS',
      'Square, average, then take the square root.',
      'Equal errors of opposite sign have non-zero RMS.',
    ],
    [
      'Expected value',
      'Multiply each possible result by its probability, then add.',
      'A rare but expensive error can dominate a decision.',
    ],
  ],
  [
    [
      'Airtime',
      'Number of transmitted bits divided by useful bit rate.',
      'Each extra 8-byte header costs 0.25 seconds at 256 bit/s.',
    ],
    [
      'Travel time',
      'Range divided by sound speed in a uniform medium.',
      'At 1,500 m/s a 3 km path takes 2 seconds each way.',
    ],
    [
      'Spreading and absorption',
      'Geometric loss depends on range. Absorption also depends on frequency.',
      'Doubling range adds about 6 dB of spherical spreading before absorption.',
    ],
    [
      'Doppler shift',
      'Relative radial motion changes received frequency.',
      'For low relative speeds, a 1.5 m/s closing rate shifts a 10 kHz tone upward by about 10 Hz at 1,500 m/s.',
    ],
    [
      'Queue age',
      'Elapsed time since an observation entered the queue.',
      'A late but intact packet can be scientifically useful and unsuitable for immediate control.',
    ],
  ],
  [
    [
      'WGS 84',
      'Geodetic reference for geographic positions.',
      'Use negative latitudes south of the equator. Never treat a longitude degree as a fixed distance.',
    ],
    [
      'ENU and NED',
      'East, north, up versus north, east, down.',
      'ENU (30,40,−5) becomes NED (40,30,5) with the same origin.',
    ],
    [
      'Bearing',
      'Clockwise direction from north to a target.',
      'Use atan2(east,north) and convert radians to degrees. At zero range keep the previous direction.',
    ],
    [
      'Course over ground',
      'Direction of the position change over the chart.',
      'Current can make it differ from heading even when the bow is steady.',
    ],
    [
      'Cross-track error',
      'Signed perpendicular displacement from a planned line.',
      'For a northbound line at east 50 m, east 56 m is 6 m to starboard.',
    ],
  ],
  [
    [
      'Pressure transducer',
      'Estimate depth from excess pressure after zeroing.',
      'Recheck the surface reading and the assumed water density.',
    ],
    [
      'CTD',
      'Measure conductivity, temperature and pressure to resolve water structure.',
      'Check depth and collection time before comparing samples.',
    ],
    [
      'Doppler velocity log',
      'Infer velocity from acoustic shifts in seabed or water returns.',
      'Track whether the instrument has bottom lock or measures motion relative to water.',
    ],
    [
      'Inertial measurement unit',
      'Measure angular rates and specific force. Integration accumulates bias.',
      'Compare the inferred trajectory with an independent position fix.',
    ],
    [
      'Echo sounder',
      'Estimate range from a round-trip time.',
      'With a 40 ms echo and 1,500 m/s sound speed, halve the 60 m round trip to obtain 30 m.',
    ],
  ],
  [
    [
      'Proportional gain',
      'Scale the present signed error to request a correction.',
      'Check that a positive small error produces the intended turn.',
    ],
    [
      'Integral action',
      'Accumulate persistent error over time.',
      'Constrain accumulation when the actuator is at its limit.',
    ],
    [
      'Derivative action',
      'Respond to rate of change.',
      'A spike can cause a large response. Test noisy samples.',
    ],
    [
      'Overshoot',
      'Maximum excursion beyond the commanded value after a step.',
      'A 75° to 90° command peaking at 93° has 3° overshoot or 20 percent of the step.',
    ],
    [
      'Settling time',
      'First time after which the trace stays inside a specified band.',
      'The first target crossing is usually earlier. State the band and observation window.',
    ],
  ],
  [
    [
      'First native build',
      'Compile route.cpp, then reject a malformed leg.',
      'Submit the successful time and the failing exit code.',
    ],
    [
      'Relay diagnosis',
      'Launch relay.moos, seed one side and scope both variables.',
      'Estimate the update rate and label both writers.',
    ],
    [
      'Heading controller',
      'Compare three gains using the same starting angle.',
      'Submit the chart, units, overshoot and settling criterion.',
    ],
    [
      'Acoustic schedule',
      'Design two slots at 3 km and an idle guard.',
      'Supply frame duration and useful rate for each participant.',
    ],
    [
      'Front estimation',
      'Run fit.py and compare training and held-out temperatures.',
      'Select a transect and justify it with the held-out result.',
    ],
    [
      'Research mission',
      'Compare baseline, adaptive and faulted missions.',
      'Submit raw reports, a gap timeline and a recovery decision.',
    ],
  ],
]
