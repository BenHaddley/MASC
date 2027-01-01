## f1 - nav gulper | Introduction to marine robotics
+ Choose a vehicle for a water survey and identify the decisions it must make on board.
A harbour scientist asks you to find where cold river water meets a warmer bay. You have a temperature probe, two hours and a chart. A boat can carry the probe. What makes the boat a robot is the ability to use observations to decide what to do next.
Imagine the boat as a mobile network site. On shore you plan its work. On board it keeps a local copy of the plan, measures its own progress and responds to faults. A dropped connection should have a predictable consequence even if nobody on shore notices it.
### Your first study session
You can do this entire module with a browser. Listen follows the text from your saved position and continues into the next lesson. Pause for experiments. Use the small speaker beside a paragraph to pick up there, or use the sliders beside the player for voice, speed and silent reading. Select Notes to record a prediction before trying it. On a phone, open Lesson outline and notes.
When you reach the first chart, find the yellow boat and follow the dashed route. North is up. The time control labelled 5× means that five mission seconds pass in one real second. Try the controls freely. Reset starts a fresh trial with your chosen settings. A saved note survives a reset. Mark the lesson complete once you can explain the result.
### Three ways to get a sensor wet
An uncrewed surface vehicle (USV) floats at the surface. Its antenna can usually receive satellite positioning and talk over radio. Wind pushes the exposed hull. A USV can tow a probe but a surface reading alone tells you little about deeper water.
A remotely operated vehicle (ROV) carries a tether. A pilot can inspect a jetty pile and see video as it happens. The cable can carry power and data, but dragging it around structures complicates the pilot’s job.
An autonomous underwater vehicle (AUV) carries its own energy and follows a mission underwater. Seawater strongly attenuates ordinary navigation and Wi-Fi radio signals. It must estimate its position between fixes. It can store images locally and send short status messages acoustically.
: Survey plan | Onboard decision | Motion + sample
### Follow a single decision
At each waypoint, a named location on a route, the vehicle checks its distance to the goal. Inside an acceptance circle it advances to the next point. Outside, it keeps steering. A higher-priority rule can end the survey early to allow time for recovery.
> For the bay survey, choose a radio-linked surface craft if the question concerns surface temperature. Change the requirement to measuring a layer 30 metres down beneath shipping traffic. An untethered profiler becomes attractive, but you have also acquired a navigation and recovery problem.
~ Start the chart above. Pause at the first turn. Record the heading and next waypoint, then use Return home. | Look at the direction the bow points. | During recovery the goal changes even though the chart has the same waypoints. | The boat turns towards its launch point, climbs to the surface and enters home within 4 m. Explain why the radio need not send a stream of rudder commands. | If it circles, reset the radius and current. Depth zero represents a surface craft in this model.
? Which vehicle fits an inspection that needs constant live pilot video below a wharf? | A tethered ROV | An untethered AUV with a low-rate modem | A USV carrying only a surface thermometer | The tether provides a high-rate path to the pilot. A modem struggles with video and a surface thermometer cannot inspect a structure.
! Which vehicle type normally gets satellite fixes while travelling on the surface? Use its three-letter abbreviation. | USV | An exposed antenna can receive signals from navigation satellites.
= Choose the platform from the measurement, link and recovery requirements. The vehicle needs a local decision when the link disappears.

