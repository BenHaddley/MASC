## l22 22 front refuel | Brief the Charles River exercise
+ Translate the Pavilion field assignment into a repeatable two-vehicle simulation.
MIT combined physical Kingfisher surface craft with an environmental sensor simulated on shore. The boats supplied real motion over the Charles River while the measurement model supplied a hidden front. This separates the difficulty of handling a vehicle from the repeatability of a scientific experiment.
: Shore model | Two vehicles | Joint estimate
The original architecture replaced simulated navigation and thrust with satellite fixes, a compass and an actuator interface. Time warp was removed. Each vehicle started only its own community. The shore computer brokered observations and communications. Our virtual version keeps both boats inside the browser and the test field in local metres.
> Write a mission card specifying the scientific question, coordinate origin, two launch points, return condition and evidence of success. For a boundary near 16°C, require valid observations on either side, repeated crossings and a complete return trace.
~ Select Front survey with two vehicles. Set depth to zero to represent the Kingfishers. Identify the launch points, controller, sampling service and operator recall before starting. | Review Figure 3 of the in-water handout. | Decide who owns an emergency recall when the link is down. | The local timeout remains available independently of peer traffic. Describe one risk absent from the browser. | Simulation does not confer authority or training to operate on public water. Keep this exercise virtual.
? Which measurement was simulated on shore in the historical field assignment? | The environmental front | The entire boat motion | Every operator decision | Physical platforms navigated while shore supplied the repeatable front sensor model.
! What depth in metres represents a surface craft here? | 0 | Zero is the local water surface.
= Record which parts are real, simulated and estimated before interpreting results.

## region 22 fleet avoid | Check a working area and abort plan
+ Evaluate a simulated boundary buffer before committing to a route.
The original Pavilion polygon follows the usable radio area in the handout. The teaching chart instead spans 400 m east and 220 m north. A geofence is a software boundary. A warning should occur while the vehicle can still turn. A plan that fits by its waypoint coordinates can fail between points.
$ m=v\tau+R+e | Screening margin equals speed times response delay plus turn radius plus position allowance.
Here m is a rough margin in metres, v is speed in m/s, tau is response time in seconds, R is nominal turn radius and e is a position allowance in metres. This is a simplified exercise for a normal approach to a straight edge. It omits current, stopping and real vehicle dynamics.
: Predicted track | Boundary test | Recall
> With 2 m/s, three seconds of delay, 8 m radius and 4 m uncertainty, leave 18 m. A planned point 12 m from the edge fails this screen. A corner requires checking both edges.
~ Run python3 preflight.py. Move one point to east coordinate 399, check the warning and repair the route. Practise Return home before survey completion. | Compare distance to each of the four edges. | Use the smallest clearance. | The outlying waypoint fails and a centred replacement passes. The operator recall should change both goals immediately. | This screen is separate from the chart editor. A valid GO line may still be a poor route.
? Which geometry should a final check inspect? | The swept path and uncertainty | Just the final point | A list of vehicle names | Turns can extend beyond an otherwise valid set of vertices.
! At 1 m/s, 2 s delay, radius 10 m and allowance 3 m, give the margin in metres. | 15 | Two plus ten plus three.
= Test the return path and the operating area before collecting scientific data.

