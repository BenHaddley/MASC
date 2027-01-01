export const ocw='https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/'
export const github='https://github.com/BenHaddley/MASC'
export const upstream='https://github.com/moos-ivp/moos-ivp/tree/23ba658a1c0e5ca731a7f1653deadbc1eb523cff'
export const cc='https://creativecommons.org/licenses/by-nc-sa/4.0/'
export const goby='https://gobysoft.org/doc/3.0/'
export const npl='https://resource.npl.co.uk/acoustics/techguides/soundseawater/underlying-phys.html'
export const thorp='https://www.mit.edu/~millitsa/resources/pdfs/bwdx.pdf'
export const books=['Foundations','Marine Robotics Programming','MOOS Middleware','Autonomous Navigation','Multi-Vehicle Operations','Collaborative Search','Underwater Communications','Advanced Collaborative Autonomy','Environmental Sensing','Final Field Mission']
export const videos:Record<string,string[]>={
 pid:['UR0hOmjaHp0','PID Control – A brief introduction','Brian Douglas','Predict how feedback changes the turn.','A first look at why designers use feedback and how PID control helps meet design requirements.','Identify the feedback signal and the error.','Which change would reduce persistent error, and when might that choice hurt?'],
 model:['ogSQXPyt504','Modeling and Simulation of an Autonomous Underwater Vehicle','MATLAB','Relate the simplified chart model to a physical hull.','Yashodhar Veeralla and Connell D’Souza discuss AUV components, motion, forces and moments.','Locate a restoring moment or force that our point model omits.','What might happen to pitch following a depth change?'],
 link:['Ufe0GRQMMvc','Design Acoustic Communication Channel Propagation and Modulation Schemes | AUV Deep Dive, Part 5','MATLAB','Compare a more detailed link model to our calculator.','The demonstration estimates range and data loss for a communications buoy and compares modulation choices in simulation.','Separate environmental inputs from modulation choices.','Which measurement would you need before trusting our illustrative success rate?'],
 ctd:['UzUjtliAYYM','360˚ Video · Deploying a CTD Rosette','Woods Hole Oceanographic Institution','Recognise the difference between a profile and a bottle sample.','A research crew deploys a conductivity, temperature and depth package with sampling bottles on the SPIROPA expedition.','Identify the bottles and the instrument frame.','How would depth and time tie one bottle to a point on a profile?'],
 wsl:['3KtvntX2FD0','MOOS-IvP – How to install and run in WSL – Autonomous Ship Framework','Douglas Engineer','Identify the boundary between Windows and Linux.','A community walkthrough of installing and running MOOS-IvP in WSL. Follow the pinned build in the text for this course.','Notice which commands execute in the Linux environment.','How would you prove the Linux shell found the expected binary?'],
 gulper:['0d3KHbGqSMA','Autonomous Underwater Vehicle with Gulper Samplers','MBARI','Relate a sensor measurement to the decision to collect a physical water sample.','MBARI introduces an untethered survey vehicle carrying instruments and water samplers.','Distinguish a continuous reading from the moment a bottle is filled.','Which data would let a scientist relocate a bottle sample?'],
 auv:['i1T70Ev2AYs','Autonomous Underwater Vehicle','MBARI','Choose a payload to match the scientific mission.','MBARI contrasts vehicles for monitoring, seafloor mapping and photography.','Identify the relationship between the instrument and the path.','How would a camera survey change your waypoint spacing?'],
 shell:['Z56Jmr9Z34Q','Lecture 1 · Course Overview + The Shell (2020)','Missing Semester','Practise navigating a Unix filesystem and running tools.','An introduction to the shell from the MIT Missing Semester course.','Follow the working directory and where command output goes.','Why might the same command fail from a different directory?','48:17'],
 cpp:['vLnPwxZdW4Y','C++ Tutorial for Beginners – Full Course','freeCodeCamp.org · Mike Dane','Connect variables and object methods to the vehicle program.','A beginner walkthrough of C++ syntax, functions, loops and classes.','Pause at a class definition and locate the methods called on an instance.','Which state should belong to one vehicle rather than every vehicle?','','3:13:26 · Classes and objects'],
 alpha:['84549446','Alpha','MIT 2.680','Trace the effect of a deployment command.','A run of the introductory single-vehicle Alpha mission.','Trace the route relative to the chosen waypoints.','Which variables would distinguish a stationary helm from a missing sensor?','0:20'],
 refuel:['87958055','Henry Gilda Auto Refuel','MIT 2.680','Identify transitions between mission modes.','Two loitering vehicles return to their start positions for refuelling and redeploy.','Compare the phases of the two tracks.','Which timer should pause during refuelling?','0:47'],
 search:['88824022','Jake Kasper Baseline','MIT 2.680','Evaluate a split search pattern.','Two vehicles search separate portions of a region using parallel passes and different sensor settings.','Look for track spacing and the shared edge.','Where would you look for a coverage gap?','0:32'],
 avoid:['424523746','m34_bo_alpha','MIT 2.680','Identify competing demands on the helm.','A two-vehicle demonstration of obstacle and collision avoidance.','Compare a straight transit with the path near a constraint.','How could you tell whether a diversion invalidated a planned sample?','1:01'],
 tsp:['zM5MW5NKZJg','R9. Approximation Algorithms · Traveling Salesman Problem','MIT OpenCourseWare','Compare a fast heuristic with a route algorithm that has a performance bound.','An MIT 6.046J recitation on approximating a travelling salesman tour.','Identify the assumptions behind a bound before applying it to a boat.','What changes if turn cost depends on arrival heading?'],
 pab:['zC3HaY6YJLY','Taking our ocean’s pulse · Underwater Backscattering Networking','MIT Media Lab','Compare acoustic backscatter with a powered acoustic transmitter.','The team describes harvesting acoustic energy and modulating reflections to send information.','Identify the source of energy and how the receiver distinguishes a reply.','Which link-budget assumptions would change for a reflected signal?']
}
export const terms:Record<string,string>={
 'AUV':'Autonomous underwater vehicle. An untethered craft that makes decisions on board.',
 'ROV':'Remotely operated vehicle. A pilot typically controls it through a tether.',
 'USV':'Uncrewed surface vehicle. A boat without a crew on board.',
 'UUV':'Uncrewed underwater vehicle. A broad category including remotely operated and autonomous craft.',
 'autonomy':'Making decisions locally from goals, measurements and constraints.',
 'sensor':'An instrument converting a physical quantity to a measurement.',
 'actuator':'A device converting a control command into motion or force.',
 'GPS':'Global Positioning System, a satellite navigation system requiring usable radio reception.',
 'heading':'The direction the bow points, normally clockwise from north.',
 'bearing':'Direction from here to a target measured relative to a specified reference.',
 'velocity':'Rate of change of position, with magnitude and direction.',
 'waypoint':'A target position in a specified coordinate frame.',
 'current':'Motion of the surrounding water relative to the ground.',
 'pitch':'Nose-up or nose-down rotation about the transverse axis.',
 'PID':'Proportional, integral and derivative feedback. Responds to current, accumulated and changing error.',
 'Git':'Version control that keeps a history of changes as commits.',
 'C++':'A compiled programming language used for the vehicle and MOOS tools.',
 'MOOS':'Mission Oriented Operating Suite. Software for processes to exchange named messages.',
 'MOOSDB':'Central server holding the most recent publication of each MOOS variable.',
 'community':'A MOOS database and the applications connected to it.',
 'scope':'A tool for observing named values and their metadata.',
 'uXMS':'Terminal utility that subscribes to selected MOOS variables.',
 'uMS':'Historical graphical MOOS scope.',
 'uPokeDB':'Client that posts a test value to the database.',
 'pAntler':'Launcher that starts processes named in a .moos configuration.',
 'pXRelay':'Example app publishing a running tally in response to incoming messages.',
 'pLogger':'Recorder of MOOS variable histories.',
 'uTimerScript':'Application for timed and conditional postings.',
 'MOOS-IvP':'MOOS messaging plus interval programming tools for autonomous vehicles.',
 'IvP':'Interval programming, used to optimise a collection of behaviour preferences.',
 'helm':'Decision process combining behaviours to request motion.',
 'pHelmIvP':'The MOOS application that runs the IvP Helm.',
 'uField':'MOOS tools for managing distributed experiments and simulated sensing.',
 'loiter':'A repeated track around a region.',
 'swath':'The strip of water or seabed observed on one pass.',
 'UDP':'User Datagram Protocol. Lightweight packets without guaranteed delivery.',
 'IP':'Internet Protocol. Addresses and routes packets between networks.',
 'LoRa':'Long-range spread-spectrum radio modulation, useful for small surface messages.',
 'modem':'Modulator and demodulator. Converts digital data to a physical signal and back.',
 'Goby':'A marine robotics software framework including communications and autonomy tools.',
 'DCCL':'Dynamic Compact Control Language. Encodes constrained messages using declared field bounds.',
 'CTD':'Conductivity, temperature and depth instrumentation. Pressure is used to infer depth.',
 'ROC':'Receiver operating characteristic. A detector’s true positive rate plotted against its false positive rate.',
 'front':'A transition between water masses with different properties.',
 'transect':'A survey line across a region of interest.',
 'gradient':'Change in a physical quantity per unit distance.',
 'residual':'Observed minus predicted value for the same place and time.',
 'annealing':'An optimisation method that progressively reduces the chance of accepting worse solutions.',
 'RMS':'Root mean square. Square each value, average the squares and take the square root.',
 'UTC':'Coordinated Universal Time, a common time reference.'
}
export const library=[
 ['C++ programming','Follow a value from an argument into a class and through a callback.','l2 objects l4 tester ray'],
 ['Linux commands','Use a fresh directory, verify your tools and launch a mission.','f5 l1 bench b1 b2 b3 b4 b5'],
 ['Marine robotics terminology','Open a definition in the glossary or trace a term in a lesson.','f1 f2 l3 l6'],
 ['MOOS-IvP applications','Follow the data path from a publisher to an autonomous decision.','l3 b1 b2 b3 b4 b5 b6 l4 alpha bridge'],
 ['Mathematical formulas','Check the variables and units, then reproduce a numerical example.','f2 f3 f4 l5 ray l6 bravo replan l10 roc l12 goby l13 codec threshold l16 l17 l19 field l20 anneal l21 adapt region recovery l25'],
 ['Acoustic communications','Budget a link, schedule traffic and encode environmental data.','l5 ray l12 modem goby l13 codec'],
 ['Navigation and coordinate systems','Compare chart coordinates, compass headings and ground tracks.','f3 paths replan l21 region'],
 ['Sensor technologies','Compare footprints, false alarms, measurement time and sensor faults.','f2 l10 roc l14 l19 l23 l24'],
 ['Control theory','Follow the response to error and the interaction of behaviours.','f4 l6 l15 l16 zig adapt'],
 ['Practical robotics projects','Complete a small mission before attempting the combined survey.','objects tester alpha paths queue anneal l26 defence']
]
export const setup=[
 ['Ubuntu 24.04','Update the package index. Install the compiler, build tools and Git. Use the first two lines for a headless build. The last line adds graphics dependencies from upstream continuous integration.','sudo apt update\nsudo apt install build-essential git cmake patch lsb-release python3\nsudo apt install libtiff5-dev libfltk1.3-dev freeglut3-dev libpng-dev libjpeg-dev libxinerama-dev libxft-dev xterm'],
 ['macOS · Apple Silicon or Intel','Ask Xcode for the command-line tools if missing. With Homebrew installed, add CMake. The third line adds libraries for a full graphical build. Use a native terminal and check that uname -m prints arm64 on Apple Silicon. The tested headless build used CMake 3.31.','xcode-select --install\nbrew install cmake\nbrew install fltk libtiff autoconf automake'],
 ['Windows · WSL2','In administrator PowerShell, install Ubuntu under the Windows Subsystem for Linux. Restart when prompted. Verify version 2 in the list. Then use the Ubuntu commands in the Linux home folder. Graphics require WSLg or an appropriate display.','wsl --install -d Ubuntu-24.04\nwsl --list --verbose'],
 ['Raspberry Pi','Use 64-bit Raspberry Pi OS with development packages. Check architecture, then install the build tools. Select the headless build in the next lesson. Build time depends on RAM and storage.','uname -m\nsudo apt update\nsudo apt install build-essential git cmake patch lsb-release python3'],
 ['Docker','After the clone and checkout in the next lesson, run these from the upstream repository. Build its Ubuntu image, then open an isolated shell with the tools on PATH. Type exit to leave. The temporary container discards unsaved work on exit.','docker build -f docker/moos-ivp/Dockerfile -t masc-moos .\ndocker run --rm -it masc-moos bash']
]
