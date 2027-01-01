"""Independent 2 m per tick point-mass exercise. No hardware interface."""
import json,math

def run(policy, filename, fault=True, blackout=True):
    boats=[]
    for i in range(2):
        x=30+200*i
        route=[(x+40*j,y) for j in range(4) for y in ((190,20) if j%2==0 else (20,190))]
        boats.append(dict(id=i,home=(x,20),pos=(x,20),route=route,track=[],obs=[],
                          previous=None,received=[],sent=0,invalid=0,turns=0,hits=[],done=False))
    for t in range(1,701):
        for b in boats:
            if b['done']:continue
            if t==520:b['route'].clear()
            target=b['route'][0] if b['route'] else b['home']
            x,y=b['pos']
            d=math.dist(target,b['pos'])
            step=min(1,2/max(.001,d))
            x,y=x+(target[0]-x)*step,y+(target[1]-y)*step
            b['pos']=(x,y)
            b['track'].append((t,x,y))
            if d<=2:
                if not b['route']:
                    b['done']=True
                    continue
                b['route'].pop(0)
            if not b['route']:continue
            if fault and b['id']==0 and 30<=t<45:
                b['invalid']+=1
                b['previous']=None
                continue
            # Only the simulated instrument can read ground truth.
            front=105+20*math.sin(x/55-t/110)
            row=(b['id'],t,x,y,16+8/math.pi*math.atan((y-front)/12))
            b['obs'].append(row)
            hit,turn=policy(b['previous'],row,b['received'],b['route'][0])
            b['previous']=row
            if hit is not None:b['hits'].append((t,hit))
            if turn is not None:
                b['turns']+=1
                for j in range(min(2,len(b['route']))):
                    b['route'][j]=(b['route'][j][0],turn)
        if not blackout or not 60<=t<120:
            for i,b in enumerate(boats):
                boats[1-i]['received'].extend(b['obs'][b['sent']:])
                b['sent']=len(b['obs'])
        if all(b['done'] for b in boats):break
    with open(filename,'w') as f:json.dump(dict(seconds=t,vehicles=boats),f,indent=1)
    for b in boats:
        print(b['id'],"home",b['done'],"hits",len(b['hits']),"turns",b['turns'],
              "received",len(b['received']),"missed",b['invalid'])
    return boats
