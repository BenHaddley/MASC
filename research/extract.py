"""Rebuild the curriculum and clip tables from the pasted brief. Usage: extract.py <transcript.jsonl>"""
import json, re, sys
text = None
for line in open(sys.argv[1]):
    if '190 lessons aboard Nautilus' not in line or 'Appendix C' not in line: continue
    def walk(o):
        global text
        if isinstance(o, str):
            if 'Appendix C — 190 lesson clips' in o and '4. Required curriculum' in o and o.count('\t') > 500: text = text or o
        elif isinstance(o, dict): [walk(v) for v in o.values()]
        elif isinstance(o, list): [walk(v) for v in o]
    walk(json.loads(line))
assert text, 'brief not found'
body = text[text.index('4. Required curriculum'):text.index('5. YouTube production and verification')]
mods, lessons = [], []
for ln in body.splitlines():
    m = re.match(r'Module (\d+) · (.+?) \((\d+) lessons?, (\d+)–(\d+)\)', ln.strip())
    if m: mods.append(dict(i=int(m[1]), title=m[2], count=int(m[3]), first=int(m[4]), last=int(m[5]))); continue
    if mods and ln.startswith('Use ') and 'source' not in mods[-1]: mods[-1]['source'] = ln[4:].rstrip('.')
    c = ln.split('\t')
    if len(c) == 4 and c[0].isdigit(): lessons.append(dict(n=int(c[0]), id=c[1].strip(), mod=mods[-1]['i'], title=c[2].strip(), evidence=c[3].strip()))
sec = lambda s: sum(int(x) * k for x, k in zip(s.split(':'), (3600, 60, 1)))
clips = []
for ln in text[text.index('Appendix C — 190 lesson clips'):].splitlines():
    c = ln.split('\t')
    if len(c) == 8 and c[0].isdigit():
        clips.append(dict(n=int(c[0]), id=c[1].strip(), lesson=c[2].strip(), source=c[3].strip().replace('∣', '|'), start=sec(c[4]), end=sec(c[5]), seconds=int(c[6]), basis=c[7].strip().split('<')[0].strip()))
watch = {}
for ln in text[text.index('Teaching connections for the 22'):].splitlines():
    m = re.match(r'- (\d+) · (.+?) — (.+)', ln)
    if m: watch[int(m[1])] = m[3]
for c in clips: c['watch'] = watch.get(c['n'])
json.dump(dict(modules=mods, lessons=lessons, clips=clips), open('research/brief.json', 'w'), indent=1, ensure_ascii=False)
bad = [c['n'] for c in clips if c['end'] - c['start'] != c['seconds'] or not 0 < c['seconds'] < 180]
print(len(mods), 'modules', len(lessons), 'lessons', len(clips), 'clips', len(watch), 'watch prompts', len({c['source'] for c in clips}), 'distinct titles')
print('bad lengths', bad, '| id mismatch', [a['n'] for a, b in zip(lessons, clips) if a['id'] != b['id'] or a['title'] != b['lesson']], '| dup ids', len(lessons) - len({l['id'] for l in lessons}))
print('module counts ok', all(sum(l['mod'] == m['i'] for l in lessons) == m['count'] for m in mods), {b: sum(c['basis'] == b for c in clips) for b in {c['basis'] for c in clips}})