## l23 23 front auv | Log the first river transect
+ Preserve raw environmental data with enough context to reproduce a plot.
A useful measurement needs a source, collection time, location, units and quality. Arrival time alone moves delayed data to the wrong place in a moving-front estimate. A real time clock may be UTC, the common civil time standard. The teaching model records seconds from launch.
@ ini | UCTD_SENSOR_REQUEST = vname=alpha\nUCTD_SENSOR_REPORT = vname=alpha,utc=100,x=42,y=81,temp=15.7
The first post asks the simulated sensor service for a sample. The second illustrates a reply. Parse the named fields rather than relying on their order. Validate the numeric values and associate time with a navigation fix before adding a measurement.
: Request | Timed observation | Immutable log
> A reply arrives eight seconds late while the boat travels at 2 m/s. Pairing it with present position can place it 16 m downstream. Preserve collection time even when plotting an arrival timeline.
~ Run the paired Front survey and download the JSON report. Inspect the first observation from each boat. Compare observation time and track order with the event list. | Open the saved file as text or use analyse.py. | The report separates vehicle arrays and preserves source numbers. | Identify x, y, t, temp, salt and source. Record the settings that generated them. | If a file contains no observations, check that the survey ran past the first simulated second before download.
? Which time belongs in the physical front model? | Collection time | Browser download time | Report printing time | The physical field changes while the packet travels.
! A 3 s uncorrected delay at 2 m/s produces what distance offset in metres? | 6 | Multiply speed by time.
= Preserve raw samples and collection coordinates before filtering or sharing.

## share 23 front pab | Add a collaborator’s observations
+ Merge delayed measurements without counting repeated transmissions twice.
Reliable sharing needs an origin, a sequence identifier and a rule for duplicates. A local measurement can travel through the partner and return to the sender. Without provenance the same observation silently gains weight in the estimator.
: Agent sample | Buffer and send | Unique record
@ python | merged = {}\nfor row in local + received:\n    key = (row['source'], row['t'])\n    merged.setdefault(key, row)\nordered = sorted(merged.values(), key=lambda r:r['t'])
This fragment uses the simulation’s one sample per source per second. setdefault retains the first copy. Sorting uses collection time. For faster or rebooting devices add a mission ID and monotonically increasing sample number. Validate duplicates for disagreement before discarding them.
> Alpha and Bravo each measure at second 40. These are two observations. A retransmission of Alpha’s record at second 52 makes three arrivals and only two distinct samples.
~ Disable peer communication for 30 seconds, then restore it. Inspect peer counts, download the report and reconstruct the union. | An outage is not a sensor failure. | Compare local counts with sent and received values. | On reconnection the buffered observations are forwarded. A real limited modem would need a queueing policy and might discard old entries. | Never rebroadcast received rows as new local observations. Preserve source through every hop.
? Why is time alone a poor deduplication key? | Two vehicles can sample simultaneously | A clock has no units | Two temperatures must differ | Simultaneous records from different sensors are legitimate.
! Two local rows, three incoming rows and one exact duplicate give how many unique records? | 4 | Remove the single overlap from five total rows.
= Reconstruct the physical observation set independently of packet arrival order.

## l24 24 front avoid | Handle a sensor outage
+ Distinguish a missing CTD from a failed navigation solution and choose a degraded mode.
A hull inspection illustrates why failure type matters. A missing scientific reading reduces coverage. Losing the relative location of the hull invalidates a planned pass. These require different responses. Here we inject only a scientific sensor fault while navigation remains available.
: Freshness check | Hold survey plan | Recover evidence
A watchdog compares the last valid sample time to the current clock. Record the gap, stop forming temperature brackets and keep the last valid route until the sensor recovers or the local deadline expires. Let the other vehicle continue to gather independent data.
> With one observation per second and a 15 s dropout, expect fifteen missing readings if the entire fault occurs during survey. Never insert fifteen zero temperatures. The fabricated cold-water edge would cause a false manoeuvre.
~ Set the Alpha dropout to start at 30 s. Use Front survey, run to completion and compare with a clean run. | Select the paired vehicle setting. | Inspect Alpha’s invalid count and Bravo’s raw observations. | Expect 15 invalid samples on Alpha and zero on Bravo under the default route. Both should recover. | A crossing interpolated between the last pre-fault reading and the first post-fault reading has an unknown path between. Break the bracket at the fault.
? Which evidence distinguishes a failed probe from a lost link? | Local timestamps and receiver counts | Receiver silence alone | A coloured icon | Local data can continue during an outage. A local measurement gap indicates a different failure.
! At two samples per second how many expected readings fall inside a 15 s outage? | 30 | Rate multiplied by duration gives sample count.
= Respond to the failed capability and keep uncertainty visible.

