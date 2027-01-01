"""English candidates for missing or non-English sources."""
import json, subprocess
from concurrent.futures import ThreadPoolExecutor
q={51:'radians and degrees explained',53:'boat crossing river relative velocity physics',55:'fluid pressure and depth explained physics',70:'ship turning circle explained advance transfer tactical diameter',76:'ros2 topic pub command line publish',89:'ROS 2 interfaces msg explained message types',132:'AUV recovery underwater vehicle launch and recovery ship',142:'speed of sound in the ocean temperature pressure salinity profile',144:"Snell's law refraction ray angle explained",146:'underwater acoustics experiment measure speed of sound in water',147:'propagation delay vs transmission delay networking',151:'huffman coding explained short',154:'queuing delay packet loss router networking',169:'ocean fronts and eddies explained',170:'linear regression in python statsmodels scikit-learn',172:'queueing theory introduction waiting lines',179:'MBARI artificial intelligence explore ocean',183:'MAE MSE RMSE R squared explained'}
def go(i):
    r=subprocess.run(['yt-dlp','--flat-playlist','-j','--no-warnings','ytsearch14:'+q[i]],capture_output=True,text=True,timeout=50)
    return i,[(v['id'],v['title'],v.get('channel'),v.get('duration'),v.get('view_count')) for v in map(json.loads,r.stdout.splitlines()) if v.get('duration')]
with ThreadPoolExecutor(5) as ex: res=dict(ex.map(go,q))
json.dump(res,open('research/candidates.json','w'),indent=1,ensure_ascii=False)
for i,r in sorted(res.items()): print(i,q[i]); [print('   ',*x) for x in sorted(r,key=lambda x:(x[3]>179,-(x[4] or 0)))[:7]]
