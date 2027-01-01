"""Full metadata for matched sources: runtime, language, captions, embedding. No video downloads."""
import json, subprocess, sys, os
from concurrent.futures import ThreadPoolExecutor
ids = sys.argv[2:]; out = sys.argv[1]
def one(v):
    r = subprocess.run(['yt-dlp', '-j', '--skip-download', '--no-warnings', '--ignore-no-formats-error', 'https://www.youtube.com/watch?v=' + v], capture_output=True, text=True, timeout=55)
    try: d = json.loads(r.stdout)
    except Exception: return v, {'error': (r.stderr or 'no data').strip()[-200:]}
    return v, dict(title=d['title'], channel=d.get('channel'), duration=d.get('duration'), language=d.get('language'), embed=d.get('playable_in_embed'), age=d.get('age_limit'), date=d.get('upload_date'), availability=d.get('availability'),
        subs=sorted(d.get('subtitles') or {})[:12], auto=[k for k in (d.get('automatic_captions') or {}) if k.endswith('-orig') or k == 'en'], chapters=[[round(c['start_time']), c['title']] for c in d.get('chapters') or []], licence=d.get('license'))
with ThreadPoolExecutor(5) as ex: res = dict(ex.map(one, ids))
json.dump(res, open(out, 'w'), indent=1, ensure_ascii=False)
print(out, len(res), 'errors', {k: v['error'] for k, v in res.items() if 'error' in v})
