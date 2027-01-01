"""Print a compact timestamped transcript: say.py <id> [from] [to] [words per line]"""
import sys; sys.argv, a = [sys.argv[0]], sys.argv[1:]
import importlib.util, io, contextlib
spec = importlib.util.spec_from_file_location('cuts', 'research/cuts.py'); m = importlib.util.module_from_spec(spec)
with contextlib.redirect_stdout(io.StringIO()): spec.loader.exec_module(m)
for one in a[0].split(','):
    v, lo, hi = (one.split(':') + ['0', '99999'])[:3]
    w, f = m.words(v); print('==', v, f)
    if not w: continue
    w = [x for x in w if float(lo) <= x[0] <= float(hi)]
    for i in range(0, len(w), 24): print(int(w[i][0]), ' '.join(x for _, x in w[i:i + 24]))
