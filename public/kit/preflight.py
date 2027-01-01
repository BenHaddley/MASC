points=[(30,18),(50,185),(360,55)]
margin=2*3+8+4
for x,y in points:
    distance=min(x,400-x,y,220-y)
    print((x,y),distance,"m","pass" if distance>=margin else "outside buffer")
