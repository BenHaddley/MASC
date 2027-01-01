import json, subprocess, sys
b=json.load(open('research/brief.json'))
for c in b['clips']:
    if c['source'].startswith('Python Full Course for free'): c['v']='ix9cRaBkVe0'
json.dump(b,open('research/brief.json','w'),indent=1,ensure_ascii=False)
