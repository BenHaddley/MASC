// Module 1, Practical tools and workflow. Work in a practice terminal with its own files.
// The compiler is real. git, cmake and the small commands are imitations, and every lesson says so on screen.
import type { CoreLesson } from '../lessons.ts'
import type { Check } from '../report.ts'
import { changes, HOME, repoAt, state, type Entry, type Shell, type Tree } from '../shell.ts'
const check = (name: string, ok: boolean, detail: string, advice: string): Check => ({ name, ok, detail, advice })
const first = (t: string) => t.trim().split('\n')[0] || 'nothing printed'
const ran = (s: Shell, test: (e: Entry) => boolean) => s.log.find(test)
/** A dive log. Every n-th depth line and every m-th battery line is a warning. */
function dive(count: number, deep: number, low: number) {
  const rows: string[] = []
  for (let i = 0; i < count; i++) {
    const time = `${String(Math.floor(i / 6)).padStart(2, '0')}:${i % 6}0`
    const depth = (12 + 9 * Math.sin(i / 5)).toFixed(1)
    rows.push(i % 3 === 2 ? `${time} battery ${98 - i} % ${i % low === 2 ? 'WARN' : 'ok'}` : `${time} depth ${depth} m ${i % deep === 0 ? 'WARN' : 'ok'}`)
  }
  return rows.join('\n') + '\n'
}
const warned = (log: string) => log.split('\n').filter((l) => l.includes('depth') && l.includes('WARN')).length
const steer = (gain: string, sign = 'commanded - measured') => `#include <algorithm>

// Heading error in degrees to a rudder command from -1 to 1.
double rudder(double commanded, double measured) {
  double gain = ${gain};
  return std::clamp(gain * (${sign}), -1.0, 1.0);
}
`
const bench = `#include <cmath>
#include <cstdio>

double rudder(double commanded, double measured);

// The same test every time: start 40 degrees off and steer for 30 seconds.
int main() {
  double heading = 50, rate = 0, fin = 0, most = 50;
  for (int i = 0; i < 600; i++) {
    fin += 0.05 * (rudder(90, heading) - fin) / 0.18;
    rate += 0.05 * (42 * fin - rate) / 0.78;
    heading += 0.05 * rate;
    if (heading > most) most = heading;
  }
  bool ok = std::abs(heading - 90) < 2 && most < 105;
  std::printf("%s final heading %.1f, highest %.1f\\n", ok ? "PASS" : "FAIL", heading, most);
  return ok ? 0 : 1;
}
`
const range = `#include <cmath>
#include "range.hpp"

double distanceTo(double east, double north) {
  return std::hypot(east, north);
}
`
const mission = (vehicle: string, site: string) => `vehicle = ${vehicle}\nsite = ${site}\nmax_depth = 20\nlegs = 6\n`
const lists = (t: Tree) => Object.keys(t).sort().join(', ') || 'no files'
export const tools: CoreLesson[] = [
  {
    id: 'l1',
    will: 'You’ll check which development tools are installed, then compile and run your first program.',
    matters: 'This matters because half an hour spent on a missing tool looks exactly like half an hour spent on a bug.',
    minutes: '10–15',
    needs: ['f1'],
    success: 'You have a written record of five tools, and a program that ran.',
    watch: 'What are the two things you need before you can write C++?',
    after: 'The video installs an editor on a PC. Here both tools are already in the page.',
    explain: [
      'You write source code in a text editor. A compiler translates it into instructions a machine can run. VS Code is an editor. GCC and Clang are compilers.',
      'The terminal beside this text is for practice. It has its own small set of files and cannot touch your computer. The compiler in it is the real Clang. The small commands, git and cmake are imitations made for this course, and they behave like the real ones for everything you do here.',
      'To find out whether a tool is there, type `which c++`. If it is installed you get its location. If not, you get “not found”. Most tools also answer `--version`.',
      'Write down what you find. When something fails later, the first question is always which tools and which versions, so a text file with the answer saves time.',
      'For your own computer, install VS Code with GCC on Linux, or Apple’s command line tools on a Mac. Everything you learn here uses the same commands.',
    ],
    predict: {
      ask: 'You type `gdb` and the terminal says “command not found”. What does that tell you?',
      choices: [
        { text: 'Your program has a bug', why: 'The terminal never got as far as your program. It could not find the tool.' },
        { text: 'That tool is not installed here', right: true, why: 'Yes. Note it down, then either install it or work without it.' },
        { text: 'The compiler is broken', why: 'gdb is a separate tool, a debugger. The compiler can be fine without it.' },
      ],
    },
    steps: [
      'Type `c++ --version` and press Enter. Read the first line.',
      'Use `which` on each of these: `c++`, `git`, `cmake`, `python3` and `gdb`.',
      'Record all five in `toolchain.txt`, one line each, as the tool and then yes or no. For example, `echo c++ yes >> toolchain.txt` adds a line.',
      'Build the program with `c++ hello.cpp -o hello` and run it with `./hello`. Then submit.',
    ],
    hints: [
      'One arrow, `>`, replaces a file. Two arrows, `>>`, add to the end of it.',
      'You can also type `edit toolchain.txt` and write all five lines there.',
      'c++, git and cmake are here. python3 and gdb are not. Each line looks like `gdb no`.',
    ],
    cause: { text: 'If the record is wrong, run `which` again for that tool and copy what you see. For why Nautilus needs code at all, go back to', lesson: 'f1' },
    gained: 'You have a working toolchain and a record of it. Everything you write for Nautilus starts here.',
    task: {
      kind: 'shell',
      cwd: HOME,
      files: { [HOME + '/hello.cpp']: '#include <cstdio>\n\nint main() {\n  std::printf("Nautilus toolchain ready\\n");\n  return 0;\n}\n' },
      judge: async (s, go) => {
        const text = String(s.tree[HOME + '/toolchain.txt'] ?? '').toLowerCase().split('\n').map((l) => l.trim().split(/[\s:=,]+/))
        const list: Check[] = [check('You asked the compiler for its version', !!ran(s, (e) => /^(c|g|clang)\+\+ --version/.test(e.line) && !e.code), s.log.length + ' commands so far', 'Type c++ --version.')]
        for (const t of ['c++', 'git', 'cmake', 'python3', 'gdb']) {
          const there = (await go('which ' + t)).code === 0
          const said = text.filter(([a]) => a === t).at(-1)?.[1]
          list.push(check('Record for ' + t, said === (there ? 'yes' : 'no'), said ? `you wrote ${said}` : 'not in toolchain.txt', `Type which ${t}, then add a line with ${t} and yes or no.`))
        }
        const r = await go(`cd ${HOME} && ./hello`)
        list.push(check('Your program runs', r.code === 0 && r.out.includes('Nautilus toolchain ready'), first(r.out), 'Build it with c++ hello.cpp -o hello, then run ./hello.'))
        return list
      },
      worked: ['c++ --version', 'which python3', 'echo c++ yes > toolchain.txt', 'echo git yes >> toolchain.txt', 'echo cmake yes >> toolchain.txt', 'echo python3 no >> toolchain.txt', 'echo gdb no >> toolchain.txt', 'c++ hello.cpp -o hello', './hello'],
    },
  },
  {
    id: 'f5',
    will: 'You’ll find the right mission file, then make the first Git snapshot of it.',
    matters: 'This matters because you need to know which file the vehicle will really use, and how to get today’s version back.',
    minutes: '10–15',
    needs: ['l1'],
    success: 'You have printed the folder’s full path, and the mission for MASC-01 is in its first commit.',
    watch: 'Which command tells you where you are, and which one moves you?',
    after: 'Use pwd to check your starting point, ls to see the choices and cd to enter the missions folder. Then check the full path again before you change the file.',
    explain: [
      'A terminal is always in one folder, called the working directory. `pwd` prints its full path. `ls` lists what is in it. `cd name` goes into a folder, and `cd ..` goes back up one.',
      'A full path starts with `/` and works from anywhere. `/home/student/missions` is one. A path without the first `/` starts from where you are now.',
      '`cat file` prints a file, which is the quickest way to check you have the right one. Two files can share a name and still be for different vehicles.',
      'Git records the history of a folder. `git init` starts a repository in the folder you are in. `git add file` chooses what goes into the next snapshot. `git commit -m "message"` saves the snapshot. A snapshot is called a commit, and it gets a short ID.',
      'Start the repository in the folder that holds the mission. If you start it higher up, Git watches everything below, including other people’s work.',
      'The git in this page is an imitation with the same commands and the same rules. Nothing leaves the page.',
    ],
    predict: {
      ask: 'You are in `/home/student/missions` and type `git init`. Which files can this repository record?',
      choices: [
        { text: 'Only files in that one folder', why: 'A repository covers its folder and every folder inside it.' },
        { text: 'Everything in missions and the folders inside it', right: true, why: 'Yes. That is why you go into the right folder first.' },
        { text: 'Every file on the computer', why: 'It stops at the folder where you started it and never looks above.' },
      ],
    },
    steps: [
      'Type `pwd`, then `ls`. Go into `missions` and look around.',
      'Two folders have a `mission.cfg`. Find the one for vehicle MASC-01.',
      'Go into that folder and type `pwd`.',
      'Start a repository there, add `mission.cfg` and commit it with a message. Then submit.',
    ],
    hints: [
      '`find . -name mission.cfg` lists every file with that name below where you are.',
      '`cat harbour/mission.cfg` prints a file without going into its folder. Look at the vehicle line.',
      'In the right folder: `git init`, then `git add mission.cfg`, then `git commit -m "First harbour mission"`.',
    ],
    cause: { text: 'If the repository is in the wrong place, go into the right folder and run git init there. For the terminal basics, go back to', lesson: 'l1' },
    gained: 'Nautilus’s mission now has a history, so no change to it can be lost.',
    task: {
      kind: 'shell',
      cwd: HOME,
      files: {
        [HOME + '/readme.txt']: 'Missions are in the missions folder. Nautilus is vehicle MASC-01.\n',
        [HOME + '/missions/archive/mission.cfg']: mission('MASC-07', 'Lake test'),
        [HOME + '/missions/harbour/mission.cfg']: mission('MASC-01', 'Harbour survey'),
        [HOME + '/missions/harbour/notes.txt']: 'Tide turns at 14:20.\n',
      },
      judge: async (s) => {
        const dir = HOME + '/missions/harbour'
        const r = repoAt(s, dir)
        const c = r?.commits[0]
        return [
          check('You printed the folder’s path', !!ran(s, (e) => e.line.startsWith('pwd') && e.out === dir), s.cwd, 'Go into the folder that holds the MASC-01 mission and type pwd.'),
          check('The repository is in the right folder', r?.root === dir, r ? r.root : 'no repository there yet', 'Run git init inside the folder that holds the MASC-01 mission, not above it.'),
          check('The mission is in the first commit', !!c && 'mission.cfg' in c.files, c ? lists(c.files) : 'no commits', 'Use git add mission.cfg, then git commit -m with a message.'),
          check('The mission itself is unchanged', s.tree[dir + '/mission.cfg'] === mission('MASC-01', 'Harbour survey') && (!c || c.files['mission.cfg'] === undefined || c.files['mission.cfg'] === mission('MASC-01', 'Harbour survey')), 'compared with the file you were given', 'This lesson only records the file. Put it back as it was.'),
        ]
      },
      worked: ['cd missions', 'find . -name mission.cfg', 'cat harbour/mission.cfg', 'cd harbour', 'pwd', 'git init', 'git add mission.cfg', 'git commit -m "First harbour mission"'],
    },
  },
  {
    id: 'masc-013',
    will: 'You’ll count the depth warnings in a dive log with one line.',
    matters: 'This matters because a real dive writes thousands of lines, and you need the answer before the next launch.',
    minutes: '10–15',
    needs: ['f5'],
    success: 'Your line prints only the number of depth warnings, and still works on another log.',
    watch: 'The command is spelt grep. Which lines appear when you give it a filename directly, and which appear when you pipe in the same file?',
    after: 'Both commands print four matching lines. Try the same comparison with grep WARN dive.log and cat dive.log | grep WARN. A pipe becomes useful when the next command has a different job. Add | wc -l to count matching lines.',
    explain: [
      '`grep word file` prints only the lines that contain the word. Capital letters count, so WARN and warn are different.',
      'A pipe, `|`, sends the output of one command into the next. `grep WARN dive.log | wc -l` finds the lines and then counts them. `wc -l` means word count, lines only.',
      'You can add more stages. Each one sees only what the stage before let through, so two greps in a row keep the lines that have both words. It works like filters in a receiver chain. Each stage passes part of the signal on. The difference is that these stages handle whole lines and never distort them.',
      'Watch what you are counting. This log has depth and battery readings, and both can say WARN. Counting every WARN gives a number that looks sensible and is wrong.',
      'Look at a few lines first with `head dive.log`. It shows the first 10.',
    ],
    predict: {
      ask: 'What does `grep WARN dive.log | wc -l` count in this log?',
      choices: [
        { text: 'Depth warnings', why: 'It has no way to know you mean depth. Battery warnings contain WARN too.' },
        { text: 'Every warning, depth and battery', right: true, why: 'Yes. You need one more filter.' },
        { text: 'Every line in the log', why: 'The grep has already removed the lines without WARN.' },
      ],
    },
    steps: [
      'Type `head dive.log` and read the shape of the lines.',
      'Count every warning with `grep WARN dive.log | wc -l`.',
      'Add a stage so only depth warnings are counted.',
      'Submit. Your last counting line is run again on a second log.',
    ],
    hints: [
      'A depth warning has two words on the same line. One grep finds each.',
      'Put the second grep between the first one and the count.',
      '`grep WARN dive.log | grep depth | wc -l`',
    ],
    cause: { text: 'If the count is too high, battery warnings are getting through. To find the right file first, go back to', lesson: 'f5' },
    gained: 'You can now answer a question about any Nautilus log in a few seconds.',
    task: {
      kind: 'shell',
      cwd: HOME + '/logs',
      files: { [HOME + '/logs/dive.log']: dive(90, 7, 5) },
      judge: async (s, go) => {
        const mine = s.log.filter((e) => e.line.includes('dive.log') && /^\d+$/.test(e.out.trim())).at(-1)
        const want = warned(dive(90, 7, 5))
        const list = [
          check('A line that prints one number', !!mine, mine ? mine.line : 'not found', 'End your line with | wc -l so it prints only the count.'),
          check('The number of depth warnings', Number(mine?.out) === want, mine ? `${mine.out} counted` : 'no count', Number(mine?.out) > want ? 'Too many. Battery warnings are being counted as well.' : 'Count the lines that have both depth and WARN.'),
        ]
        const other = dive(140, 4, 4)
        s.tree[HOME + '/logs/dive.log'] = other
        s.cwd = mine?.at ?? s.cwd
        const again = mine ? await go(mine.line) : undefined
        list.push(check('The same line on a second log', Number(again?.out) === warned(other), again ? `${again.out} counted, ${warned(other)} are there` : 'not run', 'The line has to search the file each time. A typed number does not change with the log.'))
        return list
      },
      worked: ['head dive.log', 'grep WARN dive.log | wc -l', 'grep WARN dive.log | grep depth | wc -l'],
    },
  },
  {
    id: 'masc-014',
    will: 'You’ll repair a path in a configuration file so it works on any computer.',
    matters: 'This matters because Nautilus’s computer does not have your home folder, and a path that only works on yours will fail on the boat.',
    minutes: '10–15',
    needs: ['f5'],
    success: 'Every file in the configuration is found, including after the whole project is moved.',
    watch: 'Which symbol marks the root of the tree? Where in that tree is the shell now?',
    after: 'A path starting with a slash begins at the root. A relative path begins at the directory used by the program. Each pair of dots takes you up one level.',
    explain: [
      'An absolute path starts at the top, with `/`. A relative path starts from some folder, and `..` means the folder above.',
      'Always ask, relative to what? A command uses the folder you are in. A configuration file usually uses the folder the file itself is in. This project follows that second rule.',
      'The project looks like this. `course/config/nautilus.cfg` is the configuration, and `course/data/harbour.csv` is the route. From `config`, the route is up one folder and then down into `data`.',
      'The file currently says `data/harbour.csv`. That means `course/config/data/harbour.csv`, and there is no such folder.',
      'You could repair it with an absolute path, and it would work here. Then someone copies the project to the vehicle, where `/home/student` does not exist, and it breaks. A relative path moves with the project.',
      '`resolve-config` is a small checker made for this lesson. It prints each setting with its full path and says whether the file is there.',
    ],
    predict: {
      ask: 'The configuration is in `course/config`. Which path reaches `course/data/harbour.csv`, wherever the project is?',
      choices: [
        { text: '`/home/student/course/data/harbour.csv`', why: 'It works here and nowhere else. The vehicle has no /home/student.' },
        { text: '`../data/harbour.csv`', right: true, why: 'Yes. Up out of config, then into data.' },
        { text: '`./data/harbour.csv`', why: 'One dot means the same folder. That looks inside config.' },
      ],
    },
    steps: [
      'Type `resolve-config config/nautilus.cfg` and see which file is missing.',
      'Type `edit config/nautilus.cfg`, fix the path and run the check again.',
      'Submit. The project is then copied to another computer’s folder and checked there.',
    ],
    hints: [
      'The full path it printed shows where it looked. Compare it with where the file really is.',
      'Start from the config folder. You have to go up before you can go down.',
      'The line should be `waypoints = ../data/harbour.csv`.',
    ],
    cause: { text: 'If it works here but not after the move, the path still starts with a slash. For moving between folders, go back to', lesson: 'f5' },
    gained: 'Nautilus can now load its route from the same project you tested.',
    task: {
      kind: 'shell',
      cwd: HOME + '/course',
      files: {
        [HOME + '/course/config/nautilus.cfg']: 'vehicle = MASC-01\nwaypoints = data/harbour.csv\nlog = ../logs/dive.log\n',
        [HOME + '/course/data/harbour.csv']: 'east,north\n0,0\n60,0\n60,20\n0,20\n',
        [HOME + '/course/logs/dive.log']: '00:00 depth 0.0 m ok\n',
      },
      judge: async (s, go) => {
        const looked = !!ran(s, (e) => e.line.startsWith('resolve-config') && e.code === 0)
        const count = s.log.length + ' commands so far'
        const here = await go(`resolve-config ${HOME}/course/config/nautilus.cfg`)
        const way = (t: string) => t.split('\n').find((l) => l.startsWith('waypoints')) ?? 'no waypoints line'
        for (const [p, v] of Object.entries(s.tree)) if (p.startsWith(HOME + '/course')) s.tree['/opt/nautilus' + p.slice(HOME.length)] = v
        for (const p of Object.keys(s.tree)) if (p.startsWith(HOME)) delete s.tree[p]
        s.cwd = '/opt'
        const moved = await go('resolve-config /opt/nautilus/course/config/nautilus.cfg')
        return [
          check('The route is found', /waypoints .*harbour\.csv {2}found/.test(here.out), way(here.out), 'The path starts from the config folder. Go up with .. first.'),
          check('The log is still found', /log .*dive\.log {2}found/.test(here.out), here.out.split('\n').find((l) => l.startsWith('log')) ?? 'no log line', 'That line was already right. Put it back to ../logs/dive.log.'),
          check('It works after the project moves', moved.code === 0 && /waypoints .*found/.test(moved.out), way(moved.out), 'Use a path without a / at the start, so it moves with the project.'),
          check('You checked the result yourself', looked, count, 'Run resolve-config again after your change, and read where each path leads.'),
        ]
      },
      worked: ['resolve-config config/nautilus.cfg', 'edit config/nautilus.cfg', { file: HOME + '/course/config/nautilus.cfg', text: 'vehicle = MASC-01\nwaypoints = ../data/harbour.csv\nlog = ../logs/dive.log\n' }, 'resolve-config config/nautilus.cfg'],
    },
  },
  {
    id: 'masc-015',
    will: 'You’ll change a controller’s gain, read the difference and commit it.',
    matters: 'This matters because when Nautilus steers badly tomorrow, you’ll want to see exactly what changed today.',
    minutes: '10–15',
    needs: ['f5'],
    success: 'Your commit holds one changed line, and the earlier version is still in the history.',
    watch: 'Which command selects files for a snapshot, and which command saves the snapshot?',
    after: 'A clean working directory tells you the staged version is recorded and the files agree with it. Inspect the gain change before staging so you can explain the difference after a dive.',
    explain: [
      'A gain is a number in the controller. It says how hard to push the rudder for each degree of error. You’ll meet it properly later. Here it is one number to change.',
      '`git diff` compares your files with what you last added or committed. Lines starting with − were removed and lines starting with + were added. A changed line shows up as both.',
      'Read the diff before every commit. If it shows a line you did not mean to touch, you have caught it early.',
      '`git add controller.cpp` stages the current contents of that file for a snapshot. If you edit it again, stage it again. Then `git commit -m "message"` records the staged snapshot. Say why you changed the gain in the message.',
      '`git log --oneline` lists the commits, newest first. `git diff older newer` compares two of them by ID. Put the older first and + means added since then. Reverse their order and the signs swap.',
      'This repository is for practice and exists only in this page. Your course and its real repository cannot be changed from here.',
    ],
    predict: {
      ask: 'You change `gain = 0.02` to `gain = 0.03` and type `git diff`. What do you see for that line?',
      choices: [
        { text: 'One line, marked as changed', why: 'Git has no mark for changed. It works with lines removed and lines added.' },
        { text: 'The old line with − and the new line with +', right: true, why: 'Yes. A change is one line out and one line in.' },
        { text: 'Only the new line', why: 'You would not be able to tell what it was before.' },
      ],
    },
    steps: [
      'Type `git log --oneline`, then `cat controller.cpp`.',
      'Type `edit controller.cpp` and change the gain from 0.02 to 0.03. Change nothing else.',
      'Type `git diff` and read it.',
      'Add the file, commit it with a message, and submit.',
    ],
    hints: [
      'If `git diff` prints nothing, the file has not changed, or you have already added it.',
      'After `git add`, use `git diff --staged` to see what is about to be committed.',
      '`git add controller.cpp`, then `git commit -m "Raise heading gain to turn faster"`.',
    ],
    cause: { text: 'If Git says nothing is staged, you missed git add. For how a commit is made, go back to', lesson: 'f5' },
    gained: 'Every change to Nautilus’s controller can now be explained and undone.',
    task: {
      kind: 'shell',
      cwd: HOME + '/practice',
      files: { [HOME + '/practice/controller.cpp']: steer('0.02') },
      before: ['git init', 'git add controller.cpp', 'git commit -m "Heading controller"'],
      judge: async (s, go) => {
        const dir = HOME + '/practice'
        const r = repoAt(s, dir)
        const [a, b] = [r?.commits[0], r?.commits.at(-1)]
        const more = !!r && r.commits.length > 1
        const moved = more ? changes(String(a!.files['controller.cpp']), String(b!.files['controller.cpp'] ?? '')).filter(([k]) => k !== ' ') : []
        const st = r ? state(s, r) : undefined
        // The gain is measured by building the committed file, whatever the line looks like.
        s.tree[dir + '/controller.cpp'] = more ? b!.files['controller.cpp'] ?? '' : s.tree[dir + '/controller.cpp']
        s.tree[dir + '/ask.cpp'] = '#include <cstdio>\ndouble rudder(double, double);\nint main() { std::printf("%.3f", rudder(90, 80)); }\n'
        const out = await go(`cd ${dir} && c++ controller.cpp ask.cpp -o ask && ./ask`)
        return [
          check('The first version is still there', a?.files['controller.cpp'] === steer('0.02'), r ? r.commits.length + ' commits' : 'no repository', 'The history must keep the first commit. Press Start again if you deleted it.'),
          check('A second commit', more, more ? b!.message : 'only the first one', 'Edit the gain, then git add and git commit.'),
          check('The committed gain is 0.03', more && Math.abs(Number(out.out) - 0.3) < 1e-6, out.code ? first(out.out) : `a 10° error gives ${out.out}`, 'With a gain of 0.03, a 10° error gives a command of 0.3.'),
          check('Only the gain line changed', moved.length === 2 && lists(b!.files) === 'controller.cpp', more ? `${moved.length} lines in the diff` : 'nothing to compare', 'The diff should show one line out and one line in. Undo anything else.'),
          check('You read the diff', !!ran(s, (e) => /^git (diff|show)/.test(e.line) && /^\+ /m.test(e.out)), s.log.length + ' commands so far', 'Type git diff after editing, or git show after committing.'),
          check('Nothing left uncommitted', !!st && !st.staged.length && !st.changed.length, st ? [...st.staged, ...st.changed].join(', ') || 'clean' : 'no repository', 'Run git status. Add and commit what it lists.'),
        ]
      },
      worked: ['git log --oneline', 'edit controller.cpp', { file: HOME + '/practice/controller.cpp', text: steer('0.03') }, 'git diff', 'git add controller.cpp', 'git commit -m "Raise heading gain to turn faster"'],
    },
  },
  {
    id: 'bench',
    will: 'You’ll meet the two errors that stop a build, and fix each one where it belongs.',
    matters: 'This matters because a missing header and a missing function have different causes, and the wrong fix wastes an afternoon.',
    minutes: '10–15',
    needs: ['l1'],
    success: 'You have seen both errors on their own, and the program prints a 50 m range.',
    watch: 'What does the compiler make with `-c`, and which step joins the pieces together?',
    after: 'The video uses GCC on Linux. You’ll use Clang, and its messages are worded a little differently.',
    explain: [
      'Building a C++ program happens in two stages. First the compiler turns each `.cpp` file into an object file, `.o`. It does this one file at a time and knows nothing about the others. Then the linker joins the object files into one program.',
      'A header, such as `range.hpp`, tells the compiler that a function exists and how to call it. The function’s body is in another file. That is enough to compile. It is like having a frequency and a callsign. You can set up the call, and only find out at link time whether anyone is there.',
      '“File not found” comes from the compiler. An `#include` names a header it cannot find. Check the spelling and the folder.',
      '“Undefined symbol” comes from the linker. Everything compiled, and then no object file had the body of a function. Check that every `.cpp` file is on the command line.',
      '`c++ -c main.cpp` stops after the first stage. It is a quick way to find out which stage is failing.',
    ],
    predict: {
      ask: '`main.cpp` compiles with `-c`. Then `c++ main.cpp -o check` says undefined symbol distanceTo. What is missing?',
      choices: [
        { text: 'The #include line', why: 'Without it, main.cpp would not compile. It did.' },
        { text: 'The file with the body of distanceTo', right: true, why: 'Yes. Add range.cpp to the command so the linker can find it.' },
        { text: 'The compiler', why: 'It ran and finished its part. The message comes from the linker.' },
      ],
    },
    steps: [
      'Type `c++ -c main.cpp` and read the error. Which stage is this?',
      'Fix the line in `main.cpp`, then run the same command again.',
      'Type `c++ main.cpp -o check`. This is a different error.',
      'Build it properly, run `./check`, then submit.',
    ],
    hints: [
      'Compare the name in the #include with what `ls` shows.',
      'The include should be `range.hpp`. For the second error, count the .cpp files and see how many you gave the compiler.',
      '`c++ main.cpp range.cpp -o check`, then `./check`.',
    ],
    cause: { text: 'If you are not sure which stage failed, run it with -c first. For the compiler command itself, go back to', lesson: 'l1' },
    gained: 'You can now build Nautilus’s code from several files and read what goes wrong.',
    task: {
      kind: 'shell',
      cwd: HOME + '/bench',
      files: {
        [HOME + '/bench/main.cpp']: '#include <cstdio>\n#include "ranges.hpp"\n\nint main() {\n  std::printf("Range %.0f m\\n", distanceTo(30, 40));\n  return 0;\n}\n',
        [HOME + '/bench/range.hpp']: '#pragma once\n\n// Straight-line range in metres.\ndouble distanceTo(double east, double north);\n',
        [HOME + '/bench/range.cpp']: range,
      },
      judge: async (s, go) => {
        const missing = ran(s, (e) => /file not found|No such file/.test(e.out) && /\+\+/.test(e.line))
        const undefined_ = ran(s, (e) => /undefined (symbol|reference)/i.test(e.out))
        const mine = ran(s, (e) => e.line.includes('./') && /Range 50 m/.test(e.out))
        s.tree[HOME + '/bench/range.hpp'] = '#pragma once\ndouble distanceTo(double east, double north);\n'
        s.tree[HOME + '/bench/range.cpp'] = range
        const one = await go(`cd ${HOME}/bench && c++ -c main.cpp`)
        const all = await go('c++ main.cpp range.cpp -o fresh && ./fresh')
        return [
          check('You saw the compiler’s error', !!missing, missing ? missing.line : 'not seen yet', 'Type c++ -c main.cpp before you fix it. Press Start again if you have already fixed it.'),
          check('You saw the linker’s error', !!undefined_, undefined_ ? undefined_.line : 'not seen yet', 'Once main.cpp compiles, type c++ main.cpp -o check, without range.cpp.'),
          check('main.cpp compiles by itself', one.code === 0, one.code ? first(one.out) : 'main.o made', 'The #include has to name a header that exists. Look at ls.'),
          check('Both files link', all.code === 0 && all.out.includes('Range 50 m'), first(all.out), 'Keep the call to distanceTo in main.cpp, and leave range.cpp as it was.'),
          check('You ran your own build', !!mine, mine ? first(mine.out) : 'not run yet', 'Type c++ main.cpp range.cpp -o check, then ./check.'),
        ]
      },
      worked: ['c++ -c main.cpp', { file: HOME + '/bench/main.cpp', text: '#include <cstdio>\n#include "range.hpp"\n\nint main() {\n  std::printf("Range %.0f m\\n", distanceTo(30, 40));\n  return 0;\n}\n' }, 'c++ -c main.cpp', 'c++ main.cpp -o check', 'c++ main.cpp range.cpp -o check', './check'],
    },
  },
  {
    id: 'masc-017',
    will: 'You’ll describe a small project to CMake, build it and find the program it made.',
    matters: 'This matters because Nautilus’s code has many files, and nobody should have to remember the command that builds them.',
    minutes: '10–15',
    needs: ['bench'],
    success: 'A build from nothing makes one program called nautilus, and it runs.',
    watch: 'What does CMake generate? Which command lists the generators installed on this machine?',
    after: 'CMake reads the project description and generates instructions for another tool to build the program. Find the target name in add_executable and check the list of source files before you run the build.',
    explain: [
      'CMake reads a file called `CMakeLists.txt` and works out the compiler commands for you. You say what the program is made of. It decides how to build it.',
      'Three lines are enough here. `project(nautilus CXX)` names the project. `add_executable(nautilus src/main.cpp src/range.cpp)` names the program, then lists its source files. `target_include_directories(nautilus PRIVATE include)` says where the headers are.',
      'There are two steps. `cmake -S . -B build` reads the file in this folder and sets up a folder called `build`. `cmake --build build` runs the compiler. After you change a source file, only the second step is needed.',
      'Everything that gets made goes into `build`. Your own folders stay clean, and you can delete `build` at any time and make it again. That also means the program is in `build`, not where you are standing.',
      'The cmake here is an imitation that understands these lines and a few more. The compiler it runs is real.',
    ],
    predict: {
      ask: 'You run both steps from the project folder. Where is the program?',
      choices: [
        { text: '`./nautilus`', why: 'The project folder holds only what you wrote. CMake keeps its results apart.' },
        { text: '`./build/nautilus`', right: true, why: 'Yes. -B build chose that folder.' },
        { text: '`./src/nautilus`', why: 'That folder holds the source. Nothing is built there.' },
      ],
    },
    steps: [
      'Type `cmake -S . -B build`, then `cmake --build build`. Read what it says about your project.',
      'Look at the files with `ls src include`. Then `edit CMakeLists.txt` and add the two missing lines.',
      'Run both steps again and find the program.',
      'Run it, then submit. It is built once more from an empty build folder.',
    ],
    hints: [
      'CMake only builds what an add_executable line asks for.',
      'Both .cpp files belong in add_executable. Paths start from the folder with CMakeLists.txt.',
      '`add_executable(nautilus src/main.cpp src/range.cpp)` and then `target_include_directories(nautilus PRIVATE include)`.',
    ],
    cause: { text: 'If you see “file not found” or “undefined symbol”, it is the same pair of errors as before. Go back to', lesson: 'bench' },
    gained: 'Anyone can now build Nautilus’s code with the same two commands.',
    task: {
      kind: 'shell',
      cwd: HOME + '/nautilus',
      files: {
        [HOME + '/nautilus/CMakeLists.txt']: 'cmake_minimum_required(VERSION 3.20)\nproject(nautilus CXX)\nset(CMAKE_CXX_STANDARD 17)\n\n# Name the program and its source files here.\n',
        [HOME + '/nautilus/src/main.cpp']: '#include <cstdio>\n#include "range.hpp"\n\nint main() {\n  std::printf("Nautilus is %.0f m from the waypoint\\n", distanceTo(60, 80));\n  return 0;\n}\n',
        [HOME + '/nautilus/src/range.cpp']: range,
        [HOME + '/nautilus/include/range.hpp']: '#pragma once\n\n// Straight-line range in metres.\ndouble distanceTo(double east, double north);\n',
      },
      judge: async (s, go) => {
        const mine = ran(s, (e) => e.line.includes('/nautilus') && e.out.includes('100 m from the waypoint'))
        await go(`cd ${HOME}/nautilus && rm -r -f build`)
        const a = await go('cmake -S . -B build')
        const b = a.code ? a : await go('cmake --build build')
        const c = await go('./build/nautilus')
        return [
          check('CMake accepts your file', a.code === 0, a.code ? a.out.split('\n').slice(0, 2).join(' ') : 'configured', 'Read the line number in the error, and check that line’s spelling and file names.'),
          check('It builds from an empty folder', b.code === 0 && b.out.includes('Built target'), b.code ? first(b.out.split('\n').find((l) => /error/i.test(l)) ?? b.out) : first(b.out.split('\n').at(-1)!), 'Both source files go in add_executable, and the include folder needs its own line.'),
          check('The program is called nautilus and runs', c.out.includes('Nautilus is 100 m'), first(c.out), 'The first word in add_executable is the program’s name.'),
          check('You found it and ran it yourself', !!mine, mine ? mine.line : 'not run yet', 'Look inside build with ls build, then run ./build/nautilus.'),
        ]
      },
      worked: ['cmake -S . -B build', 'cmake --build build', { file: HOME + '/nautilus/CMakeLists.txt', text: 'cmake_minimum_required(VERSION 3.20)\nproject(nautilus CXX)\nset(CMAKE_CXX_STANDARD 17)\n\nadd_executable(nautilus src/main.cpp src/range.cpp)\ntarget_include_directories(nautilus PRIVATE include)\n' }, 'cmake -S . -B build', 'cmake --build build', 'ls build', './build/nautilus'],
    },
  },
  {
    id: 'masc-018',
    will: 'You’ll take a broken controller back to a version that passed its test.',
    matters: 'This matters because on a boat with an hour of daylight left, going back to what worked beats repairing what did not.',
    minutes: '10–15',
    needs: ['masc-015', 'bench'],
    success: 'The same test fails before and passes after, and the history still shows what went wrong.',
    watch: 'What exactly does `git restore one.txt` put back?',
    after: 'The video goes back to the last commit. Here the last commit is broken too, so you’ll have to go one further.',
    explain: [
      '`git restore file` throws away changes you have not committed and puts back the last saved version. It cannot be undone, so look at `git diff` first.',
      'That helps only if the last commit was good. If it was not, pick an older one. `git log --oneline` lists them with their IDs, and `git restore --source ID file` copies the file from that commit into your folder.',
      'The history does not change when you do this. The bad commits stay, and you add a new commit that returns to the good version. Then anyone can see what was tried and why it was dropped.',
      'How do you know which version is good? Run the test. `test.cpp` starts Nautilus 40° off course and steers for 30 seconds. It passes if the heading ends within 2° and never swings past 105°.',
      'Use the same test before and after. If you change the test as well, a pass proves nothing.',
    ],
    predict: {
      ask: 'You have not committed today’s edits, and yesterday’s commit was already broken. What does plain `git restore controller.cpp` give you?',
      choices: [
        { text: 'The last version that worked', why: 'Git does not know which version worked. Only your test can tell you.' },
        { text: 'Yesterday’s broken version', right: true, why: 'Yes. It goes back to the last commit, good or bad.' },
        { text: 'An empty file', why: 'It copies the file from the last commit. Nothing is emptied.' },
      ],
    },
    steps: [
      'Build and run the test with `c++ controller.cpp test.cpp -o test && ./test`. Note the result.',
      'Type `git restore controller.cpp`, then build and run the same test again. Is it fixed?',
      'Find an older commit with `git log --oneline`, restore the controller from it, and test again.',
      'When it passes, add and commit the controller, then submit.',
    ],
    hints: [
      'The commit messages tell you which version passed.',
      'Copy the seven characters at the start of that line into the command, after --source.',
      '`git restore --source ID controller.cpp`, then build, run, `git add controller.cpp` and commit.',
    ],
    cause: { text: 'If the test still fails, you restored the wrong commit, or did not build again. For reading the history, go back to', lesson: 'masc-015' },
    gained: 'Whatever happens to Nautilus’s code, you can get back to a version that works.',
    task: {
      kind: 'shell',
      cwd: HOME + '/controller',
      files: { [HOME + '/controller/controller.cpp']: steer('0.02'), [HOME + '/controller/test.cpp']: bench, [HOME + '/controller/.gitignore']: 'test\na.out\n*.o\n' },
      before: [
        'git init',
        'git add .',
        'git commit -m "Heading controller, test passes"',
        { file: HOME + '/controller/controller.cpp', text: steer('0.30') },
        'git commit -am "Turn harder, not tested"',
        { file: HOME + '/controller/controller.cpp', text: steer('0.30', 'measured - commanded') },
      ],
      judge: async (s, go) => {
        const dir = HOME + '/controller'
        const r = repoAt(s, dir)
        const good = r?.commits[0]
        const fails = s.log.findIndex((e) => /^FAIL/m.test(e.out))
        const passes = s.log.map((e) => /^PASS/m.test(e.out)).lastIndexOf(true)
        const st = r ? state(s, r) : undefined
        const kept = !!r && r.commits.length > 2 && r.commits[1].message === 'Turn harder, not tested'
        s.tree[dir + '/test.cpp'] = bench
        const fresh = await go(`cd ${dir} && c++ controller.cpp test.cpp -o test && ./test`)
        return [
          check('You saw the test fail', fails >= 0, fails >= 0 ? s.log[fails].out.split('\n').find((l) => l.startsWith('FAIL'))! : 'not seen yet', 'Build and run the test before you restore anything.'),
          check('You saw it pass afterwards', passes > fails && fails >= 0, passes >= 0 ? s.log[passes].out.split('\n').find((l) => l.startsWith('PASS'))! : 'not seen yet', 'Build again after restoring. The old program does not change by itself.'),
          check('The original test passes now', fresh.code === 0 && fresh.out.includes('PASS'), first(fresh.out), 'Restore controller.cpp from the commit whose message says the test passed.'),
          check('It is the version that worked', !!good && s.tree[dir + '/controller.cpp'] === good.files['controller.cpp'], good ? `compared with ${good.id}` : 'no repository', 'Restore the file from that commit, and do not repair it by hand.'),
          check('The return is committed, and the history is complete', kept && !st!.staged.length && !st!.changed.length, r ? `${r.commits.length} commits` : 'no repository', 'Add and commit the restored controller. Keep the two earlier commits.'),
        ]
      },
      worked: [
        'c++ controller.cpp test.cpp -o test && ./test', 'git restore controller.cpp', 'c++ controller.cpp test.cpp -o test && ./test', 'git log --oneline',
        'git restore --source HEAD~1 controller.cpp', 'c++ controller.cpp test.cpp -o test && ./test', 'git add controller.cpp', 'git commit -m "Return to the gain that passed"',
      ],
    },
  },
]
