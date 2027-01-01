## b1 3 db shell | Launch the MOOS database
+ Start and stop a named community, then distinguish a host from a port.
A host identifies a computer. A port identifies a service on it. localhost means this machine. Start in the extracted kit directory with the MOOS bin directory on PATH. Keep exercises on your own machine.
@ bash | MOOSDB
This starts a server with defaults, normally on port 9000. Read the startup banner. A warning about the missing mission file is expected in this bare launch. Press Control C to interrupt the foreground process before continuing.
: base.moos | localhost | Port 9017
@ ini | ServerHost = localhost\nServerPort = 9017\nCommunity = inlet
These are the three settings inside base.moos. The first two define the endpoint. The community name identifies the group in reports. A .moos mission file is plain text shared by the participating applications.
@ bash | MOOSDB base.moos
> The new startup should identify inlet and port 9017. Two communities on one host need distinct listening ports even if their names differ.
~ Launch the named database. Leave it running in terminal A. In terminal B change to the same kit folder and check the file with cat base.moos. | Use pwd in both windows. | Compare the port in the file to the server banner. | Both identify 9017. Keep terminal A for the next two lessons. | A bind failure can indicate another server on that port. Stop your earlier lab process or change the port for every participant.
? Two servers use different names but the same listening address. What should change? | One port | Only the label | The sensor units | Changing a label does not free a socket. Allocate another port.
! Which hostname means this computer? | localhost | A peer on another host must use a reachable address instead.
= Record the host, port and community together.

## b2 3 db alpha | Scope variables with uXMS and uMS
+ Inspect source, post time and value before diagnosing a silent node.
A scope is a client that shows traffic of interest. uXMS works in a terminal. uMS is the older graphical tool. The 2012 FLTK build workaround applies to that historical GUI. The headless kit uses uXMS.
@ bash | uXMS base.moos --all --show=time
Run this in B with the server running in A. The file selects the server. The all option lists variables and the time option shows when they were posted. Check DB_UPTIME and the list of clients. Use Control C to stop the scope alone.
: DB_UPTIME | uXMS filter | Source + time
@ bash | uXMS base.moos DB_UPTIME DB_CLIENTS NAV_SPEED -st
The variable names narrow the display. The last switch enables source and time columns. A requested variable may be blank until its first post. With a GUI installation, open uMS with the same file and connect to inspect the same community.
> Rising uptime with a blank NAV_SPEED tells you the server and scope can communicate. It gives no evidence that a navigation publisher has started.
~ Disable SpeedCheck in the browser, publish 4, then re-enable it and publish again. Compare TALLY and FAST. | Each subscribes independently. | Check which row has a newer time. | The counter receives both updates. The threshold result resumes only on the second. | If every variable freezes, check whether the scope is paused before restarting the database.
? What does increasing DB_UPTIME establish? | The database is running | All sensors are valid | A vehicle is moving | Uptime comes from the server. Sensor health requires separate evidence.
! What is the name of the terminal scope? | uXMS | uMS is its graphical counterpart.
= Scope a server heartbeat alongside the variable under investigation.

## b3 3 db alpha | Inject a test value with uPokeDB
+ Isolate a publisher fault by supplying a known input.
A poke is an intentional publication during a test. It replaces the need to start a sensor for every diagnostic. This exercise follows the Lab 3 PDF because the OCW poke page repeats the scope instructions. Use only the local simulated community.
: uPokeDB | NAV_SPEED | Observer
@ bash | uPokeDB base.moos NAV_SPEED=2.5\nuPokeDB base.moos NAV_SPEED=4
Run in a third terminal. Each command connects briefly and posts a number. Keep the filtered scope in B visible. Database variables have types. A numeric 4 and a string containing the character 4 may look alike but an application can reject the second.
> A speed check with a strict threshold of 3 m/s returns zero at 3 and one at 3.1. Testing just below, at and above a boundary catches a surprisingly common error.
~ Publish those three cases in the browser. On the native system repeat the pokes and verify the source and changing value in B. | The native base mission has only the database. | Only the browser includes the SpeedCheck subscriber. | Expect NAV_SPEED to update in both. Stop all three native terminals with Control C where still running. | A continuously running sensor can overwrite a manual poke immediately. Stop the test publisher or use a dedicated input.
? Which test distinguishes greater-than from greater-than-or-equal at 3? | Exactly 3 | 0 | 9 | Only equality makes the predicates disagree.
! Enter the native publication command name. | uPokeDB | The utility connects briefly and posts to a chosen community.
= Use controlled inputs to separate transport, type and decision errors.

