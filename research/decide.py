"""Turn the brief, metadata and caption review into src/core/clips.json and curriculum.json."""
import json, glob, subprocess
subprocess.run(['python3', 'research/cuts.py'], capture_output=True, check=True)
b = json.load(open('research/brief.json')); cuts = {c['n']: c for c in json.load(open('research/cuts.json'))}
meta = {}
for f in sorted(glob.glob('research/meta?.json')): meta.update({k: v for k, v in json.load(open(f)).items() if 'error' not in v})
# lesson number: (video, start, end, what the captions say)
swap = {
 5: ('EhqxmbCnGFo', 0, 55, 'Assigned cut compared thrusters. This one explains how a rudder deflects water and turns a hull.'),
 11: ('-TkoO8Z07hI', 84, 138, 'Spanish source replaced. Names the two tools needed, a text editor and a compiler.'),
 40: ('ix9cRaBkVe0', 8583, None, 'Two videos share this title. The 2024 edition has lists at this chapter.'),
 44: ('pi367KQ2y8U', 0, 142, 'Assigned cut described a folder layout. This one covers missing values, types and duplicates.'),
 51: ('wqSykwZuhYU', 0, 168, 'Thai source replaced. Relates 360 degrees to 2 pi radians.'),
 53: ('UGTmOCJ0NKI', 197, 318, 'Spanish source replaced. Adds boat and river velocity, then finds the resultant and direction.'),
 55: ('xP3cg6W0Zys', 0, 173, 'Spanish source not found. Explains why pressure rises with depth.'),
 61: ('bh7cfI9K3-0', 0, 134, 'Assigned cut compared Euler conventions. This one names all six motions.'),
 62: ('MqdBrTbhL78', 0, 105, 'Assigned cut described a syringe motor. This one covers ballast, trim tanks and neutral buoyancy.'),
 67: ('EhqxmbCnGFo', 77, 114, 'Recut to avoid lesson 5. Turning force comes from water moving over the blade.'),
 70: ('hmbkbAGyBv0', 0, 133, 'Portuguese source replaced. Defines advance, transfer and turning diameter.'),
 83: ('i9OabCaKEmU', 0, 162, 'Assigned cut was about camera triggers. This one explains meeting a deadline on every cycle.'),
 89: ('WzOopOkrowA', 156, 217, 'Korean source replaced. Publisher, topic and subscriber on one robot.'),
 110: ('cGI8mrIanpk', 188, 241, 'Hindi source replaced. Hard iron bias is measured and subtracted.'),
 142: ('uLM7HDxtYsA', 27, 67, 'Assigned title not found. Temperature and pressure change sound speed with depth.'),
 143: ('uLM7HDxtYsA', 67, 133, 'Assigned cut was a class skit. This one explains bending into the slow layer.'),
 146: ('kUjpNXWESqI', 0, 82, 'Japanese source replaced. Two ways a survey measures sound velocity.'),
 147: ('Ed4KkVo23kQ', 0, 62, 'Portuguese source replaced. Transmission delay against propagation delay.'),
 151: ('JsTptu56GM8', 205, 326, 'Assigned title not found. Builds a Huffman tree and states the saving.'),
 154: ('7rLROSYcQU8', 0, 137, 'Portuguese source replaced. A slow link fills a queue and drops packets.'),
 156: ('wBjkL-E7fmc', 0, 126, 'Assigned cut ended on a failed weld. This one shows a small acoustic network.'),
 161: ('1pmBjIZ20pE', 0, 162, 'Assigned cut introduced warehouses. This one covers the visiting-order problem.'),
 163: ('Be5lL0pcAL4', 0, 125, 'Assigned cut led into another clip. This one covers altitude, lines and overlap.'),
 169: ('wJF_EKTDqiI', 171, 247, 'Russian source replaced. Satellite temperature picture with fronts and eddies.'),
 170: ('4hUHwfSHJ7E', 77, 146, 'Portuguese source replaced. Fits a least-squares model and reads the estimates.'),
 172: ('Yo7LG_JeJos', 0, 158, 'Spanish source replaced. Arrival rate, service rate and utilisation.'),
 183: ('SH4soR1O7fY', 49, 200, 'Russian source replaced. Works through absolute, squared and root mean squared error.'),
 190: ('vBU1hybL8uk', 0, 173, 'Assigned cut was a course outro. This one covers claim, evidence and reasoning.'),
}
gap = {
 2: 'Describes a radio, lights and a ballast light. No pressure housing, planes or CTD.',
 9: 'Music only. Nothing explains the mission phases.',
 10: 'Poolside chatter with no explanation.',
 86: 'History of the software project, not a running MOOS community.',
 96: 'A camera tutorial sign-off. Nothing crosses between two systems.',
 113: 'Shows library installation. Surface offset is not mentioned.',
 114: 'Music only. Bottom lock is not explained.',
 121: 'Covers the measurement covariance. Outlier rejection is not mentioned.',
 130: 'Music only. No contact appears or retires.',
 131: 'Introduces survey boats. Cross-track error is not mentioned.',
 145: 'Describes a simulator without explaining an echo.',
 157: 'Describes a seabed cage task. Vehicle communities are not explained.',
 164: 'Introduces a research group. Combining observations is not covered.',
 166: 'Speaker introduction with no comparison of strategies.',
 132: 'Assigned title not found and no captioned substitute yet.',
 179: 'Assigned title not found and no suitable substitute yet.',
 144: 'Italian optics lesson. No suitable English substitute yet.',
}
trim = {8: (65, 143), 24: (3364, 3515)}
L = {l['n']: l for l in b['lessons']}; out = []
for c in b['clips']:
    n, k = c['n'], cuts[c['n']]; v, s, e, note = c['v'], c['start'], c['end'], ''
    if n in swap:
        v, s, e2, note = swap[n]; e = e2 or c['end']; state, action = 'captions', 'replaced'
        if n == 40: s, e = k['ns'], k['ne']
    elif n in gap: state, action, note = 'gap', 'rejected', gap[n]
    elif 'file' in k and k['words'] > 20:
        state, action = 'captions', 'kept'
        s, e = trim.get(n, (k['ns'], k['ne']))
        note = 'Opens “' + ' '.join(k['first'].split()[:9]) + '…”'
        if (s, e) != (c['start'], c['end']): action = 'recut'
    else: state, action, note = 'unheard', 'kept', 'No usable English captions. Needs a person to watch it.'
    m = meta.get(v) or {}
    if m.get('duration') and action != 'rejected': e = min(e, int(m['duration']))
    out.append(dict(n=n, id=c['id'], v=v, start=s, end=e, title=m.get('title') or c['source'], channel=m.get('channel'), runtime=m.get('duration'), language=(m.get('language') or 'unknown')[:5],
        embed=m.get('embed'), basis=c['basis'], assigned=[c['start'], c['end']], action=action, review=state, note=note, watch=c.get('watch'), checked='2027-01-01', played=None))