## recovery 24 fleet refuel | Rehearse autonomous recovery
+ Verify that each vehicle can end a mission without continuous communication.
The recovery plan is itself a mission. It needs a trigger, a reachable destination, an arrival tolerance and a stopped state. Separate the sampling deadline from the time budget needed to get back. Returning early may preserve enough data for a useful result.
$ t_r=d/(v-u)
| Estimated return time equals remaining distance divided by forward speed minus opposing current.
Here d is return distance in metres, v is through-water speed and u is a directly opposing current in m/s. Return time is seconds. The denominator must be positive. Allow extra time for turns and uncertainties outside this simple estimate.
: Survey deadline | Home waypoint | Recovery check
> At 150 m from home with 2 m/s available and 0.5 m/s opposing, budget at least 100 s plus reserves. At equal speed and current the formula has no finite solution.
~ Set the survey limit to 90 s and switch off communications. Confirm that both boats independently change to return and finish near their own starts. | Let the mission run after the deadline. | The deadline ends sampling. It is not an instant teleport home. | The report shows final separation below 4 m from each home, zero depth and a recovery event. | An outdated home coordinate can send two boats to the same target. Verify both before launch.
? Why record recovery after the last sample? | The sampling deadline excludes the return transit | Sampling proves recovery | Logs automatically stop the boat | Collection can finish far from home. Recovery must be demonstrated separately.
! With an opposing current of 1 m/s and speed 3 m/s, how many seconds cover 100 m? | 50 | Net speed is 2 m/s.
= End the scientific task with a separate, observable return and recovery sequence.

## l25 25 front gulper | Evaluate the front estimate
+ Compute an error metric and apply the original time penalty.
The field exercise scores estimated parameters relative to hidden truth. Parameter error differs from a temperature residual. A model can fit a short line while giving a poor wavelength. Specify units and any scaling before combining errors measured in different quantities.
$ S=100/(\gamma E),\quad\gamma=\max(1,t/500)
| Score equals one hundred divided by time penalty times root mean square error. Time penalty is the larger of one and elapsed seconds over five hundred.
S is the exercise score, E is positive root mean square parameter error, t is elapsed survey time in seconds and gamma is dimensionless. A perfect zero error makes this historical formula singular. State the error directly in that case.
: Parameter errors | RMS | Time penalty
> With E equal to 2 and t equal to 400, score is 50. At 750 s gamma becomes 1.5, lowering the score to 33.33. A longer trial wins only if it reduces error enough.
~ Run fit.py. Record the estimated and true wavelengths. Use analyse.py on a completed browser mission to measure spatial crossing error separately. | Keep training and test observations apart. | Name the error quantity in each column. | Report metres for crossing error and degrees Celsius for temperature residual. Never label either as the original nine-parameter score. | Comparing two scores computed with different scalings is misleading. Freeze the evaluation before the run.
? Which result best checks whether a fitted front generalises? | Prediction on held-out transects | Fit on the original samples only | Number of code lines | New geometry and time reveal ambiguities hidden in fitting data.
! At 1,000 s and parameter error 2, what is the original score? | 25 | Time penalty two times error two gives denominator four.
= State what was estimated, how it was tested and what time cost you paid.

## logs 25 front auv | Reconstruct a failed run
+ Build a short incident timeline from a mission log.
Start from the first unexpected observation and work backwards. Identify the controller input, decision and actuator response for that instant. Native pLogger records variable posts in an asynchronous .alog. The browser exports JSON with raw arrays and a reverse chronological event list.
@ bash | python3 analyse.py mission.json
Run this inside the extracted kit after saving the browser report alongside the script. The argument is the report path. The reader checks both tracks, counts gaps and calculates positional error from the simulated ground truth independently of the detector.
: Source timestamp | First divergence | Replay
> Suppose communications disappear at 28 s and the CTD fails at 30 s. Bravo loses incoming packets first. Alpha’s local gap appears two seconds later. A single explanation for all missing samples would hide the second failure.
~ Recreate that order using the peer switch and automatic dropout. Save the report, identify the first gap and repeat after changing only the link. | Sort observations by collection time. | Check local samples before receiver totals. | The local gap persists in the second run. The network backlog changes. Write one conclusion and one uncertainty. | A clean final status can conceal earlier faults. Inspect events even after successful recovery.
? How should you isolate a suspected network failure? | Replay with only link state changed | Change noise, route and speed too | Remove all failure logs | A controlled replay changes one explanation at a time.
! What native log extension stores asynchronous variable posts? | .alog | pLogger writes an asynchronous log for later analysis.
= Make a fault explanation falsifiable with a controlled replay.

