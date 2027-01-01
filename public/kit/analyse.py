import json, sys, math
with open(sys.argv[1]) as f:
    data=json.load(f)
settings=data['settings']
for ship in data['vehicles']:
    rows=ship['observations']
    gaps=[a['t'] for a,b in zip(rows,rows[1:]) if b['t']-a['t']>1]
    errors=[]
    for cross in ship['crossings']:
        if not rows: continue
        x,y=cross['x'],cross['y']
        t=cross.get('t')
        if t is None:
            t=min(rows,key=lambda r:math.hypot(r['x']-x,r['y']-y))['t']
        actual=105+settings['slope']*(x-200)+19*math.sin(x/56-t/85)+settings['drift']*t
        errors.append((actual-y)**2)
    print(ship['state'],len(rows),"samples, gaps after",gaps,
          "approximate crossing RMS (m)",math.sqrt(sum(errors)/len(errors)) if errors else "undefined")
