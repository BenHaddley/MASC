"""Extract the supplied Appendix D. Fail closed on any ID or transfer drift."""
import json
import re
from pathlib import Path
import sys

root = Path(__file__).resolve().parents[1]
doc = Path(sys.argv[1]).read_text().split('Appendix D — Individual teaching plans')[-1]
cards = re.findall(
    r'^(\d+) · (.+?) · (\S+)\nNautilus mission — (.*)\n\nChallenge — (.*)\n\n'
    r'Predict and recall on day 1 — (.*)\n\nHints\n1\. (.*)\n2\. (.*)\n3\. (.*)\n'
    r'Pass evidence — (.*)\n- Day 3 · Debug — (.*)\n- Day 7 · Independent run — (.*)\n'
    r'- Day 21 · Transfer — (.*)', doc, re.M)
course = json.loads((root / 'src/core/curriculum.json').read_text())['lessons']
assert len(cards) == len(course) == 190
plans = []
for row, (n, title, key, mission, challenge, question, a, b, c, rule, fault, variant, transfer) in zip(course, cards):
    assert (row['n'], row['id']) == (int(n), key)
    later = re.fullmatch(r'Lesson (\d+) · .+ \(([^()]+)\)\.', transfer)
    if later:
        dest = int(later[1])
        assert dest > int(n) and later[2] == course[dest - 1]['id'], (key, transfer)
    else:
        assert int(n) == 190 and transfer.startswith('Post-course replay')
    plans.append(dict(lessonId=key, number=int(n), module=row['mod'], skill=title, mission=mission,
                      challenge=challenge, watch=question, hints=[a,b,c], evidence=rule, fault=fault,
                      variant=variant, transfer=transfer, destination=later[2] if later else None, days=[1,3,7,21]))
(root / 'research/MASC-190-Lesson-Plans.json').write_text(json.dumps(plans, ensure_ascii=False, indent=2)+'\n')