## l26 26 front gulper | Build the research mission
+ Implement a paired survey that discovers a boundary, shares evidence and returns under a fault.
The capstone is an independent extension of the Pavilion assignment. Your scientific question is where water passes through 16°C and how reliably two vehicles can estimate that boundary. The starter is an executable Python baseline. Change one policy at a time and preserve each version in Git.
: Discover boundary | Adapt and share | Recover and report
@ bash | python3 starter.py\npython3 reference.py
The starter writes a baseline report with adaptation disabled. First predict its track. The reference implements a second independent, discrete survey model so you can inspect every decision. Use the reference after trying the milestones. Both programs run locally using the Python standard library.
> A successful trial has independent evidence for motion, sensing, communication and recovery. A perfectly drawn line through the truth field is meaningless if the controller secretly read the truth parameters. Restrict it to vehicle observations.
^ capstone
~ Run three trials in Front survey with two vehicles. Use a fixed baseline, an adaptive run and an adaptive run with both a sensor gap and a link outage. Download each report. | Begin with zero noise and default geometry. | Apply the 15 s fault at 30 s and temporarily interrupt sharing. | Compare coverage, distance, crossings and recovery. Show the source change responsible for a measured difference. | If a run never finishes, inspect the time limit and remaining home distance. A report taken while moving is incomplete evidence.
? Which data may your controller use to locate a crossing? | Valid local and received measurements | Hidden generator coordinates | Future samples | Reading the hidden truth defeats the estimation task. Keep evaluation separate from control.
! Which command-line file provides the complete alternative implementation? | reference.py | It combines the starter’s environment with an implemented adaptive policy.
= Complete each milestone with a test and a saved artefact.

## defence 26 front auv | Defend your final mission
+ Deliver a reproducible mission report and evaluate it against explicit criteria.
Read your report as a reviewer who was absent from the trial. Start with one sentence naming the scientific question. Follow with the program revision, run settings, coordinates, estimator and comparison method. Include one plot or chart, a table of outcomes and a conclusion that acknowledges uncertainty.
: Reproduce | Compare | Defend
> A run that saves 80 m but loses half its valid crossings is not automatically better. Divide distance by usable crossings for both runs. If baseline is 800 m for eight and adaptive is 720 m for four, the costs are 100 and 180 m per crossing. Investigate the loss before claiming a win.
Keep an unmodified JSON evidence file. Describe how the receiver handles duplicate or late data. List the first fault time, duration and recovery evidence for both agents. End with one experiment that could disprove your conclusion.
^ rubric
~ Load your final browser report into the assessment below. Check the automatic evidence and complete the written defence in your notes. Compare with the reference report. | Confirm both agents are home before export. | Link every claim to a number in the evidence. | A pass requires a full recovery, shared observations, a detected failure and a defensible comparison. Re-run any missing milestone. | A passed file check cannot judge the scientific argument. Review the written criteria independently.
? Which comparison supports a claim about adaptation? | Same environment and faults with only policy changed | Best run against a random failure | Final position only | A matched comparison separates policy effects from unrelated changes and recovery success alone.
! At 900 m for six valid crossings, what is the distance per crossing in metres? | 150 | Divide total travelled distance by usable crossing count.
= Keep the evidence, explain your engineering trade-offs and identify the next uncertainty worth testing.