## b4 3 db shell | Launch processes with pAntler
+ Replace a group of manual launches with a repeatable process list.
A launcher starts multiple programs from the same mission file. Its job resembles starting services in order. It does not guarantee that a sensor is ready just because its process has started.
@ ini | ProcessConfig = ANTLER\n{\n  MSBetweenLaunches = 250\n  Run = MOOSDB @ NewConsole = false\n  Run = uTimerScript @ NewConsole = false\n  Run = pXRelay @ NewConsole = false\n}
The block name selects the launcher. The spacing is milliseconds between starts. Each Run entry gives an executable. Sharing the current console avoids opening separate windows. Other blocks in tide.moos configure those programs.
: pAntler | MOOSDB | Timer + relay
@ bash | pAntler tide.moos
> With three launches and 250 ms spacing, the nominal offset to the third is two gaps, or half a second. Connections can take longer, so confirm DB_CLIENTS.
~ Run the kit mission in A. In B run uXMS tide.moos DB_CLIENTS NUM_VALUE TALLY -st. | Stop the bare database first. | Look for uTimerScript and pXRelay. | The timer changes NUM_VALUE and the tally climbs. Leave A running. | A client missing from the list may be absent from PATH. Run command -v pXRelay in A’s shell after stopping the mission.
? Which setting controls spacing between process starts? | MSBetweenLaunches | AppTick | ServerPort | AppTick sets an application rate and the port selects an endpoint.
! Five launches spaced 200 ms apart span how many milliseconds from first to last? | 800 | Four gaps of 200 ms separate five launches.
= A process list records intent. The client list confirms connections.

## b5 3 db shell | Script time and record history
+ Replay a deterministic input sequence and inspect event timing.
A scripted poke lets two builds face the same inputs. uTimerScript schedules posts against mission time. AppTick is the requested application update frequency in hertz, meaning iterations per second. CommsTick concerns communications. Actual delivery also depends on scheduling and the client implementation.
@ ini | paused = false\nevent = var=NUM_VALUE, val=3, time=2\nevent = var=NUM_VALUE, val=5, time=3\nreset_max = nolimit\nreset_time = all-posted
These lines illustrate the timer block. It starts unpaused, publishes 3 after two seconds, then 5 after three. The reset settings repeat after the final event. The kit adds four more posts to exercise a sliding window.
: Event clock | NUM_VALUE | History
@ bash | uXMS tide.moos --history=NUM_VALUE
> At 8 Hz each update budget is about 125 ms. A post due just after a tick may wait until the next. An event configured with time=5:10 adds a random interval, useful after a repeatable baseline.
~ Stop the scope and run the history command. Observe one cycle. For disk logging add a pLogger launch and copy the pLogger block from inlet.moos into a copy of tide.moos. Restart from a writable directory. | Leave only one DB running. | Look inside the new log directory for an .alog file. | NUM_VALUE cycles through 3, 5, 7, 9, 11 and 2. Stop the mission before the relay lesson. | If no file appears, check that the logger has a Run entry as well as its settings block.
? How can you recover posts from before a scope attached? | Read a log recorded from launch | Increase the scope refresh rate | Rename the DB | A history view can only collect what it receives. A prior logger can preserve earlier traffic.
! How many milliseconds separate ideal ticks at 4 Hz? | 250 | One second divided by four gives 0.25 s.
= Establish a repeatable input and preserve the trace before randomising timing.

