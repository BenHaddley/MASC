"""Second pass for unmatched titles: shorter queries, then original title from oEmbed."""
import json, subprocess, re, unicodedata, difflib, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor
b = json.load(open('research/brief.json')); done = json.load(open('research/sources.json'))
norm = lambda s: ' '.join(re.findall(r'\w+', unicodedata.normalize('NFKC', s).lower()))
known = {'Autonomous Underwater Vehicle': ['i1T70Ev2AYs'], 'Underwater Acoustic Navigation and Communication': ['m2hFoyinUOA']}
def oembed(v):
    try:
        u = 'https://www.youtube.com/oembed?format=json&url=' + urllib.parse.quote('https://www.youtube.com/watch?v=' + v)
        return json.load(urllib.request.urlopen(u, timeout=15))
    except Exception as e: return {'error': str(e)}
def go(t):
    need = max(c['end'] for c in b['clips'] if c['source'] == t)
    parts = [p.strip() for p in re.split(r'[|｜:?¿(]', t) if len(p.strip()) > 8]
    qs = {t.replace('￼', ''), *parts[:2], ' '.join(norm(t).split()[:7])}
    ids = {v: None for v in known.get(t, [])}
    for q in qs:
        r = subprocess.run(['yt-dlp', '--flat-playlist', '-j', '--no-warnings', 'ytsearch15:' + q], capture_output=True, text=True, timeout=50)
        for ln in r.stdout.splitlines():
            v = json.loads(ln)
            if (v.get('duration') or 0) >= need - 1: ids.setdefault(v['id'], v.get('duration'))
    best = []
    for v, d in list(ids.items())[:45]:
        o = oembed(v)
        if 'title' in o: best.append(dict(v=v, title=o['title'], channel=o['author_name'], duration=d, score=round(difflib.SequenceMatcher(None, norm(t), norm(o['title'])).ratio(), 3)))
    best.sort(key=lambda r: -r['score'])
    return t, best[:3]
miss = [t for t, r in done.items() if not (r and r[0]['score'] > .97 and r[0]['fits']) and 'Feature Tracing' not in t]
with ThreadPoolExecutor(8) as ex: res = dict(ex.map(go, miss))
json.dump(res, open('research/second.json', 'w'), indent=1, ensure_ascii=False)
for t, r in res.items(): print('OK  ' if r and r[0]['score'] > .93 else 'MISS', t[:70], [(x['v'], x['title'][:60], x['channel'], x['duration'], x['score']) for x in r[:1 if r and r[0]['score'] > .93 else 2]])