## f2 - nav model | Sensors, actuators and the mission loop
+ Trace one depth command from a pressure measurement to a physical response.
A sensor converts something physical into information. An actuator converts a command into physical action. Mixing those roles is like confusing a power meter with the transmitter’s gain control. The distinction matters when a vehicle says it is diving and the depth trace stays flat.
### Closing the loop
A pressure transducer measures total pressure. Subtract a surface reading to remove atmospheric pressure. Divide by the approximate weight of a cubic metre of water. This gives depth below the surface. Air bubbles, density changes and a bad surface zero all affect the estimate.
$ z=(p-p_0)/(\rho g) | Depth equals measured pressure minus surface pressure, divided by density times gravitational acceleration.
Here z is depth in metres, p and p₀ are pressures in pascals, ρ is water density in kilograms per cubic metre and g is gravitational acceleration in metres per second squared. Treat density and gravity as constant for this short dive.
> With 100,552.5 pascals of excess pressure, 1,025 kilograms per cubic metre and 9.81 metres per second squared, division by 10,055.25 gives 10 m.
: Pressure sensor | Depth controller | Thruster
A controller compares estimated depth with desired depth. A vertical thruster can push the hull down. Fins on a moving vehicle can instead change its pitch, the nose-up angle. With little water flowing past a fin, it has little authority. A buoyancy engine changes displaced volume and can trade response speed for endurance.
~ Set depth to 10 m and start. At 5 m change the request to zero. Compare the slope of measured depth before and after. | Track the depth number in telemetry. | This simulator limits depth change to 1 m each simulated second. | From 5 m, the return to zero takes about 5 s. A real hull may overshoot. | A flat readout can mean a stale sensor. Check its timestamp before increasing thrust.
? Which component applies force directly? | Thruster | Pressure sensor | Depth setpoint | The thruster accelerates water. The sensor reports state and the setpoint describes a goal.
! How many metres does 20,110.5 Pa above surface pressure represent with this density? | 2 | Divide by 10,055.25 pascals per metre.
= Trace a command through measurement, estimation, control and physical response. Always compare requested and measured values.

## f3 - nav alpha | Charts, bearings and velocity
+ Turn latitude and longitude into a local route and calculate a compass bearing.
Latitude measures angle north of the equator. Longitude measures angle east of Greenwich. South and west are negative in signed decimal degrees. Agree on a reference Earth model, such as WGS 84, and one origin before exchanging coordinates.
### A small patch of water
Near latitude 37° south, a thousandth of a degree of latitude spans about 111 m. A thousandth of longitude spans about 111 times the cosine of 37°, or 89 m. Cosine gives the adjacent side divided by the hypotenuse of a right triangle. Meridians converge at the poles. This flat approximation is useful over a harbour. Use a geodesy library over larger distances.
: Start (0, 0) | 30 m east | 40 m north
$ r=\sqrt{E^2+N^2},\quad b=\operatorname{atan2}(E,N) | Range is the square root of east squared plus north squared. Bearing is the two argument arctangent of east and north.
E and N are destination minus start in metres. Range r is in metres. The two-argument arctangent uses both signs to choose a quadrant. For compass bearing b use east first and north second. Convert radians to degrees by multiplying by 180 divided by pi, then add 360 to negative bearings. At zero distance hold heading.
> The diagram has range 50 m and bearing 36.87° clockwise from north. For speed 2 m/s, east velocity is 2 times sine of the bearing, or 1.2 m/s. North velocity is 2 times cosine, or 1.6 m/s. Sine is opposite over hypotenuse.
Heading is where the bow points. Course over ground is the direction of actual travel. Velocity has direction and magnitude. Add current velocity to through-water velocity to predict the track.
~ Use one command GO 60 58 from the launch position (30,18). Set current to zero. Predict the range and compare heading after the turn. Repeat with eastward current. | Subtract the start from the goal. | Positive current already supplies part of the eastward motion. | With no current the bearing approaches 37°. A compensated heading points further west when water flows east. | SVG screen rows increase downwards. The chart reverses them to make north positive.
? The bow points north in an eastward set. Which way is the ground track before compensation? | East of north | Due north | West of north | Current adds a positive east component. A due-north heading alone cannot cancel it.
! A leg is 60 m east and 80 m north. Find its length in metres. | 100 | The squared components add to 10,000 square metres.
= State the origin, units and angular convention before comparing positions.

