from mission import run
from statistics import mean

def adaptive(previous,row,peer,goal):
    if previous is None:return None,None
    _,time,x,y,temp=row
    old=previous[4]
    # Only change a north-south leg when it crosses the midpoint.
    if abs(goal[0]-x)>.001 or (old-16)*(temp-16)>0 or temp==old:return None,None
    hit=previous[3]+(16-old)*(y-previous[3])/(temp-old)
    evidence=[r[3] for r in peer if abs(r[4]-16)<.6 and time-r[1]<180]
    centre=.85*hit+.15*mean(evidence) if evidence else hit
    return hit,max(12,min(208,centre+(38 if goal[1]>y else -38)))

if __name__=='__main__':
    boats=run(adaptive,'reference.json')
    assert all(b['done'] and b['received'] and b['hits'] and b['turns'] for b in boats)
    assert boats[0]['invalid']==15
    print("Mission passed")
