"""Exact arithmetic interval exercise. Decoder knows the symbol count."""
from fractions import Fraction as F
from random import Random
from math import ceil
weights = [71]+[2]*9+[11]
assert sum(weights)==100
cuts = [F(sum(weights[:i]),100) for i in range(12)]

def encode(samples):
    lo,hi = F(0),F(1)
    for t in samples:
        if not 10 <= t <= 20:
            raise ValueError("temperature out of range")
        a,b = cuts[t-10:t-8]
        lo,hi = lo+(hi-lo)*a,lo+(hi-lo)*b
    bits = 1
    while True:  # find a complete binary cell inside the interval
        denom = 2**bits
        k = ceil(lo*denom)
        if F(k+1,denom)<=hi:
            return format(k,'0%db'%bits)
        bits += 1

def decode(bits,count):
    x = F(int(bits,2),2**len(bits))
    values=[]
    for _ in range(count):
        i=next(i for i in range(11) if cuts[i]<=x<cuts[i+1])
        values.append(10+i)
        x=(x-cuts[i])/(cuts[i+1]-cuts[i])
    return values

rng=Random(13)
tests=[[10]*5,[19,19,18,17,17],[15]*5]
for _ in range(10):
    tests.append(rng.choices(range(10,21),weights,k=5))
for values in tests:
    data=encode(values)
    assert decode(data,5)==values
    print(values,len(data),"bits vs 20 fixed",data)
