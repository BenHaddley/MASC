# MASC · Marine Autonomy, Sensing and Communications

[Start or resume a lesson](https://benhaddley.github.io/MASC/#/learn) · [Review the 190 proposed video cuts](https://benhaddley.github.io/MASC/#/review) · [Playback results by lesson](docs/ASSIGNMENT_AUDIT.md) · [Release checks and screenshots](docs/TEACHING_RELEASE.md)

[Practise a skill on Nautilus](docs/TEACHING_RELEASE.md#try-a-mission) · [All 17 modules and 190 lesson checks](docs/TEACHING_MATRIX.md)

Try [range to a waypoint](https://benhaddley.github.io/MASC/#/learn/l2). Predict a path, run your C++ function and take it to a later navigation problem. **Inspect a fault** lets you test a repair in a copy. The course map offers short reviews after a pass. You can postpone or disable these and continue the course.

Try [the baseline survey](https://benhaddley.github.io/MASC/#/learn/masc-187) and [the two-vehicle survey](https://benhaddley.github.io/MASC/#/learn/masc-188). Choose **Use MASC demo** when a video is offered. Step through a sensor outage, then reveal the reference front to judge the routes. The review page keeps proposed videos and the current student introductions separate.

[Charles River survey](https://benhaddley.github.io/MASC/#/survey) · [Field guide, readings and model limits](docs/RIVER_SURVEY.md)

Balance Nautilus, check its steering against an exact solution and schedule two acoustic modems. Inject a sensor outage, compare two survey routes and test your Python analysis in the browser. The optional survey links 46 course lessons. Its measurements are simulated.

**[Continue the Nautilus path](https://benhaddley.github.io/MASC/#/learn)** · [190 lesson records](docs/LESSON_COVERAGE.md) · [Reader and MIT crosswalk](docs/RECONCILIATION.md) · [Video evidence](docs/VIDEO_VERIFICATION.md) · [Back up the whole project](SAVE_FORMAT.md#whole-project-backups)

See [the river trial and checks](docs/RIVER_RELEASE.md), [video evidence and missing clips by module](docs/RIVER_VIDEO_AUDIT.md#current-results), [a video lesson](docs/student/23-video.png), [a guided assignment](docs/student/24-exercise.png) and [the running laboratory](docs/student/25-laboratory.png).

Open [the first lesson](https://benhaddley.github.io/MASC/#/learn/f1), scroll to **Investigate further** and select **Balance Nautilus before launch**. Record a trial with the battery forward, move it to the centre, then inspect the result. The [field study guide](docs/FIELD_STUDIES.md) maps all 21 optional investigations to their lessons. See the [timing and language checks](docs/CLIP_REPAIRS.md) for the decisions behind the proposed introductions.

The map links 17 modules. The original 64 reading units remain available alongside their practical activities. Choose **Your work** at the bottom of the map to transfer the course, reader and lab together.

[Open the course](https://benhaddley.github.io/MASC/) · [First lesson](https://benhaddley.github.io/MASC/#/lesson/f1) · [Virtual Robotics Lab](https://benhaddley.github.io/MASC/#/lab) · [Download the exercises](https://benhaddley.github.io/MASC/masc-labs.zip)

Start in Foundations. Use Listen for continuous reading, then pause to run the experiment. Change one input at a time and predict the outcome before testing. Record discrepancies in Lesson notes. Complete each lesson when you can explain its result. The exam is available from each module. For the final field mission, keep the baseline, adaptive and fault reports separate.

The browser course, chart, simulated instruments, assignments and exams require no account or hardware. Native C++ and MOOS work is optional for the browser exercises. Browser storage belongs to the current origin and device. Export JSON in My progress before clearing data or moving devices. A successful first production load caches the course and kit. External videos and some speech voices require connectivity.

## Build Nautilus

[Start the 190-lesson path](https://benhaddley.github.io/MASC/#/learn). For a controlled comparison, open [Heading control](https://benhaddley.github.io/MASC/#/lab/heading) and select **Run and debug → Dynamics → Engineering**. Open **Try a controlled turn** to predict a response, change your C++ and measure the result. **Compare with Python** runs eight recorded reference trials locally. Return to **Beginner** for the original course exercises. Your files remain in the same project.

The [repository matrix](docs/REPOSITORY_INTEGRATION.md) and [software notices](docs/THIRD_PARTY_LICENSES.md) record the technology choices and credits.

- [Run the C++ experiment](docs/CPP_RUNTIME.md) and [follow a controller call through the workers](docs/WASM_ARCHITECTURE.md)
- [Compare eight physics trials with Python](docs/PHYSICS_VALIDATION.md) and [inspect the underwater renderer](docs/UNDERWATER_RENDERING.md)
- [See the live workstation and camera angles](docs/VISUAL_COMPARISON.md), [browser test results](docs/BROWSER_COMPATIBILITY.md) and [performance measurements](docs/PERFORMANCE_BENCHMARKS.md)
- [Replay a depth sensor fault](https://benhaddley.github.io/MASC/#/learn/masc-086). Compare Silence with Jump, then disable pDepthRate and explain why the guard misses one fault.

Try [03 / Heading control](https://benhaddley.github.io/MASC/#/lab/heading). A new project starts with a 75° approach. Change the C++ target to 180°, press **Build & Run** and watch the compass, rudder and measured graph. Click the lesson title for the guided steps, the plot title for graph controls, and the third rail icon for project and mission tools. See the [workspace guide](docs/VirtualLab/INTERFACE_SPECIFICATION.md) and [vehicle interface](docs/VirtualLab/VEHICLE_API.md).

Open [Meet your submarine](https://benhaddley.github.io/MASC/#/lab/inspection) and use Inspect to rotate and separate the components. Use Manual to drive the motor, then select First program. Edit inside the function braces. Compile checks your C++ and Build & Run starts a mission. The initial compiler download is approximately 26 MB. Assess runs a separate pair of measured trials. Follow the exercise list in order to build the capabilities that later missions use.

A branch belongs to the current browser. **Versions → Download project ZIP** includes your source, configuration, records, native C++ workbench and optional MOOS companion. My progress exports the reading and course activity separately. Use Replay for saved runs and Notebook for the scientific report. The [standalone heading demonstration](https://benhaddley.github.io/MASC/#/heading) remains available.

- [First experiment and vehicle gallery](docs/VirtualLab/README.md), [workstation review](docs/VirtualLab/VISUAL_COMPARISON.md) and [steering measurements](docs/VirtualLab/FUNCTIONAL_TESTS.md)
- [Roadmap](VIRTUAL_LAB_MASTER_PLAN.md), [lesson mapping](LAB_CURRICULUM_MAPPING.md) and [feature tracker](EXERCISE_COVERAGE.md)
- [Vehicle](VEHICLE_SPECIFICATION.md), [physics](PHYSICS_MODELS.md), [sensors](SENSOR_MODELS.md) and [programming API](PROGRAMMING_API.md)
- [C++](CPP_COMPATIBILITY.md), [MOOS](MOOS_COMPATIBILITY.md) and [save format](SAVE_FORMAT.md)
- [Assessment results](ASSESSMENT_COVERAGE.md), [validation](SIMULATION_VALIDATION.md), [performance](PERFORMANCE_REPORT.md) and [limitations](KNOWN_LIMITATIONS.md)

## Develop locally

Use Node 24 and npm. Run `npm ci` to reproduce the locked dependencies, `npm run dev` for the editor preview, then open the printed URL under `/MASC/`. Run `npm test` for computations and content checks. Run `npm run build` to type-check, assemble the exercise archive, bundle the site and generate the offline cache. Run `npx playwright install chromium firefox webkit` once and `npm run test:browser` after the build. The browser suite uses the production preview unless MASC_URL is set.

Lessons live in numbered Markdown files in [src/content](src/content). The four identifiers following a level-two heading select the stable progress key, calendar session, simulator and media item. The title follows the vertical bar. See [course.ts](src/course.ts) for the parser and the first lesson for examples. Keep identifiers stable across edits. Content uses one paragraph per line. Source code blocks carry escaped line breaks. Tests enforce the exercise, answer, diagram and spoken-equation fields. The deployed site uses hash routes, so no server rewrite is required. A push to main runs [Pages CI](.github/workflows/pages.yml).

## Study and verification records

- [Coverage and changes to the MIT sequence](COURSE_COVERAGE.md)
- [The 190-lesson Nautilus path](NAUTILUS_PATH.md) and [its coverage](NAUTILUS_PATH_COVERAGE.md)
- [Content, attribution and media](CONTENT_SOURCES.md)
- [Development plan](DEVELOPMENT_PLAN.md) and [compatibility](SOFTWARE_COMPATIBILITY.md)
- [Test evidence](TEST_RESULTS.md), [changes](CHANGELOG.md) and [handover](SESSION_HANDOVER.md)

Course materials adapt Michael Benjamin and Henrik Schmidt’s [MIT OpenCourseWare 2.S998, Spring 2012](https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/). Educational text, diagrams and lab activities are shared under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Changes include new explanations, modern build instructions, original code, exercises and synthetic datasets. No MIT affiliation, endorsement or academic credit. Linked works and software dependencies retain their respective rights. All missions are simulations for study.
