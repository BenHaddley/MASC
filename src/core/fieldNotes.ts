// Narration follows the same test fixtures as the code assignments and scenes.json.
// These are browser exercises. A native command appears as a separate field note.
export const fieldNotes: Record<string, [string, string, string]> = {
  b1: [
    'Start with two independent databases. Boat listens on port nine thousand. Nautilus listens on the next port. Both are running on this computer.',
    'Read the server host and port in the mission file. Pick the matching endpoint first. A connection to the wrong community may still succeed.',
    'Check the community in the reply. Expect Nautilus on port nine thousand and one. Change only the port and see which other community answers.',
  ],
  b2: [
    'Open the first scope snapshot. Each row identifies a variable, a value, the program that wrote it and a time in seconds.',
    'Find navigation depth. At four seconds the depth sensor reports twelve metres. Follow that same row to the second snapshot, half a second later.',
    'Now the reading is twelve point four metres. Speed is still zero, but its time changed too. Which sensor would you investigate if its time stopped changing?',
  ],
  b3: [
    'First select the database and write down the exact depth key. The database treats two names with different capitalisation as different variables.',
    'Send a controlled depth of twelve point five metres. A local success flag means the function took the request. Check the value that reached the database.',
    'Read back both the number and its source. The test tool should be the writer. If you see the sensor instead, another post may have overtaken your test.',
  ],
  b4: [
    'List the programs the mission needs. The launcher is responsible for starting each process. The database is responsible for moving their messages.',
    'Read down the launch log. The database starts at zero. The sensor, filter and helm start two hundred milliseconds apart, in that order.',
    'Compare the wanted names with the connected names. If a program appears only in the first list, look at its launch entry before changing its subscriptions.',
  ],
  b5: [
    'Trace the depth script against the mission clock. A five metre reading belongs at two seconds. A ten metre reading belongs at six seconds.',
    'Follow the trace to twelve seconds. Zero depth now means the vehicle surfaced. Plotting records in file order can make time run backwards.',
    'Order the measurements by their original times. The surface sample must end the dive even if a deeper, older sample was received later.',
  ],
  b6: [
    'Look at the client list. Two relays connected. That tells us that both programs started, but says nothing about the messages moving between them.',
    'Find the first east message. At one second the test program writes nine. One relay must read east and publish west. The other reverses those names.',
    'Watch the post counters. In this example they differ by a single message after ten seconds. If both stay near zero, check which key each relay reads.',
  ],
  'masc-080': [
    'Watch the stream of depth and heading reports. A registration tells the database which keys to forward to the application.',
    'The connection fails at ten seconds. It returns two seconds later. Restoring the connection alone can leave a client receiving no fresh data.',
    'Register again when the connection returns. In the measured interval after the break, expect twenty four messages on each channel. Check both counts.',
  ],
  l4: [
    'Start with the first depth and its timestamp. One point gives a position. You need two different times to measure a rate.',
    'Subtract the previous depth from the new one. Divide by the elapsed seconds. A positive answer here means Nautilus is descending.',
    'The reference trace contains thirty two readings and thirty one rates. The first rates are half a metre per second. Where would an extra rate have come from?',
  ],
  'masc-082': [
    'The sensor sends ten values each second. The reporting program runs twice each second. The two clocks are deliberately different.',
    'Open one half second of incoming mail. Five values should contribute to one report. Accumulate the sum and the count as the messages arrive.',
    'At the tick, divide and publish once. The example mean is twelve. Clear the batch so that the next report describes only new water.',
  ],
  tester: [
    'Inspect the input first. There are no depth reports between six and eleven seconds. The last value can look reasonable throughout that gap.',
    'The watchdog checks the age at regular intervals. Follow the stale flag from zero at five seconds to one at nine seconds.',
    'Look again at twelve seconds. Fresh data has cleared the warning. If the warning itself comes late, identify which long job delayed the watchdog.',
  ],
  'masc-084': [
    'Find the configuration block for this particular alarm. A similarly named setting in another block should have no effect on it.',
    'Set the maximum depth to twenty five metres and try a thirty metre reading. Expect an alarm. Now remove the setting and observe the default.',
    'Try the digit four followed by the letter O. That is malformed input. Report the configuration error separately from a valid setting that was left out.',
  ],
  'masc-085': [
    'Freeze the community clock at twenty eight seconds. Read the publisher and age alongside each value. An old depth is still visible in the database.',
    'The compass has just reported. The last depth came at twenty seconds. Its age is eight seconds even though the value still looks realistic.',
    'Compare each age with the normal reporting interval. Identify the quiet publisher before changing the alarm or restarting a healthy subscriber.',
  ],
  l6: [
    'Read the trace at time zero. Deployment and return are both false. Without an active behaviour the helm should issue no course command.',
    'At twenty seconds deployment becomes true. The helm selects ninety degrees. That is a desired heading. The steering controller must still turn the vehicle.',
    'At eighty seconds return becomes true as well. The selected course changes to two hundred and fifty degrees. Which behaviour should win the conflict?',
  ],
  alpha: [
    'Start with the planned visits. Mark each waypoint name as the vehicle reaches it. The order is part of the mission requirement.',
    'After A and B, watch for the added visit to F. Continue through C, D and E. Reaching a point early should not skip the next one.',
    'Compare both rows through the final A and B. Counting unique points alone would hide a missing repeat. Check the final stopping condition too.',
  ],
  bravo: [
    'Begin with a dive cycle. One condition initiates the climb. A different condition should release Nautilus from the surface to resume its work.',
    'Read the time at the surface. In this run the climb speed is a fifth of a metre per second and the surface time is sixty three seconds.',
    'Count distinct visits over fifteen minutes. The example returns twice. A vehicle that stays on the surface can produce many surface readings but only one visit.',
  ],
  l18: [
    'Follow the distance to the waypoint as Nautilus approaches. Outside the arrival radius, the arrival condition is false.',
    'The first crossing occurs at fourteen point one seconds. Compare the previous state with the new state and record a single arrival.',
    'The next reading is still inside the radius. No new crossing occurred. If the count keeps increasing, the code is reporting a state instead of a transition.',
  ],
  zig: [
    'Watch for the waypoint report at sixty seconds. Save that moment as an event. Subsequent control ticks should use the same starting time.',
    'During the turn, compare the command with the original course. The example offsets the command by forty five degrees. Avoid adding the offset on every tick.',
    'After the turn, release the offset. Twenty five seconds later the direction error in this example is zero. Check the end of the turn as carefully as its start.',
  ],
  modem: [
    'Trace the packet of one hundred and twenty five bytes. It reaches the queue at three seconds, but the modem cannot transmit whenever it likes.',
    'Find the next slot at ten seconds. The nearer boat receives the packet at twelve seconds. Separate the seven seconds of waiting from the two seconds after transmission starts.',
    'Now look at the boat nine kilometres away. The same send event produces no delivery. Your program must distinguish queue time, transmission and loss.',
  ],
  goby: [
    'Read the chart at the receiver. Each mark represents a quarter of a second. Dark intervals show the packets occupying the channel.',
    'Alpha arrives between two and three seconds. Bravo begins a tenth of a second later. Follow the overlap. Different send times do not guarantee separate arrivals.',
    'Allow one second for the packet, two for the largest travel delay, and half a second of guard time. Test slots three and a half seconds apart.',
  ],
  l7: [
    'Listen for reports from two different communities. Every report must carry an identity, a depth and a measurement time.',
    'Read the first track at one hundred and fifteen seconds. It reports twenty one and a half metres. Five seconds later the second vehicle reports forty eight metres.',
    'Ask for the first vehicle again. The second report should leave its depth untouched. Store the latest valid report under each vehicle name.',
  ],
  l9: [
    'Trace the temperature message at five seconds. Its destination is the second vehicle. The shore service uses a recent position to decide whether to forward it.',
    'The destination was heard seventy metres away. The position is fresh. Follow the successful transfer and find fourteen point five in the receiving community.',
    'Compare the next messages with that first delivery. Check both distance and position age. A stale position can make a plausible range estimate useless.',
  ],
  bridge: [
    'Read the three outgoing histories. The temperature changes on every report. The salinity stays fixed. Depth increases steadily.',
    'Compare those names with the receiving side, character by character. The depth name has changed case. Its received history also has missing values.',
    'Separate renaming from packet loss. A repeated salinity value alone cannot tell you how many reports arrived. Use source names, counts and timestamps together.',
  ],
}
