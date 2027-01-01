from math import dist
from random import Random
rng = Random(7)
sites = [(rng.randint(20,380),rng.randint(20,200)) for _ in range(100)]
starts = [(30,18),(370,54)]

def greedy(points, here):
    length, path = 0, []
    remaining = list(points)
    while remaining:
        chosen = min(remaining, key=lambda p:dist(p,here))
        length += dist(here,chosen)
        path.append(chosen)
        remaining.remove(chosen)
        here = chosen
    return path, length

for split in [(sites[::2],sites[1::2]), (sorted(sites)[:50],sorted(sites)[50:])]:
    costs = []
    for home, group in zip(starts,split):
        route, metres = greedy(group,home)
        costs.append(metres)
        print("assigned",len(group),"distance",round(metres))
        for x,y in route[:4]:
            print("GO", x, y)
    print("longer route", round(max(costs)))
fixes = sites[:50]
print("unverified",sum(not any(dist(p,q)<=10 for q in fixes) for p in sites))
