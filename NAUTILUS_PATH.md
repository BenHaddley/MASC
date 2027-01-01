# Nautilus path handover

The Nautilus path is the 190-lesson version of MASC. It lives at `#/learn`, beside the original 64 lessons, which are unchanged. Only finished lessons appear in it. [NAUTILUS_PATH_COVERAGE.md](NAUTILUS_PATH_COVERAGE.md) lists every lesson, its clip and where each original lesson went. The [26-session MIT map](COURSE_COVERAGE.md) still applies, because no original ID or link has changed.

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
| Progress and its backup | `src/core/progress.ts` |
| Clip research scripts | `research/` |

## Adding a lesson

1. Check its clip on `#/review/<id>`. Write a watch question only after reading or watching the cut.
2. Add the lesson to its module file. It needs a starter that runs but fails, a solution that passes, and checks that use inputs the student has not seen. Checks run the code. They never search the source for words.
3. Run `npm test`. Every C++ solution and starter is built natively, and the solution must pass while the starter fails.
4. Run `node --experimental-strip-types research/docs.mjs` to update the coverage table.

## Progress

- New progress is saved under `masc-core-2`. The old record, `masc-progress-1`, is read and never changed. A copy is kept under `masc-progress-1-before-190`.
- Original lessons already passed are credited by ID. XP is given once for each lesson.

## Clip status

A clip counts as verified only after someone marks "It fits" on the review page and it plays from start to end twice. That is recorded in the browser, so export it from the review page to keep it. Captions being read is not the same thing, and no clip has been verified by a person yet.

## Known limits

- The browser build has no C++ exceptions. The same files build natively with `c++ -std=c++17`.
- There is no Python runtime yet. Module 3 needs one.
- The 16 local explainers on the `lesson-explainers` branch are not connected.
- YouTube often refuses automated browsers, so the tests use a stand-in player. Real playback has to be checked in a normal browser.
