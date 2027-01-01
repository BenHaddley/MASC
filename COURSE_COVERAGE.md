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
