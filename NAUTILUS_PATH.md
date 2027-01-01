# Nautilus path handover

The Nautilus path is the 190-lesson version of MASC. It lives at `#/learn`, beside the original 64 lessons, which are unchanged. The [26-session MIT map](COURSE_COVERAGE.md) still applies, because no original ID or link has changed.

| Document | What it holds |
|---|---|
| [NAUTILUS_PATH_COVERAGE.md](NAUTILUS_PATH_COVERAGE.md) | Every lesson, its clip, and where each original lesson went |
| [NAUTILUS_PATH_SOURCES.md](NAUTILUS_PATH_SOURCES.md) | Every video, formula and software licence |
| [NAUTILUS_PATH_PHYSICS.md](NAUTILUS_PATH_PHYSICS.md) | The models checked against exact answers |
| [NAUTILUS_PATH_TESTS.md](NAUTILUS_PATH_TESTS.md) | What was tested, where, and what was not |

## Where things are

| Part | File |
|---|---|
| Lesson text, starters, solutions and checks | `src/core/modules/`, one file for each module, and `src/core/lessons.ts` |
| Wrong answers every lesson must catch | `tests/wrong/` |
| How to write a lesson | `research/AUTHORING.md` |
| The 190 rows and 17 modules | `src/core/curriculum.json` |
| The 190 clip records | `src/core/clips.json` |
| Cut rules, player and error messages | `src/core/segment.ts`, `src/core/ClipPlayer.tsx` |
| Clip review page, `#/review/<id>`, not in the menu | `src/core/Review.tsx` |
| C++ build and run in the browser | `src/core/runner.ts`, `build.worker.ts`, `wasi.ts` |
| Python in the browser | `src/core/python.worker.ts`. `scripts/python.mjs` copies Pyodide into the build |
| Practice terminal | `src/core/shell.ts` is the engine, `shell.worker.ts` adds the real compiler, `Terminal.tsx` is the page |
| Ballast, parts and pilot tasks | `src/core/Hands.tsx` |
| Final expedition | `src/core/modules/expedition.ts` and `expedition.sim.ts` |
| The 16 short explainers | `src/core/Explainer.tsx` and `explainers.json` |
| Surprise run, defence and report | `src/core/findings.ts`, `Defence.tsx` |
| Progress and its backup | `src/core/progress.ts`. `src/core/shelf.ts` shares it with the header, home page and progress page |
| Module map, `#/learn` | `Index` in `src/core/Learn.tsx` |
| Home page and search | `src/ui/Pages.tsx` |
| Clip research scripts | `research/` |

## Adding a lesson

1. Check its clip on `#/review/<id>`. Write a watch question only after reading or watching the cut.
2. Change the lesson in its module file. A code lesson needs a starter that runs but fails, a solution that passes, and checks that use inputs the student has not seen. Checks run the code. They never search the source for words.
3. Add two or more believable wrong answers to `tests/wrong/`.
4. Run `npm test`. The solution must pass, and the starter and every wrong answer must fail. `MASC_ONLY=moos node --experimental-strip-types --test tests/core.mjs` runs one module.
5. Run `node --experimental-strip-types research/docs.mjs` to update the coverage and source tables.

If you change the expedition model, or the worked code of f4, l2, f3, masc-052 or l26, also run `node --experimental-strip-types research/logs.mjs`. It remakes the sample logs for the analysis lesson. Run `research/physics.mjs` the same way after any change to a model.

## How a student’s code carries forward

A lesson can name files from earlier lessons. The app fills in the version the student passed with. If there is none, it uses the worked version and says so. The expedition needs the heading, range, bearing and turn code from Modules 2, 4 and 8. `tests/expedition.mjs` puts a faulty early controller into the last expedition and checks that it fails.

## Browser tests on GitHub

Two branches hold one extra workflow file each, so `main` keeps its single deploy workflow.

- Merge your work into `course-190-check` and push. It builds the site and runs every browser test in ten parts.
- Push to `course-190-live` to run the lesson path and original course tests on the public site.

## Progress

- New progress is saved under `masc-core-2`. The old record, `masc-progress-1`, is read and never changed. A copy is kept under `masc-progress-1-before-190`.
- Original lessons already passed are credited by ID. XP is given once for each lesson.

## Clip status

A clip counts as verified only after someone marks "It fits" on the review page and it plays from start to end twice. That is recorded in the browser, so export it from the review page to keep it. Captions being read is not the same thing, and no clip has been verified by a person yet.

## Known limits

- The git, cmake and shell commands in Module 1 are a practice version. The compiler behind them is real Clang. The page says so.
- MOOS-IvP, Goby and ROS 2 do not run in a browser. Those lessons use small teaching versions with the same function names. Nothing in this path was run on a real MOOS or ROS 2 install.
- The browser build has no C++ exceptions. The same files build natively with `c++ -std=c++17`.
- Python needs a download of several megabytes on first use. Then the browser keeps it.
- [masc-086](https://benhaddley.github.io/MASC/#/learn/masc-086) uses an original narrated replay of its C++ fault scenario. 18 clips have no usable captions, so someone needs to watch them. No clip has been approved by a person. Some clips fit their lesson loosely. The text under each one says what is different.
- masc-070 has a clip that its owner does not allow on other sites, so the page shows a link.
- The 16 short explainers from the `lesson-explainers` branch are in `src/core/explainers.json`. All 16 show on their original lessons. The path shows 13, because l1, l2 and objects now cover a different topic there. They are never counted as clips.
- YouTube often refuses automated browsers, so the tests use a stand-in player. Real playback has to be checked in a normal browser.
- The vehicle’s numbers are teaching values. See the physics page.

## What is left

All 190 lessons are written, tested and published. These are the open jobs, in order.

1. Watch the 18 clips without captions on their review pages: f1, masc-064, masc-072, masc-101, masc-106, masc-108, masc-111, masc-112, l6, masc-134, l13, policy, l9, replan, masc-167, adapt, masc-186, masc-187.
2. Watch the other 171 and mark each one. Only then can a clip be called verified.
3. Replace the clips that fit loosely. The text under each clip says what is different.
4. Ask a student to work through Module 0 and time it.
