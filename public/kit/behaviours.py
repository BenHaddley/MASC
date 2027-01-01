previous, due, start = None, [], -100
reference, offset, duration = 340,45,10
for now in range(50):
    index = int(now>=4) + int(now>=20)
    if previous is not None and index != previous:
        due.append(now+5)
    previous=index
    while due and due[0]<=now:
        print("pulse",due.pop(0))
        start=now
    active = start<=now<start+duration
    target=(reference+offset)%360 if active else None
    print(now, "target",target)
