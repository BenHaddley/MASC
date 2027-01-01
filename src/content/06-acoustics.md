## l12 12 acoustic link | Budget an acoustic link
+ Separate propagation time, packet airtime and signal loss in a modem exchange.
A modem converts bits into physical waves and back. On shore you can treat radio propagation over a kilometre as nearly instantaneous for a human conversation. At a nominal 1,500 m/s a sound signal needs two thirds of a second. Lowering the data rate cannot remove that delay.
: Packet bits | Airtime | Propagation
$ t_{\rm last}=8B/R+d/c | Last bit arrival time equals eight times payload bytes divided by data rate plus distance divided by sound speed.
B counts bytes, R is useful bits per second, d is range in metres and c is sound speed in metres per second. Both terms give seconds. Start timing when the first bit leaves. Exclude preamble, processing and queueing in this first budget.
> A 100 byte packet at 800 bits per second occupies one second. At 1,500 m and 1,500 m/s add one more second. The first bit arrives when the last bit leaves. Even a zero-length acknowledgement needs another second to get back.
LoRa trades airtime for link margin using spread-spectrum radio. It can serve a surface buoy. Underwater sound faces severe bandwidth limits, echoes from boundaries and Doppler shifts from motion. Internet Protocol addresses packets above the link. It cannot increase the capacity of the physical channel. Large headers and rapid transport retries can consume scarce airtime.
~ Set the calculator to the example. Double range, then restore it and double packet size. Compare which term changes. | Use the displayed sound speed. | The example assumes exactly 1,500 m/s. | Range changes propagation and loss. Bytes change airtime and packet success. The calculated default arrival is about 2.006 s. | A byte is eight bits. Check that frequency is in kilohertz and the data rate in bits per second.
? Which change shortens propagation delay at fixed sound speed? | Reduce separation | Increase the bit rate | Use a smaller header | Only distance changes the travel term. The others reduce transmission time.
! How many seconds are needed to serialise 60 bytes at 240 bits/s? | 2 | Divide 480 bits by 240 bits per second.
= Budget waiting, transmission, travel and acknowledgement separately.

## modem 12 acoustic pab | Follow a packet through Goby
+ Locate a message in the encoder, queue, medium access scheduler and driver.
The historical pAcommsHandler translated MOOS messages into a Goby acoustic networking stack. Its class modem pair used a cable for a controlled test. In software the equivalent is to log each stage and simulate delivery. The current Goby 3 packages have a different deployment model.
: Encoder + queue | Slot scheduler | Modem driver
A schema defines message fields. A codec packs and unpacks them. A queue holds messages until an appropriate slot. Medium access control, or MAC, decides who may transmit. A driver translates the scheduler request into the modem’s protocol. At reception reverse the stages and validate the decoded command before acting.
> A 13-bit mini-packet can express 8,192 patterns. Assign three bits to a type, two to a vehicle and eight to a sequence number. A received hardware indication alone does not prove the application accepted that sequence.
@ python | kind, vehicle, seq = 2, 1, 37\nword = (kind << 10) | (vehicle << 8) | seq\nprint(word, word >> 10, (word >> 8) & 3, word & 255)
Left shifts move the fields into disjoint positions. Bitwise OR joins them. Right shifts and masks extract them. Check field bounds before packing. This teaching format is independent of actual modem commands.
~ Run this example. In Lab 12’s recorded NMEA-style text trace find CATXP, CARXP, CARXD and CACST. Decide which line carries received data. | TX and RX indicate transmit and receive. | A reception start is not a decoded payload. | Expect 2341 then 2, 1, 37. CARXD carries received data. CACST reports receive statistics. | A transmit echo from the local port is not a remote acknowledgement. Keep transmit and receive logs separate.
? The payload is encoded but waits for another sender to finish. Which layer grants its turn? | MAC scheduler | Pressure sensor | Decoder | Slots and contention belong to medium access. Encoding only prepares the bits.
! How many distinct values fit in the two vehicle bits? | 4 | The patterns are zero through three.
= Log queue acceptance, scheduled transmission, reception and application acknowledgement as separate events.

