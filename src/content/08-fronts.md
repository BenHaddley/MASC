## l18 18 front alpha | Detect a waypoint event
+ Build a Pulse behaviour from a change in waypoint index.
Debrief the search trial first. Identify one occasion where a decision depended on an event. A level says a condition is true now. An edge says it has just changed. Pulse marks a new leg once, five seconds after arrival. It should produce a visual report without steering.
: WPT_INDEX changes | Wait 5 s | VIEW_RANGE_PULSE
@ python | if previous is not None and index != previous:\n    due.append(now + 5)\nprevious = index\nwhile due and due[0] <= now:\n    print('pulse', due.pop(0))
This fragment runs at each tick. The initial index establishes a baseline. The list stores pending deadlines so two quick arrivals do not replace one another. A due event is consumed exactly once.
> At times 0, 4, 5 and 11 the observed indices are 1, 1, 2 and 2. A pulse is due at 10 s. The next available tick issues it at 11. Equality with 10 would lose the event.
For native development start from a behaviour skeleton, register the needed information variables, build a shared library, expose its directory to the helm and check that a no-op version loads. Add the post only after that check. Record position, time, radius and duration of each visual pulse.
~ Run python3 behaviours.py. Add an unchanged observation and a second quick arrival. Compare event counts. | Count index changes, excluding startup. | Trace the deadline list. | One report per actual change. In the simulation mark the same event against a waypoint in your notebook. | A repeated pulse on every iteration suggests that the previous index was never updated.
? Which comparison survives a missed clock tick? | Current time at or beyond the deadline | Exact equality only | Current time before the deadline | A late tick still consumes the pending event. Removing it prevents repeats.
! If the index changes at 18 s, when is the first pulse due in seconds? | 23 | Add the five second delay.
= Use edges to schedule work and levels to decide eligibility.

## zig 18 nav avoid | Turn a pulse into a ZigLeg
+ Give a temporary heading preference a bounded duration and release it cleanly.
ZigLeg uses the same event trigger but contributes a course preference. Five seconds after a new leg begins, hold an offset for ten seconds. The archived example uses 45°. Capture the reference course once. Adding 45° to the current heading on every iteration would continually move the target.
: Capture course | Offset preference | Release control
@ python | active = start <= now < start + 10\ntarget = (reference + 45) % 360 if active else None
The chained comparison gives a half-open interval. The modulo returns a compass heading. None stands for the absence of an objective. A native implementation checks its function pointer, sets the priority weight and returns it to the helm.
> With reference 340° and start time 25 s, the target is 25° through times just before 35 s. The normal waypoint preference then takes over. To make the offset visible its weight must overcome the competing preference.
~ Edit behaviours.py to test an offset of −45° and duration 6. Reproduce a diversion by applying a route edit in the chart, then restore the original goal. | Write the start and end times first. | Compare heading just before and after expiry. | The computed heading becomes 295° for a 340° reference. The preference disappears after six seconds. | If a behaviour appears in the loaded list but has no effect, inspect its run condition, its objective and setPWT in turn.
? Which value should remain fixed during the offset? | Captured reference | Continuously advancing target | Sample counter | A fixed reference prevents the target chasing the bow around a circle.
! Wrap 355° plus 20° into a compass course. | 15 | Subtract 360 from 375.
= Schedule, apply and remove the temporary preference as separate actions.

## l19 19 front gulper | Measure an ocean front
+ Locate a boundary in noisy observations and choose an appropriate sensor.
An ocean front is a zone where water properties change sharply across a short distance. A temperature change can suggest mixing or different water masses. Salinity, current and repeat observations help distinguish a front from a temporary surface effect.
A CTD measures a parcel near the vehicle. An acoustic sounder samples remotely along a beam. A fluorometer uses emitted light to estimate pigments, while an oxygen probe measures a chemical property. Each has a footprint, calibration and response time. A bottle sample collected at a known crossing can support a later laboratory check.
: Cold water | 16°C crossing | Warm water
$ G=(T_2-T_1)/(s_2-s_1)
| Temperature gradient equals change in temperature divided by the distance between samples.
T is temperature in degrees Celsius and s is distance in metres along a transect, a line across the region. G is the along-track gradient in degrees per metre. Reversing the direction changes its sign. Do not divide by zero when sampling at rest.
> Two readings, 14°C at 30 m and 18°C at 50 m, give 0.2°C per metre. Linear interpolation puts 16°C at 40 m. A track parallel to the boundary may see little change even when the cross-front gradient is strong.
~ Start Front survey with noise near zero. Inspect the first crossing. Increase noise and repeat. Which measurement would trigger a bottle sample? | Compare adjacent samples with positions. | Look for a persistent change on both sides of the expected midpoint. | Low noise gives a repeatable crossing. Extra sign changes may appear in noise. Compare salinity as supporting evidence. | A sensor lag of two seconds at 3 m/s can shift apparent position by 6 m. Align collection time with the track.
? Which route best exposes a cross-front gradient? | Cross roughly at right angles | Remain in one water mass | Follow one isotherm | An isotherm joins equal temperatures. A perpendicular transect samples both sides.
! What gradient in degrees per metre corresponds to a 3°C rise over 15 m? | 0.2 | Divide the temperature difference by the distance.
= Pair each sample with time and position, then choose geometry that crosses the feature.

