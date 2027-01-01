export type Task = {
  id: string
  module: number
  title: string
  lesson: string
  goal: string
  steps: string[]
  hints: string[]
  example: string
  starter?: string
}
export const tasks: Task[] = []
function add(
  module: number,
  id: string,
  title: string,
  lesson: string,
  goal: string,
  steps: string[],
  hints: string[],
  example: string,
  starter?: string,
) {
  tasks.push({ module, id, title, lesson, goal, steps, hints, example, starter })
}
add(
  0,
  'inspection',
  'Meet your submarine',
  'f1',
  'Check your hardware before writing any autonomy.',
  [
    'An AUV carries its own program. A remotely operated vehicle usually has a tether. A USV works on the surface. Find the nose, tail and navigation package on this AUV.',
    'Face north. The chart uses east to the right, north up and depth positive down. Heading increases clockwise. Compare the compass with the nose.',
    'Select Manual. Apply 40% propeller for five seconds. Release it. Drag keeps slowing the vehicle after power falls. Repeat with the rudder deflected.',
    'Check the depth sensor and energy meter. In spatial mode a stopped, slightly buoyant hull rises. Complete the inspection record and select First program.',
  ],
  ['Run a manual test with the controller stopped.', 'Look at speed before and after cutting power.'],
  '',
)
add(
  1,
  'startup',
  'First program',
  'l1',
  'Print one non-empty startup message at the first tick.',
  [
    'The editor contains a function. Its braces enclose the statements the computer executes. Vehicle& v names a connection to your own hardware.',
    'Inside the braces call v.print with a message in double quotes. A semicolon ends the statement. This function runs only once on deployment.',
    'Compile translates source to instructions and checks types. Run starts a fresh mission. Inspect Console for your text. Change the text and repeat.',
    'Choose Assess to test two starts. Make a checkpoint so you can restore this working version.',
  ],
  [
    'A comment starting with // does nothing.',
    'Write v.print("Online"); on its own line inside the braces.',
  ],
  'v.print("Nautilus online");',
)
add(
  1,
  'sensors',
  'Read the instruments',
  'l2',
  'Print measured depth, heading and water temperature as three numbers, in order.',
  [
    'Each sensor returns a double, a floating-point number that can hold a fraction. Store one reading in a named variable with the assignment operator.',
    'Call v.getDepth(), v.getHeading() and v.getTemperature(). Print each value separately. This file runs on startup alongside your greeting.',
    'Compare the numbers with the instruments. Depth is metres, compass degrees and temperature degrees Celsius. Change the starting depth and repeat.',
  ],
  [
    'Parentheses call a function. Printing its name in quotes just prints text.',
    'Try double d = v.getDepth(); then v.print(d);',
  ],
  'double d = v.getDepth();\nv.print(d);\nv.print(v.getHeading());\nv.print(v.getTemperature());',
)
add(
  1,
  'propulsion',
  'Drive the propeller',
  'l2',
  'Command 40% forward thrust for the whole trial. Observe the speed rise and settle.',
  [
    'The program now runs 20 times per second. Each call represents 0.05 s. Motor commands range from zero to one. A value of 0.4 requests 40 percent.',
    'Write a call to v.setPropeller inside the function. Compile and run. Watch speed increase until thrust balances quadratic drag.',
    'At full efficiency the steady speed is 2.5 times the square root of the command. Predict the speed for 0.4, then try 0.8 and compare. Return to 0.4 before assessment.',
  ],
  ['Pass a fraction, not the number 40.', 'Use v.setPropeller(0.4); inside the function.'],
  'v.setPropeller(0.4);',
)
add(
  1,
  'steering',
  'Turn to starboard',
  'l2',
  'Use the existing motor and steer right by at least 25 degrees in eight seconds.',
  [
    'The rudder redirects moving water. Use v.setRudder with a fraction between −1 for port and 1 for starboard. Positive yaw increases compass heading.',
    'Begin with a small command. Watch the turn rate build after the motor starts. Compare a full command at rest with one at speed.',
    'Estimate the turn radius as speed divided by yaw rate in radians per second. At 1.5 m/s and 15 degrees per second this gives 5.73 m.',
  ],
  ['Check the propulsion file if speed stays zero.', 'Start with one third rudder.'],
  'v.setRudder(0.35);',
)
add(
  1,
  'conditional',
  'Protect a shallow launch',
  'objects',
  'Keep the propeller off below 2 m of water over the vehicle. Drive at 40% when deeper.',
  [
    'A comparison produces true or false. If the pressure sensor reads 1.2 m, the expression v.getDepth() < 2 is true.',
    'After the propulsion function runs, use an if statement to override its command only in shallow water. The last command in a tick wins.',
    'Test at 1 and 3 m. Distinguish a motor interlock from a slow motor by inspecting the commanded fraction.',
  ],
  ['Use braces to limit the override.', 'The earlier file already supplies the deep-water command.'],
  'if (v.getDepth() < 2) v.setPropeller(0);',
)
add(
  1,
  'loop',
  'Regulate speed in a loop',
  'l2',
  'Switch the motor off above 0.8 m/s and back on below it. Hold 0.8 ± 0.2 m/s.',
  [
    'The simulator calls this function every 50 milliseconds. Writing a while loop waiting for motion stops the next measurement arriving.',
    'Compare v.getSpeed() against 0.8 on every call. Request 0.4 below the threshold and zero above it.',
    'Graph speed and motor. The motor takes 0.4 s to respond, so the speed crosses the threshold before thrust changes. Count the crossings.',
  ],
  ['Let the function return to the simulator.', 'A ternary expression chooses between two fractions.'],
  'v.setPropeller(v.getSpeed() < 0.8 ? 0.4 : 0);',
)
add(
  1,
  'functions',
  'Package a steering rule',
  'objects',
  'Steer toward north from both sides and settle within 4 degrees.',
  [
    'A function packages a calculation. A class groups a calculation with data such as a gain. Use a local struct with a public method that accepts a compass value.',
    'Compute wrap(0 - measured). A 345° heading needs a positive 15° correction. Multiply by 0.035 to request 0.525 rudder.',
    'Create an object with the class name and call its method. Test near north in both directions. The grader evaluates the turn, so compare your organisation against the lesson separately.',
  ],
  [
    'A struct declaration ends with a semicolon.',
    'Return the rudder fraction from the method and pass it to v.setRudder.',
  ],
  'struct Pilot {\n  double steer(double h) { return 0.035 * wrap(-h); }\n};\nPilot pilot;\nv.setRudder(pilot.steer(v.getHeading()));',
)
add(
  1,
  'gates',
  'Thread three training gates',
  'objects',
  'Cross northings 5, 10 and 15 m within 1.5 m of the centre line.',
  [
    'Keep propulsion.cpp. Replace the steering exercise with a rule that points back to the centre line. East is positive to the right.',
    'For an offset of one metre east, aim about 12 degrees west. Correct the signed difference with a proportional rudder command.',
    'Run from either side of north. If the last gate is missed, inspect the sign of the offset and the yaw rate after the first crossing.',
  ],
  ['The desired heading may be negative before wrapping.', 'Try aim = -12 * v.getEast().'],
  'double aim = -12 * v.getEast();\nv.setRudder(0.035 * wrap(aim - v.getHeading()));',
)
add(
  2,
  'publisher',
  'Publish to MOOSDB',
  'b1',
  'Publish each temperature reading as WATER_TEMP on the browser bus.',
  [
    'Open MOOS. Launch the database and apps. A community is a group of processes sharing a named database. Start a run and scope TEMP.',
    'Publish the same number under WATER_TEMP on each iteration. Case matters. Compare the temperature and report timestamps.',
    'Poke DESIRED_SPEED to 1.2. Stop Sensors, watch the values disappear, then relaunch. A real MOOSDB retains the last mail, so always check its age.',
  ],
  [
    'The topic name is a string in double quotes.',
    'Pass the measurement as the second argument of v.publish.',
  ],
  'v.publish("WATER_TEMP", v.getTemperature());',
)
add(
  2,
  'reporter',
  'Build a reporting application',
  'l4',
  'Subscribe to NAV_X and publish that coordinate as REPORT_X.',
  [
    'Register NAV_X under MOOS. Select a nonzero east start. Store v.subscribe("NAV_X") as a double, then publish REPORT_X.',
    'Read the live table. Unregister NAV_X and observe the missing-input sentinel of zero. Restore it before assessment.',
    'Stop Control during a run. Inspect the last report and restart. Export the .moos configuration and compare it to pAntler in the lab kit.',
  ],
  [
    'NAV_X is easting in metres.',
    'Match capitalisation at both ends. Check the subscriptions list before changing the algorithm.',
  ],
  'double east = v.subscribe("NAV_X");\nv.publish("REPORT_X", east);',
)
add(
  3,
  'heading',
  'Teaching Nautilus to Maintain a Heading',
  'f4',
  'Settle within 4° of the target in both directions, including across north.',
  [
    'Open Instruments. Drag Target from 0° true north to 90° east. The yellow needle is the command. The cyan needle is the compass.',
    'Select Manual. Start the motor at 40% and add 30% rudder. Centre it. Yaw continues because water and vehicle have inertia.',
    'Reset. A setpoint is a request. The compass supplies a measurement. At a request of 90° and a reading of 75°, error is +15°.',
    'Across north, 1° minus 359° gives −358°. Add 360° to get +2°. Use wrap(target - measured) to choose the short turn.',
    'Complete the two lines in heading.cpp. Multiply the signed error by v.gain() and pass the result to v.setRudder(). Keep propulsion.cpp working.',
    'Compile to check types, then Build & Run to deploy. If speed is zero, first repair propulsion. At rest a rudder produces no turning moment.',
    'Open Graphs and select Heading. Trace command, compass, error, rudder and yaw. Where does the yaw peak relative to zero error?',
    'Try gains 0.005, 0.035 and 0.18. A larger gain spends longer at the rudder limit. Look for lag, overshoot and sustained oscillation.',
    'Apply an eastward current of 0.25 m/s. Compare the track and compass. The hull can maintain a heading while drifting sideways.',
    'Assess starts on both sides of the target. Inspect the final five seconds. A single crossing is not stable control.',
    'In Versions, save a stable checkpoint with the gain, peak error and settling time. Compare against a deliberately weaker branch.',
    'Select Alpha after completing depth and speed. Navigation changes the requested heading. This same function still moves the rudder.',
  ],
  [
    'The sign matters. A positive error should increase compass heading.',
    'For an error of 10° and a gain of 0.035 per degree, command 0.35.',
  ],
  'double error = wrap(v.getTargetHeading() - v.getHeading());\nv.setRudder(v.gain() * error);',
  'double target = v.getTargetHeading();\ndouble measured = v.getHeading();\n// Calculate the shortest signed error.\n// Apply v.gain() and command the rudder.',
)
add(
  3,
  'depth',
  'Balance buoyancy',
  'bravo',
  'Hold requested depth within 0.3 m with the existing heading loop running.',
  [
    'Depth is positive down. The trimmed hull has a net 1.77 N upward force. Counter it with about 1.77 / 85 = 0.021 vertical thrust.',
    'Use the depth error plus that bias. Subtract a term proportional to downward speed to brake the approach. A rising vehicle has negative vertical speed.',
    'Start above and below the target. Plot depth, vertical speed and thrust. Increase payload only within the trim envelope.',
  ],
  ['VZ is measured in metres per second.', 'Try gains 0.65 per metre and 0.8 per metre per second.'],
  'double e = v.getTargetDepth() - v.getDepth();\nv.setVerticalThrust(0.021 + 0.65*e - 0.8*v.getVerticalSpeed());',
)
add(
  3,
  'speed',
  'Reject propulsion loss',
  'f4',
  'Hold the requested cruise speed within 0.2 m/s at two motor efficiencies.',
  [
    'At equilibrium the drag coefficient times speed squared equals thrust. At 1.5 m/s the required fraction is 24 × 2.25 / 150 = 0.36.',
    'Add a proportional correction based on measured speed. A low motor efficiency otherwise reduces equilibrium speed.',
    'Run at 85% motor efficiency and check the last five seconds. The speed controller supersedes the open-loop motor test.',
  ],
  ['Use the requested speed for feedforward.', 'Try a feedback gain of 0.65.'],
  'double s = v.getTargetSpeed();\nv.setPropeller(s*s/6.25 + 0.65*(s-v.getSpeed()));',
)
add(
  3,
  'pid',
  'Tune a PID controller',
  'l16',
  'Accumulate signed error and damp yaw while holding heading within 4°.',
  [
    'P acts now, I remembers bias and D brakes rotation. Integrate error times dt into a static double, which persists between calls. Limit it to ±40 degree seconds.',
    'Multiply the integral by v.integralGain(). Subtract v.derivativeGain() times measured yaw rate. Publish the integral via v.setIntegral for the graph.',
    'Compare overshoot and settling against the earlier proportional controller. Try disabling one term at a time. Only the PID experiment substitutes this rudder loop.',
  ],
  [
    'A local variable without static resets every tick.',
    'Use measured yaw for damping to avoid a derivative spike on target changes.',
  ],
  'static double i = 0;\ndouble e = wrap(v.getTargetHeading()-v.getHeading());\ni = clamp(i + e*v.dt(), -40, 40);\nv.setIntegral(i);\nv.setRudder(v.gain()*e + v.integralGain()*i - v.derivativeGain()*v.getYawRate());',
)
add(
  3,
  'navigation',
  'Alpha · waypoint navigation',
  'alpha',
  'Visit each waypoint in order. Use measured position and a 2.4 m capture radius.',
  [
    'An east offset of 3 m and north offset of 4 m gives range 5 m and compass bearing atan2(3,4) = 36.87°. v.bearing() and v.range() use the estimated position.',
    'Set the requested heading to that bearing while the route is active. If range drops below 2.4 m, call v.advance(). A completed route needs zero requested speed.',
    'Plot both tracks. Compare cross-track error with and without a current. If you orbit the mark, increase capture radius within the allowed limit or slow the approach.',
  ],
  [
    'Let your existing heading function turn the rudder.',
    'Test v.complete() before commanding the next leg.',
  ],
  'if (v.complete()) { v.setSpeed(0); return; }\nv.setHeading(v.bearing());\nif (v.range() < 2.4) v.advance();',
)
add(
  3,
  'behavior',
  'Bravo · arbitrate objectives',
  'bravo',
  'Follow the route and request 2 m depth on leg one, then 4 m on subsequent legs.',
  [
    'The helm combines preferences with priorities. Here you implement a smaller arbitration rule. Navigation owns horizontal goals and this file owns the vertical objective.',
    'Choose target depth using the zero-based waypoint index. Set priority to 50 while shallow and 80 for the deep leg.',
    'Inspect the transition time. A setpoint can change instantly, while displaced water and finite thrust delay the dive.',
  ],
  ['Use v.index() == 0 to recognise the first leg.', 'Call v.setDepth and v.setPriority once per tick.'],
  'bool deep = v.index() > 0;\nv.setDepth(deep ? 4 : 2);\nv.setPriority(deep ? 80 : 50);',
)
add(
  4,
  'fleet',
  'Coordinate two departures',
  'l7',
  'Run two copies of the program. Delay vehicle B by five seconds and maintain separation.',
  [
    'Each vehicle has its own memory, clock reading and MOOS community. Their simulated clocks start together. ID 0 represents A and ID 1 represents B.',
    'Request speed zero on B until five seconds elapse. Resume at 1.6 m/s while navigating. Use separate mirrored routes starting six metres apart.',
    'Check the second telemetry row. Compare time, minimum separation and battery draw. Introduce a delayed message without changing the clocks.',
  ],
  [
    'Both vessels run the same files, so branch on v.id().',
    'Avoid restarting propulsion after the route ends.',
  ],
  'if (v.id() == 1 && !v.complete())\n  v.setSpeed(v.time() < 5 ? 0 : 1.6);',
)
add(
  5,
  'survey',
  'Plan a lawnmower survey',
  'l10',
  'Generate parallel tracks inside a polygon and visit at least four endpoints.',
  [
    'In Planner, draw a simple polygon with three or more vertices. The planner intersects each horizontal line with polygon edges and pairs the sorted crossings.',
    'At startup, request v.planSurvey with spacing in metres. v.subscribe("SPACING") reads the configured spacing. A 3 m footprint radius and 5 m spacing overlap by 1 m.',
    'Compare distance, turns and coverage at two spacings. A narrow turn can exceed the steering radius. A concave polygon may need transit outside its sampling region.',
  ],
  [
    'Plan once at time zero. Replanning every tick discards progress.',
    'Use positive spacing smaller than the region height.',
  ],
  'if (v.time() == 0) v.planSurvey(v.subscribe("SPACING"));',
)
add(
  5,
  'sampling',
  'Map the water column',
  'roc',
  'Log at least 30 valid observations and cover 70% of the research cells.',
  [
    'The CTD measures conductivity, temperature and depth. Salinity is an estimate. Check the validity flag before requesting a sample.',
    'Call v.sample() when valid. The logger accepts one observation per configured interval. At 1.6 m/s, one second gives 1.6 m between samples.',
    'Compare reconstructed temperature, salinity, oxygen, turbidity and habitat maps with the model field. Check repeated coverage and energy per new cell.',
  ],
  ['Enable the Logger application.', 'At long intervals gaps appear along each line.'],
  'if (v.valid()) v.sample();',
)
add(
  6,
  'acoustic',
  'Share a scientific packet',
  'modem',
  'Deliver at least three temperature reports using at most one packet every two seconds.',
  [
    'Like a low-rate radio link, acoustic transmission occupies a channel for bits divided by bitrate. Unlike LoRa, sound takes about one second per 1500 m.',
    'Use a static next transmission time. Check v.channelFree() and sensor validity before sending temperature with a declared byte count.',
    'Inspect the packet timeline. Compare 12 and 80 bytes, halve bitrate, then add loss. Compact representation is a separate exercise in the native codec kit.',
  ],
  [
    'Do not enqueue on every iteration.',
    'Move the next deadline forward by three seconds after each send.',
  ],
  'static double next = 0;\nif (v.valid() && v.channelFree() && v.time() >= next) {\n  v.send(v.getTemperature(), 12);\n  next = v.time() + 3;\n}',
)
add(
  7,
  'collaboration',
  'Divide and reclaim survey lines',
  'competition',
  'Partition survey lines and reclaim remaining work if the peer fails.',
  [
    'Publish DIVIDE = 1 at startup before planning. This partitions contiguous bands by vehicle ID. Both programs independently compute their own endpoints.',
    'Compare overlapping and new cells. The peer heartbeat alarm v.fault() indicates a stopped peer. Request v.takeOver() once to append unfinished legs.',
    'Inspect packet losses and received values. Compare a normal run with Peer failure. Watch remaining charge on B and the time of reassignment.',
  ],
  ['Publish before survey.cpp executes.', 'The planner appends only the unvisited peer suffix.'],
  'if (v.time() == 0) v.publish("DIVIDE", 1);\nif (v.fault()) v.takeOver();',
)
add(
  8,
  'filter',
  'Filter and validate CTD samples',
  'l20',
  'Post a filtered temperature that rejects noise and follows the front.',
  [
    'Use valid readings only. A first-order low-pass filter moves its estimate a fraction toward the new value. Initialise with the first observation.',
    'At 20 Hz, weight 0.1 gives a time constant around half a second. Substitute a moving mean of the last ten readings and compare lag.',
    'Publish with v.estimate. Inspect raw, reconstructed and truth curves. For a scalar Kalman update, replace the fixed weight with P / (P + R), then update P to (1 − weight) P plus process variance.',
  ],
  ['Keep the estimate static. Skip missing samples.', 'From 14°C to 16°C a 0.1 update gives 14.2°C.'],
  'static double mean = 0;\nif (!v.valid()) mean = 0;\nif (v.valid()) {\n  if (!mean) mean = v.getTemperature();\n  mean += 0.1*(v.getTemperature()-mean);\n  v.estimate(mean);\n}',
)
add(
  8,
  'front',
  'Classify a moving front',
  'l19',
  'Detect a thermal transition within four metres of the hidden centre.',
  [
    'The onboard gradient is the one-second change in filtered temperature divided by estimated distance. Ignore small displacements and a sensor restart.',
    'Classify steep positive or negative gradients as a front with v.classify(1). Publish zero elsewhere. Start with a threshold of 0.5°C/m.',
    'Check the first detected location on the reconstructed map. Compare against the hidden field afterwards. Vary bias, noise and motion independently.',
  ],
  ['Check magnitude to capture both directions.', 'Require a valid CTD sample before classifying.'],
  'v.classify(v.valid() && magnitude(v.gradient()) > 0.5 ? 1 : 0);',
)
add(
  8,
  'adaptive',
  'Refine a transect',
  'adapt',
  'Act on a valid front detection and visit the extra station along its estimated contour.',
  [
    'Use the CLASS report in the same tick to distinguish an observation from an action. A classification by itself cannot steer.',
    'Call v.adapt() at a positive detection. The planner adds a second pass displaced along the front and then rejoins the original route.',
    'Examine the revised route, sample count and extra watt-hours. Does increased resolution justify the longer mission?',
  ],
  [
    'Use v.subscribe("CLASS") to read the decision.',
    'The route manager accepts one refinement per run.',
  ],
  'if (v.subscribe("CLASS") > 0) v.adapt();',
)
add(
  9,
  'expedition',
  'Charles River research expedition',
  'l26',
  'Survey, detect, adapt, transmit and return under variable currents through a CTD outage.',
  [
    'Inspect the vehicle. Record sensor operation, energy reserve, mission bounds, app configuration and an abort plan. Validate the assembled source. Work from a stable checkpoint.',
    'Run the research survey with a CTD dropout. Reject missing readings, continue navigating, then resume sampling. Confirm delivery to the surface station.',
    'When the route finishes, use v.recover() once to request the launch point and restore cruise speed. Your navigation and control files still have to steer home.',
    'Assess both current profiles. Save the run, export observations and replay the crossing. Report front position, uncertainty, energy reserve, failed hypotheses and the next design change in Notebook.',
  ],
  [
    'Trigger only when complete and not already returning.',
    'Verify depth and heading controllers before adjusting the science logic.',
  ],
  'if (v.complete() && !v.returning()) {\n  v.recover();\n  v.setSpeed(1.6);\n}',
)

export const fileOf = (id: string) => id + '.cpp'
export const starter = (t: Task, reference = false) => `void ${t.id}(Vehicle& v) {
  ${(reference ? t.example : t.starter || '// ' + t.goal).replaceAll('\n', '\n  ')}
}
`
export const sources = (reference = false) =>
  Object.fromEntries(tasks.slice(1).map((t) => [fileOf(t.id), starter(t, reference)])) as Record<
    string,
    string
  >
export const task = (id: string) => tasks.find((t) => t.id === id) ?? tasks[0]
