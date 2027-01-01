// Module 3, Python for marine data.
import type { CoreLesson } from '../lessons.ts'
const py = String.raw
export const data: CoreLesson[] = [
  {
    id: 'masc-039',
    will: 'You’ll print the latest temperature and its unit in Python.',
    matters: 'This matters because you’ll study Nautilus’s dives in Python, and every result needs a unit.',
    minutes: '5–10',
    needs: ['masc-020'],
    success: 'The line reads Temperature 14.6 C, and it changes when the reading changes.',
    watch: 'Which name stands for a number? What would change if the number changed?',
    after: 'Age names a stored value. Use a temperature variable where the reading belongs in your output so the next sample changes the report.',
    explain: [
      'C++ runs on the vehicle, where speed matters. Python is slower to run and quicker to write, so people use it to study the data afterwards.',
      'There is nothing to compile and no main. Python reads your file from the top and does each line as it goes. There are no semicolons. You do not give a type either. `reading = 14.6` makes a variable, and Python works out that it holds a number with a fraction.',
      'The = sign stores a value, as in C++. Storing again replaces the old one, so a variable always holds the latest reading.',
      'To mix words and values, put f before the opening quote and the variable names in curly braces. `f"Depth {depth} m"` prints the value of depth. Without the f, or without the braces, you get the letters themselves.',
      'Because there is no compile step, a misspelt name is only found when Python reaches that line.',
    ],
    predict: {
      ask: 'reading is 14.6. What does `print("Temperature reading")` show?',
      choices: [
        { text: 'Temperature 14.6', why: 'That needs the f and the braces. Without them Python prints the letters in the quotes.' },
        { text: 'Temperature reading', right: true, why: 'Yes. Everything inside plain quotes is printed as it stands.' },
        { text: 'An error', why: 'It is valid Python. It prints the wrong thing without complaining.' },
      ],
    },
    steps: [
      'Press Run. The line has the words but not the values.',
      'Put an f before the opening quote, then put reading and unit in curly braces.',
      'Change 14.6 to another number and run again. The printed line should follow it.',
      'Put 14.6 back and submit.',
    ],
    hints: [
      'Two things are missing from the print line. One goes before the quotes and one goes inside them.',
      'Each variable name needs its own pair of curly braces.',
      '`print(f"Temperature {reading} {unit}")`',
    ],
    cause: { text: 'If the value is right and the unit is missing, unit needs its own braces. For why units matter, go back to', lesson: 'masc-020' },
    gained: 'You can now read and report a Nautilus measurement in Python.',
    task: {
      kind: 'code',
      file: 'latest.py',
      starter: py`# Python runs these lines from the top.
unit = "C"
reading = 14.2
reading = 14.6   # the latest sample
print("Temperature reading unit")
`,
      solution: py`# Python runs these lines from the top.
unit = "C"
reading = 14.2
reading = 14.6   # the latest sample
print(f"Temperature {reading} {unit}")
`,
      harness: py`import ast
from check import *

out = printed(lambda: load('latest.py'))
print(out)
if submitting():
    check('Prints the latest reading', '14.6' in out, out, 'Put reading in curly braces and an f before the quotes.')
    check('Prints the unit', out.strip().endswith('C'), out, 'Put unit in curly braces after the reading.')
    check('Uses the full line', out.split() == ['Temperature', '14.6', 'C'], out, 'It should read Temperature 14.6 C.')
    # The same program with a different last sample. A typed-in answer would not follow it.
    with open('latest.py') as f:
        tree = ast.parse(f.read())
    stores = [n for n in tree.body if isinstance(n, ast.Assign) and getattr(n.targets[0], 'id', '') == 'reading']
    if stores:
        stores[-1].value = ast.copy_location(ast.Constant(9.25), stores[-1].value)
    again = printed(lambda: exec(compile(tree, 'latest.py', 'exec'), {}))
    check('Follows a new reading', '9.25' in again, again, 'Store the number in reading once, and print the variable.')
`,
    },
  },
  {
    id: 'masc-040',
    will: 'You’ll pick out the last five good samples from a log.',
    matters: 'This matters because a decision about now should use the newest readings and skip the failed ones.',
    minutes: '10–15',
    needs: ['masc-029', 'masc-039'],
    success: 'You get the newest five good readings, or fewer if the log is short, and the log itself is unchanged.',
    watch: 'What index reaches the last element of a six-element list?',
    after: 'There are six elements but index five is the last. A slice ends just before its stop index. How can you take the newest readings without counting from the front?',
    explain: [
      'A Python list is like a C++ vector. `[14.1, 14.3]` holds two values, counting starts at 0, and `len(readings)` tells you how many there are.',
      'A slice takes part of a list. `readings[0:5]` gives the first five. Leave a side empty to mean all the way, and use a negative number to count from the end. `readings[-5:]` starts five from the end and runs to the finish.',
      'A slice never goes out of range. If there are only three readings, `readings[-5:]` gives you three. Asking for one item that is not there still gives an error.',
      'When a sensor fails, this log stores None. None means no value. It is not zero, because 0 °C is a real temperature.',
      'To keep only the good ones, build a new list: `[r for r in readings if r is not None]`. Read it as r, for each r in readings, if r is not None. The old list stays as it was.',
    ],
    predict: {
      ask: 'readings has three values. What does `readings[-5:]` give?',
      choices: [
        { text: 'An error', why: 'That happens when you ask for one missing item. A slice takes what is there.' },
        { text: 'All three', right: true, why: 'Yes. A slice stops at the start of the list, so you get three.' },
        { text: 'Five, with blanks added', why: 'Python never makes up values to fill a slice.' },
      ],
    },
    steps: [
      'Press Run. Compare the result with the newest readings in the log.',
      'Change the slice so it takes from the end.',
      'Build good so it leaves out every None.',
      'Submit. It is tested with short logs, empty logs and a real reading of zero.',
    ],
    hints: [
      'Do it in order. Remove the failed readings first, then take the last five.',
      'Negative numbers count from the end of the list.',
      '`good = [r for r in readings if r is not None]` and `last = good[-5:]`',
    ],
    cause: { text: 'If a reading of 0 goes missing, your test treats zero as no value. For lists, go back to', lesson: 'masc-029' },
    gained: 'You can now pull the newest good readings from any Nautilus log.',
    task: {
      kind: 'code',
      file: 'recent.py',
      starter: py`# readings is a list of temperatures, oldest first. A failed reading is None.
good = readings
last = good[0:5]
`,
      solution: py`# readings is a list of temperatures, oldest first. A failed reading is None.
good = [r for r in readings if r is not None]
last = good[-5:]
`,
      harness: py`from check import *


def last(values):
    return attempt(lambda: load('recent.py', readings=values)['last'])


log = [14.0, 14.1, None, 14.3, 14.4, 14.5, None, 14.7]
print('Log: ', log)
print('Last:', last(log))
if submitting():
    expect('The newest five good readings', last([1, 2, 3, 4, 5, 6, 7]), [3, 4, 5, 6, 7], 'Slice from the end with a negative number.')
    expect('Failed readings are left out', last(log), [14.1, 14.3, 14.4, 14.5, 14.7], 'Remove every None before you slice.')
    expect('A short log gives what it has', last([9.5, 9.6]), [9.5, 9.6], 'A slice is safe on a short list. Do not ask for single items.')
    expect('An empty log gives nothing', last([]), [], 'The answer should be an empty list.')
    expect('Zero is a real reading', last([0.0, None, -1.5]), [0.0, -1.5], 'Test for None with "is not None". A plain "if r" also drops 0.')
    raw = [1, None, 3]
    last(raw)
    expect('The log itself is unchanged', raw, [1, None, 3], 'Build a new list instead of removing items from readings.')
`,
    },
  },
  {
    id: 'masc-041',
    will: 'You’ll read two sensors from one message and notice when either is missing.',
    matters: 'This matters because a missing salinity stored as 0 looks like fresh water.',
    minutes: '10–15',
    needs: ['masc-040'],
    success: 'Present values are read, absent ones are None, and a list names what is missing.',
    watch: 'Which part of a country and capital pair is used to look up the other?',
    after: 'A sensor name can be a key just as a country can. A stored zero is a reading. A key that is absent needs a separate response.',
    explain: [
      'A dictionary stores values by name. `{"temperature": 14.2, "salinity": 35.1}` has two keys. You look one up with `packet["temperature"]`. The order does not matter, which suits messages where sensors come and go.',
      'If the key is not there, square brackets stop the program with a KeyError. `packet.get("salinity")` gives None instead, and you decide what to do next.',
      'You can give get a second value to use when the key is missing. Be careful with it. `packet.get("salinity", 0)` turns no data into a measurement of zero. Nobody reading the log later can tell the two apart, and zero drags down every average.',
      'Keep missing as None, and say so. The list missing holds the names of the sensors that gave nothing. `missing.append(name)` adds one to the end.',
      'You know this from networking. A lost packet and an empty packet are different things.',
    ],
    predict: {
      ask: 'packet has no salinity. What does `packet.get("salinity", 0)` tell your program?',
      choices: [
        { text: 'That salinity is unknown', why: 'It should, but the program only sees the number 0.' },
        { text: 'That salinity is 0', right: true, why: 'Yes. The gap has become a false measurement of fresh water.' },
        { text: 'Nothing, it stops with an error', why: 'That is what square brackets do. get never stops the program.' },
      ],
    },
    steps: [
      'Press Run. Look at the message with no salinity, then at the one with no temperature.',
      'Read both sensors so that a missing one is None.',
      'For each sensor that is None, add its name to missing.',
      'Submit. One test has a real temperature of 0 °C.',
    ],
    hints: [
      'get with one value in the brackets already gives None when the key is missing.',
      'Use is None to test for a missing value. Do not use ==0 or a plain if.',
      '`temperature = packet.get("temperature")` then `if temperature is None:` and on the next line, indented, `missing.append("temperature")`',
    ],
    cause: { text: 'If 0 °C is reported as missing, your test treats zero as no value. For None, go back to', lesson: 'masc-040' },
    gained: 'Your programs can now tell a real zero from a sensor that said nothing.',
    task: {
      kind: 'code',
      file: 'packet.py',
      starter: py`# packet is a dictionary of sensor values from one message.
temperature = packet["temperature"]
salinity = packet.get("salinity", 0)
missing = []
`,
      solution: py`# packet is a dictionary of sensor values from one message.
temperature = packet.get("temperature")
salinity = packet.get("salinity")
missing = []
if temperature is None:
    missing.append("temperature")
if salinity is None:
    missing.append("salinity")
`,
      harness: py`from check import *


def read(packet):
    def work():
        got = load('packet.py', packet=dict(packet))
        return [got['temperature'], got['salinity'], sorted(got['missing'])]
    return attempt(work)


for packet in ({'temperature': 14.2, 'salinity': 35.1}, {'temperature': 14.2}, {'salinity': 35.1}):
    print(packet, '->', read(packet))
if submitting():
    expect('Both sensors are read', read({'temperature': 14.2, 'salinity': 35.1}), [14.2, 35.1, []], 'Look both values up by name. Nothing is missing here.')
    expect('Missing salinity is not zero', read({'temperature': 14.2}), [14.2, None, ['salinity']], 'Use get with no second value, and add the name to missing.')
    expect('Missing temperature does not stop the program', read({'salinity': 35.1}), [None, 35.1, ['temperature']], 'Square brackets give an error for a missing key. Use get.')
    expect('A real 0 C is kept', read({'temperature': 0.0, 'salinity': 34.0}), [0.0, 34.0, []], 'Test with "is None", because 0 counts as false.')
    expect('An empty message names both', read({}), [None, None, ['salinity', 'temperature']], 'Check each sensor separately.')
`,
    },
  },
  {
    id: 'masc-042',
    will: 'You’ll turn pressure into depth, then write tests that would catch a mistake in it.',
    matters: 'This matters because Nautilus measures pressure, and every depth you plot comes from this sum.',
    minutes: '15–20',
    needs: ['masc-031', 'masc-039'],
    success: 'Your function is right, and your own tests pass on a good version and fail on two broken ones.',
    watch: 'What input should make the conversion function raise a type error?',
    after: 'That failure is a testable behaviour. Use both accepted and rejected inputs when testing the pressure conversion. The course runner checks whether your tests catch broken implementations.',
    explain: [
      'In Python a function starts with def. The indented lines belong to it, and return gives back the answer.',
      'The air already presses on the sensor at the surface, with about 101.325 kPa. Each metre of seawater adds about 10.055 kPa. So take the air away first, then divide. 201.875 kPa is 10 m. This assumes normal air pressure and water of even density.',
      'Some readings cannot be right. Air pressure at sea level never gets below about 87 kPa, so anything under 80 means the sensor has failed. Return None for those.',
      'assert says something must be true. If it is, nothing happens. If not, the program stops and shows the line.',
      'A test is only useful if it can fail. `assert depth(0) == 0` passes on a broken function. Choose inputs where a mistake would show, such as the surface, a depth you worked out by hand, and a bad reading. Fractions are rarely exact, so compare them with a small margin.',
    ],
    equation: ['d=\\frac{p-101.325}{10.055}', 'Depth d in metres equals pressure p in kilopascals, minus 101.325, divided by 10.055.'],
    predict: {
      ask: 'The starter does not subtract air pressure. What depth does it give at the surface, where pressure is 101.325 kPa?',
      choices: [
        { text: '0 m', why: 'That is the right answer. The starter divides the whole pressure, including the air.' },
        { text: 'About 10 m', right: true, why: 'Yes. 101.325 ÷ 10.055 is about 10.1, so a floating vehicle seems to be 10 m down.' },
        { text: 'About 100 m', why: 'That would be the pressure itself. It is still divided by 10.055.' },
      ],
    },
    steps: [
      'Press Run. See what depth it gives at the surface.',
      'Fix depth. Take away the air pressure, and return None below 80 kPa.',
      'Rewrite test_depth with three asserts: the surface, 10 m down, and a reading of -5 kPa.',
      'Submit. Your tests are run against a good function and two faulty ones.',
    ],
    hints: [
      'In depth, deal with the bad reading first, then do the sum.',
      'To compare fractions, check that the gap is small: `abs(depth(101.325)) < 0.01`.',
      '`assert abs(depth(201.875) - 10) < 0.01` and `assert depth(-5) is None`',
    ],
    cause: { text: 'If your tests pass on a faulty version, no assert uses an input where it goes wrong. For functions, go back to', lesson: 'masc-031' },
    gained: 'You can now trust Nautilus’s depth, and you have tests to prove it.',
    task: {
      kind: 'code',
      file: 'depth.py',
      starter: py`def depth(pressure):
    """Depth in metres from pressure in kPa. None if the reading cannot be right."""
    return pressure / 10.055


def test_depth():
    assert depth(0) == 0
`,
      solution: py`def depth(pressure):
    """Depth in metres from pressure in kPa. None if the reading cannot be right."""
    if pressure < 80:
        return None
    return (pressure - 101.325) / 10.055


def test_depth():
    assert abs(depth(101.325)) < 0.01
    assert abs(depth(201.875) - 10) < 0.01
    assert depth(-5) is None
`,
      harness: py`from check import *

mine = load('depth.py')
depth = mine['depth']
for p in (101.325, 201.875, -5):
    print(f'{p} kPa is', attempt(lambda: depth(p)), 'm')


def good(p):
    return None if p < 80 else (p - 101.325) / 10.055


def verdict(version):
    """Runs the learner's own tests against another version of depth."""
    space = load('depth.py')
    space['depth'] = version
    try:
        space['test_depth']()
        return 'passed'
    except AssertionError:
        return 'failed'
    except Exception as e:
        return 'failed' if version is not good else f'{type(e).__name__}: {e}'


if submitting():
    expect('The surface is 0 m', attempt(lambda: depth(101.325)), 0, 'Take away the air pressure before dividing.', ' m')
    expect('201.875 kPa is 10 m', attempt(lambda: depth(201.875)), 10, 'Subtract 101.325, then divide by 10.055.', ' m')
    expect('502.975 kPa is 39.94 m', attempt(lambda: depth(502.975)), 39.945, 'Subtract 101.325, then divide by 10.055.', ' m')
    expect('A failed sensor gives None', attempt(lambda: depth(0)), None, 'Return None when pressure is below 80.')
    expect('Low air pressure is still allowed', attempt(lambda: depth(98.0)), -0.331, 'A storm can bring 98 kPa. Only refuse readings below 80.', ' m')
    expect('Your tests pass on a good function', verdict(good), 'passed', 'An assert is wrong, or compares fractions exactly. Allow a small margin.')
    expect('Your tests catch a forgotten air pressure', verdict(lambda p: None if p < 80 else p / 10.055), 'failed', 'Add an assert for the surface or for 10 m.')
    expect('Your tests catch a missing check for bad readings', verdict(lambda p: (p - 101.325) / 10.055), 'failed', 'Add an assert that depth(-5) is None.')
`,
    },
  },
  {
    id: 'masc-043',
    will: 'You’ll load a saved dive and keep the real time of every reading.',
    matters: 'This matters because numbering the rows hides the gaps where Nautilus lost data.',
    minutes: '15–20',
    needs: ['masc-034', 'masc-041'],
    success: 'Every row has its own time, depth and temperature as numbers, even if the columns are in another order.',
    watch: 'Which line names the fields? What symbol separates one field from the next?',
    after: 'A contact list has names and addresses. A dive log has timestamps and sensor values. Read the header first, so a change in column order will not silently swap time and depth.',
    explain: [
      'A CSV file is plain text. Each line is a row, and commas separate the values. The first line names the columns.',
      '`csv.DictReader` reads the file and gives you each row as a dictionary. You ask for `line["depth"]` by name, so nothing breaks if someone adds a column or changes the order.',
      'Everything in a text file is text. "20.5" looks like a number, but adding two of them joins the letters. `float(line["depth"])` turns it into a number.',
      'Each row carries the time it was taken, in seconds since launch. Keep it. It is tempting to use the row number, since samples should come twice a second. But when the vehicle drops a few, the row numbers close up and the gap disappears. Speeds worked out across it are then wrong.',
      'with open(path) as f: opens the file and closes it when the indented lines are done.',
    ],
    predict: {
      ask: 'line["depth"] is "20.5" and the next is "0.5". What is the first plus the second, with no float?',
      choices: [
        { text: '21.0', why: 'They look like numbers, but they came from a text file, so they are text.' },
        { text: '20.50.5', right: true, why: 'Yes. Adding text joins it together.' },
        { text: 'An error', why: 'Python is happy to join two pieces of text. That is why this mistake can go unseen.' },
      ],
    },
    steps: [
      'Press Run. The log starts at 0 s and has a gap. Find the gap in the file, then look for it in your rows.',
      'Use the time from the file instead of the row number.',
      'Turn depth into a number, and add temperature in the same way.',
      'Submit. It is tested with a second log that has its columns in another order.',
    ],
    hints: [
      'All three values come from line, by name.',
      'Wrap each one in float( ).',
      '`rows.append({"time": float(line["time"]), "depth": float(line["depth"]), "temperature": float(line["temperature"])})`',
    ],
    cause: { text: 'If it says KeyError, a column name is misspelt. For looking up by name, go back to', lesson: 'masc-041' },
    gained: 'You can now load any Nautilus dive with its true times.',
    task: {
      kind: 'code',
      file: 'read_log.py',
      plot: { x: 'Seconds since launch', y: 'Depth, m', lines: ['Depth'] },
      starter: py`import csv


def read_log(path):
    """Returns a list of rows, each with time, depth and temperature as numbers."""
    rows = []
    with open(path) as f:
        for line in csv.DictReader(f):
            rows.append({"time": len(rows), "depth": line["depth"]})
    return rows
`,
      solution: py`import csv


def read_log(path):
    """Returns a list of rows, each with time, depth and temperature as numbers."""
    rows = []
    with open(path) as f:
        for line in csv.DictReader(f):
            rows.append({
                "time": float(line["time"]),
                "depth": float(line["depth"]),
                "temperature": float(line["temperature"]),
            })
    return rows
`,
      harness: py`from check import *

times = [0, 0.5, 1, 1.5, 2, 7, 7.5, 8, 8.5, 9]
depths = [0, 0.4, 0.9, 1.5, 2.1, 8.2, 8.8, 9.3, 9.7, 10]
with open('dive.csv', 'w') as f:
    f.write('time,depth,temperature\n')
    for t, d in zip(times, depths):
        f.write(f'{t},{d},{round(15 - d / 10, 2)}\n')
with open('shuffled.csv', 'w') as f:
    f.write('temperature,battery,time,depth\n12.5,88,100.25,31.5\n12.4,87,101.75,32\n')

read_log = load('read_log.py')['read_log']
rows = attempt(lambda: read_log('dive.csv'))
with open('dive.csv') as f:
    print(f.read())
print('First row:', rows[0] if isinstance(rows, list) and rows else rows)
try:
    gap = max(float(b['time']) - float(a['time']) for a, b in zip(rows, rows[1:]))
    for r in rows:
        row(r['time'], r['depth'])
    say(f'The longest gap between readings is {gap:g} s.')
except Exception:
    say('The rows could not be drawn.')
if submitting():
    def column(name, path='dive.csv'):
        return attempt(lambda: [r[name] for r in read_log(path)])
    expect('Every row is kept', attempt(lambda: len(read_log('dive.csv'))), 10, 'Add one row for each line.')
    expect('Times come from the file', column('time'), times, 'Use line["time"], not the row number.')
    expect('Depths are numbers', column('depth'), depths, 'Wrap the value in float().')
    expect('Temperature is included', attempt(lambda: read_log('dive.csv')[5]['temperature']), 14.18, 'Add temperature to each row, as a number.')
    expect('Another column order works', [column('time', 'shuffled.csv'), column('depth', 'shuffled.csv')], [[100.25, 101.75], [31.5, 32]], 'Ask for each column by name.')
`,
    },
  },
  {
    id: 'masc-044',
    will: 'You’ll mark the bad rows in a log without deleting anything.',
    matters: 'This matters because once a row is deleted, nobody can check whether it was really bad.',
    minutes: '15–20',
    needs: ['masc-041', 'masc-043'],
    success: 'Every row comes back with a flag of ok, missing or duplicate, and the original log is untouched.',
    watch: 'When would filling a blank with zero change the meaning of the data?',
    after: 'A missing depth does not mean Nautilus surfaced. Check what was recorded before calculating an average.',
    explain: [
      'Real logs have gaps and repeats. A sensor fails, or a message is sent twice because its acknowledgement was lost. You have seen that on any network.',
      'Deleting bad rows feels tidy, but it cannot be undone. If your rule was wrong, the evidence is gone. Add a flag to a copy instead. Later steps can choose the rows marked ok, and the raw log stays as it was recorded.',
      '`dict(row)` makes a copy of one row. Change the copy, never the original.',
      'A set holds values with no order and no repeats. `seen = set()` starts one, `seen.add(t)` adds a value, and `t in seen` tells you whether it is there.',
      'The rules are these. A row whose temperature is None is missing. A row with the same time as an earlier ok row is a duplicate. Everything else is ok. If the first try at a time failed and the second worked, keep the second one.',
    ],
    predict: {
      ask: 'Two rows have time 5. The first has no temperature and the second reads 14.2. How should the second be flagged?',
      choices: [
        { text: 'duplicate', why: 'It has the same time, but the first held no data. Calling this one a duplicate loses the only good reading.' },
        { text: 'ok', right: true, why: 'Yes. It is the first good reading for that time.' },
        { text: 'missing', why: 'It has a temperature, so nothing is missing from this row.' },
      ],
    },
    steps: [
      'Press Run. Count the rows that go in and the rows that come out.',
      'Change mark so it builds a new list with a copy of every row.',
      'Set each copy’s flag. Add a time to seen only when its row is ok.',
      'Submit. It also checks that the raw log has not changed.',
    ],
    hints: [
      'Start with marked = [] and seen = set(). Inside the loop, make new = dict(row).',
      'Test for None first, then for a repeated time, then use else for ok.',
      'elif row["time"] in seen: sets "duplicate". In the else, set "ok" and call seen.add(row["time"]).',
    ],
    cause: { text: 'If rows vanish, something is still being removed from the list. For None, go back to', lesson: 'masc-041' },
    gained: 'You can now clean a log and still show exactly what was recorded.',
    task: {
      kind: 'code',
      file: 'mark.py',
      starter: py`def mark(rows):
    """Returns a copy of every row with a flag: ok, missing or duplicate."""
    for row in rows:
        if row["temperature"] is None:
            rows.remove(row)
        else:
            row["flag"] = "ok"
    return rows
`,
      solution: py`def mark(rows):
    """Returns a copy of every row with a flag: ok, missing or duplicate."""
    marked = []
    seen = set()
    for row in rows:
        new = dict(row)
        if row["temperature"] is None:
            new["flag"] = "missing"
        elif row["time"] in seen:
            new["flag"] = "duplicate"
        else:
            new["flag"] = "ok"
            seen.add(row["time"])
        marked.append(new)
    return marked
`,
      harness: py`import copy
from check import *

mark = load('mark.py')['mark']


def log(*pairs):
    return [{'time': t, 'temperature': v} for t, v in pairs]


def flags(*pairs):
    return attempt(lambda: [r.get('flag') for r in mark(log(*pairs))])


dive = log((0, 15.0), (1, None), (2, 14.8), (2, 14.8), (3, None), (3, 14.6))
raw = copy.deepcopy(dive)
result = attempt(lambda: mark(dive))
print(f'{len(raw)} rows in, {len(result)} rows out')
for r in result if isinstance(result, list) else [result]:
    print(r)
if submitting():
    expect('Every row comes back', len(result), 6, 'Add a copy of each row to a new list. Remove nothing.')
    expect('The raw log is unchanged', dive == raw, True, 'Work on dict(row), not on row, and never use remove.')
    expect('Missing readings are marked', flags((0, None), (1, 15.0)), ['missing', 'ok'], 'Check for None first.')
    expect('Repeats are marked', flags((0, 15.0), (0, 15.0), (1, 14.9), (0, 15.0)), ['ok', 'duplicate', 'ok', 'duplicate'], 'Remember each time in a set.')
    expect('A good second try is kept', flags((5, None), (5, 14.2), (5, 14.2)), ['missing', 'ok', 'duplicate'], 'Add a time to seen only when the row is ok.')
    expect('A reading of 0 C is ok', flags((0, 0.0)), ['ok'], 'Test with "is None", because 0 counts as false.')
`,
    },
  },
  {
    id: 'masc-045',
    will: 'You’ll draw temperature against the distance Nautilus really travelled.',
    matters: 'This matters because the vehicle changes speed, so equal steps in time are not equal steps in space.',
    minutes: '15–20',
    needs: ['l2', 'masc-043'],
    success: 'The chart uses distance in metres, both axes are labelled with units, and a turn is measured along the path.',
    watch: 'Which changes only affect how the line looks, and which would change what it says?',
    after: 'The video sets colours and markers. First make sure the numbers and labels are right.',
    explain: [
      'A chart answers a question. Here it is: how does temperature change along the track? So the bottom axis has to be distance, not the row number.',
      'Each row has a position, east and north in metres. The step from one row to the next is a straight line, so use the same triangle as your range lesson. `math.hypot(east, north)` gives its length.',
      'Add the steps as you go. The first row is at 0 m, and each later row is the last distance plus the new step. This is the length of the path. If Nautilus turns a corner, it is longer than the straight line from the start.',
      'To get the step you need the row before. `rows[i - 1]` is that row, so start the loop at 1.',
      'Label both axes with the quantity and the unit, such as Distance, m. A reader should not have to guess.',
    ],
    predict: {
      ask: 'Nautilus goes 30 m east, then 40 m north. How far along the track is it?',
      choices: [
        { text: '50 m', why: 'That is the straight line back to the start. It travelled both sides of the corner.' },
        { text: '70 m', right: true, why: 'Yes. The two steps add up along the path.' },
        { text: '40 m', why: 'That is only the last step.' },
      ],
    },
    steps: [
      'Press Run. The bottom axis counts rows. Look at how the warm patch is drawn.',
      'Fill distance with metres along the track, starting at 0.',
      'Give both labels a quantity and a unit.',
      'Submit. One test track has a corner and one stays still.',
    ],
    hints: [
      'The first value is 0. After that, loop with for i in range(1, len(rows)).',
      'The step is `math.hypot(rows[i]["east"] - rows[i-1]["east"], rows[i]["north"] - rows[i-1]["north"])`.',
      'Use distance.append(distance[-1] + step). distance[-1] is the last value so far.',
    ],
    cause: { text: 'If only the corner fails, you measured from the start instead of from the row before. For straight-line distance, go back to', lesson: 'l2' },
    gained: 'You can now show what the water was like along Nautilus’s track.',
    task: {
      kind: 'code',
      file: 'transect.py',
      plot: { x: 'Distance', y: 'Temperature', lines: ['Temperature'] },
      starter: py`import math


def chart(rows):
    """Everything needed to draw temperature along the track."""
    distance = []
    temperature = []
    for i in range(len(rows)):
        distance.append(i)
        temperature.append(rows[i]["temperature"])
    return {"x": distance, "y": temperature, "x_label": "x", "y_label": "y"}
`,
      solution: py`import math


def chart(rows):
    """Everything needed to draw temperature along the track."""
    distance = []
    temperature = []
    for i in range(len(rows)):
        if i == 0:
            distance.append(0)
        else:
            east = rows[i]["east"] - rows[i - 1]["east"]
            north = rows[i]["north"] - rows[i - 1]["north"]
            distance.append(distance[-1] + math.hypot(east, north))
        temperature.append(rows[i]["temperature"])
    return {"x": distance, "y": temperature, "x_label": "Distance, m", "y_label": "Temperature, C"}
`,
      harness: py`import math
import re
from check import *

chart = load('transect.py')['chart']


def track(*points):
    return [{'east': e, 'north': n, 'temperature': t} for e, n, t in points]


# Nautilus slows down in the warm patch, so its samples there are close together.
where, dive = 0, []
for i in range(40):
    dive.append((where, 0, round(15 + 2 * math.exp(-((where - 60) / 12) ** 2), 3)))
    where += 1 if 12 <= i < 30 else 4
c = attempt(lambda: chart(track(*dive)))
if isinstance(c, dict):
    for a, b in zip(c['x'], c['y']):
        row(a, b)
    axes(c['x_label'], c['y_label'])
    say(f'The chart runs from {c["x"][0]:g} to {c["x"][-1]:g}. Nautilus travelled {dive[-1][0]} m.')
    print('Labels:', c['x_label'], '/', c['y_label'])
else:
    print(c)
if submitting():
    def x(*points):
        return attempt(lambda: chart(track(*points))['x'])
    expect('Distance starts at zero', attempt(lambda: x(*dive)[0]), 0, 'The first row is the start of the track.')
    expect('The whole track is the right length', attempt(lambda: x(*dive)[-1]), dive[-1][0], 'Add the metres between rows, not one for each row.', ' m')
    expect('A corner is measured along the path', x((0, 0, 15), (30, 0, 15), (30, 40, 15)), [0, 30, 70], 'Measure each step from the row before, then add it on.')
    expect('Going west still adds distance', x((0, 0, 15), (-5, -12, 15)), [0, 13], 'A length is never negative. math.hypot takes care of the signs.')
    expect('Standing still adds nothing', x((7, 7, 15), (7, 7, 15.1)), [0, 0], 'If the position has not changed, the step is 0.')
    expect('Temperatures are not changed', attempt(lambda: chart(track((0, 0, 15.5), (1, 0, 14)))['y']), [15.5, 14], 'Keep the temperature list as it is.')
    lx, ly = (str(c[k]).lower() for k in ('x_label', 'y_label')) if isinstance(c, dict) else ('', '')
    check('The bottom axis has a name and unit', 'dist' in lx and bool(re.search(r'\b(m|metres?|meters?)\b', lx)), lx, 'For example, Distance, m.')
    check('The side axis has a name and unit', 'temp' in ly and bool(re.search(r'(°c|\bc\b|celsius)', ly)), ly, 'For example, Temperature, C.')
`,
    },
  },
  {
    id: 'masc-046',
    will: 'You’ll smooth a noisy temperature and measure how late the smooth version is.',
    matters: 'This matters because smoothing that looks into the future cannot run on a vehicle, and smoothing that is late can miss a front.',
    minutes: '15–20',
    needs: ['masc-030', 'masc-042'],
    success: 'The mean uses only readings so far, works from the first one, and you can say how many samples late it is.',
    watch: 'Does the current row belong to the window of thirty? How many earlier rows does that leave?',
    after: 'Thirty readings include the current one and 29 earlier ones. Use five temperatures here. A growing window gives Nautilus an answer even before all five have arrived.',
    explain: [
      'A moving mean replaces each reading with the average of the last few. The number you average is the window. Random noise goes up as often as down, so it mostly cancels out.',
      'At reading i with a window of 5, use readings i − 4 to i. In Python that is `values[i - 4:i + 1]`, because a slice stops before its second number. At the start there are fewer than five, and i − 4 is negative. Use `max(0, i - 4)` so the slice starts at 0.',
      'If you slice forward from i, you average readings that have not been taken yet. That works on a saved log and is impossible on a moving vehicle.',
      'Smoothing costs time. When the water suddenly warms, the window is still full of old cold readings. With a window of 5, the mean passes the halfway point two samples after the real change. A longer window is smoother and later.',
      'Lag is how many samples later the smooth line crosses a level than the raw one.',
    ],
    equation: ['\\bar{x}_i=\\frac{1}{n}\\sum_{k=0}^{n-1}x_{i-k}', 'The mean at sample i is the sum of the last n readings, ending at i, divided by n.'],
    predict: {
      ask: 'Temperature jumps from 10 to 20 at sample 10. With a window of 5, when is the mean first above 15?',
      choices: [
        { text: 'Sample 10', why: 'At sample 10 only one of the five readings is warm, so the mean is 12.' },
        { text: 'Sample 12', right: true, why: 'Yes. At sample 12 three of the five are warm, so the mean is 16.' },
        { text: 'Sample 14', why: 'At sample 14 all five are warm and the mean is 20. It passed 15 before that.' },
      ],
    },
    steps: [
      'Press Run. The smooth line moves before the water warms. Work out how that is possible.',
      'Change the slice so it uses the reading at i and the ones before it.',
      'Make lag return how many samples later the smooth values first go over the level.',
      'Submit. It is tested with other windows, including 1.',
    ],
    hints: [
      'The slice should end at i + 1. Work out where it should start.',
      'A negative start counts from the end of the list, so use max(0, ...).',
      '`part = values[max(0, i - window + 1):i + 1]` and `return first_over(smooth, level) - first_over(values, level)`',
    ],
    cause: { text: 'If the first few values are wrong, the start of the slice has gone negative. For finding a first value, go back to', lesson: 'masc-030' },
    gained: 'You can now quieten a noisy sensor and say what delay it costs.',
    task: {
      kind: 'code',
      file: 'smooth.py',
      plot: { x: 'Sample', y: 'Temperature, °C', lines: ['Smooth', 'Raw'] },
      starter: py`def moving_mean(values, window):
    """The mean of the latest readings at each sample."""
    smooth = []
    for i in range(len(values)):
        part = values[i:i + window]
        smooth.append(sum(part) / len(part))
    return smooth


def first_over(values, level):
    """Number of the first value over level, or None."""
    for i in range(len(values)):
        if values[i] > level:
            return i
    return None


def lag(values, smooth, level):
    """How many samples later smooth goes over level."""
    return 0
`,
      solution: py`def moving_mean(values, window):
    """The mean of the latest readings at each sample."""
    smooth = []
    for i in range(len(values)):
        part = values[max(0, i - window + 1):i + 1]
        smooth.append(sum(part) / len(part))
    return smooth


def first_over(values, level):
    """Number of the first value over level, or None."""
    for i in range(len(values)):
        if values[i] > level:
            return i
    return None


def lag(values, smooth, level):
    """How many samples later smooth goes over level."""
    return first_over(smooth, level) - first_over(values, level)
`,
      harness: py`from check import *

mine = load('smooth.py')
mean, lag = mine['moving_mean'], mine['lag']
# A step in temperature with a small repeating wobble in place of noise.
wobble = [0.3, -0.2, 0.1, -0.3, 0.2, -0.1]
raw = [(14 if i < 20 else 16) + wobble[i % 6] for i in range(40)]
smooth = attempt(lambda: mean(raw, 5))
late = attempt(lambda: lag(raw, smooth, 15))
if isinstance(smooth, list):
    for i, (s, r) in enumerate(zip(smooth, raw)):
        row(i, s, r)
    over = next((i for i, s in enumerate(smooth) if s > 15), None)
    say(f'The water warms at sample 20. The smooth line passes 15 C at sample {over}. Your lag is {late}.')
print('Lag:', late)
if submitting():
    step = [10] * 10 + [20] * 10
    expect('Uses only readings so far', attempt(lambda: mean(step, 5)[8:13]), [10, 10, 12, 14, 16], 'The slice should end at i + 1, so it never looks ahead.')
    expect('Works from the first reading', attempt(lambda: mean([4, 8, 9], 5)), [4, 6, 7], 'Use max(0, ...) so the slice starts at 0 when there are few readings.')
    expect('A window of 1 changes nothing', attempt(lambda: mean([3, 1, 2], 1)), [3, 1, 2], 'The slice should hold window readings, ending at i.')
    expect('A window of 3', attempt(lambda: mean([0, 3, 6, 9], 3)), [0, 1.5, 3, 6], 'The slice should hold window readings, ending at i.')
    def measured(window):
        smooth = [sum(step[max(0, i - window + 1):i + 1]) / len(step[max(0, i - window + 1):i + 1]) for i in range(20)]
        return attempt(lambda: lag(step, smooth, 15))
    expect('Lag for a window of 5', measured(5), 2, 'Find where each list first goes over the level, then subtract.', ' samples')
    expect('Lag for a window of 9', measured(9), 4, 'A longer window should be later.', ' samples')
`,
    },
  },
  {
    id: 'masc-047',
    will: 'You’ll compare two dives by the energy each used per metre surveyed.',
    matters: 'This matters because the dive that used less battery may also have covered much less ground.',
    minutes: '10–15',
    needs: ['masc-022', 'masc-042'],
    success: 'You get watt-hours per metre for each dive and the percentage change, with no answer when nothing was surveyed.',
    watch: 'What does the video do to many daily values before comparing months?',
    after: 'The video adds up daily numbers for each month. You’ll reduce each dive to one number so the two can be compared.',
    explain: [
      'A watt-hour, Wh, is an amount of energy. One watt for one hour is 1 Wh. A dive that starts with 900 Wh and ends with 780 Wh used 120 Wh.',
      'On its own that says little. Dividing by the distance surveyed gives a fair comparison. 120 Wh over 1,200 m is 0.1 Wh for each metre.',
      'Now take a second dive that used only 60 Wh but covered 400 m. It looks better on the battery gauge. Per metre it is 0.15 Wh, which is half as much again.',
      'To say how much something changed, divide the difference by the old value and multiply by 100. Going from 0.1 to 0.15 is +50%. A negative answer means less energy per metre, which is good here.',
      'If a dive surveyed nothing, energy per metre has no meaning. Return None, not 0. Zero would look like perfect efficiency.',
      'This comparison is fair only if the two dives met similar currents.',
    ],
    equation: ['\\Delta=100\\,\\frac{b-a}{a}', 'The change in percent equals 100 times the new value b minus the old value a, divided by a.'],
    predict: {
      ask: 'Dive A used 120 Wh for 1,200 m. Dive B used 60 Wh for 400 m. Which used less energy per metre?',
      choices: [
        { text: 'Dive A', right: true, why: 'Yes. A used 0.1 Wh per metre and B used 0.15.' },
        { text: 'Dive B', why: 'B used less energy in total, but it covered only a third of the distance.' },
        { text: 'They are the same', why: '120 ÷ 1,200 is 0.1, and 60 ÷ 400 is 0.15.' },
      ],
    },
    steps: [
      'Press Run. The starter compares total energy. Check its verdict on dive B.',
      'Make per_metre divide by the metres surveyed, and return None when there are none.',
      'Make change give a percentage of the first dive.',
      'Submit.',
    ],
    hints: [
      'Deal with the dive that surveyed nothing first, then divide.',
      'In change, if either value is None, the answer is None too.',
      '`return 100 * (b - a) / a`',
    ],
    cause: { text: 'If the sign is wrong, the subtraction is the other way round. For rates, go back to', lesson: 'masc-022' },
    gained: 'You can now say which of two missions used Nautilus’s battery better.',
    task: {
      kind: 'code',
      file: 'energy.py',
      starter: py`# A dive looks like {"start": 900, "end": 780, "metres": 1200}. Energy is in Wh.

def per_metre(dive):
    """Energy used for each metre surveyed, in Wh. None if nothing was surveyed."""
    return dive["start"] - dive["end"]


def change(before, after):
    """Percentage change in energy per metre. Negative means less energy."""
    a = per_metre(before)
    b = per_metre(after)
    return b - a
`,
      solution: py`# A dive looks like {"start": 900, "end": 780, "metres": 1200}. Energy is in Wh.

def per_metre(dive):
    """Energy used for each metre surveyed, in Wh. None if nothing was surveyed."""
    if dive["metres"] <= 0:
        return None
    return (dive["start"] - dive["end"]) / dive["metres"]


def change(before, after):
    """Percentage change in energy per metre. Negative means less energy."""
    a = per_metre(before)
    b = per_metre(after)
    if a is None or b is None:
        return None
    return 100 * (b - a) / a
`,
      harness: py`from check import *

mine = load('energy.py')
per_metre, change = mine['per_metre'], mine['change']


def dive(start, end, metres):
    return {'start': start, 'end': end, 'metres': metres}


a, b = dive(900, 780, 1200), dive(900, 840, 400)
print('Dive A, 120 Wh over 1200 m:', attempt(lambda: per_metre(a)))
print('Dive B, 60 Wh over 400 m:  ', attempt(lambda: per_metre(b)))
print('Change from A to B:        ', attempt(lambda: change(a, b)))
if submitting():
    expect('Dive A per metre', attempt(lambda: per_metre(a) * 1000), 100, 'Energy used, divided by metres.', ' Wh per km')
    expect('A dive that starts half full', attempt(lambda: per_metre(dive(450, 345, 1500)) * 1000), 70, 'Take the end away from the start, then divide by metres.', ' Wh per km')
    expect('Dive B is 50% worse', attempt(lambda: change(a, b)), 50, 'Divide the difference by the first dive, then multiply by 100.', '%')
    expect('A better dive is negative', attempt(lambda: change(a, dive(900, 795, 1500))), -30, 'New minus old, divided by old.', '%')
    expect('No metres gives no answer', attempt(lambda: per_metre(dive(900, 880, 0))), None, 'Return None when metres is 0.')
    expect('No comparison with an empty dive', [attempt(lambda: change(a, dive(900, 880, 0))), attempt(lambda: change(dive(900, 880, 0), a))], [None, None], 'If either dive has no answer, neither does the change.')
`,
    },
  },
  {
    id: 'masc-048',
    will: 'You’ll write one script that turns any dive log into a small report.',
    matters: 'This matters because a result nobody can repeat is not evidence.',
    minutes: '15–20',
    needs: ['masc-043', 'masc-047'],
    success: 'The same script gives the right report for two different logs, and the same report each time.',
    watch: 'Why does the video keep its data in a repository instead of on someone’s own storage?',
    after: 'The video downloads its data with a fixed address. Your script is told which log to read, and writes that name in the report.',
    explain: [
      'Reproducible means someone else can run your script on your data and get your numbers. It also means you can run it again in a month.',
      'The usual reason it fails is a value typed in by hand. You work out a mean once, paste it into the report, then the log changes and the pasted number does not. Nothing warns you. Work out every number from the file, each time.',
      'File names cause the same trouble. If the script always opens dive1.csv, then asking for dive2.csv gives you the first dive again under the wrong name. Use the name you were given.',
      'Write down where the numbers came from. A source column in the report is enough to start with.',
      '`open(report, "w")` opens a file for writing and replaces what was there. Never open the raw log that way. Read from one file and write to another.',
      'Round only when you write the answer, so small errors do not build up.',
    ],
    predict: {
      ask: 'The script opens "dive1.csv" whatever you ask for. You run it on dive2.csv. What do you get?',
      choices: [
        { text: 'An error', why: 'dive1.csv exists, so nothing goes wrong as far as Python can tell.' },
        { text: 'A report on dive 1 that you think is dive 2', right: true, why: 'Yes. It runs cleanly and the numbers look reasonable.' },
        { text: 'A report on dive 2', why: 'The script never uses the name you gave it.' },
      ],
    },
    steps: [
      'Press Run. Two different dives give the same report. Find the two reasons.',
      'Read the log you were given, and work out the mean from it.',
      'Fill in deepest, and put the log’s name under source.',
      'Submit. It runs your script twice on each log and compares.',
    ],
    hints: [
      'log and report are the two names passed in. Each should be used once.',
      'sum(temps) / len(temps) gives the mean, and max(depths) gives the deepest.',
      '`f.write(f"{log},{len(temps)},{round(sum(temps) / len(temps), 2)},{max(depths)}\\n")`',
    ],
    cause: { text: 'If both reports match, something is still typed in by hand. For reading a log, go back to', lesson: 'masc-043' },
    gained: 'You can now turn any Nautilus dive into a report that others can check.',
    task: {
      kind: 'code',
      file: 'analyse.py',
      starter: py`import csv


def analyse(log, report):
    """Reads a dive log and writes a one-line report."""
    with open("dive1.csv") as f:
        rows = list(csv.DictReader(f))
    temps = [float(r["temperature"]) for r in rows]
    depths = [float(r["depth"]) for r in rows]
    with open(report, "w") as f:
        f.write("source,samples,mean_temperature,deepest\n")
        f.write(f"unknown,{len(temps)},14.35,0\n")
`,
      solution: py`import csv


def analyse(log, report):
    """Reads a dive log and writes a one-line report."""
    with open(log) as f:
        rows = list(csv.DictReader(f))
    temps = [float(r["temperature"]) for r in rows]
    depths = [float(r["depth"]) for r in rows]
    with open(report, "w") as f:
        f.write("source,samples,mean_temperature,deepest\n")
        f.write(f"{log},{len(temps)},{round(sum(temps) / len(temps), 2)},{max(depths)}\n")
`,
      harness: py`import csv
from check import *

logs = {
    'dive1.csv': 'time,depth,temperature\n0,0,14.8\n1,2.5,14.5\n2,5,14.1\n3,4,14.0\n',
    'dive2.csv': 'time,depth,temperature\n0,0.5,12.25\n1,18.5,11\n2,30.25,9.5\n',
}
for name, text in logs.items():
    with open(name, 'w') as f:
        f.write(text)
analyse = load('analyse.py')['analyse']


def read(name):
    with open(name) as f:
        return f.read()


def report(log, to='report.csv'):
    def work():
        analyse(log, to)
        return read(to)
    return attempt(work)


for name in logs:
    print(report(name, 'report-' + name))
if submitting():
    def cell(log, column):
        text = report(log)
        return attempt(lambda: list(csv.DictReader(text.splitlines()))[0][column])
    def number(log, column):
        return attempt(lambda: float(cell(log, column)))
    expect('Dive 1 has the right mean', number('dive1.csv', 'mean_temperature'), 14.35, 'Add the temperatures and divide by how many there are.', ' C')
    expect('Dive 2 has its own mean', number('dive2.csv', 'mean_temperature'), 10.92, 'Open the log you were given and work the mean out from it.', ' C')
    expect('Dive 2 has its own count', number('dive2.csv', 'samples'), 3, 'Open log, not a fixed file name.', ' samples')
    expect('The deepest point is found', [number('dive1.csv', 'deepest'), number('dive2.csv', 'deepest')], [5, 30.25], 'Use max on the depths.', ' m')
    expect('The report names its source', [cell('dive1.csv', 'source'), cell('dive2.csv', 'source')], ['dive1.csv', 'dive2.csv'], 'Write log in the source column.')
    expect('Running it twice gives the same report', report('dive2.csv', 'again.csv') == report('dive2.csv', 'again.csv'), True, 'Open the report with "w" so an old one is replaced.')
    expect('The raw logs are unchanged', [read(n) == t for n, t in logs.items()], [True, True], 'Only read from the log. Write to report.')
`,
    },
  },
]