json.dump(out, open('src/core/clips.json', 'w'), indent=1, ensure_ascii=False)
json.dump(dict(modules=b['modules'], lessons=b['lessons']), open('src/core/curriculum.json', 'w'), indent=1, ensure_ascii=False)
from collections import Counter
print(Counter(o['review'] for o in out), Counter(o['action'] for o in out)); ok = [o for o in out if o['review'] != 'gap']
print('bad length', [o['n'] for o in ok if not 0 < o['end'] - o['start'] < 180], 'no id', [o['n'] for o in out if not o['v']], 'no runtime', [o['n'] for o in ok if not o['runtime']], 'past end', [o['n'] for o in ok if o['runtime'] and o['end'] > o['runtime']])
ov = [(a['n'], c['n']) for i, a in enumerate(ok) for c in ok[i + 1:] if a['v'] == c['v'] and a['start'] < c['end'] and c['start'] < a['end']]
print('overlap', ov, 'non-English', [(o['n'], o['language']) for o in ok if o['language'][:2] not in ('en', 'un')], 'sources', len({o['v'] for o in ok}))
print('unheard', [o['n'] for o in out if o['review'] == 'unheard'])
print([(n, cuts[n]['first'][:80], cuts[n]['last'][-60:]) for n in (39, 40, 41, 76)])
