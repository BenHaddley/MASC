tp, fn, fp, tn = 16, 4, 8, 72
print("detection",tp/(tp+fn),"false alarm",fp/(fp+tn),"precision",tp/(tp+fp))
truth = {'01':True, '02':False, '03':True}
reports = [('01',True),('01',True),('02',True)]
merged = {}
for key,value in reports:
    if key in merged and merged[key] != value:
        merged[key] = None
    else:
        merged[key] = value
scores = {True:{True:10, False:-50, None:-75},False:{True:-25, False:5, None:0}}
print("first game",sum(scores[v][merged.get(k)] for k,v in truth.items()))
for p in (0.1,0.3,0.8):
    print(p, "report",35*p-25,"omit",-50*p)
for r in (0,.6,1):
    print(r,"false alarm",(.2+r)/2, "correct",.8+.2*(1-r))
