for w in (.5,.75,1):
    scores = {'north':100+10*w,'east':40+90*w}
    print(w,scores,max(scores,key=scores.get))
target,slope=358,2
for h in (359,0,1,2,48):
    error=(h-target+180)%360-180
    print(h,max(0,100-slope*abs(error)))
