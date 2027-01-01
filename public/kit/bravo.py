region, depth, submerged, leg, dwell = 'west', 0, 0, 0, 0
ascent = 1  # metres per simulated second
for t in range(1, 801):
    if submerged >= 200:
        if depth > 0:
            depth = max(0, depth - ascent)
            if depth == 0:
                print(t, "at surface")
        else:
            dwell += 1
            if dwell == 60:
                print(t, "resume", region)
                submerged = dwell = 0
        continue
    goal = 30 if region == 'west' else 10
    depth += max(-ascent, min(1, goal-depth))
    submerged += 1
    leg += 1
    if leg == 150:
        region = 'east' if region == 'west' else 'west'
        leg = 0
        print(t, "new region", region)
    if submerged == 200:
        print(t, "surface requested")

