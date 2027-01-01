// Lesson, power, interface, mechanism and limits. Power shares are included in the hotel load.
export const parts: Record<string, string[]> = {
  Hull: [
    'f1',
    'Passive',
    'Vessel → trim',
    'The sealed titanium cylinder resists external pressure. Flooded fairings streamline it. Displaced volume determines lift. Check the trim margin after payload changes. No electronic output.',
  ],
  Motor: [
    'l2',
    '0–450 W',
    'setPropeller(0…1)',
    'An electric motor converts battery power into shaft torque. Motor lag slows a step command. The tachometer reports revolutions per minute.',
  ],
  Propeller: [
    'f2',
    'Shared motor load',
    'setPropeller · rpm',
    'Blades accelerate water aft, creating forward reaction thrust. Drag grows with speed squared. The duct guards the tips. Reverse thrust and cavitation are omitted.',
  ],
  Rudder: [
    'f4',
    '0–4 W',
    'setRudder · ±30° in heading_controller.cpp, ±1 in course hooks',
    'The vertical fin redirects the slipstream. Positive commands turn right. Read heading and gyro to check the response. It loses authority at low speed.',
  ],
  Planes: [
    'bravo',
    '0–4 W',
    'setDivePlanes(−1…1)',
    'Horizontal fins change pitch. Positive raises the nose. Compare IMU pitch with pressure depth. Moving water is needed for lift.',
  ],
  Thruster: [
    'bravo',
    '0–170 W',
    'setVerticalThrust(−1…1)',
    'A vertical tunnel thruster pushes water upward to dive at rest. Check depth and vertical velocity. A small positive command balances upward buoyancy.',
  ],
  Science: [
    'l19',
    '5 W',
    'getTemperature · getSalinity · sample',
    'Conductivity, temperature and pressure support salinity estimation. Quality probes report dissolved oxygen and turbidity. Latency blurs a sharp front. Missing samples need a validity check.',
  ],
  Sonar: [
    'l10',
    '7 W',
    'subscribe("SONAR")',
    'Echo time gives range. A 20 ms round trip at 1500 m/s indicates 15 m. This model reports a range to a fixed reflector and a bottom class. It omits multipath.',
  ],
  Cameras: [
    'l14',
    '0–14 W lamps',
    'setScienceLights(0…1) · setScanAngle(−65…65°)',
    'The forward camera has dimmable survey lamps. The dome scans at up to 90 degrees per second. Plot Sensor azimuth to check its position. Scattering shortens usable range. This stream is visual only and supplies no image classification to C++.',
  ],
  Modem: [
    'modem',
    '22 W transmitting',
    'send · inbox · received',
    'A transducer converts electrical pulses to pressure waves. Packets queue before propagation. Check delivery result and byte count. Loss is stochastic and seeded.',
  ],
  Navigation: [
    'l21',
    'DVL 5 W · GPS 1 W',
    'getEast · getNorth · getHeading',
    'Doppler shift estimates bottom-relative velocity. Accumulate it over time, then correct drift with acoustic or surface fixes. Submerged antennas lose the satellite signal.',
  ],
  Radio: [
    'l9',
    '1 W shared',
    'subscribe("GPS_OK")',
    'A surface mast supports a radio and a satellite receiver. Water attenuates radio rapidly. The lamp is a visual marker. Underwater reports use the modem.',
  ],
  Recovery: [
    'recovery',
    'Passive release',
    'recover · Stop · Reset',
    'The rescue pack marks a recovery point. A software return changes the route and still needs working navigation. Reset independently returns the simulator to a stationary launch. No pyrotechnics are modelled.',
  ],
  Battery: [
    'f2',
    '600 Wh nominal',
    'getBatteryLevel',
    'Cell packs supply the DC bus. Divide remaining watt-hours by instantaneous watts to estimate hours. Current draw changes, so this is a projection. Flat cells remove motor authority.',
  ],
  Computer: [
    'l3',
    '12 W shared',
    'tick · publish · subscribe',
    'The embedded computer schedules your functions at 20 Hz and holds local state. The watchdog stops a stalled program. A restart clears volatile variables.',
  ],
}
export const checks = [
  'Hull, battery and recovery pack inspected',
  'Compass, depth and temperature checked',
  'Propeller and rudder tested manually',
  'Energy reserve and launch point recorded',
  'Survey boundary, MOOS apps and abort plan reviewed',
]