## b6 3 db alpha | Break the pXRelay stalemate
+ Predict a feedback loop between two aliased applications.
The same binary can run twice under different names. The tilde alias in relay.moos lets each client connect with a unique identity and read a matching configuration. One subscribes to EAST and publishes WEST. The other does the reverse.
: EAST | pXRelay_East | WEST
@ bash | pAntler relay.moos
In another terminal start the scope below. Both clients are waiting. The program counts received messages and emits an incrementing tally. In the pinned version the first tally is one even when the numerical seed is nine.
@ bash | uXMS relay.moos EAST WEST -st
@ bash | uPokeDB relay.moos EAST=9
Run the poke in a third terminal. One input triggers the next. The counter is maintained independently by each process. A high tick frequency permits more exchanges but cannot create the first event.
> Disable the relay in the browser, post twice, then re-enable and post again. The tally advances only for mail delivered while the relay is running. The browser models one relay and a monitor so that you can step through each publication.
~ Start the native loop, measure the change in WEST over ten seconds and divide by ten. Stop pAntler after the test. | Confirm unique aliases in DB_CLIENTS. | Seed the exact incoming name. | Both counters run after the first poke. Record your measured posts per second. | Missing one direction freezes the loop. Trace OUTGOING_VAR on one side to INCOMING_VAR on the other.
? Both processes are connected but no counter advances. What comes first? | Seed EAST once | Rename both to the same alias | Increase depth | Both are event-driven and initially waiting. One seed creates the first delivery.
! Which named output does the East relay publish? | WEST | The name of the application refers to the input side in this file.
= A feedback loop needs a seed, two matching paths and a termination strategy.

## l4 4 db cpp | Write a MOOS application
+ Build pSequence and turn incoming numbers into a verifiable rolling result.
A callback is a function the framework invokes for you. OnStartUp reads parameters. OnConnectToServer registers subscriptions, including after reconnection. OnNewMail receives a list of messages. Iterate runs periodically and is a suitable place to spread work over several ticks.
: Register input | OnNewMail | Notify result
@ cpp | for (const auto& msg : mail) {\n  if (msg.GetKey() != input || !msg.IsDouble()) continue;\n  window.push_back(static_cast<int>(msg.GetDouble()));\n}
Each loop borrows one message. Skip wrong names and types. The cast truncates toward zero. The kit checks bounds before conversion. Its deque is a double-ended queue. Once five values have arrived, inspect them, emit an answer and remove the oldest.
> The product of 3, 5, 7, 9 and 11 is odd because every factor is odd. A single even entry makes it even. Check each remainder on division by two to avoid multiplying large numbers. With 2 as the next post the window becomes 5, 7, 9, 11, 2.
@ bash | cmake -S . -B build -DMOOS_DIR="$HOME/moos-ivp/build/MOOS/MOOSCore"\ncmake --build build\n./build/pSequence tide.moos
Run the first two commands in the kit. They configure a separate build directory using the upstream MOOS package, then compile the targets. Start pAntler tide.moos in another terminal before running the last command.
~ Scope SEQUENCE_RESULT using uXMS tide.moos SEQUENCE_RESULT -st. Change Length in the pSequence block to 3 and restart that app. | Verify NUM_VALUE changes first. | Count fields between values= and the comma. | With length 3, the last three inputs 9, 11, 2 yield values=9:11:2,output=even. | A Run line starts a process. A configuration block alone will not start your new client.
? Which callback should renew subscriptions after reconnection? | OnConnectToServer | The destructor | main after Run returns | The connection hook runs again when communication resumes.
! How many odd factors are required for an odd product of five integers? | 5 | Even one even factor changes the parity.
= Filter and validate mail before updating bounded state.

