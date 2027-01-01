## l7 7 fleet refuel | Connect two vehicle communities
+ Sketch the two directions of a shore bridge and keep vehicle control local.
Putting every application on the same database makes two vehicles fight over NAV_X. Give each its own database. A third community on shore receives named summaries. Think of the bridge as a selective forwarding rule. A report going out does not establish a command route back.
: Alpha DB | Shore broker | Bravo DB
The older pMOOSBridge used explicit UDP share rules. UDP carries datagrams without guaranteeing delivery. Current examples use pShare with optional uFldNodeBroker and uFldShoreBroker for discovery. A node is one vehicle. The node broker advertises it and the shore broker arranges shared variables.
@ ini | Bridge = src=RETURN_$V, alias=RETURN
This shore broker fragment maps a destination-specific return command to a local name. The broker substitutes a vehicle identifier for $V. In the opposite direction NODE_REPORT_LOCAL becomes NODE_REPORT on shore, retaining the vehicle name in the payload.
> Reserve DB ports 9001 and 9002 and separate bridge listeners 9201 and 9202. A mistaken second launch with the first port can fail before any bridge is involved. Distinguish the database connection from the UDP listener.
~ Run Formation. Break the link for 20 simulated seconds, then restore it. Draw both report paths and the separate command paths. | Compare sent and received counts. | Watch a vehicle’s trail while the link is down. | Navigation continues locally. The browser buffers observations and transfers them on reconnection. Bare UDP needs application logic to do this. | If both vehicles occupy one starting point, check that Gilda reads START_POS2, as corrected in the lab update.
? Reports arrive but only Bravo ignores return. Check what first? | The shore-to-Bravo return alias | Alpha’s depth | Display zoom | A working upstream report says little about a downstream variable mapping.
! How many communities does the diagram require? | 3 | One per vehicle plus shore.
= Keep fast control loops local. Forward only agreed messages between communities.

## paths 7 fleet tsp | Assign and order visit points
+ Split a batch of survey points and compute a short route for each vehicle.
The original challenge gives a shore application, pPointAssign, one hundred labelled points. It partitions them between two vehicles. A path generator called pGenPath orders each share. Allocate by alternating identifiers for balance or by region for shorter transfers. Balance distance as well as point count.
: VISIT_POINT | Split by region | Route update
@ python | remaining = [(3,4),(0,8),(1,0)]\nhere = (0,0)\nwhile remaining:\n    here = min(remaining, key=lambda p: (p[0]-here[0])**2+(p[1]-here[1])**2)\n    remaining.remove(here)\n    print(here)
The list holds pairs in metres. min tests every remaining point with a small unnamed function. Squared distance orders points like distance without a square root. Remove the chosen point so the search terminates. This greedy rule minimises the next step, with no guarantee about total length.
> The first choice is (1,0). From there the squared distances to (3,4) and (0,8) are 20 and 65. Visit (3,4) next. Three points require three then two then one comparisons with the current position.
In the mission, route each VISIT_POINT by vehicle and send the final marker last to both. Wait for it before building the waypoint list. Post points to the variable named by updates. Record WPT_HIT separately.
~ Run python3 paths.py. Compare alternating and regional allocations. Use its first four GO commands in the chart. | Count identifiers before ordering. | A missing last marker leaves a complete-looking queue idle. | Each policy allocates 50 sites per vehicle. Compare the longest of the two distances under each policy. | Inspect the generated mission but change the template. A launch script may overwrite generated files.
? Why send a final marker to each client? | To close the input batch | To erase every visit | To increase speed | The marker tells both generators that route computation can begin.
! How many distance evaluations does greedy selection use for four sites? | 10 | Four plus three plus two plus one.
= Allocation chooses who visits. Ordering chooses when. Actual coverage needs independent evidence.

## l8 8 fleet refuel | Move a simulation across hosts
+ Separate local configuration from network configuration and reason about mission clocks.
Nested autonomy means the shore assigns intent while each vehicle resolves its own motion. First test all communities on one computer. Next move one complete vehicle to a second computer on a controlled lab network. Keep its DB local. Change the address advertised to the peer and the address used to find shore.
: Local vehicle | UDP link | Shore address
@ bash | cd "$HOME/moos-ivp/ivp/missions/m1_alpha"\nls\n./launch_vehicle.sh --help
The first line selects a template mission in the pinned checkout. Listing it reveals separate launchers and meta files. The help screen identifies the options accepted by that revision. Use the GUI build for the graphical shore. To inspect local network addresses use ip address on Linux or ifconfig on macOS.
> At tenfold time warp, one wall-clock minute represents 600 simulated seconds. A 60 s refuel dwell then lasts six real seconds. Running different warps on different machines corrupts timeout comparisons.
Lab 7’s timed exercise allows 10 minutes away, disregarding return travel, then requires a minute at home. Explicitly pause that clock while station keeping. In the multi-host version distribute the same time convention and test the same sequence first on localhost.
~ Compare the vehicle and shore scripts. Write down each endpoint, then simulate an outage during Loiter. Recall both boats at a common simulated time. | localhost on the second machine refers to that machine. | Check community identities and advertised addresses before changing a timer. | Two local tracks persist even while message counts stop. Online, the local receive count catches up. | If debugging across hosts is impractical, use the two simulated agents and record what the simplified link omits.
? Which address must identify a remote shore? | A reachable address on the shore machine | The vehicle’s loopback | Its application alias | Loopback always resolves locally. An alias identifies a process, not a network endpoint.
! At warp 5 how many real seconds represent a simulated minute? | 12 | Divide simulated duration by warp.
= Prove one-host operation before moving an endpoint.

## replan 8 fleet tsp | Replan from actual visits
+ Use measured positions to decide which survey sites still need a visit.
The helm can advance past a point when it crosses a capture line or starts to slip away. A survey contract may demand a sample within ten metres. The navigation decision and the scientific decision can disagree.
$ d_i=\min_j\sqrt{(x_j-X_i)^2+(y_j-Y_i)^2} | For site i find the smallest distance from any recorded position j to that site.
Capital X and Y are site coordinates in metres. Lowercase x and y are measured positions. The minimum distance d is only as accurate as your sampling rate.
: Track log | Check radius | Missed points
> Site (40,20) and fix (46,28) are exactly 10 m apart. A less-than-or-equal test accepts the fix. At (47,28) the distance is about 10.63 m and the site remains open.
@ python | from math import dist\nmissed = [p for p in sites if not any(dist(p,q)<=10 for q in fixes)]
Given non-empty point lists, any stops on the first qualifying fix. The outer filter keeps sites lacking such a fix. The companion script supplies data. Sort missed sites from the current position and replace the pending route.
~ Run a waypoint mission. Pause after the first turn, remove the visited point from the program, add a missed site and apply the new route. | Do not reset the vehicle. | Keep the trail as evidence of what happened before the edit. | The next course changes while time continues. Add a stop limit if a site remains unreachable after two passes. | At sparse logging rates the path can cross a site between samples. Increase logging or test distance to a line segment.
? Which evidence should retire a sample site? | A valid fix and sample inside tolerance | Route index alone | A command transmission | A waypoint transition can occur outside the scientific tolerance.
! A site has offsets 5 m and 12 m. Give its distance in metres. | 13 | The squared offsets sum to 169.
= Replan only unfinished work, preserve the earlier track and bound retries.
