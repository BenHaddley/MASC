# Nautilus path test record

2 January 2027. Each row is a run that happened. [TEST_RESULTS.md](TEST_RESULTS.md) covers the original course and [the lab checks](docs/VirtualLab/FUNCTIONAL_TESTS.md) cover the laboratory.

## What the words mean

- **Written:** the lesson, its checks and its worked solution are in the code.
- **Tested:** the worked solution passes, the starter fails, and each believable wrong answer fails on the check that should catch it.
- **Live:** checked on the public site after it was published.

## Code checks

| Run | Result | What it shows |
|---|---|---|
| [GitHub, Linux, g++](https://github.com/BenHaddley/MASC/actions/runs/53131643946) | 1,019 of 1,019 passed | All 190 lessons and the original course. The build step also passed. That run was on a branch, so GitHub refused its publish step, as it should |
| Mac, Apple Clang | 960 of 960 passed, before the last module was added. Its 80 checks then passed | The same lessons with a second compiler |
| Old progress | Passed | New, partial, finished, damaged and repeated saves. The old record is never changed |

One of these puts a faulty heading controller, written in Module 8, into the final expedition. The expedition fails, so early work really is used at the end.

## Browser checks

[GitHub run 53142868049](https://github.com/BenHaddley/MASC/actions/runs/53142868049), with software graphics and a stand-in for YouTube.

| Browser | Lesson path | Laboratory and original course |
|---|---|---|
| Chromium | 59 passed | 21 passed |
| WebKit | 31 passed, 28 skipped | 12 passed, 9 skipped |
| Firefox | 31 passed, 28 skipped | 12 passed, 9 skipped |

- Chromium runs every code lesson. It submits the starter, sees it fail, types the worked solution and sees it pass. WebKit and Firefox run one group in six, because every lesson uses the same compiler and Python. That is why some are skipped.
- One test goes from an early controller through all four expedition lessons, the defence and the downloaded project.
- Lesson, path and review pages pass automatic accessibility checks at 1672, 820 and 390 pixels wide. No one has tried the path with a screen reader.

## Live site

[GitHub run 53146596072](https://github.com/BenHaddley/MASC/actions/runs/53146596072) opened https://benhaddley.github.io/MASC/ after commit b2e1ca6 was published there. It ran the same lesson path tests in Chromium, WebKit and Firefox, and the original course tests in Chromium. All seven parts passed. The laboratory was not tested again on the live site in this round.

YouTube was still a stand-in. Every clip's page was asked whether it allows other sites to show it, and only masc-070 does not.

## Faults found by these tests and fixed

- A Python lesson failed the second time it was run.
- Chart captions used a role that screen readers do not allow there.
- The code editor was not marked as focusable when it was long enough to scroll.
- In the adaptive survey chart, a line joined the two vehicles' tracks.
- Sensor dropouts in the expedition fell in step with the survey legs and hid front crossings.

## Not tested

- No person has watched and approved any clip. YouTube playback in the tests is a stand-in.
- No student has worked through the whole path. Lesson times are estimates.
- Nothing ran on a real MOOS, Goby or ROS 2 install, or on a vehicle.
- Safari and phones were not used. WebKit is Safari's engine, not Safari itself.
