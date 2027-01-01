# Writing lessons for the Nautilus path

Each module has one file in `src/core/modules/` and one list of wrong answers in `tests/wrong/`. Use `cpp.ts` and `cpp.mjs` as the pattern.

## The student

They understand radio, signals and networking. They are new to C++, control, robotics and oceanography. They have finished every lesson with a lower number and nothing later. Do not use C++ that an earlier lesson has not taught. Comparisons with radio or networking help, as long as you also say where the comparison stops working.

## What a lesson needs

| Field | Rule |
|---|---|
| `will` | Starts with "You’ll". One sentence on what they do. |
| `matters` | Starts with "This matters because". One sentence on why Nautilus needs it. |
| `needs`, `cause.lesson` | IDs of lessons with a lower number. |
| `watch` | One question the clip really answers. Write it from the captions, never from the title. |
| `after` | How the clip’s example differs from the Nautilus task. |
| `explain` | 100 to 250 words in total. Define a term before using it. Give units, signs and assumptions. Include one worked number. |
| `equation` | Optional. LaTeX, then the same thing in spoken words. |
| `predict` | Three choices, one right. Each wrong choice comes from a real mistake, and its `why` explains that mistake. |
| `steps` | Three or four. The first is always to press Run and look at something specific. |
| `hints` | Three, from a nudge to nearly the answer. |
| `gained` | What Nautilus can do now. |

Put code inside sentences between backticks.

## The task

- The starter builds, runs and gives a wrong result that the student can see. It contains one or two faults, or an empty function to fill in.
- The checks run the student’s code with inputs they have not seen. Include an edge case and a negative value or zero where it makes sense. Never search the source for words.
- Accept any correct solution.
- Each check has a unique name, shows the measured value, and gives advice that leads to the cause.
- Use `plot` when a picture helps. Print rows with `row(x, a, b)` and the caption with `say(...)`. The caption must come from the measured result.
- If you simulate anything, use a fixed time step and no random numbers without a fixed seed. Say in a comment that it is a simple teaching model. Do not claim it matches a real vehicle.

## Python, shared files and earlier code

- A lesson is Python when its file ends in `.py`. `data.ts` and `data.mjs` show the pattern. The helper is `check.py`. Only Python's own library is available, with no numpy or pandas.
- `extra` holds read-only files that the harness or student includes, such as a small teaching version of a library. Say in the lesson, in plain words, that it is a teaching version and what the real tool does differently.
- `uses: ['f4']` builds the files the student passed in that lesson into this one, so their own controller keeps working in later missions. Include them by file name, such as `#include "steer.cpp"`. Never ask for something that lesson did not teach them to write. File names must be different from the ones in this lesson.

## Conventions

- Position is east and north in metres. Depth is in metres, positive down.
- Heading is in degrees, 0 to 360, clockwise from north.
- Positive rudder turns to starboard. Commands run from -1 to 1.
- Speed is in m/s, mass in kg, force in N, time in seconds.

## Words

Australian English, short sentences, plain words. Give each fact once. No dashes as connectors, no slogans, and no "simply", "just", "crucial", "powerful" or "dive into". Use × and − in prose and straight quotes only inside code.

## Checking

`MASC_ONLY=<module name> node --experimental-strip-types --test tests/core.mjs` runs one module. Write two or three entries in the wrong-answer list for each lesson. Include at least one correct answer written another way, with an empty list, in every second lesson.
