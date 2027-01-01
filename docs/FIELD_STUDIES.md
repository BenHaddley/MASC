# Marine robotics field studies

Checked on 2 January 2027 NZDT. Nine teaching investigations and twelve reading adaptations are linked to 171 different lessons. Each opens under **Investigate further** in the reading pane. The same experiment in two lessons shares its two most recent trials within the current project. Export evidence before replacing older trials.

These optional activities have no effect on marks, XP, assignment records or video approval. All measurements here are simulated. The original calculations and questions use the cited concepts. No claim of field validation or replication of the authors’ numerical results is made. The site links to the source material, with no copies of articles, handouts or video files.

## Courses and laboratory notes

### 1 · Balance Nautilus before launch

[Open lesson 1](https://benhaddley.github.io/MASC/#/learn/f1) · **1–10, 62–63, 180, 186** · Course · Spring 2026

MIT 2.S01 · Introduction to Autonomous Underwater Vehicles · [Course description · assembly, subsystem tests and dockside ballasting](https://oceanai.mit.edu/2.S01/pmwiki/pmwiki.php)

**Why this matters**

Buoyancy is the upward push of displaced water. Even if it equals the weight, a battery mounted forward of the balance point can pitch the nose down. Trim means the resting angle of the hull.

**Nautilus investigation**

Compare a centred battery with one moved towards the bow. Restore the battery, then simulate a failed seal check. Record both inspections before choosing a launch state.

**Limits**

A static pitching moment and a simulated seal flag cannot establish that a pressure hull is safe to launch.

**Lesson IDs**

f1, masc-002, masc-003, masc-004, masc-005, f2, masc-007, masc-008, masc-009, masc-010, masc-062, masc-063, region, masc-186

### 2 · Transfer a depth sample without losing its meaning

[Open lesson 19](https://benhaddley.github.io/MASC/#/learn/masc-019) · **19–48, 87–96** · Course · AUVC 2026

Autonomous Underwater Vehicle Challenge · [2.3 ArduSub & ROSMAV · opening architecture](https://blksail-edu.github.io/docs/module/ros2_with_ardusub)

**Why this matters**

ArduSub controls a vehicle. The course uses a ROS 2 node called rosmav to exchange MAVLink messages. Our adapter instead maps a synthetic reading to a named vehicle variable. A rudder must have exactly one writer.

**Nautilus investigation**

Try passing centimetres straight through as metres. Compare the source and measurement time too. Give a second pilot control and check whether the output gate closes.

**Limits**

ROSMAV is not a MOOS bridge. This exercise does not connect to a flight controller. Message names and ownership rules here belong to MASC.

**Lesson IDs**

masc-019, masc-020, masc-021, masc-022, masc-023, l2, masc-025, masc-026, masc-027, masc-028, masc-029, masc-030, masc-031, masc-032, masc-033, masc-034, masc-035, masc-036, objects, masc-038, masc-039, masc-040, masc-041, masc-042, masc-043, masc-044, masc-045, masc-046, masc-047, masc-048, masc-087, masc-088, masc-089, masc-090, masc-091, masc-092, masc-093, masc-094, masc-095, masc-096

### 3 · Read an imperfect field log

[Open lesson 39](https://benhaddley.github.io/MASC/#/learn/masc-039) · **39–48, 189** · Course · Python

Harvard CS50P · Lecture 6 · [File I/O · CSV and DictReader](https://cs50.harvard.edu/python/notes/6/#csv)

**Why this matters**

A CSV file stores one row per sample. The header names the fields. In Python, csv.DictReader lets you ask for the temperature by name even when the export changes column order.

**Nautilus investigation**

Parse the two exports and compare the valid mean. Edit an empty field to 0 and repeat. Zero is a measurement. An empty value is a gap.

**Limits**

This exercise accepts unquoted decimal columns only. Use the Python csv module for escaped separators, quotes and embedded line breaks.

**Lesson IDs**

masc-039, masc-040, masc-041, masc-042, masc-043, masc-044, masc-045, masc-046, masc-047, masc-048, masc-189

### 4 · Fly two turns with the same rudder

[Open lesson 49](https://benhaddley.github.io/MASC/#/learn/masc-049) · **49–72, 97–108** · Lecture notes · Fall 2004

MIT 2.154 · Maneuvering and Control of Surface and Underwater Vehicles · [§7.3 Circle Maneuver](https://ocw.mit.edu/courses/2-154-maneuvering-and-control-of-surface-and-underwater-vehicles-13-49-fall-2004/2609f8b1bdebe4566891080afe007f51_1349_notes.pdf#page=41)

**Why this matters**

Yaw is rotation about the vertical axis. A moving fin deflects water. Its turning effect depends on water flow, so identical rudder angles can produce different heading histories.

**Nautilus investigation**

Leave the rudder alone and change speed. Read the two rates after 12 seconds and compare the paths after the same elapsed time.

**Limits**

This first-order teaching model ignores sideslip, current, actuator lag and stall. Its gain is illustrative. A full turning circle needs a steady turn.

**Lesson IDs**

masc-049, f3, masc-051, masc-052, masc-053, masc-054, masc-055, masc-056, masc-057, masc-058, masc-059, masc-060, masc-061, masc-062, masc-063, masc-064, masc-065, masc-066, masc-067, masc-068, masc-069, masc-070, masc-071, masc-072, f4, masc-098, masc-099, masc-100, masc-101, masc-102, masc-103, masc-104, masc-105, masc-106, masc-107, masc-108

### 5 · Find the missing MOOS subscription

[Open lesson 73](https://benhaddley.github.io/MASC/#/learn/l3) · **73–86** · Laboratory · MIT 2.680

Introduction to MOOS · [§§1.8.2 and 1.9.2 · pAntler, uXMS and uTimerScript](https://oceanai.mit.edu/2.680/pmwiki/pmwiki.php?n=Lab.ClassIntroMOOS) · [pAntler reference](https://oceanai.mit.edu/ivpman/apps/pAntler/)

**Why this matters**

pAntler launches the processes listed in a mission file. A connection tells you that a process can reach MOOSDB. Registration tells the database which named updates the process needs.

**Nautilus investigation**

Compare the simulated scope with the helm inbox. Break the registration and identify the last successful delivery. Repair the name and run the same first post.

**Limits**

Log times are deterministic examples. A native run also depends on process start order, AppTick, CommsTick and actual network delivery.

**Lesson IDs**

l3, b1, b2, b3, b4, b5, b6, masc-080, l4, masc-082, tester, masc-084, masc-085, masc-086

### 6 · Reject a heading disturbance

[Open lesson 97](https://benhaddley.github.io/MASC/#/learn/f4) · **97–108** · Recitation · Spring 2007

MIT 6.302 · Feedback Systems · [Recitation 14 · command following and disturbance rejection, pp. 1–2](https://ocw.mit.edu/courses/6-302-feedback-systems-spring-2007/25f253db4b7661afbece1a511666ca36_6_302rec14.pdf#page=2)

**Why this matters**

An open loop issues the planned command without checking the result. Feedback compares a fresh measurement with the command. A disturbance is a separate input that pushes the vehicle off course.

**Nautilus investigation**

Identify the reference, compass signal and cross-current first. Then adjust the gain. Compare the traces after the current pulse disappears.

**Limits**

An ideal compass and linear yaw response conceal sampling delay, saturation and sensor noise. This plot cannot establish stability on the real vehicle.

**Lesson IDs**

f4, masc-098, masc-099, masc-100, masc-101, masc-102, masc-103, masc-104, masc-105, masc-106, masc-107, masc-108

### 7 · One pulse, one ZigLeg, then resume

[Open lesson 123](https://benhaddley.github.io/MASC/#/learn/l6) · **123–134** · Laboratory · MIT 2.680

Lab 10 · Introduction to Writing Behaviors · [§§4–5 · Pulse and ZigLeg, Fig. 5](https://oceanai.mit.edu/2.680/pmwiki/pmwiki.php?n=Lab.ClassWriteBehaviors)

**Why this matters**

Pulse publishes a visible ring. ZigLeg briefly expresses a heading preference. WPT_INDEX is the waypoint index. A change is an event, whereas seeing the same new value at every tick is a state.

**Nautilus investigation**

Trigger from the change, then try triggering from every tick. Inspect the log five seconds after the crossing. Vary zig_duration and check when the survey preference returns.

**Limits**

An IvP objective expresses a preference. The helm arbitrates among behaviours. These lines show the preference, not an instantaneous physical turn.

**Lesson IDs**

l6, l16, l15, alpha, bravo, l18, zig, l11, masc-131, recovery, masc-133, masc-134

### 8 · Hear the second path on a recorder

[Open lesson 135](https://benhaddley.github.io/MASC/#/learn/masc-135) · **135–146** · Advanced lecture · Spring 2003

MIT 2.068 · Computational Ocean Acoustics · [Lecture 20 · Ray methods and direct and reflected contributions](https://ocw.mit.edu/courses/2-068-computational-ocean-acoustics-13-853-spring-2003/350d17d10913d67d64cb0db9417f241c_lect_201.pdf#page=11)

**Why this matters**

A ray traces travel along a path. A flat surface can reflect a pulse along a longer route. The receiver records both arrivals. Rays are a high-frequency approximation when wavelengths are short relative to environmental scales.

**Nautilus investigation**

Change depth while holding horizontal separation fixed. Compare the extra travel time with the pulse width. Decide whether two packets or two paths could explain this trace.

**Limits**

This image-source example ignores refraction, diffraction, scattering and phase reversal. It plots an envelope, not acoustic pressure.

**Lesson IDs**

masc-135, masc-136, masc-137, masc-138, masc-139, masc-140, masc-141, masc-142, l5, ray, masc-145, masc-146

### 9 · Locate a lost sample between vehicles

[Open lesson 147](https://benhaddley.github.io/MASC/#/learn/l12) · **147–166** · Laboratories · MIT 2.680

Multi-Vehicle Operations and Inter-Vehicle Messaging · [Lab 6 §3 · topology and Inter-Vehicle Messaging · NODE_MESSAGE_LOCAL](https://oceanai.mit.edu/2.680/pmwiki/pmwiki.php?n=Lab.ClassIntervMsg) · [Lab 6 · vehicle and shore topology](https://oceanai.mit.edu/2.680/pmwiki/pmwiki.php?n=Lab.ClassMultivAutonomy)

**Why this matters**

A shore community can relay a compact measurement between vehicle communities. A local publication proves that the sender wrote the value. Only the destination log proves that it arrived.

**Nautilus investigation**

Send the same sample used by the queue experiment. Remove just the shore route. Find the last timestamp you can defend from the two logs, then repair the route.

**Limits**

This is a deterministic software routing example. A pShare route does not model acoustic propagation or collisions.

**Lesson IDs**

l12, masc-148, modem, l13, codec, goby, masc-153, masc-154, policy, masc-156, l7, l8, l9, bridge, paths, replan, l10, share, masc-165, competition

## Research readings

### 10 · Rebuild a result from a clean start

[Open lesson 43](https://benhaddley.github.io/MASC/#/learn/masc-043) · **43–48, 189–190** · Preprint · 2018

Rule et al. · Ten Simple Rules for Reproducible Research in Jupyter Notebooks · [Rules 5, 7 and 8 · dependencies, pipeline and data](https://arxiv.org/pdf/1810.08055#page=5)

**Why this matters**

An old variable can make a notebook look correct until someone restarts it. A repeatable comparison needs raw rows, a fixed random seed, an algorithm and a record of the environment.

**Nautilus investigation**

Run the seeded comparison, export the run, clear working memory and reload the file. Rebuild the plot from its raw measurements. Try a changed seed and inspect the warning.

**Limits**

A reproduced plot can still come from a biased survey. The portable replay uses the MASC calculation, with no Jupyter server or third-party numerical packages.

**Lesson IDs**

masc-043, masc-044, masc-045, masc-046, masc-047, masc-048, masc-189, defence

### 11 · Measure disagreement with a reference run

[Open lesson 60](https://benhaddley.github.io/MASC/#/learn/masc-060) · **60–72** · MIT–WHOI thesis · 2001

Timothy Prestero · Verification of a Six-Degree of Freedom Simulation Model for the REMUS AUV · [Chapter 8 · §8.2 and Fig. 8-5, pp. 61–66](https://dspace.mit.edu/entities/publication/727deeca-8cf5-441a-9287-707a0d957fa6) · [Thesis record and PDF at MIT](https://hdl.handle.net/1721.1/7582)

**Why this matters**

Verification asks whether the implementation follows its equations. Validation asks how closely it represents observations. A residual is a predicted value minus the corresponding reference value.

**Nautilus investigation**

Match the speed and step command. Vary the time constant, then the gain. Compare the 10–90% rise time, steady turning diameter and signed residuals.

**Limits**

Both traces are synthetic. This is rehearsal for a comparison with measurements. Neither trace is a REMUS trial and Nautilus is not a validated REMUS.

**Lesson IDs**

masc-060, masc-061, masc-062, masc-063, masc-064, masc-065, masc-066, masc-067, masc-068, masc-069, masc-070, masc-071, masc-072

### 12 · Choose evidence for the claim

[Open lesson 60](https://benhaddley.github.io/MASC/#/learn/masc-060) · **60, 72, 108, 185** · Review preprint · 2025

Underwater Robotic Simulators Review for Autonomous System Development · [Simulator components · sensors and physics engine, p. 2](https://arxiv.org/pdf/2504.06245#page=2)

**Why this matters**

Simulator fidelity means how well the features relevant to a particular decision are represented. Heading response can be studied in a tank model. A scientific claim also needs evidence about the environment and instruments.

**Nautilus investigation**

Switch from controller sign to survey accuracy. Add a current, sensor timing and an independent reference. Decide which claim the available evidence supports.

**Limits**

The checklist describes minimum assumptions for this exercise. Ticking every box does not certify a simulator or guarantee a field result.

**Lesson IDs**

masc-060, masc-072, masc-108, l26

### 13 · Separate shore intent from local control

[Open lesson 73](https://benhaddley.github.io/MASC/#/learn/l3) · **73–86, 123–134** · Journal article · 2010

Benjamin et al. · Nested Autonomy for Unmanned Marine Vehicles with MOOS-IvP · [§3.2 and Fig. 7 · the IvP helm iteration](https://www.robots.ox.ac.uk/~mobile/Papers/2010IJFR_newman.pdf#page=12)

**Why this matters**

A supervisor sends mission intent. On board, the helm evaluates local information and generates new preferences each cycle. Loss of a radio path and loss of the local navigation feed are different failures.

**Nautilus investigation**

Disconnect shore and inspect the next three decisions. Now remove local navigation. Which process can still generate a fresh heading command?

**Limits**

The cached survey and local hold policy are explicit MASC choices. Field vehicles need mission-specific safety and link-loss policies.

**Lesson IDs**

l3, b1, b2, b3, b4, b5, b6, masc-080, l4, masc-082, tester, masc-084, masc-085, masc-086, l6, l16, l15, alpha, bravo, l18, zig, l11, masc-131, recovery, masc-133, masc-134

### 14 · Distinguish discovery from delivery

[Open lesson 87](https://benhaddley.github.io/MASC/#/learn/masc-087) · **87–96** · Journal article · 2022, author manuscript

Macenski et al. · Robot Operating System 2: Design, Architecture, and Uses In The Wild · [Middleware · DDS and Quality of Service, p. 5](https://arxiv.org/pdf/2211.07752#page=5) · [ROS 2 reliability compatibility table](https://docs.ros.org/en/jazzy/Concepts/Intermediate/About-Quality-of-Service-Settings.html#compatibility-of-qos-profiles)

**Why this matters**

A topic names a stream. Quality of service, or QoS, describes the delivery contract. A reader requesting reliable delivery cannot use a writer offering only best effort, even if both use the same topic.

**Nautilus investigation**

Trace depth from a sensor node to a controller. Test a misspelt topic and then a reliability mismatch. Change just one setting at a time until the reading arrives.

**Limits**

Only topic and reliability are varied. Matching type, domain, durability and other policies still matter in native ROS 2.

**Lesson IDs**

masc-087, masc-088, masc-089, masc-090, masc-091, masc-092, masc-093, masc-094, masc-095, masc-096

### 15 · Constrain a drifting track

[Open lesson 109](https://benhaddley.github.io/MASC/#/learn/masc-109) · **109–122, 182** · Research preprint · 2022

Unscented Kalman Filtering on Manifolds for AUV Navigation — Experimental Results · [§IV B–E · DVL, depth, GPS and acoustic ranging](https://arxiv.org/pdf/2210.06510#page=3)

**Why this matters**

Dead reckoning integrates velocity to estimate position. Depth constrains vertical position. A Doppler velocity log constrains speed over the bottom. A range gives a circle of possible horizontal positions at known depth. A surface GPS fix anchors position.

**Nautilus investigation**

Remove bottom lock, let bias accumulate and restore a surface fix. Compare the two tracks. Try depth only and ask whether the east error is observable.

**Limits**

The correction is a one-coordinate weighted update. It does not implement the research manifold filter, estimate orientation or reject outliers.

**Lesson IDs**

masc-109, masc-110, masc-111, masc-112, masc-113, masc-114, masc-115, l21, masc-117, masc-118, masc-119, masc-120, masc-121, masc-122, l24

### 16 · Compare travel time and useful bandwidth

[Open lesson 139](https://benhaddley.github.io/MASC/#/learn/masc-139) · **139–148, 155** · Conference paper · 2006

Milica Stojanovic · On the Relationship Between Capacity and Distance in an Underwater Acoustic Communication Channel · [§3 · bandwidth and capacity, Fig. 5](https://web.mit.edu/millitsa/www/resources/pdfs/wuw37-stojanovic.pdf#page=3)

**Why this matters**

Propagation delay depends on range and sound speed. Bandwidth describes a span of usable frequencies. With frequency-dependent loss, a long path can narrow that span even when the source sends the same energy.

**Nautilus investigation**

Increase range with the same pulse energy and noise floor. Count adjacent frequency bins within 3 dB of the strongest bin. Compare that width with travel time.

**Limits**

A synthetic absorption law and flat noise replace the paper’s channel model. Relative bandwidth is neither measured capacity nor a promise of decodable packets.

**Lesson IDs**

masc-139, masc-140, masc-141, masc-142, l5, ray, masc-145, masc-146, l12, masc-148, policy

### 17 · Schedule the freshest useful measurement

[Open lesson 149](https://benhaddley.github.io/MASC/#/learn/modem) · **149–156, 159** · MIT–WHOI doctoral thesis · 2013

Toby Schneider · Advances in Integrating Autonomy with Acoustic Communications for Intelligent Networks of Marine Robots · [§2.3.3 and Fig. 2.5 · message queues](https://gobysoft.org/dl/schneider-toby-final-phd-thesis-online.pdf#page=40)

**Why this matters**

A short packet can still be stale if it waits behind a long message. Quantisation rounds measurements to integer steps. A priority queue decides which ready record gets the next transmission opportunity.

**Nautilus investigation**

Encode sample 17 and inspect the payload. Compare time order with priority order on the same schedule. Check total bytes and age at reception against both limits.

**Limits**

The compact format and scheduling policy are invented for this exercise. They do not implement the Goby DCCL wire format or a real modem.

**Lesson IDs**

modem, l13, codec, goby, masc-153, masc-154, policy, masc-156, l9

### 18 · Reassign visits after a current change

[Open lesson 161](https://benhaddley.github.io/MASC/#/learn/paths) · **161–166** · Research preprint · 2023

Five-Tiered Route Planner for Multi-AUV Accessing Fixed Nodes in Uncertain Ocean Environments · [Figs. 1 and 3 · planning structure and task allocation](https://arxiv.org/pdf/2311.06579#page=2)

**Why this matters**

Allocation decides who visits a sensor. Path generation decides how that vehicle gets there. Replanning should count completed visits once and charge time for the return leg.

**Nautilus investigation**

Keep the first two visits fixed. Change the eastward current for the remaining visits, then change the allocation or detour. Compare visits and recovery time.

**Limits**

A small one-dimensional example with an optional extra leg replaces the five-tier planner. It does not optimise a fleet in a measured current field.

**Lesson IDs**

paths, replan, l10, share, masc-165, competition

### 19 · Test a candidate ocean front twice

[Open lesson 168](https://benhaddley.github.io/MASC/#/learn/l19) · **168, 178, 181** · OCEANS conference paper · 2011

Zhang et al. · Ocean Front Detection and Tracking by an Autonomous Underwater Vehicle · [§II · transitions between water columns](https://www.mbari.org/wp-content/uploads/2016/01/Zhang_Godin_Bellingham_Ryan_Oceans2011.pdf#page=1)

**Why this matters**

An ocean front is a boundary between water masses. One large change can also be a faulty reading. Revisit the same line and look for a transition that persists beyond a single sample.

**Nautilus investigation**

Inspect the first temperature profile and mark a candidate crossing. Compare it with the return pass. Test whether a lone spike survives both checks.

**Limits**

A horizontal temperature step is a teaching proxy. The field method recognises water-column structure from vertical measurements.

**Lesson IDs**

l19, adapt, l23

### 20 · Put time back on the map

[Open lesson 169](https://benhaddley.github.io/MASC/#/learn/field) · **169, 178, 183** · OCEANS conference paper · 2013

Zhang et al. · Two-Dimensional Mapping and Tracking of a Coastal Upwelling Front by an Autonomous Underwater Vehicle · [§II · two-dimensional front tracking algorithm](https://www.mbari.org/wp-content/uploads/2016/01/Zhang_etal_Oceans2013.pdf#page=2)

**Why this matters**

A transect is a measurement line. Joining front crossings from several transects assumes a single observation time. A moving front can therefore look tilted even when it runs due north.

**Nautilus investigation**

Plot four timed crossings and change the drift rate. Compare the apparent line with crossings translated back to the first observation time.

**Limits**

These parallel transects use a known constant drift. The field study uses oblique turns and repeated sweeps. Unknown motion is harder to separate from shape.

**Lesson IDs**

field, adapt, l25

### 21 · Test the age of a satellite prior

[Open lesson 178](https://benhaddley.github.io/MASC/#/learn/adapt) · **178, 185–190** · CCTA conference paper · 2023

Fonseca et al. · Adaptive Sampling of Algal Blooms Using an Autonomous Underwater Vehicle and Satellite Imagery · [§II A and Fig. 2 · architecture](https://joanafonseca.com/assets/pdf/CCTA2023.pdf#page=2)

**Why this matters**

A prior is a map available before the dive. An old patch location can guide the vehicle towards yesterday’s bloom. Both vehicles must start from the same position with the same energy for a fair comparison.

**Nautilus investigation**

Compare equal-distance tracks on one synthetic field. Shift the prior, observe the local correction and check which route samples more of the present bloom. Record a loss as carefully as a win.

**Limits**

The simulator uses a threshold on a synthetic grid. It does not reproduce the research Gaussian process, satellite processing or field results.

**Lesson IDs**

adapt, l26, masc-186, masc-187, masc-188, masc-189, defence

## Lesson mapping

| Lesson | Task | Optional investigations |
| --- | --- | --- |
| 1 · [f1](https://benhaddley.github.io/MASC/#/learn/f1) | Choose a platform for a temperature section at depth and justify how it returns data. | Balance Nautilus before launch |
| 2 · [masc-002](https://benhaddley.github.io/MASC/#/learn/masc-002) | Locate the pressure housing, propeller, rudder, stern planes and CTD in the 3D inspector. | Balance Nautilus before launch |
| 3 · [masc-003](https://benhaddley.github.io/MASC/#/learn/masc-003) | Change ballast and predict the sign of vertical acceleration. | Balance Nautilus before launch |
| 4 · [masc-004](https://benhaddley.github.io/MASC/#/learn/masc-004) | Run two thrust settings and identify which reaches a higher steady speed. | Balance Nautilus before launch |
| 5 · [masc-005](https://benhaddley.github.io/MASC/#/learn/masc-005) | Compare a rudder command at rest and while moving. | Balance Nautilus before launch |
| 6 · [f2](https://benhaddley.github.io/MASC/#/learn/f2) | Trace one compass reading through the controller to the next measured heading. | Balance Nautilus before launch |
| 7 · [masc-007](https://benhaddley.github.io/MASC/#/learn/masc-007) | Dive the vehicle and explain which measurements become unavailable. | Balance Nautilus before launch |
| 8 · [masc-008](https://benhaddley.github.io/MASC/#/learn/masc-008) | Choose a survey time that leaves a stated recovery reserve. | Balance Nautilus before launch |
| 9 · [masc-009](https://benhaddley.github.io/MASC/#/learn/masc-009) | Arrange launch, transit, sample, return and recovery with valid transitions. | Balance Nautilus before launch |
| 10 · [masc-010](https://benhaddley.github.io/MASC/#/learn/masc-010) | Pilot through two gates, surface and save a replay with the original vehicle ID. | Balance Nautilus before launch |
| 19 · [masc-019](https://benhaddley.github.io/MASC/#/learn/masc-019) | Print vehicle ID and mission status using a real build. | Transfer a depth sample without losing its meaning |
| 20 · [masc-020](https://benhaddley.github.io/MASC/#/learn/masc-020) | Store a fractional depth and label the output in metres. | Transfer a depth sample without losing its meaning |
| 21 · [masc-021](https://benhaddley.github.io/MASC/#/learn/masc-021) | Represent a fixed sample period and mutable reading with suitable types. | Transfer a depth sample without losing its meaning |
| 22 · [masc-022](https://benhaddley.github.io/MASC/#/learn/masc-022) | Fix a truncated average speed calculation. | Transfer a depth sample without losing its meaning |
| 23 · [masc-023](https://benhaddley.github.io/MASC/#/learn/masc-023) | Reject a negative elapsed time without dividing by zero. | Transfer a depth sample without losing its meaning |
| 24 · [l2](https://benhaddley.github.io/MASC/#/learn/l2) | Calculate distance from signed east and north offsets. | Transfer a depth sample without losing its meaning |
| 25 · [masc-025](https://benhaddley.github.io/MASC/#/learn/masc-025) | Set a low-energy warning and test equality at the threshold. | Transfer a depth sample without losing its meaning |
| 26 · [masc-026](https://benhaddley.github.io/MASC/#/learn/masc-026) | Accept only fresh readings inside the configured range. | Transfer a depth sample without losing its meaning |
| 27 · [masc-027](https://benhaddley.github.io/MASC/#/learn/masc-027) | Use an enum and switch to select a transition and handle invalid input. | Transfer a depth sample without losing its meaning |
| 28 · [masc-028](https://benhaddley.github.io/MASC/#/learn/masc-028) | Process exactly one batch of samples with a termination condition. | Transfer a depth sample without losing its meaning |
| 29 · [masc-029](https://benhaddley.github.io/MASC/#/learn/masc-029) | Store a route and safely handle an empty route. | Transfer a depth sample without losing its meaning |
| 30 · [masc-030](https://benhaddley.github.io/MASC/#/learn/masc-030) | Find the first reading over a limit without reading beyond the vector. | Transfer a depth sample without losing its meaning |
| 31 · [masc-031](https://benhaddley.github.io/MASC/#/learn/masc-031) | Extract a distance function and test it on three triangles. | Transfer a depth sample without losing its meaning |
| 32 · [masc-032](https://benhaddley.github.io/MASC/#/learn/masc-032) | Keep one controller’s state independent of another vehicle. | Transfer a depth sample without losing its meaning |
| 33 · [masc-033](https://benhaddley.github.io/MASC/#/learn/masc-033) | Fix a command that updates a temporary copy of Nautilus. | Transfer a depth sample without losing its meaning |
| 34 · [masc-034](https://benhaddley.github.io/MASC/#/learn/masc-034) | Group sensor time, position, unit and value into a sample. | Transfer a depth sample without losing its meaning |
| 35 · [masc-035](https://benhaddley.github.io/MASC/#/learn/masc-035) | Construct two sensors with separate calibration offsets. | Transfer a depth sample without losing its meaning |
| 36 · [masc-036](https://benhaddley.github.io/MASC/#/learn/masc-036) | Split the controller across files and repair a linkage error. | Transfer a depth sample without losing its meaning |
| 37 · [objects](https://benhaddley.github.io/MASC/#/learn/objects) | Trace a failing function through an object and correct its state update. | Transfer a depth sample without losing its meaning |
| 38 · [masc-038](https://benhaddley.github.io/MASC/#/learn/masc-038) | Build a reusable sample monitor, export its source and run hidden boundary cases. | Transfer a depth sample without losing its meaning |
| 39 · [masc-039](https://benhaddley.github.io/MASC/#/learn/masc-039) | Print the last reading and its unit. | Transfer a depth sample without losing its meaning · Read an imperfect field log |
| 40 · [masc-040](https://benhaddley.github.io/MASC/#/learn/masc-040) | Select the last five valid samples or fewer when the log is short. | Transfer a depth sample without losing its meaning · Read an imperfect field log |
| 41 · [masc-041](https://benhaddley.github.io/MASC/#/learn/masc-041) | Read two sensor types without treating missing data as zero. | Transfer a depth sample without losing its meaning · Read an imperfect field log |
| 42 · [masc-042](https://benhaddley.github.io/MASC/#/learn/masc-042) | Test a conversion on normal and invalid inputs. | Transfer a depth sample without losing its meaning · Read an imperfect field log |
| 43 · [masc-043](https://benhaddley.github.io/MASC/#/learn/masc-043) | Parse a saved Nautilus log and preserve timestamps. | Transfer a depth sample without losing its meaning · Read an imperfect field log · Rebuild a result from a clean start |
| 44 · [masc-044](https://benhaddley.github.io/MASC/#/learn/masc-044) | Mark duplicate and missing records without destroying the raw log. | Transfer a depth sample without losing its meaning · Read an imperfect field log · Rebuild a result from a clean start |
| 45 · [masc-045](https://benhaddley.github.io/MASC/#/learn/masc-045) | Graph temperature against distance with labelled axes. | Transfer a depth sample without losing its meaning · Read an imperfect field log · Rebuild a result from a clean start |
| 46 · [masc-046](https://benhaddley.github.io/MASC/#/learn/masc-046) | Compare raw readings with a moving mean and measure lag. | Transfer a depth sample without losing its meaning · Read an imperfect field log · Rebuild a result from a clean start |
| 47 · [masc-047](https://benhaddley.github.io/MASC/#/learn/masc-047) | Compute the change in energy per surveyed metre. | Transfer a depth sample without losing its meaning · Read an imperfect field log · Rebuild a result from a clean start |
| 48 · [masc-048](https://benhaddley.github.io/MASC/#/learn/masc-048) | Rerun an analysis script on a new log and export findings. | Transfer a depth sample without losing its meaning · Read an imperfect field log · Rebuild a result from a clean start |
| 49 · [masc-049](https://benhaddley.github.io/MASC/#/learn/masc-049) | Convert knots to metres per second and verify a known case. | Fly two turns with the same rudder |
| 50 · [f3](https://benhaddley.github.io/MASC/#/learn/f3) | Convert east and north offsets to a compass bearing and velocity. | Fly two turns with the same rudder |
| 51 · [masc-051](https://benhaddley.github.io/MASC/#/learn/masc-051) | Fix a trigonometry error in a heading indicator. | Fly two turns with the same rudder |
| 52 · [masc-052](https://benhaddley.github.io/MASC/#/learn/masc-052) | Test the shortest turn across north in both directions. | Fly two turns with the same rudder |
| 53 · [masc-053](https://benhaddley.github.io/MASC/#/learn/masc-053) | Add vehicle velocity to current and predict ground track. | Fly two turns with the same rudder |
| 54 · [masc-054](https://benhaddley.github.io/MASC/#/learn/masc-054) | Rotate a forward velocity into north and east components. | Fly two turns with the same rudder |
| 55 · [masc-055](https://benhaddley.github.io/MASC/#/learn/masc-055) | Convert gauge pressure into approximate depth with stated density. | Fly two turns with the same rudder |
| 56 · [masc-056](https://benhaddley.github.io/MASC/#/learn/masc-056) | Predict acceleration from net force and mass. | Fly two turns with the same rudder |
| 57 · [masc-057](https://benhaddley.github.io/MASC/#/learn/masc-057) | Compare a constant-acceleration run at two step sizes. | Fly two turns with the same rudder |
| 58 · [masc-058](https://benhaddley.github.io/MASC/#/learn/masc-058) | Reconcile battery energy with a variable power trace. | Fly two turns with the same rudder |
| 59 · [masc-059](https://benhaddley.github.io/MASC/#/learn/masc-059) | Move the point of application of a force and predict yaw. | Fly two turns with the same rudder |
| 60 · [masc-060](https://benhaddley.github.io/MASC/#/learn/masc-060) | Compare analytical and simulated trajectories and explain residual error. | Fly two turns with the same rudder · Measure disagreement with a reference run · Choose evidence for the claim |
| 61 · [masc-061](https://benhaddley.github.io/MASC/#/learn/masc-061) | Isolate surge, sway, heave, roll, pitch and yaw in the inspector. | Fly two turns with the same rudder · Measure disagreement with a reference run |
| 62 · [masc-062](https://benhaddley.github.io/MASC/#/learn/masc-062) | Balance mass against displaced water in a documented training model. | Balance Nautilus before launch · Fly two turns with the same rudder · Measure disagreement with a reference run |
| 63 · [masc-063](https://benhaddley.github.io/MASC/#/learn/masc-063) | Change the centre of buoyancy and measure recovery after a pitch disturbance. | Balance Nautilus before launch · Fly two turns with the same rudder · Measure disagreement with a reference run |
| 64 · [masc-064](https://benhaddley.github.io/MASC/#/learn/masc-064) | Compare initial acceleration with and without an added mass term. | Fly two turns with the same rudder · Measure disagreement with a reference run |
| 65 · [masc-065](https://benhaddley.github.io/MASC/#/learn/masc-065) | Predict the drag ratio after doubling speed. | Fly two turns with the same rudder · Measure disagreement with a reference run |
| 66 · [masc-066](https://benhaddley.github.io/MASC/#/learn/masc-066) | Measure time to reach a commanded shaft speed. | Fly two turns with the same rudder · Measure disagreement with a reference run |
| 67 · [masc-067](https://benhaddley.github.io/MASC/#/learn/masc-067) | Plot turn rate against forward speed at fixed rudder angle. | Fly two turns with the same rudder · Measure disagreement with a reference run |
| 68 · [masc-068](https://benhaddley.github.io/MASC/#/learn/masc-068) | Compare depth response at two forward speeds. | Fly two turns with the same rudder · Measure disagreement with a reference run |
| 69 · [masc-069](https://benhaddley.github.io/MASC/#/learn/masc-069) | Distinguish water-relative velocity from ground velocity. | Fly two turns with the same rudder · Measure disagreement with a reference run |
| 70 · [masc-070](https://benhaddley.github.io/MASC/#/learn/masc-070) | Estimate turning diameter from a recorded test. | Fly two turns with the same rudder · Measure disagreement with a reference run |
| 71 · [masc-071](https://benhaddley.github.io/MASC/#/learn/masc-071) | Estimate a drag coefficient using logged deceleration. | Fly two turns with the same rudder · Measure disagreement with a reference run |
| 72 · [masc-072](https://benhaddley.github.io/MASC/#/learn/masc-072) | Match parameters to a reference run and report numeric error and limitations. | Fly two turns with the same rudder · Measure disagreement with a reference run · Choose evidence for the claim |
| 73 · [l3](https://benhaddley.github.io/MASC/#/learn/l3) | Draw and inspect the message path between a sensor and a helm. | Find the missing MOOS subscription · Separate shore intent from local control |
| 74 · [b1](https://benhaddley.github.io/MASC/#/learn/b1) | Check host, port and community by connecting a client. | Find the missing MOOS subscription · Separate shore intent from local control |
| 75 · [b2](https://benhaddley.github.io/MASC/#/learn/b2) | Use uXMS or uMS to identify a changing value and its source. | Find the missing MOOS subscription · Separate shore intent from local control |
| 76 · [b3](https://benhaddley.github.io/MASC/#/learn/b3) | Publish a simulated value with uPokeDB and verify delivery. | Find the missing MOOS subscription · Separate shore intent from local control |
| 77 · [b4](https://benhaddley.github.io/MASC/#/learn/b4) | Start a small community and confirm each process connects. | Find the missing MOOS subscription · Separate shore intent from local control |
| 78 · [b5](https://benhaddley.github.io/MASC/#/learn/b5) | Schedule updates and reconstruct their order from logs. | Find the missing MOOS subscription · Separate shore intent from local control |
| 79 · [b6](https://benhaddley.github.io/MASC/#/learn/b6) | Break a simulated relay stalemate and explain the initiating message. | Find the missing MOOS subscription · Separate shore intent from local control |
| 80 · [masc-080](https://benhaddley.github.io/MASC/#/learn/masc-080) | Handle reconnects without losing a variable. | Find the missing MOOS subscription · Separate shore intent from local control |
| 81 · [l4](https://benhaddley.github.io/MASC/#/learn/l4) | Process received mail and publish a derived quantity. | Find the missing MOOS subscription · Separate shore intent from local control |
| 82 · [masc-082](https://benhaddley.github.io/MASC/#/learn/masc-082) | Trace what happens when message and application rates differ. | Find the missing MOOS subscription · Separate shore intent from local control |
| 83 · [tester](https://benhaddley.github.io/MASC/#/learn/tester) | Detect stale input and measure a tick budget. | Find the missing MOOS subscription · Separate shore intent from local control |
| 84 · [masc-084](https://benhaddley.github.io/MASC/#/learn/masc-084) | Move a configurable threshold out of source and test malformed input. | Find the missing MOOS subscription · Separate shore intent from local control |
| 85 · [masc-085](https://benhaddley.github.io/MASC/#/learn/masc-085) | Identify a stopped publisher from timestamps. | Find the missing MOOS subscription · Separate shore intent from local control |
| 86 · [masc-086](https://benhaddley.github.io/MASC/#/learn/masc-086) | Launch the student application with the simulator and replay a sensor fault. | Find the missing MOOS subscription · Separate shore intent from local control |
| 87 · [masc-087](https://benhaddley.github.io/MASC/#/learn/masc-087) | Identify the publishers and consumers of depth in a node graph. | Transfer a depth sample without losing its meaning · Distinguish discovery from delivery |
| 88 · [masc-088](https://benhaddley.github.io/MASC/#/learn/masc-088) | Build a minimal training package and identify its executable. | Transfer a depth sample without losing its meaning · Distinguish discovery from delivery |
| 89 · [masc-089](https://benhaddley.github.io/MASC/#/learn/masc-089) | Match a measurement to a timestamped message schema. | Transfer a depth sample without losing its meaning · Distinguish discovery from delivery |
| 90 · [masc-090](https://benhaddley.github.io/MASC/#/learn/masc-090) | Publish simulated depth at a fixed interval. | Transfer a depth sample without losing its meaning · Distinguish discovery from delivery |
| 91 · [masc-091](https://benhaddley.github.io/MASC/#/learn/masc-091) | Plot the latest reading and report stale data. | Transfer a depth sample without losing its meaning · Distinguish discovery from delivery |
| 92 · [masc-092](https://benhaddley.github.io/MASC/#/learn/masc-092) | Select a service for a snapshot and an action for a cancellable survey. | Transfer a depth sample without losing its meaning · Distinguish discovery from delivery |
| 93 · [masc-093](https://benhaddley.github.io/MASC/#/learn/masc-093) | Reproduce and repair incompatible publisher and subscriber settings. | Transfer a depth sample without losing its meaning · Distinguish discovery from delivery |
| 94 · [masc-094](https://benhaddley.github.io/MASC/#/learn/masc-094) | Start a reproducible graph and change a sample period without editing code. | Transfer a depth sample without losing its meaning · Distinguish discovery from delivery |
| 95 · [masc-095](https://benhaddley.github.io/MASC/#/learn/masc-095) | Replay a sensor dropout and compare the reconstructed time series with the original. | Transfer a depth sample without losing its meaning · Distinguish discovery from delivery |
| 96 · [masc-096](https://benhaddley.github.io/MASC/#/learn/masc-096) | Compare equivalent ROS 2 and MOOS observations from Nautilus without running two controllers. | Transfer a depth sample without losing its meaning · Distinguish discovery from delivery |
| 97 · [f4](https://benhaddley.github.io/MASC/#/learn/f4) | Compare an open-loop steering pulse with repeated compass feedback. | Fly two turns with the same rudder · Reject a heading disturbance |
| 98 · [masc-098](https://benhaddley.github.io/MASC/#/learn/masc-098) | Check the sign of the correction for headings on both sides of north. | Fly two turns with the same rudder · Reject a heading disturbance |
| 99 · [masc-099](https://benhaddley.github.io/MASC/#/learn/masc-099) | Implement rudder demand from heading error and observe convergence. | Fly two turns with the same rudder · Reject a heading disturbance |
| 100 · [masc-100](https://benhaddley.github.io/MASC/#/learn/masc-100) | Compare two gains on identical initial states. | Fly two turns with the same rudder · Reject a heading disturbance |
| 101 · [masc-101](https://benhaddley.github.io/MASC/#/learn/masc-101) | Measure residual error under a constant simulated bias. | Fly two turns with the same rudder · Reject a heading disturbance |
| 102 · [masc-102](https://benhaddley.github.io/MASC/#/learn/masc-102) | Reduce persistent offset and explain the new transient. | Fly two turns with the same rudder · Reject a heading disturbance |
| 103 · [masc-103](https://benhaddley.github.io/MASC/#/learn/masc-103) | Clamp output and demonstrate recovery after saturation. | Fly two turns with the same rudder · Reject a heading disturbance |
| 104 · [masc-104](https://benhaddley.github.io/MASC/#/learn/masc-104) | Compare overshoot with and without a derivative term. | Fly two turns with the same rudder · Reject a heading disturbance |
| 105 · [masc-105](https://benhaddley.github.io/MASC/#/learn/masc-105) | Filter a noisy derivative and measure the delay introduced. | Fly two turns with the same rudder · Reject a heading disturbance |
| 106 · [masc-106](https://benhaddley.github.io/MASC/#/learn/masc-106) | Track a requested depth using the vehicle’s available actuators. | Fly two turns with the same rudder · Reject a heading disturbance |
| 107 · [masc-107](https://benhaddley.github.io/MASC/#/learn/masc-107) | Maintain speed through a drag change within power limits. | Fly two turns with the same rudder · Reject a heading disturbance |
| 108 · [masc-108](https://benhaddley.github.io/MASC/#/learn/masc-108) | Hold heading, depth and speed together and report settling time and energy. | Fly two turns with the same rudder · Reject a heading disturbance · Choose evidence for the claim |
| 109 · [masc-109](https://benhaddley.github.io/MASC/#/learn/masc-109) | Compare geographic fixes with the local chart origin. | Constrain a drifting track |
| 110 · [masc-110](https://benhaddley.github.io/MASC/#/learn/masc-110) | Estimate a heading offset from known orientations. | Constrain a drifting track |
| 111 · [masc-111](https://benhaddley.github.io/MASC/#/learn/masc-111) | Integrate a gyro reading and measure drift from bias. | Constrain a drifting track |
| 112 · [masc-112](https://benhaddley.github.io/MASC/#/learn/masc-112) | Demonstrate the effect of a bias on integrated displacement. | Constrain a drifting track |
| 113 · [masc-113](https://benhaddley.github.io/MASC/#/learn/masc-113) | Remove surface offset before estimating depth. | Constrain a drifting track |
| 114 · [masc-114](https://benhaddley.github.io/MASC/#/learn/masc-114) | Recognise a bottom-lock dropout in a simulated log. | Constrain a drifting track |
| 115 · [masc-115](https://benhaddley.github.io/MASC/#/learn/masc-115) | Distinguish one-way from round-trip distance with known delay. | Constrain a drifting track |
| 116 · [l21](https://benhaddley.github.io/MASC/#/learn/l21) | Predict position through a submerged leg and compare the next fix. | Constrain a drifting track |
| 117 · [masc-117](https://benhaddley.github.io/MASC/#/learn/masc-117) | Align a delayed measurement before using it in a track. | Constrain a drifting track |
| 118 · [masc-118](https://benhaddley.github.io/MASC/#/learn/masc-118) | Show the spread of repeated tracks under noise. | Constrain a drifting track |
| 119 · [masc-119](https://benhaddley.github.io/MASC/#/learn/masc-119) | Weight two independent measurements using their variances. | Constrain a drifting track |
| 120 · [masc-120](https://benhaddley.github.io/MASC/#/learn/masc-120) | Run a prediction and correction and inspect the gain. | Constrain a drifting track |
| 121 · [masc-121](https://benhaddley.github.io/MASC/#/learn/masc-121) | Reject an implausible position jump and retain a valid later fix. | Constrain a drifting track |
| 122 · [masc-122](https://benhaddley.github.io/MASC/#/learn/masc-122) | Compare fused and dead-reckoned position against withheld ground truth. | Constrain a drifting track |
| 123 · [l6](https://benhaddley.github.io/MASC/#/learn/l6) | Trace behaviour activation through a selected command. | One pulse, one ZigLeg, then resume · Separate shore intent from local control |
| 124 · [l16](https://benhaddley.github.io/MASC/#/learn/l16) | Plot a circular preference and test it across north. | One pulse, one ZigLeg, then resume · Separate shore intent from local control |
| 125 · [l15](https://benhaddley.github.io/MASC/#/learn/l15) | Change weights and predict a change in selected heading. | One pulse, one ZigLeg, then resume · Separate shore intent from local control |
| 126 · [alpha](https://benhaddley.github.io/MASC/#/learn/alpha) | Edit a waypoint circuit and verify the new visitation order. | One pulse, one ZigLeg, then resume · Separate shore intent from local control |
| 127 · [bravo](https://benhaddley.github.io/MASC/#/learn/bravo) | Implement timed loiter, dive and resurface transitions. | One pulse, one ZigLeg, then resume · Separate shore intent from local control |
| 128 · [l18](https://benhaddley.github.io/MASC/#/learn/l18) | Trigger a single event on entry into the arrival radius. | One pulse, one ZigLeg, then resume · Separate shore intent from local control |
| 129 · [zig](https://benhaddley.github.io/MASC/#/learn/zig) | Start a timed course offset from an event and return to the base route. | One pulse, one ZigLeg, then resume · Separate shore intent from local control |
| 130 · [l11](https://benhaddley.github.io/MASC/#/learn/l11) | Create and retire a simulated contact behaviour without stale state. | One pulse, one ZigLeg, then resume · Separate shore intent from local control |
| 131 · [masc-131](https://benhaddley.github.io/MASC/#/learn/masc-131) | Measure cross-track error and test a correction. | One pulse, one ZigLeg, then resume · Separate shore intent from local control |
| 132 · [recovery](https://benhaddley.github.io/MASC/#/learn/recovery) | Trigger a simulated return state and verify it overrides the survey. | One pulse, one ZigLeg, then resume · Separate shore intent from local control |
| 133 · [masc-133](https://benhaddley.github.io/MASC/#/learn/masc-133) | Implement, load and test a new scientific sampling behaviour. | One pulse, one ZigLeg, then resume · Separate shore intent from local control |
| 134 · [masc-134](https://benhaddley.github.io/MASC/#/learn/masc-134) | Run transit, loiter, sampling and recovery with the student controllers. | One pulse, one ZigLeg, then resume · Separate shore intent from local control |
| 135 · [masc-135](https://benhaddley.github.io/MASC/#/learn/masc-135) | Compare travel time through water and air at stated speeds. | Hear the second path on a recorder |
| 136 · [masc-136](https://benhaddley.github.io/MASC/#/learn/masc-136) | Compute wavelength for two source frequencies. | Hear the second path on a recorder |
| 137 · [masc-137](https://benhaddley.github.io/MASC/#/learn/masc-137) | Identify the reference quantity and compare pressure ratios correctly. | Hear the second path on a recorder |
| 138 · [masc-138](https://benhaddley.github.io/MASC/#/learn/masc-138) | Inspect a waveform and associate its axes with measured pressure and time. | Hear the second path on a recorder |
| 139 · [masc-139](https://benhaddley.github.io/MASC/#/learn/masc-139) | Compare the same signal in two noise conditions. | Hear the second path on a recorder · Compare travel time and useful bandwidth |
| 140 · [masc-140](https://benhaddley.github.io/MASC/#/learn/masc-140) | Plot an idealised spreading loss against range. | Hear the second path on a recorder · Compare travel time and useful bandwidth |
| 141 · [masc-141](https://benhaddley.github.io/MASC/#/learn/masc-141) | Compare attenuation under two frequency assumptions. | Hear the second path on a recorder · Compare travel time and useful bandwidth |
| 142 · [masc-142](https://benhaddley.github.io/MASC/#/learn/masc-142) | Explain how depth, temperature and salinity change a modelled profile. | Hear the second path on a recorder · Compare travel time and useful bandwidth |
| 143 · [l5](https://benhaddley.github.io/MASC/#/learn/l5) | Predict how a sound path bends between modelled layers. | Hear the second path on a recorder · Compare travel time and useful bandwidth |
| 144 · [ray](https://benhaddley.github.io/MASC/#/learn/ray) | Calculate an arrival angle for a known source and receiver geometry. | Hear the second path on a recorder · Compare travel time and useful bandwidth |
| 145 · [masc-145](https://benhaddley.github.io/MASC/#/learn/masc-145) | Distinguish an echo from a second transmission on a timeline. | Hear the second path on a recorder · Compare travel time and useful bandwidth |
| 146 · [masc-146](https://benhaddley.github.io/MASC/#/learn/masc-146) | Compare measured and predicted travel times and explain discrepancies. | Hear the second path on a recorder · Compare travel time and useful bandwidth |
| 147 · [l12](https://benhaddley.github.io/MASC/#/learn/l12) | Separate propagation delay, airtime and round-trip time. | Locate a lost sample between vehicles · Compare travel time and useful bandwidth |
| 148 · [masc-148](https://benhaddley.github.io/MASC/#/learn/masc-148) | Compare useful data rate for two packet formats. | Locate a lost sample between vehicles · Compare travel time and useful bandwidth |
| 149 · [modem](https://benhaddley.github.io/MASC/#/learn/modem) | Trace a sample from message to simulated transmission and receipt. | Locate a lost sample between vehicles · Schedule the freshest useful measurement |
| 150 · [l13](https://benhaddley.github.io/MASC/#/learn/l13) | Round-trip a bounded record and measure precision lost. | Locate a lost sample between vehicles · Schedule the freshest useful measurement |
| 151 · [codec](https://benhaddley.github.io/MASC/#/learn/codec) | Compare encoded lengths for common and uncommon values. | Locate a lost sample between vehicles · Schedule the freshest useful measurement |
| 152 · [goby](https://benhaddley.github.io/MASC/#/learn/goby) | Build a timing diagram and identify overlapping arrivals. | Locate a lost sample between vehicles · Schedule the freshest useful measurement |
| 153 · [masc-153](https://benhaddley.github.io/MASC/#/learn/masc-153) | Avoid premature retries on a delayed scientific link. | Locate a lost sample between vehicles · Schedule the freshest useful measurement |
| 154 · [masc-154](https://benhaddley.github.io/MASC/#/learn/masc-154) | Prioritise recent observations over stale telemetry under load. | Locate a lost sample between vehicles · Schedule the freshest useful measurement |
| 155 · [policy](https://benhaddley.github.io/MASC/#/learn/policy) | Compare measurement value and delivery delay at fixed capacity. | Locate a lost sample between vehicles · Compare travel time and useful bandwidth · Schedule the freshest useful measurement |
| 156 · [masc-156](https://benhaddley.github.io/MASC/#/learn/masc-156) | Deliver a set of scientific observations under repeatable loss and delay. | Locate a lost sample between vehicles · Schedule the freshest useful measurement |
| 157 · [l7](https://benhaddley.github.io/MASC/#/learn/l7) | Preserve vehicle identities in shore reports. | Locate a lost sample between vehicles |
| 158 · [l8](https://benhaddley.github.io/MASC/#/learn/l8) | Trace host and port configuration across two simulated machines. | Locate a lost sample between vehicles |
| 159 · [l9](https://benhaddley.github.io/MASC/#/learn/l9) | Trace a report across the uField community boundary. | Locate a lost sample between vehicles · Schedule the freshest useful measurement |
| 160 · [bridge](https://benhaddley.github.io/MASC/#/learn/bridge) | Find a missing route or mismatched variable using message history. | Locate a lost sample between vehicles |
| 161 · [paths](https://benhaddley.github.io/MASC/#/learn/paths) | Separate assigning points from ordering a vehicle’s visits. | Locate a lost sample between vehicles · Reassign visits after a current change |
| 162 · [replan](https://benhaddley.github.io/MASC/#/learn/replan) | Use actual visit logs to redistribute remaining work. | Locate a lost sample between vehicles · Reassign visits after a current change |
| 163 · [l10](https://benhaddley.github.io/MASC/#/learn/l10) | Design track spacing from sensor footprint and desired overlap. | Locate a lost sample between vehicles · Reassign visits after a current change |
| 164 · [share](https://benhaddley.github.io/MASC/#/learn/share) | Combine two logs without double-counting repeated reports. | Locate a lost sample between vehicles · Reassign visits after a current change |
| 165 · [masc-165](https://benhaddley.github.io/MASC/#/learn/masc-165) | Reallocate incomplete tracks when one vehicle returns early. | Locate a lost sample between vehicles · Reassign visits after a current change |
| 166 · [competition](https://benhaddley.github.io/MASC/#/learn/competition) | Score two strategies under matching seeds, energy and survey boundaries. | Locate a lost sample between vehicles · Reassign visits after a current change |
| 168 · [l19](https://benhaddley.github.io/MASC/#/learn/l19) | Find the largest spatial temperature gradient using uneven sample spacing. | Test a candidate ocean front twice |
| 169 · [field](https://benhaddley.github.io/MASC/#/learn/field) | Compare two transects collected at different times. | Put time back on the map |
| 178 · [adapt](https://benhaddley.github.io/MASC/#/learn/adapt) | Place the next sample using observations instead of hidden truth. | Test a candidate ocean front twice · Put time back on the map · Test the age of a satellite prior |
| 180 · [region](https://benhaddley.github.io/MASC/#/learn/region) | Test a boundary and a recovery decision before the run. | Balance Nautilus before launch |
| 181 · [l23](https://benhaddley.github.io/MASC/#/learn/l23) | Record position, time, temperature and quality flags. | Test a candidate ocean front twice |
| 182 · [l24](https://benhaddley.github.io/MASC/#/learn/l24) | Handle a missing measurement without substituting a false zero. | Constrain a drifting track |
| 183 · [l25](https://benhaddley.github.io/MASC/#/learn/l25) | Compare front position error, energy and coverage under matched conditions. | Put time back on the map |
| 185 · [l26](https://benhaddley.github.io/MASC/#/learn/l26) | Freeze a traceable student software revision, plan the survey and define a baseline. | Choose evidence for the claim · Test the age of a satellite prior |
| 186 · [masc-186](https://benhaddley.github.io/MASC/#/learn/masc-186) | Verify calibration, timing, power reserve and recovery from a seeded fault. | Balance Nautilus before launch · Test the age of a satellite prior |
| 187 · [masc-187](https://benhaddley.github.io/MASC/#/learn/masc-187) | Run the fixed-route survey and export the raw observations. | Test the age of a satellite prior |
| 188 · [masc-188](https://benhaddley.github.io/MASC/#/learn/masc-188) | Repeat under matched conditions with adaptive sampling and a collaborating vehicle. | Test the age of a satellite prior |
| 189 · [masc-189](https://benhaddley.github.io/MASC/#/learn/masc-189) | Compare error, uncertainty, energy and coverage and reproduce the charts from raw logs. | Read an imperfect field log · Rebuild a result from a clean start · Test the age of a satellite prior |
| 190 · [defence](https://benhaddley.github.io/MASC/#/learn/defence) | Explain a decision, diagnose a surprise replay and submit the runnable project and report. | Rebuild a result from a clean start · Test the age of a satellite prior |
