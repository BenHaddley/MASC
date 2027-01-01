# Video and source review · 2 January 2027 NZDT

The checkout at b26e7b7 contained 190 lessons, the same IDs and titles as the new table. The earlier 64 are still reachable from the original reader. The recovery branch is `recovery/appendices-b26e7b7`. The 1 January table describes discovery status at the time it was written. Its zero public checks do not invalidate the later [recorded public checks](checks/attempts.json). The two audits measure different things.

The [queue](CLIP_QUEUE.md) keeps those 190 discovery positions intact. The linked titles were flattened to plain labels in the supplied text. Source IDs in the queue are possible matches from the prior project register. The earlier table had no ID for masc-055, recovery, masc-142, codec and l22. The earlier marker for masc-028 conflicts with the new one. Source-only and gap rows have no numeric time. No preview ceiling was used as evidence. Candidate times and the live lesson catalogue are separate.

## Playback observations

The [public review page](https://benhaddley.github.io/MASC/#/review/masc-069) accepts an explicit video ID and two measured positions. One frame runs after pressing Play. Choose another interval and the old frame and its callbacks are retired. Notes and the last 20 trials are stored separately per lesson, video, start, end and browser origin. The previous review store is left untouched. A review export and a student progress backup are different records.

The initial trials used the [eight transcript selections](../research/transcript-cuts.json), checked against the public English cue text around the proposed boundaries. All eight encountered a player failure on the first local run. The seven initial Firefox repeats also failed. Code 5 identifies an HTML5 playback problem. It does not establish whether the creator permits embedding. An independent check of the existing first lesson played on both origins. See the [official player event definitions](https://developers.google.com/youtube/iframe_api_reference#Events).

The [alternate selections](../research/alternate-cuts.json) use other creators. The [test ledger](checks/appendix-plays.json) records each observed interval, URL, browser, UTC timestamp, observed source duration when available, start, endpoint, advancement and control checks. Some first-attempt errors predate recording the numeric error field. Their original error text remains. No result was inferred from a video description, a thumbnail or a page that merely loaded. A replay with a deliberate speed change and seek is a separate control check. The measured main play has to complete without jumps. Attempts with no content movement remain failures. Earlier checks have missing fields where information was never collected.

## What the tests ruled out

All eight initial selections remained unverified on Pages. A stale-boundary guard also rejected three checks while the local catalogue was ahead of the deployed page. Each used a comparison of the two displayed clock values and stopped before Play. These entries are retained separately from the subsequent explicit checks of the earlier sources. The three original timed excerpts for grep, tidal drift and controller tuning all stalled on those checks. The replacement clips for those lessons passed.

The battery replacement failed at 44.21 seconds in Chromium and 44.53 seconds in Firefox on the first two local attempts. The endpoint stayed at 45 seconds. A later Firefox trial reached 45.024 seconds on the development origin and 44.981 seconds in the deployed review player. The ledger retains both failures.

On the deployed lesson pages, the new battery, tidal drift and gain excerpts each reached their endpoint. Two Chromium runs of masc-013 stopped at 43.21 and 42.29 seconds. A Firefox run reached 44.001 seconds, held its pause and passed replay, speed, seek and navigation checks. The error messages provided no evidence of a sign-in requirement or an embed restriction. These trials are in the [learner ledger](checks/attempts.json).

Reproduce the [review workflow](../scripts/check-video.mjs) with a visible, user-initiated player. The example below runs one reviewed navigation source. It loads the exact alternative into the manual form. The saved JSON line includes content movement and the stop time. A zero process exit alone does not mean the video passed. Inspect the outcome and the captured screenshots.

```sh
BASE=https://benhaddley.github.io/MASC/ ROUTE=review CANDIDATES=research/alternate-cuts.json FULL=1 NORMAL_SPEED=1 CONTROLS=1 SHOTS=masc-069 OUT=test-results/navigation node scripts/check-video.mjs masc-069
```

For an assigned introduction use `ROUTE=learn` and omit `CANDIDATES`. That run checks the lesson continuation and Skip actions. The [release checks](../scripts/clip-approval.mjs) compare exact source, interval, origin, timestamps, elapsed content, referrer and replay controls. Each proposed substitution also has a recorded screen observation and transition to its task. All 106 previously working intervals were preserved.

## Further search decisions

| Lesson or group | What a useful introduction must show | Research decision |
| --- | --- | --- |
| masc-007 | Explain why a vehicle needs another means of communication when submerged | The [radio and GPS explanation](https://www.youtube.com/watch?v=cPxYYwFiK0k) opens with an accident and a film extract before any experiment. A [second lecture](https://www.youtube.com/watch?v=IhIsBXznCFc) was in Russian. Neither opening explains the link choice in English. |
| masc-008 | Relate a battery label to usable energy | [A comparison of three battery voltages](https://www.youtube.com/watch?v=6T86ytUX0Ak) gives a useful input to the energy calculation. A [second comparison](https://www.youtube.com/watch?v=6BGFiqpgFAk) explains why the voltage matters but stops before a numerical example. |
| masc-013 | Read a log and pipe matching rows into a count | [Delft Stack](https://www.youtube.com/watch?v=-eo8Td8NC-M) contrasts direct filtering with a pipe. The [alternative](https://www.youtube.com/watch?v=E_HBUrMpkk0) starts with an unrelated log before switching to a shopping list. Captions can mishear grep. The exact spelling, inputs and outputs belong in the lesson. |
| masc-048 | Reproduce a result after a clean restart | The [Run menu](https://www.youtube.com/watch?v=xJmZkSYwnx0) opening explains single-cell execution. The [resume example](https://www.youtube.com/watch?v=Ihy97k0ovI4) shows saving before a break. Neither opening proves reproduction from raw input. The investigation includes export, reset, replay and a corruption check. |
| masc-069 | Identify the direction and speed of the tide | [SkipperCheck](https://www.youtube.com/watch?v=A5WLDJYFDvM) gives a specific set and drift on a chart. The [first source](https://www.youtube.com/watch?v=sIjtn8DfL1c) was checked at the original position and near the introduction. |
| masc-100 | Identify the gain multiplying current error | [Angela Sodemann](https://www.youtube.com/watch?v=Y1sMxQKHR6c) explains the proportional term on a joint. The lesson supplies its own heading plots. The [rocket example](https://www.youtube.com/watch?v=1iexztKykME) did not expose a transcript in this check. |
| masc-052 | Cross north using the short signed angular error | [UPV on Euler angles](https://www.youtube.com/watch?v=oaq4Z4rbKkA) is an orientation lead. No reviewed wraparound demonstration. |
| b2–b6, l4, masc-082, masc-084, masc-085 | Observe uXMS, uPokeDB, pAntler, uTimerScript, pXRelay, mail callbacks and mission configuration | Searches by exact application and MIT 2.680 lab name returned no reviewed command demonstrations. Keep the local application traces. |
| masc-096, l9, bridge, modem | Show both sides of a real sensor or message route | Searches included ROS 2 to MOOS, pShare, Goby DCCL and WHOI acoustic packet scheduling. No reviewed trace of the named applications was found. A generic ROS talk would not establish the expected route. |
| l16, l15, alpha, bravo, zig, masc-133 | Compare heading objectives or change a named IvP behaviour | [Mike Benjamin on cooperative vehicles](https://www.youtube.com/watch?v=zQKk3jPQvvQ) is a relevant research lead. No specific Alpha, Bravo or ZigLeg code change was confirmed. |
| replan, l26 | Reassign unfinished visits or design an original research mission | [Robot boat rescue](https://www.youtube.com/watch?v=Z_Tb6SCTyy8) and [MBARI’s vehicle overview](https://www.youtube.com/watch?v=D50Rhy4NTro) are context leads. No cut was assigned from their titles. |

The [existing per-lesson research log](checks/research.json) and [field study register](FIELD_STUDIES.md) provide other candidate decisions, exact academic source sections and the scope of the synthetic experiments. The archive landing pages supplied in earlier material have no teaching role.
