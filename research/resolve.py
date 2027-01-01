"""Find the YouTube ID for each source title. Metadata only, no video downloads."""
import json, subprocess, re, unicodedata, sys, os, difflib
from concurrent.futures import ThreadPoolExecutor
b = json.load(open('research/brief.json'))
out = 'research/sources.json'
done = json.load(open(out)) if os.path.exists(out) else {}
def norm(s): return ' '.join(re.findall(r'\w+', unicodedata.normalize('NFKC', s).lower()))
titles = list(dict.fromkeys(c['source'] for c in b['clips']))
def find(t):
    if done.get(t): return t, done[t]
    need = max(c['end'] for c in b['clips'] if c['source'] == t)
    full = [c['end'] for c in b['clips'] if c['source'] == t and c['basis'] == 'Full']
    r = subprocess.run(['yt-dlp', '--flat-playlist', '-j', '--no-warnings', 'ytsearch12:' + t], capture_output=True, text=True, timeout=120)
    rows = []
    for ln in r.stdout.splitlines():
        v = json.loads(ln); d = v.get('duration') or 0
        rows.append(dict(v=v['id'], title=v['title'], channel=v.get('channel'), duration=d, views=v.get('view_count'),
            score=round(difflib.SequenceMatcher(None, norm(t), norm(v['title'])).ratio(), 3), fits=d >= need, full=bool(full) and abs(d - full[0]) <= 2))
    rows.sort(key=lambda r: (-(r['score'] > .97), -r['full'], -r['fits'], -r['score'], -(r['views'] or 0)))
    return t, rows[:5]
with ThreadPoolExecutor(5) as ex:
    for t, rows in ex.map(find, titles): done[t] = rows
json.dump(done, open(out, 'w'), indent=1, ensure_ascii=False)
exact = {t for t, r in done.items() if r and r[0]['score'] > .97 and r[0]['fits']}
print(len(exact), 'exact title + runtime fits, of', len(titles))
for t in titles:
    r = done[t]
    same = [x for x in r if x['score'] > .97 and x['fits']]
    if t not in exact: print('MISS', repr(t), [(x['v'], x['title'][:60], x['duration'], x['score']) for x in r[:2]])
    elif len(same) > 1: print('AMBIG', repr(t[:60]), [(x['v'], x['channel'], x['duration'], x['full']) for x in same])
