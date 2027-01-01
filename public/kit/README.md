# MASC exercise kit

Extract the archive. In a terminal change directory to the extracted masc-labs folder. Run `pwd` to check the location and `ls` to check for route.cpp and mission.py. Commands below assume you are in that folder. Keep a fresh copy so that you can compare your edits with a known baseline. Stop a continuously running command in its own terminal with Control-C.

## First compilation

```sh
c++ -std=c++17 -Wall -Wextra -g route.cpp -o route
./route 30 60
c++ -std=c++17 angle.cpp -o angle
./angle
c++ -std=c++17 main.cpp heading_controller.cpp -o heading
./heading
```

Each c++ invocation translates the named files and links them into the executable following -o. C++17 selects the language version. The first build requests extra warnings and debugger symbols. A successful build is usually quiet. The ./ prefix runs the local program. The route calculation adds two leg times at 1.5 m/s to give 60 s. The angle exercise prints about −0.309 degrees for a curved ray between equal depths. The last program simulates a heading controller at 20 Hz. Read the last sample and compare the browser chart with the same constants. Rebuild after editing any source file.

## Native messaging

Follow the build lesson first. The prefix in PATH must point to the installed tools in **each** terminal. Change MOOS_DIR if the upstream build is elsewhere.

```sh
cmake -S . -B build -DMOOS_DIR="$HOME/moos-ivp/build/MOOS/MOOSCore"
cmake --build build
```

The first command writes a separate build tree and locates the installed MOOS configuration. The second creates executables in build. If configuration fails, check for MOOSConfig.cmake and use its containing directory. Use only a local, isolated simulation host.

1. In A run `pAntler tide.moos` to start the database, timer and relay. In B run `./build/pSequence tide.moos` to subscribe to numbers. In C run `uXMS tide.moos NUM_VALUE TALLY SEQUENCE_RESULT -st` to see values, sources and times. Look for five consecutive odd numbers. Stop B and C.
2. In B run `./build/pCommunicationAngle tide.moos`. In C run `uPokeDB tide.moos NAV_X=0 NAV_Y=0 NAV_DEPTH=100 COL_X=1000 COL_Y=0 COL_DEPTH=100` to supply two fresh positions. Run `uXMS tide.moos LAB05_ANSWER -st` immediately. Check the angle against the standalone result. Stop all three terminals.
3. For relay and helm trials follow the separate lessons. base.moos is the bare configuration. relay.moos gives the two clients distinct names. inlet.moos starts the vehicle programs and loads inlet.bhv. Running two databases on one port produces an address conflict.

### Independent sequence test

After the CMake build run the following in terminal A from the kit folder.

    ctest --test-dir build --output-on-failure
    export PATH="$PWD/build:$PATH"
    pAntler sequence.moos

The test exercises the parser on correct, incorrect and malformed records. The export makes the two compiled clients visible. The mission starts them alongside the database and a random integer generator. In terminal B run `uXMS sequence.moos NUM_VALUE SEQUENCE_RESULT SEQUENCE_CHECK -st`. A sequence containing any even input must be labelled even, and the checker should return correct. Stop the launcher and the scope with Control-C.

## Python investigations

Run `python3 --version` to confirm Python 3.10 or later. Each file below uses only the standard library. For example, `python3 codec.py` runs the encoder and decoder together. A failed assertion flags a mismatch. The output compares bit counts with a 20-bit fixed-length baseline.

| Investigation | File | What to compare |
|---|---|---|
| Time slicing, helm scoring, timed modes | scheduling.py, helm.py, bravo.py | Input order, winning heading, mode transitions |
| Visit allocation and search | paths.py, search.py | Distances, penalties and contacts |
| Acoustic scheduling and compression | link.py, codec.py | Delay, bits and reconstructed values |
| Pulse, zig and environmental fit | behaviours.py, fit.py | Event time, preferred heading and error |
| Mission envelope | preflight.py | Edge clearance versus required buffer |

## Final project

Run `python3 starter.py` to write baseline.json. Edit the policy in a copy of starter.py. The callback receives the previous valid observation, the new row, delivered peer rows and the next goal. Each observation is a tuple of vehicle number, simulated seconds, east metres, north metres and degrees Celsius. A missing previous row means the first sample or a gap. Return an estimated crossing northing and a replacement northing for the next turn. Use None to leave either unset. Avoid using the hidden field function.

First detect a 16 °C straddle, interpolate the crossing and log it. Next constrain turns inside the survey box. Finally use recent peer evidence. Run `python3 reference.py` to compare against a complete solution in reference.json. Check two home flags, positive crossings and received counts, an adaptive turn and 15 invalid readings for Alpha. In mission.py compare runs with fault=False and blackout=False. The reference vehicles move 2 m each second without turn dynamics. They queue reports during a 60 s outage.

The browser chart has a separate continuous-turn model and file format. For its downloaded mission.json only, run `python3 analyse.py mission.json`. It reports gaps and an approximate crossing RMS error in metres. Save the settings, raw files and your decision about which run to trust. See [the assessment](https://benhaddley.github.io/MASC/#/lesson/defence).

These are original MASC teaching implementations adapting exercises from Michael Benjamin and Henrik Schmidt, [MIT OpenCourseWare 2.S998, Spring 2012](https://ocw.mit.edu/courses/2-s998-marine-autonomy-sensing-and-communications-spring-2012/). Shared for educational use under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). MOOS and external software retain their own licences.
