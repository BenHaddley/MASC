# Nautilus path test record

> Historical planning snapshot. The [current manifest](docs/checks/lesson-manifest.json) and [verified playback table](docs/VIDEO_VERIFICATION.md) supersede the draft media totals below.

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
| [GitHub, before publishing a556eab](https://github.com/BenHaddley/MASC/actions/runs/53156362147) | Passed | The same checks with the newest home page and lab. The same code passed 1,022 of 1,022 on the Mac before the last merge |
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

Later runs of the same tests:

| Run | What was new | Result |
|---|---|---|
| [53148647265](https://github.com/BenHaddley/MASC/actions/runs/53148647265) | 16 more clips | All parts passed |
| [53150400629](https://github.com/BenHaddley/MASC/actions/runs/53150400629) | The lab update in 3d64611 | The path passed. Three laboratory tests failed in Chromium |
| [53153087068](https://github.com/BenHaddley/MASC/actions/runs/53153087068) | The lab updates up to 99bd2d0 | All ten parts passed, including those three |
| [53155391778](https://github.com/BenHaddley/MASC/actions/runs/53155391778) | The home page, module map, search and depth replay | All ten parts passed |

## Live site

| Run | Published commit | Result |
|---|---|---|
| [53146596072](https://github.com/BenHaddley/MASC/actions/runs/53146596072) | b2e1ca6 | All seven parts passed |
| [53152443068](https://github.com/BenHaddley/MASC/actions/runs/53152443068) | 694cc71, with 16 more clips | All seven parts passed |
| [53156957809](https://github.com/BenHaddley/MASC/actions/runs/53156957809) | a556eab, with the new home page and the depth replay | All seven parts passed |

Each opened https://benhaddley.github.io/MASC/. The last one ran 62 lesson path tests in Chromium, 33 in WebKit and 33 in Firefox, and the 12 original course tests in Chromium. [Screenshots](docs/NautilusPath) are from the live site. The laboratory tests were not run on the live site.

After an update, a browser that has used the course before can show the old version once. The next load shows the new one.

### Real YouTube playback

The tests use a stand-in for YouTube. These clips were played for real on the live review page, in Chrome on a Mac, and recorded as complete:

| Clip | From | To | Watched |
|---|---|---|---|
| l12 | 0.1 s | 61.9 s | 62 s |
| masc-019 | 628.2 s | 735.8 s | 108 s |
| masc-131 | 6.2 s | 125.4 s, where the video ends | 119 s |
| masc-002 | 152.2 s | 272.9 s | 121 s |

Each played once. Two full plays and a person's approval are needed before a clip counts as verified, so none do. Every clip's page was asked whether other sites may show it, and only masc-070 says no.

## Faults found and fixed

- A Python lesson failed the second time it was run.
- Chart captions used a role that screen readers do not allow there.
- The code editor was not marked as focusable when it was long enough to scroll.
- In the adaptive survey chart, a line joined the two vehicles' tracks.
- The home page still offered only the original 64 lessons, and search did not find the new ones.
- Sensor dropouts in the expedition fell in step with the survey legs and hid front crossings.

## Not tested

- No person has watched and approved any clip. Only the four in the table above were played for real in this record.
- No student has worked through the whole path. Lesson times are estimates.
- Nothing ran on a real MOOS, Goby or ROS 2 install, or on a vehicle.
- Safari and phones were not used. WebKit is Safari's engine, not Safari itself.
