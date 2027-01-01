# MASC curriculum and evidence map

Based on [2.S998, Spring 2012](https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/) by Michael Benjamin and Henrik Schmidt, MIT OpenCourseWare. Adapted, reorganised and extended for individual simulation study under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). This independent course has no MIT affiliation or credit. Original linked assets retain their own terms.

## Reading the map

Session numbers follow the [calendar][c] and [lab index][l]. The first column of each row links to the teaching unit on the published site. A range describes one shared handout. Within those ranges the day-by-day practical split below is a study plan. Guest lecture themes come from the calendar, which does not supply recordings of those talks. These are original lessons, examples and simulations. The six MOOS tutorials bridge the end of module 1 and the start of module 2. The labs are longer assignments than the short reading sections.

| Session and lesson | Module | Calendar theme → practical outcome | Primary resource, inspected pages and changes |
|---|---|---|---|
| [Before 1](https://benhaddley.github.io/MASC/#/lesson/f1) | 0 | f1 vehicles, f2 sensor loop, f3 frames and trigonometry, f4 feedback, f5 shell and shared Git work | Added preparation for the [syllabus][s] programming and Linux prerequisites |
| [1](https://benhaddley.github.io/MASC/#/lesson/l1) | 1 | Introduction → prepare, compile and record tool versions | [Calendar][c], no lab document. Replaces lab machines |
| [2](https://benhaddley.github.io/MASC/#/lesson/l2) | 1 | Applications → CLI arguments, data, branches and loops, [functions, classes and inheritance](https://benhaddley.github.io/MASC/#/lesson/objects) | [02][02] pp 5–18, examples 1–8 reworked around vehicles |
| [3](https://benhaddley.github.io/MASC/#/lesson/l3) | 1 | Middleware → follow mail between processes | [03][03] pp 5–20 and [update][u3]. Nested trees, DB topology, GUI scope. Six exercises below, CLI fallback for uMS |
| [4](https://benhaddley.github.io/MASC/#/lesson/l4) | 2 | Programming → callbacks, sequence/tester and scheduling expensive jobs | [04][04] pp 3–13 and [update][u4]. Replace SVN scaffold, parse and check output formats, budget work and measure queue order |
| [5](https://benhaddley.github.io/MASC/#/lesson/l5) | 2 | Application writing and acoustics → pCommunicationAngle and direct path check | [05][05] pp 3–9, Munk profile, rays, tubes, linear gradient. [Update][u5] covers executable aliases. Local test in place of class server |
| [6](https://benhaddley.github.io/MASC/#/lesson/l6) | 3 | Behaviour decisions → Alpha return point and [Bravo](https://benhaddley.github.io/MASC/#/lesson/bravo) timers, loiter, dive and surface | [06][06] pp 3–15, [update][u6] adds depth physics, controller, domain and icon. See clips 1–6 |
| [7](https://benhaddley.github.io/MASC/#/lesson/l7) | 4 | Multi-vehicle properties → bridge, timed loiter, [allocation and paths](https://benhaddley.github.io/MASC/#/lesson/paths) | [07][07] pp 3–12, [update][u7] changes Gilda start and last marker, two archives below, clips 7–9 |
| [8](https://benhaddley.github.io/MASC/#/lesson/l8) | 4 | Nested autonomy → split hosts, verify actual visits and replan | [08][08] pp 3–12. Shore IP, ports, local retest, clip 10 |
| [9](https://benhaddley.github.io/MASC/#/lesson/l9) | 5 | Collaborative search → route messages and check range | [09][09] pp 3–9 and [update][u9]. uField routing, per-vehicle aliases, quotes, clip 11 |
| [10](https://benhaddley.github.io/MASC/#/lesson/l10) | 5 | Underwater imaging → plan swaths and reason about detection | [09][09] pp 10–12, sensor options, time and speed limits |
| [11](https://benhaddley.github.io/MASC/#/lesson/l11) | 5 | Dynamic contacts → spawn, expire, fuse and score | [09][09] pp 12–15, [update][u9] supersedes individual reports with a single set |
| [12](https://benhaddley.github.io/MASC/#/lesson/l12) | 6 | Acoustic networking → budget a link and [schedule a modem](https://benhaddley.github.io/MASC/#/lesson/goby) | [12][12] pp 3–16. Goby stack, queues, protobuf, mini-packet exchange and VarInt. [Update][u12] Lion driver retired |
| [13](https://benhaddley.github.io/MASC/#/lesson/l13) | 6 | Sensor compression → bound CTD fields, compare arithmetic coding with DCCL and round-trip | [12][12] pp 17–24, profile, probability table and codec tests |
| [14](https://benhaddley.github.io/MASC/#/lesson/l14) | 7 | Behaviour authoring → split detection from classification | [14][14] pp 3–7, 10–11. Delayed queue and new scoring |
| [15](https://benhaddley.github.io/MASC/#/lesson/l15) | 7 | Optimisation → weight competing preferences | [14][14] pp 7–9 and [update][u15] null guard and setPWT applied to ZigLeg in 18 |
| [16](https://benhaddley.github.io/MASC/#/lesson/l16) | 7 | IvP Build Toolbox → shape peaks, limit messages and adapt search | [14][14] pp 8–13, two radio policies, resemblance and high resolution option |
| [17](https://benhaddley.github.io/MASC/#/lesson/l17) | 7 | Parameter estimation → compare scored runs and brief results | [14][14] competition and report, [calendar][c] |
| [18](https://benhaddley.github.io/MASC/#/lesson/l18) | 8 | Debrief search → Pulse and ZigLeg behaviour development | [15][15] pp 3–12 and [update][u15]. Legacy clips unavailable |
| [19](https://benhaddley.github.io/MASC/#/lesson/l19) | 8 | Adaptive sensing → sample a moving temperature front | [15][15] pp 13–14. Front coordinates, CTD request/reply |
| [20](https://benhaddley.github.io/MASC/#/lesson/l20) | 8 | Rapid assessment → bound a model and vary cooling and survey angle | [15][15] pp 14–17. Assignment A, offline vs concurrent |
| [21](https://benhaddley.github.io/MASC/#/lesson/l21) | 8 | AUV navigation → switch from discovery to adaptive mapping | [15][15] p 18. Assignment B and simulation sign-off |
| [22](https://benhaddley.github.io/MASC/#/lesson/l22) | 9 | Pavilion preparation → region, roles and preflight | [16][16] pp 3–7. Field topology and polygon |
| [23](https://benhaddley.github.io/MASC/#/lesson/l23) | 9 | River trial → collect, validate and exchange measurements | [16][16] pp 8–12. Remote reports and time |
| [24](https://benhaddley.github.io/MASC/#/lesson/l24) | 9 | Second trial and hull inspection → cross-check position, induce faults and recover | [16][16] pp 6–7, 12–13 plus supplementary failure exercise |
| [25](https://benhaddley.github.io/MASC/#/lesson/l25) | 9 | Demonstration → estimate error and evaluate both tracks | [16][16] pp 5, 10–13. Time penalty, estimator and logs |
| [26](https://benhaddley.github.io/MASC/#/lesson/l26) | 9 | Final demonstration → defend a reproducible two-vehicle mission | [16][16] p 13, [calendar][c] plus new capstone, report and assessment |

## Tutorial and archive concordance

- [b1](https://benhaddley.github.io/MASC/#/lesson/b1) covers [Launch the DB with and without a file](https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/pages/moos-basics/launching-the-moosdb/)
- [b2](https://benhaddley.github.io/MASC/#/lesson/b2) covers [Scope with uXMS or uMS](https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/pages/moos-basics/scoping-the-moosdb/)
- [b3](https://benhaddley.github.io/MASC/#/lesson/b3) covers [Poke values via uPokeDB. OCW repeats the scope text here, use PDF 03 pp 12–13](https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/pages/moos-basics/poking-the-moosdb/)
- [b4](https://benhaddley.github.io/MASC/#/lesson/b4) covers [Launch with pAntler](https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/pages/moos-basics/launching-a-mission-with-pantler/)
- [b5](https://benhaddley.github.io/MASC/#/lesson/b5) covers [Time posts and log history with uTimerScript and pLogger](https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/pages/moos-basics/scripted-pokes-to-the-moosdb/)
- [b6](https://benhaddley.github.io/MASC/#/lesson/b6) covers [Seed two aliased pXRelay clients](https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/pages/moos-basics/a-simple-example-with-pxrelay/)
- [Lab 7 intermediate solutions, separate relay communities and Alpha/shore split](https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/resources/lab07-mid-sln/) → l7, paths, l8. Treat shell and clean scripts as historical examples.
- [Lab 7 mission templates, launch flags, plug files, refuel modes and bridges](https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/resources/lab07miss_files/) → l7, paths, l8. Treat shell and clean scripts as historical examples.

## Original video register

All eleven links gave private-video responses in this environment. These are catalogue labels from the index. No content or durations inferred. Public alternatives are credited separately in the player.

1. [Alpha 1 · l6](https://youtu.be/l1YUycDw3TY)
2. [Alpha 2 · l6](https://youtu.be/NGyC9cofIkk)
3. [Bravo 1 · bravo](https://youtu.be/r1DTz7cSY7M)
4. [Bravo 2 · bravo](https://youtu.be/JIi-dpHoib8)
5. [Bravo underwater 1 · bravo](https://youtu.be/cMVXUSs-7n0)
6. [Bravo underwater 2 · bravo](https://youtu.be/DSocUycqqu4)
7. [Double loiter · l7](https://youtu.be/MqAdlxnLiE8)
8. [Double traverse 1 · paths](https://youtu.be/otZ0UyldyyI)
9. [Double traverse 2 · paths](https://youtu.be/rC_vPFzOsSs)
10. [Replan · l8](https://youtu.be/jHepobS7zoA)
11. [Loiter · l9](https://youtu.be/fTPugowyBg0)

## Syllabus outcomes

1. Link autonomy, control, sensing and navigation in f1–f4, l6 and l21.
2. Plan, launch, monitor, recover and debug a simulated field deployment in l22–l26.
3. Extend software and test independently in l2–l5, l18 and the capstone.
4. Relate sensing quality to the decisions that produced it in l10, l13–l14, l19–l21.
5. Compare modes, cost, range, latency and reliability in l7–l9, l12–l13 and l16.
6. Practise team development, conflict resolution and shared interfaces in f5, l1, l4, l8 and l22.

The original 40/40/10/10 weighting for labs, field work, quiz and participation is replaced by self-checks, module exams and a capstone rubric. See [sources and access notes](CONTENT_SOURCES.md) for external references.

[c]: https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/pages/calendar/
[l]: https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/pages/labs/
[s]: https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/pages/syllabus/
[u12]: https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/pages/labs/lab-12-updates/
[u15]: https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/pages/labs/lab-15-updates/
[u3]: https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/pages/labs/lab-3-updates/
[u4]: https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/pages/labs/lab-4-updates/
[u5]: https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/pages/labs/lab-5-updates/
[u6]: https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/pages/labs/lab-6-updates/
[u7]: https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/pages/labs/lab-7-updates/
[u9]: https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/pages/labs/lab-9-updates/
[02]: https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/41f1994c731da5f30aab03cce84520c6_MIT2_S998S12_Lab02.pdf
[03]: https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/7fddade81416445c81383094ef5ecb7c_MIT2_S998S12_Lab03.pdf
[04]: https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/6d2a677e723b88451329cacc7f1c1abf_MIT2_S998S12_Lab04.pdf
[05]: https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/ecfe1dec3e4f6ff085d055faa2860b39_MIT2_S998S12_Lab05.pdf
[06]: https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/9810af2eeeed70ba9cb365784c1b9fb5_MIT2_S998S12_Lab06.pdf
[07]: https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/0453c21391c218188446923ba41a6066_MIT2_S998S12_Lab07.pdf
[08]: https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/fb0ee16fdd44b3874dfd291da784e2b5_MIT2_S998S12_Lab08.pdf
[09]: https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/0a9318d0669034a50bbb87476e059e27_MIT2_S998S12_Lab09.pdf
[12]: https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/f07edae2a24eea8714d23312cabc37aa_MIT2_S998S12_Lab12.pdf
[14]: https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/d2e9c7e5c2f2fac234dddcc949b3979b_MIT2_S998S12_Lab14.pdf
[15]: https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/2152e85785fa6afcf736178a3620962c_MIT2_S998S12_Lab15.pdf
[16]: https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/d2432b6fc673edbddb73a82619847776_MIT2_S998S12_Lab16.pdf

## Individual lesson audit

The source column identifies the PDF and its printed pages, or a course page for supplementary preparation. A row records a reviewed teaching objective and the student evidence expected. The session register above adds the relevant updates and archives. The calendar talks, individual days within grouped assignments and local projects include new instructional work. A simulation check does not certify an original classroom or field run.

| Module | Lesson | Source | Evidence and remaining scope |
|---|---|---|---|
| 00 | [Introduction to marine robotics](https://benhaddley.github.io/MASC/#/lesson/f1) | Syllabus | Compare tether, radio and local control, then execute a chart recovery |
| 00 | [Sensors, actuators and the mission loop](https://benhaddley.github.io/MASC/#/lesson/f2) | Syllabus | Interpret gauge pressure and compare a simulated depth reversal |
| 00 | [Charts, bearings and velocity](https://benhaddley.github.io/MASC/#/lesson/f3) | Syllabus | Predict the compass quadrant of a mirrored 30–40 m triangle |
| 00 | [Feedback and steering](https://benhaddley.github.io/MASC/#/lesson/f4) | Syllabus | Compare gains in the browser heading lab and the native trace |
| 00 | [Linux, the terminal and Git](https://benhaddley.github.io/MASC/#/lesson/f5) | Syllabus | Reproduce one branch and one staged change |
| 01 | [Prepare a robotics workstation](https://benhaddley.github.io/MASC/#/lesson/l1) | Calendar | Record tool versions and locate the extracted kit |
| 01 | [Build and inspect the toolchain](https://benhaddley.github.io/MASC/#/lesson/bench) | Calendar | Replace the class machine with a pinned headless build |
| 01 | [Write a C++ route calculator](https://benhaddley.github.io/MASC/#/lesson/l2) | 02 pp 5–13 | Compare the short calculator with validated route.cpp, including partial input |
| 01 | [Functions, classes and debugging](https://benhaddley.github.io/MASC/#/lesson/objects) | 02 pp 14–18 | Add a derived vehicle and diagnose wrong dispatch in the kit |
| 01 | [A vehicle made of processes](https://benhaddley.github.io/MASC/#/lesson/l3) | 03 pp 5–7 | Trace a stale subscriber through the database |
| 02 | [Launch the MOOS database](https://benhaddley.github.io/MASC/#/lesson/b1) | 03 pp 8 | Recreate the launch tutorial with and without base.moos |
| 02 | [Scope variables with uXMS and uMS](https://benhaddley.github.io/MASC/#/lesson/b2) | 03 pp 9–11 | Check source and time in uXMS. Graphical uMS is described |
| 02 | [Inject a test value with uPokeDB](https://benhaddley.github.io/MASC/#/lesson/b3) | 03 pp 12–13 | Check two pokes. Resolve the duplicated OCW page using the handout |
| 02 | [Launch processes with pAntler](https://benhaddley.github.io/MASC/#/lesson/b4) | 03 pp 14–15 | Remove one client in a copy of the local launcher |
| 02 | [Script time and record history](https://benhaddley.github.io/MASC/#/lesson/b5) | 03 pp 16–17 | Contrast an event cycle, scope history and a disk log |
| 02 | [Break the pXRelay stalemate](https://benhaddley.github.io/MASC/#/lesson/b6) | 03 pp 18–20 | Seed the relay pair and measure the round-trip count |
| 02 | [Write a MOOS application](https://benhaddley.github.io/MASC/#/lesson/l4) | 04 pp 3–10 | Register after reconnect and inspect the rolling sequence from pSequence |
| 02 | [Test output and budget work](https://benhaddley.github.io/MASC/#/lesson/tester) | 04 pp 10–13 | Test pSequenceTester against random inputs. Bounded scheduling jobs substitute for the original heavy computation |
| 02 | [Sound rays in a layered ocean](https://benhaddley.github.io/MASC/#/lesson/l5) | 05 pp 3–7 | Compare a turning depth, ray tubes and the uniform link budget |
| 02 | [Calculate a direct arrival angle](https://benhaddley.github.io/MASC/#/lesson/ray) | 05 pp 7–9 | Check the direct arc and stale inputs with the native alias-aware application |
| 03 | [How the IvP Helm decides](https://benhaddley.github.io/MASC/#/lesson/l6) | 06 pp 3–6 | Score two decisions and distinguish command from motion |
| 03 | [Modify the Alpha mission](https://benhaddley.github.io/MASC/#/lesson/alpha) | 06 pp 6–10 | Verify DRIVE and a changed recovery point in a local Alpha analogue |
| 03 | [Bravo loiters, dives and resurfaces](https://benhaddley.github.io/MASC/#/lesson/bravo) | 06 pp 11–15 | Compare active timers with ascent and dwell in bravo.py, including the depth update |
| 04 | [Connect two vehicle communities](https://benhaddley.github.io/MASC/#/lesson/l7) | 07 pp 5–9 | Trace an alias and a split community using the archived mission layouts |
| 04 | [Assign and order visit points](https://benhaddley.github.io/MASC/#/lesson/paths) | 07 pp 9–12 | Compare assignment strategies, visit markers and longer route in paths.py |
| 04 | [Move a simulation across hosts](https://benhaddley.github.io/MASC/#/lesson/l8) | 08 pp 5–10 | Record both hosts and clocks. Browser link faults replace the classroom second machine |
| 04 | [Replan from actual visits](https://benhaddley.github.io/MASC/#/lesson/replan) | 08 pp 11–12 | Test observed distances before replacing the remaining chart route |
| 05 | [Deliver an inter-vehicle message](https://benhaddley.github.io/MASC/#/lesson/l9) | 09 pp 5–9 | Trace a named message through uField and simulate a range break |
| 05 | [Diagnose silent sensor bridges](https://benhaddley.github.io/MASC/#/lesson/bridge) | 09 pp 6–11 | Restore the acknowledgement suffix mapping from the update |
| 05 | [Design a coverage pattern](https://benhaddley.github.io/MASC/#/lesson/l10) | 09 pp 10–12 | Prove the five-lane footprint and budget turns |
| 05 | [Trade detection against false alarms](https://benhaddley.github.io/MASC/#/lesson/roc) | 09 pp 11–14 | Calculate detection, false alarm and precision on separate denominators |
| 05 | [Create and retire contact behaviours](https://benhaddley.github.io/MASC/#/lesson/l11) | 09 pp 10–15 | Extend the calendar contact topic with keyed expiry and delayed evidence |
| 05 | [Merge a hazard report and score it](https://benhaddley.github.io/MASC/#/lesson/fuse) | 09 pp 12–15 | Apply the single-set update and first-game score in search.py |
| 06 | [Budget an acoustic link](https://benhaddley.github.io/MASC/#/lesson/l12) | 12 pp 3–9 | Separate packet serialisation, travel and a return exchange |
| 06 | [Follow a packet through Goby](https://benhaddley.github.io/MASC/#/lesson/modem) | 12 pp 6–16 | Validate 13-bit fields in link.py and interpret the class modem trace |
| 06 | [Schedule delayed traffic](https://benhaddley.github.io/MASC/#/lesson/goby) | 12 pp 6–16 | Schedule a two-way exchange and compare the current broker examples. Hardware is omitted |
| 06 | [Encode a CTD sample](https://benhaddley.github.io/MASC/#/lesson/l13) | 12 pp 10–11,17–19 | Quantise a bounded CTD field and compare integer encodings |
| 06 | [Compress unevenly distributed data](https://benhaddley.github.io/MASC/#/lesson/codec) | 12 pp 18–24 | Round-trip biased samples with an exact arithmetic model. Native DCCL plugin remains outside this kit |
| 07 | [Separate detection from classification](https://benhaddley.github.io/MASC/#/lesson/l14) | 14 pp 5–7,10–11 | Match delayed classification to the original position |
| 07 | [Manage the classifier backlog](https://benhaddley.github.io/MASC/#/lesson/queue) | 14 pp 10–11 | Bound queue service and reject work beyond the deadline |
| 07 | [Optimise conflicting behaviour scores](https://benhaddley.github.io/MASC/#/lesson/l15) | 14 pp 7–9 | Identify the weight crossover. Calendar optimisation and later behaviour erratum |
| 07 | [Choose a decision threshold](https://benhaddley.github.io/MASC/#/lesson/threshold) | 14 pp 7–9 | Compare expected costs with the revised penalty table |
| 07 | [Build a heading preference](https://benhaddley.github.io/MASC/#/lesson/l16) | 14 pp 8–9 | Shape a circular preference in helm.py, a supplement to the calendar toolbox topic |
| 07 | [Choose a link policy and sensor pair](https://benhaddley.github.io/MASC/#/lesson/policy) | 14 pp 8–13 | Plan the communication mode and narrow revisit under a shared limit |
| 07 | [Estimate object resemblance](https://benhaddley.github.io/MASC/#/lesson/l17) | 14 pp 11–13 | Estimate object-dependent rates and assess repeated evidence |
| 07 | [Run a paired search trial](https://benhaddley.github.io/MASC/#/lesson/competition) | 14 pp 5–9 | Report paired differences on common fields in place of a class competition |
| 08 | [Detect a waypoint event](https://benhaddley.github.io/MASC/#/lesson/l18) | 15 pp 6–10 | Compare delayed pulses against a waypoint log in behaviours.py |
| 08 | [Turn a pulse into a ZigLeg](https://benhaddley.github.io/MASC/#/lesson/zig) | 15 pp 10–12 | Audit preference lifetime and apply the priority-weight erratum. Simulated behaviour |
| 08 | [Measure an ocean front](https://benhaddley.github.io/MASC/#/lesson/l19) | 15 pp 13–14 | Identify the cold and warm sides from timed samples |
| 08 | [Construct a moving front model](https://benhaddley.github.io/MASC/#/lesson/field) | 15 pp 13–16 | Rotate the frame and evaluate the decaying front in fit.py |
| 08 | [Filter readings and fit parameters](https://benhaddley.github.io/MASC/#/lesson/l20) | 15 pp 14–17 | Measure outlier sensitivity and held-out RMS |
| 08 | [Test an annealing schedule](https://benhaddley.github.io/MASC/#/lesson/anneal) | 15 pp 14–17 | Assignment A compares angles, free parameters, cooling and online data |
| 08 | [Navigate between position fixes](https://benhaddley.github.io/MASC/#/lesson/l21) | 15 pp 17–18 | Use current omission to bound position error, supplementing the navigation talk |
| 08 | [Adapt a transect to the front](https://benhaddley.github.io/MASC/#/lesson/adapt) | 15 pp 18 | Assignment B compares fixed and adaptive transects |
| 09 | [Brief the Charles River exercise](https://benhaddley.github.io/MASC/#/lesson/l22) | 16 pp 3–7 | Translate the river topology to paired synthetic boats |
| 09 | [Check a working area and abort plan](https://benhaddley.github.io/MASC/#/lesson/region) | 16 pp 6–7 | Test the edge margin with preflight.py in the synthetic study region |
| 09 | [Log the first river transect](https://benhaddley.github.io/MASC/#/lesson/l23) | 16 pp 7–11 | Preserve collection time and position in a CTD report |
| 09 | [Add a collaborator’s observations](https://benhaddley.github.io/MASC/#/lesson/share) | 16 pp 6–11 | Rebuild the observation union after link loss |
| 09 | [Handle a sensor outage](https://benhaddley.github.io/MASC/#/lesson/l24) | 16 pp 10–13 | Inject an instrument fault, then verify valid brackets resume |
| 09 | [Rehearse autonomous recovery](https://benhaddley.github.io/MASC/#/lesson/recovery) | 16 pp 6–7,12–13 | Verify independent time limits and actual home states |
| 09 | [Evaluate the front estimate](https://benhaddley.github.io/MASC/#/lesson/l25) | 16 pp 5,10–13 | Compare field score, held-out temperature error and spatial crossing error |
| 09 | [Reconstruct a failed run](https://benhaddley.github.io/MASC/#/lesson/logs) | 16 pp 10–13 | Reconcile a delayed transmission with the independent sensor gap |
| 09 | [Build the research mission](https://benhaddley.github.io/MASC/#/lesson/l26) | 16 pp 12–13 | Implement the policy from starter.py and compare three simulated trials |
| 09 | [Defend your final mission](https://benhaddley.github.io/MASC/#/lesson/defence) | 16 pp 12–13 | Audit a JSON mission and present limitations instead of an in-water sign-off |
