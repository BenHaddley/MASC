"""Pack authored teaching fixtures, keyed by the stable course identifier."""
from pathlib import Path
import json
import re
root = Path(__file__).resolve().parent
plans = json.loads((root/'MASC-190-Lesson-Plans.json').read_text())
cases = {}
for line in (root/'trials.txt').read_text().splitlines():
    if not line: continue
    n, answer, model, symptom, repair, wrong, query, right, alt = line.split('|')
    key = plans[int(n)-1]['lessonId']
    assert key not in cases and len(model.split(' / ')) == 3, line
    def expand(text, i):
        return re.sub(r'\[([^;\]]+);([^\]]+)\]',lambda m:m[i+1],text)
    cases[key] = dict(answer=answer, model=model.split(' / '), symptom=symptom, repair=repair,
                      wrong=wrong, variants=[[expand(t,i) for t in (query,right,alt)] for i in range(2)])
(root/'teaching-cases.json').write_text(json.dumps(cases,indent=2,ensure_ascii=False)+'\n')
print(len(cases),'teaching cases')
