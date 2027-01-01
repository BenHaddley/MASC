## l6 6 nav alpha | How the IvP Helm decides
+ Follow a helm decision from activation through to motion and distinguish PARK from DRIVE.
A helm makes decisions about course and speed. A controller turns its requests into rudder and thrust. A simulator acts like the physical boat and reports motion. This separation lets the same decision process run against a simulated vehicle.
: Behaviour scores | IvP Helm | Desired course
Each behaviour answers a question. Which candidate courses make progress to a waypoint? Which speeds suit a survey? An objective function assigns a score to every candidate. Interval programming, shortened to IvP, represents scores over regions of a discrete decision space. The helm searches for a decision with a high combined weighted score.
$ J(u)=\sum_i w_i f_i(u) | Total score for a decision is the sum of each behaviour’s weight multiplied by its score.
The candidate u is a course and speed pair. Index i runs over active behaviours. Weight w and preference f are unitless here. A .bhv file defines activation conditions. A .moos file defines the available decision domain.
> At 90° a survey scores 90 and a return preference 20. At 180° they score 40 and 80. Equal weights give 110 versus 120. Doubling the survey weight gives 200 versus 160. Constraints that must never be violated need separate enforcement.
A helm in PARK will not drive. Releasing manual override enables DRIVE, but behaviours still need their run conditions. No active objective can produce an all-stop report.
~ Read the two BHV_Waypoint blocks in inlet.bhv. Make a truth table for DEPLOY and RETURN, then test a recall on the chart. | All conditions in one block must pass. | Try DEPLOY true and RETURN false first. | Survey runs in that combination. Both true select home. DEPLOY false leaves both idle. | Scope IVPHELM_STATE, IVPHELM_ALLSTOP and the two flags before tuning a controller.
? A helm is in DRIVE but DEPLOY is false. Why can it stay still? | Neither waypoint behaviour is eligible | DRIVE forces maximum speed | A port must be closed | DRIVE permits decisions. Eligibility still depends on behaviour conditions.
! With 360 courses and 41 speeds, how many candidate pairs exist? | 14760 | Multiply the two domain sizes. IvP can search regions without testing every pair individually.
= Inspect helm state, run conditions and objectives in that order.

## alpha 6 nav alpha | Modify the Alpha mission
+ Launch the headless Alpha adaptation and update its return point while under way.
The original Alpha task changes a return point from a chart click. Here the chart editor and a native variable update teach the two sides independently. The downloadable inlet mission has a survey followed by a return. Use only simulated vehicles.
@ bash | pAntler inlet.moos
Start this inside the kit. The simulator publishes navigation, pMarinePIDV22 converts helm decisions to simulated controls and pLogger records mail. Open a second terminal for the scope.
@ bash | uXMS inlet.moos IVPHELM_STATE DEPLOY RETURN NAV_X DESIRED_SPEED -st
In a third terminal release the simulated helm and start the survey. A later command changes the destination before triggering return.
@ bash | uPokeDB inlet.moos MOOS_MANUAL_OVERRIDE=false DEPLOY=true\nuPokeDB inlet.moos 'RETURN_UPDATE=points=15,10'\nuPokeDB inlet.moos RETURN=true
The quoted text keeps the update together. The return behaviour’s updates setting matches RETURN_UPDATE. In a graphical mission a pMarineViewer mouse context can substitute the chart coordinates into a post and place a VIEW_POINT marker. The marker alone cannot steer.
: Mouse coordinates | RETURN_UPDATE | Home behaviour
> The new target is 15 m east and 10 m north of the launch. Its distance from the origin is about 18 m. A four-metre capture circle means a completed return need not pass over the exact coordinate.
~ Wait for NAV_X to increase before the second command. Save the final coordinates and measure distance to the changed goal. Repeat after removing the update. | Use uXMS with NAV_Y too. | Compare both outcomes with the same capture radius. | One run finishes near (15,10), the baseline near (0,0). Stop the launcher and inspect the .alog. | If the boat goes straight home, check when RETURN became true. Rebuild a fresh mission state between runs.
? Which post actually supplies the new destination in this mission? | RETURN_UPDATE | VIEW_POINT | DB_TIME | The updates field explicitly subscribes to RETURN_UPDATE. A marker changes the view only.
! In the kit, which flag ends the outbound leg and selects home? | RETURN | The outbound endflag sets RETURN true.
= Trace the command from operator input to the exact behaviour variable.

## bravo 6 fleet refuel | Bravo loiters, dives and resurfaces
+ Build a timed state machine that can suspend and resume a survey.
A loiter repeats a path near a station. Station keeping attempts to stay at one position. The distinction matters for a vehicle that steers using fins and needs water moving past them.
: West 150 s | East to 200 s | Surface and dwell
In the original exercise the western octagon is centred on (0,−75) with radius 30 m and the eastern one on (120,−75) with radius 20 m. Both use 1.3 m/s. Use a persistent region variable. A duration completes one instance, an endflag changes region and perpetual permits another run. A separate RETURN gate can override both.
$ L=2nr\sin(\pi/n) | Perimeter equals twice the number of sides times radius times sine of pi over the number of sides.
For n equal sides and radius r metres, split a triangle from the centre into two right triangles. Double the resulting half-chord for one edge. L is the perimeter in metres.
> Eight sides and 30 m give 183.7 m, about 141 s at 1.3 m/s before turn and approach costs. A 150 s timer can interrupt a circuit.
To dive, enable vertical motion in the simulator, pitch and depth control in the controller and depth in the helm domain. Changing the reporter icon to UUV, an uncrewed underwater vehicle, changes only the display. Ask for 30 m west and 10 m east. Every 200 submerged seconds request a surface phase. Start the 60 s wait on measured arrival.
~ Run python3 bravo.py. Change the ascent limit and inspect the time between surface request and redeployment. In the browser choose Loiter and change depth during a circuit. | Keep separate region and surface clocks. | Pause the region timer while surfacing. | A slower ascent delays redeployment but leaves the dwell at 60 s. The plotted browser loiter uses a teaching polygon. | A timer started on command may expire before the vehicle surfaces. Use measured depth and a tolerance.
? What should start the surface dwell? | A measured surface arrival | The request to ascend | A new map icon | The climb takes time. A depth confirmation gives a full dwell at the surface.
! Ignoring interruptions, how many seconds cover both region timers once? | 300 | Two successive 150 second states make a complete cycle.
= Give a timed state a clear entry event, an exit rule and a recovery path.