## tester 4 db cpp | Test output and budget work
+ Write an independent tester and keep a slow calculation from delaying fresh mail.
The Lab 4 update defines a string contract. Split the record at the comma, each field at its first equals sign and the values at colons. The toolkit functions parseString, biteString and stripBlankEnds split, consume a prefix and trim whitespace respectively. A tester must reject missing fields and invalid numbers.
### Read a Python example
A Python file is a text file ending in .py. Save a complete example as check.py, keep the leading spaces and type python3 check.py from its directory. Python executes the file from top to bottom. A line starting with def names a function. Indentation groups the statements in that function, and return supplies a result to its caller. Calling print makes a result visible in the terminal.
Here split separates a record into fields at the delimiter you give it. The expression inside square brackets builds a list of integers by visiting each field in turn. A percent sign computes the remainder after division. Odd inputs leave a remainder of one. The function all requires each tested value to count as true.
@ python | def verify(record):\n    values, answer = record.split(',')\n    assert values.startswith('values=')\n    terms = [int(x) for x in values[7:].split(':')]\n    parity = 'odd' if all(x % 2 for x in terms) else 'even'\n    return answer == 'output=' + parity\nprint(verify('values=3:4:5,output=odd'))
The function parses a well-shaped record and recomputes parity independently. all requires each remainder to be nonzero. The printed False exposes a bad result. In a running client catch malformed input and publish a diagnostic instead of stopping.
### Run the native tester
The kit includes a compiled counterpart called pSequenceTester. Rebuild it using the CMake commands in the preceding lesson. In terminal A, inside the kit directory, run the three commands below. The test checks one correct record, one incorrect decision and two malformed records. A passing result ends with 100 percent of tests passed.
@ bash | ctest --test-dir build --output-on-failure\nexport PATH="$PWD/build:$PATH"\npAntler sequence.moos
The first line runs the tests registered in CMake. The second lets the launcher find both compiled applications. The third starts a fresh test community on port 9021. Its timer draws numbers between 1 and 20 and rounds to a unit step. A three-element window gives a short trace to check by hand.
@ bash | uXMS sequence.moos NUM_VALUE SEQUENCE_RESULT SEQUENCE_CHECK -st
Run this scope in terminal B from the same kit directory. Compare each received number with the rolling window. The reply arrives a little later than the record, so compare timestamps before diagnosing a mismatch. In one test, 20, 19 and 12 produced even and the independent tester published correct.
In tester.cpp, find locates the separator before the answer. The substr calls isolate the fields. Each pass through the loop reads the next integer using from_chars. Checking the end pointer rejects partially parsed text such as 3m. Once an even integer appears, the result must be even, so the tester never has to multiply the values. Change the output rule in a working copy of sequence.cpp, rebuild and repeat. The tester should now flag incorrect results. Restore your baseline afterwards.
: Receive jobs | Bounded slices | Tagged results
The second MIT exercise used pPrimeFactor and a tester to illustrate long jobs. Give every job a receive number, elapsed solve time and completion number. Preserve original input and the answer. A fast job can finish first. Use small units of work and return to mail processing regularly.
> At 4 Hz a whole iteration has 250 ms. Reserve 50 ms for other tasks. Four 50 ms chunks fit in the remaining 200 ms. If three chunks belong to one large job, a small fourth job can make progress.
~ Run python3 scheduling.py in the kit. Reverse the job lengths. Explain the order in the output and design a tester that matches by receive number. | Do not match by row index. | Use a dictionary keyed by job ID. | The one-slice job completes before the longer one even if it arrived later. | If the short job waits for every slice of the long one, put unfinished jobs at the back of the queue instead of looping on one.
? Which field joins results to requests when completion order changes? | Receive identifier | Completion index alone | Last printed time | The stable receive identifier survives reordering. Time can be ambiguous and completion order changes.
! With 200 ms free and 25 ms per chunk, how many whole chunks fit? | 8 | Divide the remaining budget by the worst case per chunk.
= Check both correctness and responsiveness under uneven workloads.

