"""Read captions around each cut and propose the nearest natural pause. Writes research/cuts.json"""
import json, os, re
b = json.load(open('research/brief.json'))
def words(v):
    fs = [f for f in os.listdir('research/captions') if f.startswith(v + '.')]
    if not fs: return None, None
    pref = lambda f: (['en-orig', 'en-US', 'en-GB', 'en'].index(f[len(v) + 1:-6]) if f[len(v) + 1:-6] in ['en-orig', 'en-US', 'en-GB', 'en'] else 9)
    f = sorted(fs, key=pref)[0]; w = []
    for e in json.load(open('research/captions/' + f)).get('events', []):
        segs = [s for s in e.get('segs') or [] if s.get('utf8', '').strip()]
        t0 = e.get('tStartMs', 0) / 1000; d = e.get('dDurationMs', 0) / 1000
        timed = any('tOffsetMs' in s for s in segs)
        toks = [(t0 + s.get('tOffsetMs', 0) / 1000, x) for s in segs for x in s['utf8'].split()] if timed else []
        if not timed:
            xs = ' '.join(s['utf8'] for s in segs).split(); toks = [(t0 + d * i / max(1, len(xs)), x) for i, x in enumerate(xs)]
        w += toks
    w.sort(key=lambda p: p[0]); return w, f
def boundary(w, lo, hi, want):
    best = None
    for i in range(1, len(w)):
        t = w[i][0]
        if not lo <= t <= hi: continue
        gap = min(2.5, t - w[i - 1][0]); s = gap + (1.6 if re.search(r'[.?!]["”)]?$', w[i - 1][1]) else 0) + (.5 if w[i][1].lower().strip(',') in ('so', 'now', 'okay', 'ok', 'next', 'and', 'the', 'in', 'let\'s', 'if') else 0) - abs(t - want) * .09
        if best is None or s > best[0]: best = (s, t, i)
    return best
out = []
for c in b['clips']:
    r = dict(n=c['n'], id=c['id'], v=c['v'], start=c['start'], end=c['end'])
    w, f = words(c['v']) if c['v'] else (None, None)
    if w:
        r['file'] = f; s, e = c['start'], c['end']
        bs = boundary(w, s - 3, s + 7, s) if s > 2 else None; ns = int(bs[1]) if bs else s
        be = boundary(w, e - 12, min(e + 4, ns + 179), e) if c['basis'] != 'Full' else None; ne = int(be[1]) if be else e
        ne = min(ne, ns + 179)
        r.update(ns=ns, ne=ne, before=' '.join(x for t, x in w if ns - 4 <= t < ns), first=' '.join([x for t, x in w if t >= ns][:22]), last=' '.join([x for t, x in w if t < ne][-22:]), after=' '.join([x for t, x in w if t >= ne][:7]), words=sum(ns <= t < ne for t, _ in w), text=' '.join(x for t, x in w if ns <= t < ne))
    out.append(r)
json.dump(out, open('research/cuts.json', 'w'), indent=1, ensure_ascii=False)
L = {c['n']: c for c in b['clips']}
for r in out:
    c = L[r['n']]
    if 'file' not in r: print(f"{r['n']} {c['lesson']} | {c['source'][:50]} | NO CAPTIONS"); continue
    print(f"{r['n']} {c['lesson']} [{c['start']}-{c['end']} > {r['ns']}-{r['ne']} {r['words']}w] {r['first']} … {r['last']} || {r['after']}")
