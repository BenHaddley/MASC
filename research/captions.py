"""Fetch caption text only (no video) for cut-point review. captions.py <part> <parts>"""
import json, subprocess, sys, os, time
part, parts = map(int, sys.argv[1:]); b = json.load(open('research/brief.json'))
ids = list(dict.fromkeys(c['v'] for c in b['clips'] if c['v']))[part::parts]
os.makedirs('research/captions', exist_ok=True); bad = []
for v in ids:
    if any(f.startswith(v + '.') for f in os.listdir('research/captions')): continue
    r = subprocess.run(['yt-dlp', '--skip-download', '--write-subs', '--write-auto-subs', '--sub-langs', 'en-orig,en,en-US,en-GB', '--sub-format', 'json3', '--no-warnings', '-o', 'research/captions/%(id)s', 'https://www.youtube.com/watch?v=' + v], capture_output=True, text=True, timeout=50)
    if not any(f.startswith(v + '.') for f in os.listdir('research/captions')): bad.append((v, (r.stderr or 'none').strip()[-90:]))
print(part, len(ids), 'without captions', bad)
