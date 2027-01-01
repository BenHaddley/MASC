# Browser community and native MOOS

Use [MOOS-IvP](https://github.com/moos-ivp/moos-ivp) and the native lab kit for actual middleware. The browser model is an educational emulation. Each boat has a private numeric dictionary and a separate program instance. Application switches control the measurement source, estimator, controller, mission calls, telemetry and sample logger. The learner can register six common inputs, inspect the latest values, post commands, stop an app and restore it. The same process schedules these activities. The diagram represents active connections. There are no sockets, independent OS processes, clock negotiation or full IvP optimisation in this model.

|Original objective|In the workstation|Native companion|
|---|---|---|
|Start a database|Select MOOS, Launch all and run the current program|Run MOOSDB with the exported training.moos|
|Scope changing values|Watch NAV_X, NAV_Y, NAV_DEPTH, NAV_HEADING, NAV_SPEED and student reports|Use uXMS or uMS|
|Poke a variable|Post a numeric target, DEPLOY or RETURN. An active function may immediately overwrite it|Use uPokeDB|
|Launch applications|Toggle each component then launch all|Use pAntler with the project configuration|
|Schedule and record|Use time(), Graphs, Record and Replay|Compare uTimerScript and pLogger in the course tutorials|
|Recover missing mail|Remove NAV_X, observe the zero sentinel in REPORT_X, re-register and rebuild|Use the lab kit relay tutorial to resolve startup order and key names|

The browser's Abort/Reset controls operate independently. RETURN is a numeric signal to the program. Calling recover() appends the launch point. Manual pokes do not implement navigation. Numeric subscriptions read a current snapshot with illustrative delay. Browser faults are deliberately simplified. A real database retains mail and has registration, source and timestamp semantics.

## Native loopback

1. Configure CMake with MOOS_DIR pointing at a built MOOSCore package. Build the optional pNautilus target. The exported README gives both commands.
2. In the extracted directory run `MOOSDB missions/training.moos` to open a private test community on port 9023. Run `./build/pNautilus missions/training.moos` in another terminal. Look for a successful handshake and a 20 Hz application tick.
3. Use `uPokeDB missions/training.moos NAV_HEADING=80` to supply a numeric observation. Inspect `uXMS missions/training.moos LAB_RUDDER` for your control output. The exported bridge prefixes requests with LAB_ and does not connect hardware. The output depends on your actual files.
4. In the course archive compare the native sequence and acoustic applications, offline codec, link and scheduling exercises. The virtual modem models airtime, packet size, a bounded queue, delay and loss. No Goby daemon or DCCL codec runs in the browser. A declared byte count is a bandwidth experiment. It does not compress the scalar payload.

The Alpha and Bravo exercises are original analogues. Priority values are observable reports from a student's decision rule. The MOOS-IvP Helm evaluates objective functions in the native system. A .bhv fragment in the export needs adaptation to a real simulator's community and launch configuration.
