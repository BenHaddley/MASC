# Nautilus simulation validation

Validation here is mathematical consistency and repeatable software testing. No physical measurements establish the fidelity of the hull, gains, environment, navigation or acoustic modem.

## Reproduce the checks

1. Use npm ci and npm test under Node 24 or newer. tests/nautilus.mjs compiles real C++ to wasm and uses the same physics and scoring functions as the workers. tests/models.mjs exercises the existing courses and simulation tools.
2. Run `node --experimental-strip-types scripts/trials.mjs` to see both seeded results for each function. An optional argument such as heading,expedition narrows the list. `node --experimental-strip-types scripts/trace-trial.mjs expedition 1` prints events and measured state for the second scenario. Use scripts/lab-evidence.mjs to regenerate the mapping, feature matrix and numerical results.
3. Run npm run build followed by npm run test:browser. The expedition case uses a clean context, selects inspection, tests actuators, checks the checklist and writes each reference algorithm as input through the same editor a student uses. Its heading implementation has a distinct declaration. It changes this early implementation to a zero-rudder program, expects a failed expedition, restores it, then checks the real-time survey, recovery, replay and exported source.
4. Use MASC_URL=https://benhaddley.github.io/MASC/ with Playwright to repeat the same interaction against Pages. Only local browser state changes. For native evidence follow [MOOS compatibility](MOOS_COMPATIBILITY.md).

## Checks and corrections

|Question|Evidence|
|---|---|
|Does positive thrust move north from heading zero?|A 40% request passes 9 m north and reaches more than 1.5 m/s in 10 seconds. Coasting slows it.|
|Is the displacement plausible?|Baseline sealed volume is below the envelope. Adding 25 kg without changing dimensions is rejected.|
|Do axes and wrap behave correctly?|An east-only target bears 90°. From 359° to 1° the short turn is +2°. Positive rudder rotates clockwise. Positive trim rises at rest.|
|Does rendering control integration?|One batch of 400 steps and 40 batches of ten give identical histories for the same image and seed.|
|Are observations delayed and noisy?|CTD at 2 Hz first arrives after four ticks in the unprimed instrument test. The next arrival is ten ticks later. Failure invalidates the reading. A submerged GPS fix disappears.|
|Do failures change the result?|Stopping applications reduces propulsion. Removing NAV_X changes the coordinate report. The simulated modem loses all packets when loss is one.|
|Does prior work remain necessary?|Replacing heading, depth, navigation, sampling, acoustic or adaptive code individually with its starter breaks the expedition. Empty functions cannot pass their own exercise across both seeds.|
|Do both vehicles run distinct programs?|A second compiled module at 10% motor differs in speed from the first at 40%. The browser test uses a saved 40% build alongside 20%.|
|Can the learner recover?|The browser tests preserve the project after errors, trap and time limit, migrate a previous schema and recover a damaged primary record from its backup.|

During the audit the timer rounded away single steps. It now displays hundredths. Straight translated routes crossed at inadequate separation, so the fleet exercise uses mirrored tracks. Without bottom lock the original estimator lagged the turn. Through-water dead reckoning now runs between acoustic fixes. The expedition initially retained stale filtered data after a CTD failure and an old completion flag at return. The reference resets the filter when invalid and the mission service refreshes the return target immediately. The resulting measured numbers are in [assessment evidence](ASSESSMENT_COVERAGE.md).

These tests evaluate specific scenarios. Custom polygons, controls, currents, faults and combinations can legitimately fail. Passing a public test does not prove the correctness of arbitrary student code.