## field 19 front gulper | Construct a moving front model
+ Interpret all nine physical and geometric parameters in the handout.
Choose east x and north y in metres. Subtract offset y zero from north. Rotate into coordinates along and across the front using angle θ. A rotation changes axes without stretching distances.
$ x'=x\cos\theta+(y-y_0)\sin\theta,\quad y'=(y-y_0)\cos\theta-x\sin\theta | Along-front distance combines east times cosine and shifted north times sine. Cross-front distance combines shifted north times cosine minus east times sine.
$ y_f=a e^{-x'/\alpha}\sin(2\pi x'/\lambda-2\pi t/P) | Front displacement equals amplitude times spatial decay times the sine of spatial phase minus time phase.
Amplitude a, decay distance α and wavelength λ are metres. Period P and time t are seconds. Pi radians represent half a cycle. Moving one wavelength or waiting one period restores the sine phase. The exponential damps the wave along the front.
$ T=(N+S)/2+(N-S)\arctan((y'-y_f)/\beta)/\pi | Temperature is the midpoint plus the side difference times the arctangent of scaled distance divided by pi.
N and S are limiting northern and southern temperatures in degrees Celsius. Width β in metres sets the transition scale. The arctangent input is dimensionless. Together with offset and angle these make nine parameters.
: Rotate axes | Calculate centre | Predict temperature
> At the centre the arctangent is zero. For side temperatures 12 and 20 the midpoint is 16. One positive width away the arctangent is pi over four and temperature is 14°C.
~ Run python3 fit.py. Double width, then reverse the side temperatures. Compare the gradients. | Width controls the steepness. | Reversal changes the sign. | Broader transitions reduce peak gradient. The browser uses a simplified sinusoid without rotation or decay and the opposite warm side. | Use radians inside the trigonometric functions and convert a degree-valued configuration once.
? Which parameter sets spatial repetition? | Wavelength | Period | Width | Wavelength repeats the spatial phase. Period repeats time phase and width smooths the transition.
! At the centre of a 13°C to 21°C front, what is temperature in °C? | 17 | Take the mean of the limits.
= Locate the centre in the correct frame before predicting the temperature.

## l20 20 front gulper | Filter readings and fit parameters
+ Distinguish observation noise, model mismatch and navigation errors.
Suppose one sample spikes after an electronic disturbance. A short median filter chooses the middle value in a sorted window. A moving average reduces independent noise but smears sharp edges. Neither fixes a miscalibrated thermometer. Keep raw observations so you can change the filter later.
: Raw sample | Residual | Fit score
$ E=\sqrt{\frac{1}{n}\sum_{i=1}^{n}(T_i-\hat T_i)^2}
| Root mean square error is the square root of the average squared difference between observed and predicted temperatures.
Each residual pairs one observation T with the predicted temperature at the same place and time. The hat means predicted. n is the number of valid samples. Taking a square root restores degrees Celsius. A large residual counts heavily after squaring.
> For 15, 30 and 16°C the median is 16 and mean about 20.33. Prediction residuals of 1, −1 and 2°C give squared mean 2 and root mean square error about 1.414°C.
@ python | from statistics import median\nraw = [15,30,16]\nprint(median(raw), sum(raw)/len(raw))
The import exposes the median operation. The list is kept unchanged. The second statistic divides the sum by the number of observations.
~ Increase noise and run the same crossing twice, with and without a three-sample median in post-processing. Compare the crossing time and residuals. | Exclude sensor gaps. | Track a filter’s delay as well as its error. | An isolated spike has less influence on a median. A trailing filter can shift the crossing later. | If all residuals have the same sign, test calibration or model offset before increasing smoothing.
? What is lost if a missing observation becomes zero? | The distinction between failure and real cold water | The unit of time only | Nothing | A fake zero biases both the fit and the front detector.
! Give the median of 12, 40 and 14. | 14 | The sorted middle value is fourteen.
= Compare filters using both estimation error and timing.

## anneal 20 front gulper | Test an annealing schedule
+ Explore a bounded parameter search and check whether the data identify a unique solution.
Simulated annealing perturbs a trial solution, scores it and occasionally accepts a worse fit to leave a local minimum. An artificial temperature controls that chance. This is a search setting, unrelated to ocean temperature.
$ P_{\rm accept}=\exp(-\Delta E/A)
| For a worse proposal the acceptance probability is the exponential of negative extra error divided by search temperature.
Delta E is the positive increase in loss. A is a positive search temperature scaled to the same units. Always accept improvement. Reduce A over time, for example multiply by 0.98 after each proposal. Bound each physical parameter using justified prior knowledge.
: Perturb | Score | Accept or reject
> A one-unit worsening at A equal to two is accepted about 61 percent of the time. At A equal to 0.1 it is accepted less than 0.005 percent of the time. Early cooling can freeze a poor fit before a second crossing.
~ Run fit.py. Hold all parameters except wavelength fixed. Next free both wavelength and period. Compare 0°, 270° and 225° transects, then compare fast cooling with slow cooling. | Keep a separate set of later-time measurements. | Compare fits at different times to break a phase ambiguity. | Several combinations can fit one short line. A second time or angle helps. Record both predicted error and recovered parameters. | A lower training error does not guarantee the true period. Repeat with another seed and a held-out line.
= Search broadly early, cool with evidence and validate away from the fitting track.
? Why can concurrent annealing fail early? | It cools before important samples arrive | More measurements make all models impossible | Temperature controls the boat’s motor | A frozen search cannot readily move after later evidence. Batch fitting is a useful control.
! If A is 10 and the cooling multiplier is 0.9, what is the next A? | 9 | Multiply the current search temperature by the cooling factor.

## l21 21 front auv | Navigate between position fixes
+ Estimate the position uncertainty that accompanies a temperature sample.
An underwater vehicle cannot rely on continuous satellite reception. Dead reckoning integrates estimated velocity from the last trusted position. A Doppler velocity log can estimate motion relative to the bottom when it has bottom lock. An inertial system integrates accelerations and rotations. Both can drift. Acoustic ranges can provide independent constraints.
: Last fix | Integrate motion | Correct drift
$ x_{k+1}=x_k+(v\sin h+u_E)\Delta t
| Next east position is current east position plus eastward velocity times the time step.
Here k indexes a sample, x is metres east, v is through-water speed in m/s, h is heading clockwise from north, east current is u E in m/s and delta t is seconds. For north use cosine and north current. Do not add current to a bottom-relative velocity a second time.
> A missed 0.2 m/s current displaces the estimated track by 24 m in two minutes. A front only 12 m wide may be mapped on the wrong side of the estimated vehicle position.
~ Set current to 0.2 m/s on the chart. Compute a dead-reckoned track with current omitted for 60 s. Compare the predicted offset with the controller’s compensation. | Separate actual and estimated positions. | Compare integrated currents before considering course changes. | The missing current alone contributes 12 m. A feedback controller can partly hide the fault in a track plot. | Compare measurement times with navigation times. A constant time offset looks like a spatial error at steady speed.
? Which measurement already includes the effect of water motion on ground track? | Bottom-relative velocity | Through-water speed alone | Motor duty cycle | Bottom tracking measures motion over the seabed. Adding current again double-counts it.
! Give the position error in metres after 50 s of unmodelled 0.3 m/s set. | 15 | Multiply speed error by elapsed time.
= Carry navigation uncertainty into your environmental estimate.

## adapt 21 front gulper | Adapt a transect to the front
+ Design separate discovery and mapping modes and compare them with a fixed survey.
During discovery sample broadly until you have observations on both sides of a plausible midpoint. During mapping move along the boundary by alternating short cross-front passes. A missing crossing should trigger a wider search. This creates a feedback loop between science and navigation.
$ y_c=y_1+(y_2-y_1)(T_m-T_1)/(T_2-T_1)
| Interpolate a crossing using the fraction of temperature change from the first reading to the midpoint.
The two north coordinates y one and y two are in metres. T one and T two are their measured temperatures. T m is the assumed midpoint. Use an adjacent bracket with a nonzero temperature change. The result y c is a local estimate. It does not describe the full front.
: Bracket | Interpolate | Shorten next leg
> At 80 m north the sensor reads 15°C. At 92 m it reads 18°C. The 16°C threshold is one third of the way along. The estimated crossing is 84 m north.
~ Compare Front survey with adaptation on and off. Record crossings, time and distance. Reduce contrast and increase noise. Decide when returning to discovery is justified. | Use identical initial settings. | A real front should have supporting samples on both sides. | The adaptive controller normally shortens later legs. With weak contrast false crossings can save distance while reducing quality. | Avoid dividing by two equal temperatures. A failed sensor must break the bracket so interpolation never bridges the outage.
? Why retain an occasional long transect? | To check that the estimated sides still exist | To guarantee less travel | To remove all noise | Broad samples check the assumed extremes and reveal drift outside the narrow search.
! At positions 20 and 40 with readings 14 and 18, where is the 16°C crossing? | 30 | Linear interpolation gives the midpoint.
= Demonstrate that adaptation improves the chosen measurement, not just transit time.
