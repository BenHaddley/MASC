distance, speed, rate, guard = 3000, 1500, 256, .5
for size in (32,64):
    slot = 8*size/rate + distance/speed + guard
    print(size,"bytes",slot,"s per slot",2*slot,"s frame",8*size/(2*slot),"bit/s per sender")
for kind in range(8):
    for vehicle in range(4):
        for seq in range(256):
            word = (kind << 10) | (vehicle << 8) | seq
            assert (word >> 10,(word >> 8)&3,word&255) == (kind,vehicle,seq)
print("8192 mini-packet payloads round-tripped")
