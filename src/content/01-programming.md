## l1 1 db shell | Prepare a robotics workstation
+ Install a compiler and build a repeatable simulation environment.
Your first job on a team is to make a colleague’s result reproducible. A compiler translates C++ source files to machine code. A linker resolves calls to code stored elsewhere. CMake writes instructions for a build tool such as Make. A missing header stops compilation. An unresolved function usually stops linking.
: Source files | Compiler + linker | Executable
### Pick a platform
Follow just one platform in the installation panel below. The native examples use a pinned revision of MOOS-IvP, a set of programs for running vehicles. Use a directory without spaces for that upstream build. The dashboard, simulations and assessments run independently of this installation.
^ setup
### Prepare a working directory
Download the exercise kit under Practical exercise. Extract the folder in Downloads. Keep the original archive. Open a terminal in the resulting masc-labs directory or use the example below if your folder is at this path. In WSL, copy the extracted folder into the Linux home directory first and use its actual location.
@ bash | cd "$HOME/Downloads/masc-labs"\npwd\nls\npython3 --version
The shell replaces HOME with your personal directory. Quoting the path preserves spaces. The first two commands select and display the working directory. The list should include route.cpp, base.moos and starter.py. Python 3.10 or newer can run the analysis exercises without extra packages. If the listing differs, find the inner directory that contains those files. The kit README gives the full sequence.
### Read the toolchain
@ bash | pwd\nc++ --version\ngit --version\ncmake --version
The first line identifies the directory. Each following line asks for a tool’s version without building anything. Clang on macOS and GCC on Ubuntu are both suitable. Save the first line of each response in your notebook so someone else can reproduce the run.
> A working compiler does not mean the shell can find MOOSDB. A colon-separated variable called PATH tells the shell which directories to search for executables. An exported change affects programs started from this shell.
~ Record the three versions and run command -v c++. Open a second terminal and compare the paths. | Run pwd in both terminals. | An export made only in a terminal is temporary. | Each command should resolve to an executable. If the compiler is absent in both sessions, revisit platform setup. | If CMake reports a stale source directory after moving a project, give the new build a fresh output folder.
? Which stage combines object files and resolves external symbols? | Linker | Text editor | Git | The linker combines compiled units. An editor changes text and Git records revisions.
! Which environment variable lists executable directories? | PATH | The shell searches entries from left to right.
= Confirm tools and paths before debugging the vehicle software.

## bench 1 db wsl | Build and inspect the toolchain
+ Pin a known revision, distinguish a headless build and test an executable.
A headless program runs without a graphical display. It is useful over a remote terminal and on small onboard computers. Build the following reference in your home directory after installing dependencies. Each command assumes the previous one succeeded.
@ bash | cd "$HOME"\ngit clone https://github.com/moos-ivp/moos-ivp.git\ncd moos-ivp\ngit checkout --detach 23ba658a1c0e5ca731a7f1653deadbc1eb523cff\n./build.sh --minrobot --with-proj=off --fetch-proj=off\nexport PATH="$HOME/moos-ivp/bin:$PATH"\ncommand -v MOOSDB\nuXMS --help
Cloning makes a local copy. A detached checkout selects an exact commit without moving a branch. The two PROJ switches disable the optional external projection library and its download. These exercises use local metres. The build script compiles the core and autonomy programs. Prefixing PATH gives these binaries priority.
: Commit | Build directory | bin/MOOSDB
> On the test Mac the build reached 100 percent with duplicate-library warnings. The next two checks found MOOSDB in the new bin directory and listed the scope options. Every new shell needs the export. A graphical build for pMarineViewer needs the extra packages in the setup panel and a full build.
~ In a fresh terminal run command -v MOOSDB before and after the export. Locate pHelmIvP and pAntler the same way. | Each terminal inherits its own environment. | Use the absolute path to the bin directory if you cloned elsewhere. | Save three paths and the output of git rev-parse HEAD from the upstream directory. They identify the build. | If a script is missing, check your working directory. If the compiler is killed on a small Pi, reduce parallelism using the individual build scripts with -m -j1.
? Why pin a revision? | It ties a run to specific source | It installs GUI libraries | It makes simulation deterministic | A fixed commit identifies source. Dependencies and initial conditions still matter.
! In the diagram, which subdirectory contains MOOSDB? | bin | Executables go in bin, separate from build intermediates.
= A usable build is one you can locate, run and identify.

