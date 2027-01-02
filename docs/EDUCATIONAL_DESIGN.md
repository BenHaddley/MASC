# Teaching a mission one decision at a time

[Mission practice and delayed review](TEACHING_RELEASE.md) · [Lesson activities and fault measurements](TEACHING_MATRIX.md) · [Original course crosswalk](RECONCILIATION.md) · [Playback and editorial checks](ASSIGNMENT_AUDIT.md)

## How to use the path

A student should be able to say what they are about to change on Nautilus and why it matters before the first frame. The [public Boot.dev course](https://www.boot.dev/courses/learn-python-beginners), its [learning environment](https://www.boot.dev/) and [November update](https://www.boot.dev/blog/news/bootdev-beat-2024-11) informed the short exercise, run/check distinction, hints, visible progress and retry loop. MASC uses its own text, teaching models, tests and marine visual design. No paid lesson content is reproduced.

The interactive catalogue has 17 modules and 190 lessons. The original reader has 64 overlapping IDs, including 26 laboratory sessions. The original teaching texts remain available beside the short path. [MIT 2.S998, Spring 2012](https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/) supplies the academic sequence. [The newer 2.680 archive](https://oceanai.mit.edu/2.680/labs/) is useful for current exercise names and applications. Its assignments can differ from 2012. [Session crosswalk and original sources](../COURSE_COVERAGE.md).

The 190 main explanations contain 131–231 words each by whitespace count. A knowledge check is deliberately short. It asks for a prediction that the student can test immediately. A wrong answer explains a specific misconception. The practical task has its own success condition. The lab and the final expedition can take longer than the short exercises.

The native three-step explainers came from [the earlier branch](https://github.com/BenHaddley/MASC/blob/824368e/public/MASC-Explainers.html). That checkout contained MASC-Explainers.html. No tracked file named MASC-Short-Lessons.html was found. The 16 stable entries in [the native inventory](../src/core/explainers.json) already carried the material into main. The integration reuses them directly and adds step playback, narration, revision questions and explanations. There is no standalone course inside a frame. Recovery point [bcee183](https://github.com/BenHaddley/MASC/commit/bcee183) precedes this work. The later search, shared progress and map changes from [9fe4ece](https://github.com/BenHaddley/MASC/commit/9fe4ece) are included.

## Three starting examples

- **C++ · l2.** A right triangle first separates the two component distances from direct range. 30² + 40² = 2,500 m², so the direct line is 50 m. Changing the sign of the east offset preserves the square and changes the bearing. The student writes the function and changes the radius from 45 to 55 m.
- **Vehicle choice · f1.** Osaka Metropolitan University distinguishes a tethered ROV and a free-ranging AUV. A separate MASC surface example asks whether the requested sensor can reach the sample. A live camera requirement and snag risk make the choice meaningful.
- **Acoustics · l12.** Transmission time is bits divided by bits per second. Travel time is metres divided by metres per second. A 3 km request and immediate reply take at least 4 s at 1,500 m/s. For equal 125-byte packets at 1,000 bits/s, add 1 s at each end and another 0.5 s if processing takes that long. The simulator then gives 6.5 s. Radio and fibre share the same accounting, with different propagation speeds.

## Playback and candidate decisions

The manifest joins [clips](../src/core/clips.json), [observations](../src/core/verification.json) and [lesson content](../src/core/videos.ts) by ID. A search result is a lead. A public video with embedding enabled can still fail playback. An opening caption alone is insufficient to approve an excerpt. The default player requires both review and measured playback. Remaining material gets a local introduction and stays in the audit. The [second-source search log](checks/research.json) records targeted queries, useful alternatives and decisions. Search-only entries still need content and player review. No video was downloaded or rehosted.

The working excerpts are shorter than the preferred 60–150 seconds. In these browsers, many longer recordings failed on initial deep seeks or near the first minute even after real playback began. Each shorter selection has its own rationale in the [library](VIDEO_LIBRARY.md). Some longer lectures are excellent study references. They remain outside the primary count until the exact segment works. Playback speed changes the time a student spends listening. The maximum applies to source seconds.

### Primary source shortlist

The supplied IDs were public and reported embedding allowed at the metadata check. The last column records a separate instructional decision. The video IDs link to the creators.

| Source | Use and limitation |
| --- | --- |
| [MBARI](https://www.youtube.com/watch?v=i1T70Ev2AYs) | Useful AUV footage. No English transcript in the check. Osaka gives an explicit platform comparison. |
| [MIT Lincoln Laboratory](https://www.youtube.com/watch?v=eiaqoAuq3S4) | Diver and robot working together. Supplement to f1, which asks about platform choice. |
| [Altium Stories](https://www.youtube.com/watch?v=m2hFoyinUOA) | Underwater positioning context. The delay lesson needs a distinction between sending bits and propagation. |
| [Bro Code full course](https://www.youtube.com/watch?v=-TkoO8Z07hI) | The triangle chapter was reviewed at 56:03–58:44 and narrowed to 56:04–58:35. The player failed on that excerpt. [The separate exercise](https://www.youtube.com/watch?v=LvfUeY4-_1k&t=2s) supplied the working introduction. |
| [freeCodeCamp](https://www.youtube.com/watch?v=vLnPwxZdW4Y) | Chapter backup for syntax. Chapters include setup and longer examples. No backup excerpt is credited without its own endpoint test. |
| [Autonomous Drones](https://www.youtube.com/watch?v=3KtvntX2FD0) | Installation and launch context at 7:57–10:36. Failed the embed test. The b1 trace shows the specific database choice. |
| [ATON](https://www.youtube.com/watch?v=DgPKE2d4OVg) | Framework demonstration. Further inspection is needed to verify the exact helm decisions. |
| [MATLAB Part 1](https://www.youtube.com/watch?v=wkfEZmsQqiA&t=84s) | The 1:24–3:36 walking example fits f4 but failed in the embedded player. It remains optional. [Scio Zone](https://www.youtube.com/watch?v=iGM5Vk92PIM) shows a feedback loop through to the next measurement. The revised excerpt ends at that point. Use the compass for signed heading errors and crossing north. |
| [MATLAB Part 4](https://www.youtube.com/watch?v=sFOEsA0Irjs) | Tuning follows an understanding of signed error. The [series](https://www.mathworks.com/videos/series/understanding-pid-control.html) also treats implementation, robustness, anti-windup and noise filtering. See the candidate checks for the control sequence. |
| [Sensor fusion and tracking](https://www.youtube.com/watch?v=6qV3YjFppuc) | The broader fusion introduction does not substitute for a scalar Kalman calculation. Playback of 0:36–3:02 failed. |
| [Swedish Maritime Robotics Centre](https://www.youtube.com/watch?v=TGcgLs9Lnls) | Multi-vehicle planning context. A research presentation cannot establish the community names or reception rules of l7–l9. |
| [BeeX](https://www.youtube.com/watch?v=X_MnGMMfHtU) | Hovering survey context. Coverage still needs a visible relation between swath and lane spacing. |
| [UCTV](https://www.youtube.com/watch?v=wJF_EKTDqiI) | Detailed oceanographic context. The interval 2:51–4:07 did not pass the embedded playback check. |
| [DISAL EPFL](https://www.youtube.com/watch?v=LQe5giRitgY) | Unresolved visual review for the exact adaptive rule. |
| [ICRA](https://www.youtube.com/watch?v=Tzgq2-_Yfqo) | The 0:12–0:43 comparison of fixed and mobile profiling supports the expedition’s adaptive extension. |

### Programming chapter review

Chapter entries in this table are search anchors. Only the start and end times in the verification report are assignments. A loop example cannot also be credited as a demonstration of rejection sampling, for example.

| Bro Code chapter positions | Intended application | Decision |
| --- | --- | --- |
| 13:30, 24:14, 37:39, 43:18 | Depth precision, constants, remaining range, truncation | Standalone declaration, constant and conversion examples for 020–022. Range arithmetic is practised directly. |
| 52:35, 56:03 | Function choice, range from two offsets | l2 uses the standalone triangle exercise. |
| 58:44, 1:03:40, 1:18:53 | Limits, state choice, two conditions | Short if, switch and AND explanations for 025–027. |
| 1:35:51, 1:42:15, 1:45:53, 1:51:51 | Termination, iteration, skipping, repeatability | Bounded and range-based loops are demonstrated in 028 and 030. Invalid data and fixed test inputs need their own examples. |
| 2:03:10, 2:10:33, 2:19:49 | Extract a calculation, return and scope | Individual return and scope examples for 031–032. |
| 2:51:11, 3:01:34 | A route list and traversal | Array declaration in 029, iteration in 030. |
| 4:00:31, 4:04:47 | Copy versus reference and const inputs | Swap example in 033. Read-only inputs merit separate practice. |
| 5:03:49, 5:14:17, 5:18:38, 5:29:32, 5:42:51 | Records, states, objects, constructors, access | Record and constructor examples in 034–035, access in 038. State transitions are practised in 027. A state diagram still needs a marine example. |

The freeCodeCamp transcript checks covered 8:44 (project setup before Hello World), 19:55 (repeated story values), 31:43 (data types), 39:15 (strings and newline), 49:00 (numeric operations), 59:41 (input), 1:13:45 (array declaration), 1:20:03 (function definition), 1:29:47 (return types) and 1:35:22 (branching). These are backup chapter leads. Independent start-to-finish playback of backup cuts remains unverified.

### University and research leads

| Lead numbers | Material and lesson decision |
| --- | --- |
| 1–3 | [MIT marine work](https://www.youtube.com/watch?v=bAXveeBTZ3A), [Osaka](https://www.youtube.com/watch?v=l8QMKAIXiSs) and [Jingyu Song](https://www.youtube.com/watch?v=ensndBa2L9g). The Osaka platform comparison fits f1. In l22 the MIT class turns an under-ice observation problem into a simulation exercise. The follow-up at [1:11](https://www.youtube.com/watch?v=bAXveeBTZ3A&t=71s) distinguishes the two real river vessels from the simulated front. The recording describes 2.680, a later course. |
| 4–5 | [Missing Semester](https://missing.csail.mit.edu/2020/) shell, version control and debugging. [Directory navigation](https://www.youtube.com/watch?v=gd7BXuUQ91w&t=20s) starts after the login example and ends before creating a file. [Fireship](https://www.youtube.com/watch?v=hwP7WQkmECE) shows untracked files, staging, a commit and a clean directory. Reproduce the state changes in the isolated shell. |
| 6–7 | MIT feedback lectures and the MATLAB series. The f4 example needs a command and measurement with the controller acting on the difference. The IvP helm selects a desired course upstream. |
| 8–9 | [Northwestern odometry](https://modernrobotics.northwestern.edu/nu-gm-book-resource/13-4-odometry/) and [Cyrill Stachniss on filtering](https://www.youtube.com/watch?v=ELyQMGF_WIg). Encoders estimate wheel motion. Underwater current introduces motion relative to the ground even if speed through water is known. l21 begins with a constant-velocity propagation example. |
| 10–14 | [Mike Benjamin](https://www.youtube.com/watch?v=zQKk3jPQvvQ), [Stephanie Gil](https://www.youtube.com/watch?v=9QzTo3xELiI), [task assignment](https://www.youtube.com/watch?v=mWz3lGOmt6E), VeRLab and [indoor coverage](https://www.youtube.com/watch?v=6RuFXn1amJ8). Task allocation, visit order and track spacing are separate problems. Only the route and overlap examples counted in the report were promoted. |
| 15–17 | [Packet switching](https://www.youtube.com/watch?v=9HCUnJB9ovk), [Stanford CS105](https://www.youtube.com/watch?v=dxxEJbxuJOE) and MIT Huffman coding. A packet can wait at a router. Acoustic propagation adds its own delay. A prefix code is an analogy for saving bits, and does not specify Goby encoding. |
| 18–21 | NPTEL, Hokkaido, [WHOI](https://www.youtube.com/watch?v=YTIP9BlJ9QE) and FuseSchool. An amplitude or sound-level example cannot teach a return timeout by itself. Local calculations keep sound speed, loss and payload duration separate. |
| 22–25 | [Hokkaido CTD](https://www.youtube.com/watch?v=MiMq8dkH0bw), Bjerknes Centre, [National Oceanography Centre](https://www.youtube.com/watch?v=zUwnp5WfbhE) and Rhode Island oceanography. l19 uses field deployment context. The lesson supplies the front calculation. The CTD instrument demonstration in 167 comes from the manufacturer. |
| 26–27 | [NPTEL annealing](https://www.youtube.com/watch?v=TC9WNwM2noM), [StatQuest ROC](https://www.youtube.com/watch?v=4jRBRDbJemM) and [confusion matrices](https://www.youtube.com/watch?v=Kdsp6soqA7o). The selected annealing introduction explains why a search might accept a worse answer. The simulator computes the acceptance probability for that step. The cost decision now uses a [CUHK example](https://www.youtube.com/watch?v=qjnYZLUx4II). |

A named lead in this table is a research direction. Some searches supplied no suitable original channel or no time-bounded example. Refer to the per-lesson record for the exact assigned source.

### Comparing alternative explanations

At the 60-video checkpoint, the second search had covered all 130 lessons that opened with a MASC demonstration. For 65 of them a second candidate still needed investigation. I checked the public metadata and available English captions of the 64 distinct sources on that list. Two lessons shared one candidate. For some recordings there were no usable English cues. A subjective visual review would still be useful. See the [queries and decisions](checks/research.json).

I compared the candidates with the practical tasks and with other excerpts from the original shortlist. The [additional playback log](checks/shortlist.json) records 45 local attempts across 31 lessons, including revised intervals and failures. Twenty-nine lessons gained a tested introduction. Twenty-two changed source and seven used new boundaries on a previous source. The battery example also played but overlapped the watt-hour explanation in masc-058. It was excluded. The two-file C++ header example would not start at the required position.

In [MIT’s river exercise](https://www.youtube.com/watch?v=bAXveeBTZ3A&t=49s), the desired 49–109 s interval stopped at 59.90 s and 59.91 s in different browsers. The assigned introduction uses 22–55 s. Further learning links to the later experiment with a specific question about real and simulated measurements. The seven [optional chapters](VIDEO_LIBRARY.md#optional-chapters) are independent links. None is credited as an additional clip or as an embedded playback pass.

The [opening review](checks/opening-review.json) revisited the 20 remaining candidates whose instructional content had been identified but whose intervals lacked successful playback. Nine had a plausible alternative within the first minute. Twelve browser attempts covered those nine alternatives. The sound channel example repeated part of the introduction in masc-142 and was excluded. Eight lessons gained a tested excerpt and a prompt tied to the exercise.

For example, [the first tank mission](https://benhaddley.github.io/MASC/#/learn/masc-010) asks how a pilot moves an ROV vertically. The instructor demonstrates joystick controls. MASC asks the student to combine pitch and thrust through the gates. In [route following](https://benhaddley.github.io/MASC/#/learn/masc-131), an aircraft supplies the initial diagram. The student then replaces wind with water current and tests the distinction between heading and ground track.

| Lesson | Evidence that affected the decision |
| --- | --- |
| Close the feedback loop | [Brian Douglas](https://www.youtube.com/watch?v=UR0hOmjaHp0) begins with open-loop motion. [Educational Simulation](https://www.youtube.com/watch?v=j3HPZVOf_6M) illustrates shower temperature, and [VIZZYBEES](https://www.youtube.com/watch?v=P1XJ7GQC9Hc) identifies sensor and actuator roles. Scio Zone gives the signed subtraction and returns to the measurement within the first 50 seconds. That prepares the student to implement the loop. |
| Navigation in the shell | [Nathan Backman](https://www.youtube.com/watch?v=dzHscTzpAME) motivates the working directory, while [Veronica Explains](https://www.youtube.com/watch?v=gwo--XHaz7s) introduces directory listings. The selected cut shows the three commands needed to locate the mission. |
| Read a mission log | [Corey Schafer](https://www.youtube.com/watch?v=VGgTmxXp7xQ) begins by searching a file of names. The opening alone cannot demonstrate how to count matching warning lines through a pipeline. The built-in activity includes the expected count. |
| Track a change | The [GitHub lesson](https://www.youtube.com/watch?v=rE2zRhZdjFU) begins with configuration. The course shell already has a practice repository. The Fireship chapter allows a direct comparison between a staged change and a saved snapshot. |
| Bounded iteration | The clip stops after the inclusive comparison. Identify the first and last values, supply the increment and change the starting point to zero. An extra sample is observable in the count and the average. |
| Sound and packets | One revised example stops after counting cycles per second. The reading names the unit. The other stops after the mandatory header fields. The link budget then includes overhead even for an empty payload. |

## Teaching software and recorded speech

The MOOS lab runs educational models in the browser. To compare with a native installation, see [MIT’s uPokeDB documentation](https://oceanai.mit.edu/ivpman/apps/uPokeDB/). In a running test community, `uPokeDB alpha.moos NAV_DEPTH=12.5` reads the connection settings and posts a known numeric value. Compare the prior and subsequent values, timestamps and writer. A later sensor publication can replace the test value. The student should identify the source before treating a number as a measurement. The scope, launch order, relay and watchdog lessons use [dedicated narration](../src/core/fieldNotes.ts) aligned to [reference program output](../src/core/scenes.json). They demonstrate the browser model. They do not claim to install or run the native daemons.

Course recordings use the [LJ Speech dataset](https://keithito.com/LJ-Speech-Dataset/) voice via [Piper’s public-domain model](https://huggingface.co/rhasspy/piper-voices/blob/main/en/en_US/ljspeech/medium/MODEL_CARD). Only MASC text is spoken. The voice model is a build input, and no third-party lecture audio is bundled. [The rendering workflow](../.github/workflows/course-audio.yml) is separate from deployment. The outputs are MP3 speech and cue boundaries. For one edited lesson, run `python scripts/record-lessons.py /path/to/en_US-ljspeech-medium.onnx l2` with its JSON configuration and ffmpeg available. Regenerate the audio index with `npm run audit:videos -- --index-audio --require-audio` after replacing recordings. The audit checks the text and file revision, cue count, ordering and duration. A browser must still test playback.
