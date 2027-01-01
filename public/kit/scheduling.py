from collections import deque
jobs = deque([(1, 8), (2, 1), (3, 4)])
completed = 0
while jobs:
    received, remaining = jobs.popleft()
    remaining -= 1  # spend one bounded slice on this request
    if remaining:
        jobs.append((received, remaining))
    else:
        completed += 1
        print("received", received, "calculated", completed)

