import json
b=json.load(open('research/brief.json'));d=json.load(open('research/sources.json'));s=json.load(open('research/second.json'))
pick={'Building a Lego-powered Submarine 4.0 - automatic depth control':'KLEH8RJsYgI'}
ids={}
for t,r in d.items():
    if t in pick: ids[t]=pick[t]
    elif r and r[0]['score']>.97 and r[0]['fits']: ids[t]=r[0]['v']
    elif s.get(t) and s[t][0]['score']>.93: ids[t]=s[t][0]['v']
for c in b['clips']:
    c['v']={178:'LQe5giRitgY',188:'Tzgq2-_Yfqo'}.get(c['n'],ids.get(c['source']))
json.dump(b,open('research/brief.json','w'),indent=1,ensure_ascii=False)
print('no id:',[(c['n'],c['source']) for c in b['clips'] if not c['v']])
print(len({c['v'] for c in b['clips'] if c['v']}),'distinct ids')