## f4 - nav pid | Feedback and steering
+ Predict the sign of a steering correction and diagnose a missed turn.
Imagine steering towards the next buoy while the current changes. A fixed rudder setting soon becomes wrong. Feedback means measuring the result and adjusting the next command. A setpoint is the desired value. Error is the signed difference between desired and measured values.
### The shortest turn
$ u=K_p e,\qquad R=v/\omega | Command equals proportional gain times error. Turning radius equals speed divided by angular speed.
Command u is a requested turn rate in degrees per second. Gain K p has units of inverse seconds. Error e is in degrees wrapped into the interval from −180 up to 180. For the second expression, radius R is in metres, v in metres per second and angular speed ω in radians per second.
> Desired 2°, actual 358°. The direct difference is −356°. Adding a full circle gives +4°. A gain of 0.5 per second requests 2° per second clockwise. At 2 m/s and 0.2 rad/s, a steady turn needs 10 m of radius.
: Bearing error | Rate limit | New heading
A proportional controller reacts to today’s error. Integral action accumulates past errors to correct a steady bias. Derivative action responds to the rate of change and can amplify noisy samples. Together they form a PID controller. Limit the integral when the actuator is saturated, or accumulated error may keep the rudder hard over after the target changes.
~ Compare a 6 m and 30 m radius using identical waypoints and speed. Observe the first corner and record the difference in distance. | Reset between runs. | Watch how far the bow travels before the heading changes. | The larger radius turns more slowly at cruise speed. This model reduces surge during tight manoeuvres, so actual radius varies. | If behaviour oscillates, check angle wrapping, sensor delay and rate limits before changing gain.
? Which mistake causes a nearly full turn at north? | Subtracting without wrapping | Converting both angles to the same units | Measuring actual heading | Ordinary subtraction ignores the circular boundary. Feedback and consistent units are necessary.
! At 3 m/s and 0.1 radians per second, what is the radius in metres? | 30 | Divide speed by angular speed.
= Wrap angular errors, limit commands and test measured response before adding complexity.

## f5 - db shell | Linux, the terminal and Git
+ Save a reproducible mission change and resolve a conflicting edit.
A terminal lets you talk to the shell, a program that runs commands and connects their input and output. A process is a running instance of a program. Each terminal has its own working directory. A relative path starts there. A path beginning with a slash starts at the filesystem root.
Before typing, make sure Git is available. Type git --version. If the shell reports command not found, use the platform picker in Prepare a robotics workstation and return to this exercise. Commands are shown without the shell prompt. Run one line at a time and read any error before continuing. An empty response often means a file operation succeeded.
Git records a name and email in each commit. If it requests an identity, configure your preferred display name and an email you are comfortable including in the project history. Run git config user.name followed by the quoted name, then git config user.email followed by the quoted address, inside this new repository once initialised.
### Make a small repository
@ bash | mkdir inlet-study\ncd inlet-study\npwd\ngit init -b main\nprintf 'speed=2\\n' > vehicle.cfg\ncat vehicle.cfg\ngit add vehicle.cfg\ngit commit -m "Set survey speed"\ngit switch -c trial\nprintf 'speed=3\\n' > vehicle.cfg\ngit diff
mkdir creates a directory and cd enters it. pwd prints the absolute path. Run this in a fresh directory because the redirection sign overwrites the named file. cat displays it. Git stages the chosen file, records a snapshot and switches to a branch where you can try an alternative.
: Working file | Staged change | Local commit
> The diff should remove speed=2 and add speed=3. The latest commit still records 2. Run git show HEAD:vehicle.cfg to check. Shell history may contain credentials. Keep secrets out of scripts, screenshots and repositories.
GitHub hosts remote repositories. Connect an empty repository you control using the URL GitHub supplies to git remote add origin followed by the URL. Push a reviewed branch with git push -u origin trial and open a pull request. If two branches change the same line, read both changes, agree the intended unit and value, remove the conflict markers, run the test and stage the resolution.
~ Commit the trial change, switch back with git switch main, then compare the branch tips using git diff main trial. | Use git status before each switch. | Stage and commit first so your work stays on trial. | On main the file reads 2. The diff shows 3 on trial. A partner can now review one specific change. | If Git requests identity, configure user.name and user.email locally in this repository. Quoting a path preserves spaces.
? A colleague cannot see your local commit on GitHub. Which step transfers it? | Push the branch | Stage the file | Change directory | A push transfers reachable commits to a remote. Staging selects local content and cd only changes the shell location.
! Which command prints the current directory? | pwd | The printed path identifies where relative file names resolve.
= Reproduce each run from a commit and record the configuration alongside the log.