## l2 2 nav cpp | Write a C++ route calculator
+ Use command-line arguments, variables, a branch and a loop to predict travel time.
A route has several legs. For each leg, divide distance by constant speed and add the results. An integer stores a count. A double stores an approximate real number with a fractional part. A string stores text. Shell arguments arrive as text even when they look numeric.
: 30 m and 60 m | Divide by 1.5 m/s | 60 seconds
@ cpp | #include <iostream>\n#include <string>\nint main(int argc, char** argv) {\n  if (argc < 2) return 1;\n  double total = 0;\n  for (int i=1; i<argc; ++i) {\n    double metres = std::stod(argv[i]);\n    total += metres / 1.5;\n  }\n  std::cout << total << " s" << std::endl;\n  return 0;\n}
The include directives make output and string conversion available. main is the entry point. argc counts arguments including the executable at index zero. argv holds their character strings. The if statement exits early when the caller supplied no legs.
The for loop starts i at one, checks the upper bound before each pass and increments i afterwards. std::stod converts a string to a double. The += operator adds to the existing total. std::cout writes to standard output. Returning zero signals success to the shell.
> Run with arguments 30 and 60. The accumulator goes from 0 to 20 to 60. Replacing 1.5 with integer arithmetic such as 3/2 would first truncate the result to 1. This small example assumes valid positive numbers. The downloadable version also validates them.
~ Save as legs.cpp in a fresh folder. Run c++ -std=c++17 -Wall -Wextra -g legs.cpp -o legs then ./legs 30 60. Change the speed to 2 and rebuild. | The -o flag names the output. | -g adds debugger information and the two warning flags request diagnostics. | First 60 s, then 45 s. Use ./ to select the local file. | If the answer is unchanged, check the compiler exit status before running an older executable.
? Why start at index one? | Index zero contains the invocation name | Arrays start at one | The last argument is empty | Arrays start at zero. The first element identifies the executable.
! At 1.5 m/s how many seconds does 75 m take? | 50 | Time is distance divided by speed.
= Convert inputs, initialise the state, keep the loop within bounds and check the exit status.

## objects 2 nav cpp | Functions, classes and debugging
+ Separate a calculation from a vehicle model and step through a fault.
A function gives an operation a name and a contract. A class groups related operations and state. An object is one instance. A survey boat and a transit boat can supply different speeds to the same time calculation.
@ cpp | class Vehicle {\npublic:\n  virtual double speed() const { return 2.0; }\n  virtual ~Vehicle() = default;\n};\nclass Surveyor : public Vehicle {\npublic:\n  double speed() const override { return 1.5; }\n};\ndouble seconds(double metres, const Vehicle& boat) {\n  return metres / boat.speed();\n}
Public members can be called by the calculation. A derived Surveyor inherits the Vehicle interface. The virtual function allows dispatch to the particular object at run time. override asks the compiler to catch signature mistakes. The virtual destructor supports cleanup through a base pointer. Passing a const reference avoids a copy and prevents this function changing the boat.
: Surveyor instance | Vehicle reference | speed returns 1.5
> For 90 m the base class gives 45 seconds. With the derived object it gives 60 seconds. Passing the base object by value could discard the derived part. That bug is called slicing.
@ bash | c++ -std=c++17 -g -Wall -Wextra route.cpp -o route\n./route 30 60\n./route 20bad\necho $?
Compile the kit source with debug information. The second invocation prints 60 s. The third deliberately supplies a suffix. The program checks how much text the conversion consumed. echo displays its status, 2 for rejected input.
~ Try lldb ./route on macOS. Type breakpoint set --name seconds then run 30 60 and frame variable metres. On Linux use gdb ./route, break seconds, run 30 60 and print metres. | Stop at function entry. | Type continue to reach the second call. | Inspect 30 then 60. Move the class declarations into a header, include that header and verify the result again. | An optimised build may hide locals. Rebuild with -O0 -g. A header declares the contract. Compile and link each implementation file once.
? What preserves the specialised speed through the base interface? | A virtual call on a reference | A larger integer | Copying only the base part | Dynamic dispatch selects the override on the actual object. Slicing loses it.
! Which C++ keyword asks the compiler to verify a replacement virtual method? | override | A spelling or parameter mismatch then becomes a compiler error.
= Use a small function with explicit units and test the same call on two different objects.

## l3 3 db alpha | A vehicle made of processes
+ Trace a sensor update through the Mission Oriented Operating Suite, or MOOS.
Think of an onboard switchboard. Each running program connects as a client to a central process called MOOSDB. Together they form a community. Publishing sends a named value. Subscribing asks for mail when that name changes. This is inter-process communication, the exchange of data between running programs.
: NAV_SPEED | MOOSDB | SpeedCheck
A navigation sensor publishes speed. A controller, a logger and a display can subscribe independently. A process can publish and subscribe at once. Like a message broker, the server separates producers from consumers. A subscriber still needs an agreed name, unit, type and time convention.
### State and history
The database keeps the latest state of a variable. Mail can arrive in batches. A slow observer may miss intermediate changes. A dedicated logger is needed to reconstruct a complete trial. The core suite handles messaging. The IvP extensions include autonomy, simulation and viewing tools.
> At 12 s the speed is 2 m/s. At 14 s the sensor disconnects. At 20 s an unchanged value of 2 may still be visible. Its age is 8 seconds. Treat it as unknown if the mission permits at most 3 seconds.
~ Publish two speeds in the message simulator, disable the source and try another post. Compare the last successful time with the simulator clock. | Follow the arrows from the source. | An offline source cannot update its variable. | The history stops growing while time advances. Restore the source before testing the subscriber. | When a display goes quiet, check the community, source timestamp and subscription separately.
? How should you reconstruct the entire turn? | Record timestamped posts | Query only the final heading | Restart the DB | A log preserves changes. The last value loses the path and a restart removes live state.
! A message was collected at 21 s and read at 29 s. Give its age in seconds. | 8 | Subtract collection time from the current time on a shared clock.
= Separate the process that measures from the ones that decide, display and record.