## l5 5 acoustic link | Sound rays in a layered ocean
+ Explain why an underwater acoustic link can miss a receiver even with a clear geometric line of sight.
A sound pulse is a moving pressure disturbance. Temperature, salt and pressure change its speed. A wavefront turns because one part moves faster than another. Rays, lines drawn perpendicular to the wavefront, bend towards slower water. A minimum in the Munk deep-ocean sound-speed profile can guide rays around a channel axis.
: Slow layer | Curved ray | Receiver
$ c(z)=c_0+gz,\qquad a=\cos(\theta)/c(z) | Sound speed at depth equals surface speed plus gradient times depth. Horizontal slowness is cosine of grazing angle divided by speed.
Depth z increases down in metres. Surface speed c zero is in m/s. Gradient g is change in speed per metre. The grazing angle θ is measured from horizontal. In a horizontally layered, stationary medium a is constant along a ray, in seconds per metre. This is Snell’s law in the convention used by the handout.
> At 100 m with c zero of 1,480 and g of 0.016 per second, speed is 1,481.6 m/s. At a horizontal turning point cosine is one. If the conserved value is 1/1500, the turning speed is 1,500 m/s and the linear profile reaches it at 1,250 m.
A bundle of nearby rays forms a ray tube. As its cross-section expands, energy spreads and pressure amplitude generally falls. In uniform water, doubling spherical range quadruples area and halves pressure amplitude. Focusing and boundary reflections complicate that picture.
~ Increase temperature in the link calculator while holding range and depth fixed. Compare the computed delay with the linear-profile example. | The calculator assumes a uniform path. | Hold salinity fixed and compare distance divided by speed. | Warmer water in this range generally gives a shorter travel time. The scalar calculation cannot predict a shadow zone. | A profile describes variation with depth. A single average speed erases refraction.
? Which ray property stays constant under these assumptions? | Horizontal slowness | Depth | Grazing angle | Refraction changes angle as local speed changes. Their ratio in Snell’s law stays fixed.
! At 500 m depth with the example gradient, find sound speed in m/s. | 1488 | Add 0.016 times 500 to 1,480.
= A bulk delay model and a refracted path model answer different questions.

## ray 5 acoustic link | Calculate a direct arrival angle
+ Use the linear-profile geometry to test an elevation message from a running client.
In a linear profile the ray is a circular arc. In the range-depth plane put the transmitter at range zero and the receiver at horizontal range r. The circle centre lies at depth minus c zero divided by g. Both endpoints must be equally distant from it.
$ h=\frac{r^2+(z_1-z_0)(z_1+z_0+2c_0/g)}{2r} | The horizontal centre is range squared plus the difference in depths times their shifted sum, divided by twice the range.
Here h is centre range in metres. z zero and z one are transmitter and receiver depths. The tangent slope at launch is h divided by the transmitter’s height above the mathematical centre, using depth-positive-down coordinates. Negate its arctangent for elevation positive up. With zero gradient use the straight segment.
: Two positions | Test arc bounds | ELEV_ANGLE
> Equal depths of 100 m and 1,000 m separation give h of 500 m. The shifted depth is 92,600 m. Negative arctangent of 500 divided by 92,600 is about −0.309°. The ray initially dives. If the extremum between endpoints intersects a boundary the program reports NaN, meaning no valid direct answer.
@ bash | ./build/angle\n./build/pCommunicationAngle tide.moos
The standalone test checks a flat profile and a boundary intersection, then prints the example. For the client keep tide running and supply both positions from another terminal.
@ bash | uPokeDB tide.moos NAV_X=0 NAV_Y=0 NAV_DEPTH=100 COL_X=1000 COL_Y=0 COL_DEPTH=100\nuXMS tide.moos LAB05_ANSWER ELEV_ANGLE -st
~ Compare the two outputs. Then set COL_X to 100000 and repeat all inputs. | The client rejects positions older than 20 s. | Refresh all six variables together. | First about −0.309 degrees, then an invalid direct arc. The optional second program argument gives the app a separate alias. | If the angle is positive for the equal-depth example, check the inversion from depth to elevation.
? Why test the interior extremum? | The arc may touch the bottom between valid endpoints | Both endpoints must always be identical | It changes the payload length | An interior maximum depth may exceed the water depth even if both vehicles are shallow.
! With equal depths and 800 m horizontal separation, what is h in metres? | 400 | The depth difference vanishes and the centre lies halfway along the range.
= Check both geometry and freshness before publishing an acoustic steering estimate.
