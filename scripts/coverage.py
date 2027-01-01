"""Generate the stable lesson index under the manually maintained OCW source register."""
import pathlib

root = pathlib.Path(__file__).resolve().parents[1]
# Key, pages in the handout (or a named source), evidence or change from the class activity.
evidence = """f1 syllabus Compare tether, radio and local control, then execute a chart recovery
f2 syllabus Interpret gauge pressure and compare a simulated depth reversal
f3 syllabus Predict the compass quadrant of a mirrored 30–40 m triangle
f4 syllabus Compare gains in the browser heading lab and the native trace
f5 syllabus Reproduce one branch and one staged change
l1 calendar Record tool versions and locate the extracted kit
bench calendar Replace the class machine with a pinned headless build
l2 02:5–13 Compare the short calculator with validated route.cpp, including partial input
objects 02:14–18 Add a derived vehicle and diagnose wrong dispatch in the kit
l3 03:5–7 Trace a stale subscriber through the database
b1 03:8 Recreate the launch tutorial with and without base.moos
b2 03:9–11 Check source and time in uXMS. Graphical uMS is described
b3 03:12–13 Check two pokes. Resolve the duplicated OCW page using the handout
b4 03:14–15 Remove one client in a copy of the local launcher
b5 03:16–17 Contrast an event cycle, scope history and a disk log
b6 03:18–20 Seed the relay pair and measure the round-trip count
l4 04:3–10 Register after reconnect and inspect the rolling sequence from pSequence
tester 04:10–13 Test pSequenceTester against random inputs. Bounded scheduling jobs substitute for the original heavy computation
l5 05:3–7 Compare a turning depth, ray tubes and the uniform link budget
ray 05:7–9 Check the direct arc and stale inputs with the native alias-aware application
l6 06:3–6 Score two decisions and distinguish command from motion
alpha 06:6–10 Verify DRIVE and a changed recovery point in a local Alpha analogue
bravo 06:11–15 Compare active timers with ascent and dwell in bravo.py, including the depth update
l7 07:5–9 Trace an alias and a split community using the archived mission layouts
paths 07:9–12 Compare assignment strategies, visit markers and longer route in paths.py
l8 08:5–10 Record both hosts and clocks. Browser link faults replace the classroom second machine
replan 08:11–12 Test observed distances before replacing the remaining chart route
l9 09:5–9 Trace a named message through uField and simulate a range break
bridge 09:6–11 Restore the acknowledgement suffix mapping from the update
l10 09:10–12 Prove the five-lane footprint and budget turns
roc 09:11–14 Calculate detection, false alarm and precision on separate denominators
l11 09:10–15 Extend the calendar contact topic with keyed expiry and delayed evidence
fuse 09:12–15 Apply the single-set update and first-game score in search.py
l12 12:3–9 Separate packet serialisation, travel and a return exchange
modem 12:6–16 Validate 13-bit fields in link.py and interpret the class modem trace
goby 12:6–16 Schedule a two-way exchange and compare the current broker examples. Hardware is omitted
l13 12:10–11,17–19 Quantise a bounded CTD field and compare integer encodings
codec 12:18–24 Round-trip biased samples with an exact arithmetic model. Native DCCL plugin remains outside this kit
l14 14:5–7,10–11 Match delayed classification to the original position
queue 14:10–11 Bound queue service and reject work beyond the deadline
l15 14:7–9 Identify the weight crossover. Calendar optimisation and later behaviour erratum
threshold 14:7–9 Compare expected costs with the revised penalty table
l16 14:8–9 Shape a circular preference in helm.py, a supplement to the calendar toolbox topic
policy 14:8–13 Plan the communication mode and narrow revisit under a shared limit
l17 14:11–13 Estimate object-dependent rates and assess repeated evidence
competition 14:5–9 Report paired differences on common fields in place of a class competition
l18 15:6–10 Compare delayed pulses against a waypoint log in behaviours.py
zig 15:10–12 Audit preference lifetime and apply the priority-weight erratum. Simulated behaviour
l19 15:13–14 Identify the cold and warm sides from timed samples
field 15:13–16 Rotate the frame and evaluate the decaying front in fit.py
l20 15:14–17 Measure outlier sensitivity and held-out RMS
anneal 15:14–17 Assignment A compares angles, free parameters, cooling and online data
l21 15:17–18 Use current omission to bound position error, supplementing the navigation talk
adapt 15:18 Assignment B compares fixed and adaptive transects
l22 16:3–7 Translate the river topology to paired synthetic boats
region 16:6–7 Test the edge margin with preflight.py in the synthetic study region
l23 16:7–11 Preserve collection time and position in a CTD report
share 16:6–11 Rebuild the observation union after link loss
l24 16:10–13 Inject an instrument fault, then verify valid brackets resume
recovery 16:6–7,12–13 Verify independent time limits and actual home states
l25 16:5,10–13 Compare field score, held-out temperature error and spatial crossing error
logs 16:10–13 Reconcile a delayed transmission with the independent sensor gap
l26 16:12–13 Implement the policy from starter.py and compare three simulated trials
defence 16:12–13 Audit a JSON mission and present limitations instead of an in-water sign-off"""
rows = dict((key, (pages, note)) for key, pages, note in
            (r.split(' ', 2) for r in evidence.splitlines()))
lessons = []
for p in sorted((root / 'src/content').glob('*.md')):
    lessons.extend((int(p.name[:2]), s[3:]) for s in p.read_text().splitlines() if s.startswith('## '))
assert len(lessons) == len(rows)
path = root / 'COURSE_COVERAGE.md'
heading = '## Individual lesson audit'
output = [path.read_text().split(heading)[0].rstrip(), '', heading, '',
          'The source column identifies the PDF and its printed pages, or a course page for supplementary preparation. A row records a reviewed teaching objective and the student evidence expected. The session register above adds the relevant updates and archives. The calendar talks, individual days within grouped assignments and local projects include new instructional work. A simulation check does not certify an original classroom or field run.', '',
          '| Module | Lesson | Source | Evidence and remaining scope |', '|---|---|---|---|']
for m, header in lessons:
    meta, title = header.split(' | ')
    key, lab, sim, video = meta.split()
    source, note = rows.pop(key)
    ref = source.replace(':', ' pp ').replace('syllabus','Syllabus').replace('calendar','Calendar')
    output.append(f'| {m:02d} | [{title}](https://benhaddley.github.io/MASC/#/lesson/{key}) | {ref} | {note} |')
assert not rows
path.write_text('\n'.join(output) + '\n')