## goby 12 acoustic link | Schedule delayed traffic
+ Construct a slot plan and compare a current Goby installation with the original lab.
Time division multiple access gives each transmitter an assigned interval. In a conservative classroom schedule leave enough time for the entire packet to arrive before the next sender starts. Add guard time for uncertain clocks and processing.
$ S\geq 8B/R+d_{\max}/c+G | A slot must cover airtime plus maximum propagation plus guard time in this schedule.
S and G are seconds, B is bytes, R is bits per second, maximum d is metres and c is m/s. A more efficient schedule can overlap transmissions at separated receivers after checking collision geometry.
: Alpha slot | Guard | Bravo slot
> For 32 bytes at 256 bits/s and 3 km at 1,500 m/s the two terms are 1 and 2 s. Add 0.5 s guard. Two 3.5 s slots give a seven-second frame. A sample just missing its slot may wait almost a frame.
^ goby
### Follow a native publisher when Goby is available
The upstream interprocess example is a useful comparison with MOOS. It requires Goby development tools, CMake and a working graphical Linux session with xterm. These optional commands follow the project’s example guide. Keep the standalone link exercise for headless work.
@ bash | git clone https://github.com/GobySoft/goby3-examples.git\ncd goby3-examples\n./build.sh\nexport PATH="$PWD/build/bin:$PATH"\ncd launch/interprocess/zeromq\ngoby_launch -x basic_publisher_subscriber.launch
Cloning retrieves the examples. Enter the new directory and use its script to configure and compile them. Adding the resulting bin directory to PATH makes the tools visible to the launcher. The last directory holds a ZeroMQ configuration, a set of rules for passing messages between separate processes. The launch starts the gobyd broker, one publisher and two subscriber instances. Compare the messages in both subscriber windows. Stop the launcher with Control-C in its original terminal. If the shell cannot find goby_launch, check the installed apps package and PATH before debugging the message schema.
The Micro-Modem driver and old class tools were version-specific. The package check locates current software. Keep the following simulation available even when a package is missing.
~ Run python3 link.py and compare 32 and 64 byte payloads. Change guard time and interpret wasted capacity versus late collisions. | Count the payload only once per slot. | Divide useful bits by frame length for one sender. | The initial frame lasts 7 s. Each sender gets about 36.57 useful bits/s before losses. | If a queue grows indefinitely, compare the source bits generated per frame with the bits a slot actually carries.
? A stale position waits behind ten older positions. What helps a status stream? | Replace stale queued status with the newest sample | Retry all old positions first | Shorten range units | Status ages rapidly. Preserve event logs separately where complete history matters.
! With three equal 3.5 s slots, give the frame duration in seconds. | 10.5 | Each sender gets one slot per frame.
= Choose a schedule from range, clock uncertainty and traffic freshness.

## l13 13 acoustic ctd | Encode a CTD sample
+ Calculate the bits needed for a bounded measurement and compare with a variable-length integer.
A CTD measures conductivity, temperature and pressure from which depth can be estimated. Conductivity helps estimate salinity. Write a contract for range, resolution, missing values and units before sending any bits. Protocol Buffers define named fields. Goby’s Dynamic Compact Control Language, DCCL, can use explicit bounds to conserve space.
: Physical value | Quantised index | Packed bits
$ b=\lceil\log_2(1+(H-L)/q)\rceil | Bits equal the rounded-up base two logarithm of one plus range divided by resolution.
L and H are inclusive endpoints, q is the step size in the same units and b is bits. Here the endpoints are an exact number of steps apart. The base two logarithm tells how many binary choices are required.
> Whole degrees from 10 to 20 give eleven values. Three bits cover eight, four cover sixteen. Five readings therefore require 20 bits in the fixed body. Store 16° as index 6. Reject codes 11 through 15 unless assigned a documented meaning.
A protobuf unsigned varint uses seven payload bits and a continuation bit per byte. The number 127 fits one byte. 128 needs two. Small values benefit, but a bounded temperature field can be smaller still. Count headers, alignment and other fields separately.
~ Run python3 codec.py. Check the round trip for five 10° samples and a varied set. What if quarter-degree resolution is required? | Count endpoints including both 10 and 20. | Forty intervals yield 41 indices. | Six bits per temperature cover 41 values. Five require 30 bits before other fields. | Silently clipping an out-of-range value makes bad telemetry look valid. Give it a quality flag.
? Which quantity controls the fixed field width? | Number of permitted levels | Latitude alone | Most common value alone | A fixed field must represent every permitted index. Probability matters to variable coding.
! How many bits distinguish 17 permitted values? | 5 | Four bits encode only sixteen states.
= Encode the physical contract before optimising the wire format.

## codec 13 acoustic gulper | Compress unevenly distributed data
+ Derive a temperature probability model and test arithmetic encoding against fixed-width fields.
MIT assumes a uniform depth over 0–100 m with 20°C in the top 10 m, a linear drop to 10°C at 30 m and 10°C below. Round to the nearest degree. Probability mass means the fraction of the total depth interval assigned to each symbol.
> The deepest 70 m and one transition metre round to 10°C. That gives probability 0.71. The first 10 m and one transition metre give 0.11 for 20°C. Each of the nine interior symbols spans 2 m and gets 0.02. These add to one.
: Unit interval | Narrow by symbol | Binary prefix
Arithmetic coding starts with the interval from zero inclusive to one exclusive. Partition it in symbol order according to the probabilities. Keep the observed symbol’s subinterval. Repeat inside that interval. A short binary fraction naming the final region represents the whole sequence if the decoder knows its length and model.
$ I=-\log_2 p | Ideal information in bits is minus the base two logarithm of probability.
Here p is the probability of a symbol. An independent sequence multiplies probabilities and adds information. Five common 10°C samples have ideal information of about 2.47 bits. Five rare interior readings need about 28.22 bits before termination. The latter loses to the fixed 20-bit scheme.
~ Inspect the exact fractions in codec.py. Run it, compare emitted bit lengths and modify one common value at a time. | The decoder must share the same cumulative boundaries. | Look for an entire binary subinterval contained inside the final interval. | Every test decodes to its original list. Rare symbols shrink the interval faster. Depth-conditioned prediction could improve the model. | An interval endpoint chosen with floating-point rounding can cross a boundary. The kit uses rational arithmetic for a small test.
? When can arithmetic coding exceed the fixed width? | When observed symbols are improbable under the model | Whenever the modem is submerged | Never | Rare strings narrow the interval sharply. A distribution improves average cost under matching data.
! What probability does the model give to 15°C? | 0.02 | A two-metre slice out of one hundred metres rounds to 15.
= Compare both the average and the worst case, then verify the decoded values.
