## l9 9 fleet search | Deliver an inter-vehicle message
+ Trace a packet across uField and identify a blocked transmission.
One boat finds an object that the other can examine more closely. The sender publishes a local envelope. The simulated shore communications service tests delivery rules. A receiver unwraps the envelope and publishes its contents locally. uField is the suite that models these distributed interactions.
: NODE_MESSAGE_LOCAL | uFldNodeComms | uFldMessageHandler
@ ini | NODE_MESSAGE_LOCAL=src_node=alpha,dest_node=bravo,var_name=SITE,string_val="x=12,y=40"
Here the source and destination are vehicle names, SITE is the receiving variable and quotes protect the comma. A missing quote can make the parser misread a coordinate as another envelope field. A valid message still needs current node reports for the range check.
> Alpha at (0,0) and Bravo at (60,80) are 100 m apart. The first messaging exercise illustrates 500 m. The scored search restricts range to 100 m. Under an inclusive rule a metre of additional eastward separation breaks the second link.
~ Use two vehicles in Area search. Disable the link while they are outside 100 m, using the displayed separation. Restore it inside that limit. | Compare the two vehicle counters. | The switch implements your rule manually. | Unsent samples accumulate and the receiver catches up on restoration. In native logs compare node reports with the blocked-message counters. | If shore sees a report that the vehicle never receives, check both broker aliases and the handler’s destination.
? Why might a syntactically correct message be blocked? | The last node reports place peers out of range | The receiving vehicle is moving | The payload contains a quoted comma | The relay uses position and policy. Motion or correctly quoted data alone do not prohibit delivery.
! At offsets 30 and 40 m, what is separation in metres? | 50 | Use the right triangle, not the sum of axis distances.
= Check the envelope, physical policy and receiving publication separately.

## bridge 9 db search | Diagnose silent sensor bridges
+ Restore a missing vehicle-specific configuration acknowledgement.
A hazard-sensor emulator runs on shore in this exercise. Several vehicles request different settings. Shore therefore appends the vehicle name. The on-board algorithm expects one common local variable so its code can run unchanged on every boat.
@ ini | BRIDGE = src=UHZ_HAZARD_REPORT_$V, alias=UHZ_HAZARD_REPORT\nBRIDGE = src=UHZ_CONFIG_ACK_$V, alias=UHZ_CONFIG_ACK
The two rules belong to the shore broker. The first routes observations. The second routes confirmation of a configuration. Seeing the requested settings in the operator window is weaker evidence than seeing the acknowledged settings on the vehicle.
: Request | Shore acknowledgement | Local alias
> Shore shows UHZ_CONFIG_ACK_JAKE at 24 s. Jake’s local scope has no UHZ_CONFIG_ACK. If the node report is current, follow the suffix substitution before changing detector sensitivity.
~ In the MOOS sandbox disable SpeedCheck, publish three values and decide what the raw posts prove. Restore it and publish again. Write equivalent probes for the two native aliases. | Start where information originates. | Compare source, name and time on both sides. | Raw traffic proves publication. FAST only updates with the subscriber enabled. The analogue of FAST here is a confirmed local acknowledgement. | A configuration request may be ignored during a cooldown. Look for the acknowledgement before trusting a new swath width.
? What confirms a requested change at the vehicle? | A fresh local acknowledgement | The outgoing request alone | An old report | Only a matching response documents acceptance and delivery.
! Enter the suffix-free acknowledgement variable. | UHZ_CONFIG_ACK | The alias strips the destination suffix for the local client.
= Record requests and acknowledgements as different events.

## l10 10 fleet search | Design a coverage pattern
+ Turn a rectangular search area and a sensor footprint into parallel survey legs.
A lawnmower pattern alternates long parallel passes connected at their ends. The sensor sees a strip called a swath. A camera needs light and clear water. Imaging sonar measures sound echoes and can work in turbid water. Either can miss objects between widely spaced tracks.
$ n=\lceil W/s\rceil,\qquad t=nL/v | Divide width by track spacing and round up. Multiply the leg count by length and divide by speed.
W is cross-track width in metres, s is centreline spacing in metres, n is leg count, L is along-track length in metres and v is speed in m/s. Time t in seconds excludes turns. Place the first and last tracks within half a footprint of the boundaries. Confirm whether the instrument specifies half-width or full width.
: Footprint | Parallel strips | Turn allowance
> With a 100 m wide region and a full 25 m footprint, a 20 percent overlap leaves 20 m spacing. Five tracks of 200 m total 1,000 m. At 2 m/s that takes 500 s plus four turns.
~ Set the simulator to Area search and 2 m/s. Count northbound and southbound legs. Compare the longest route with the original 9,000 s budget. | Inspect both tracks separately. | Parallel vehicle times overlap. | Each vehicle has five long legs in this scaled chart. With 40 m spacing, a 25 m full footprint would leave gaps. Redesign with closer GO lines. | A missed outer edge often means tracks were positioned from the centre without checking the half-width at both boundaries.
? What happens if spacing exceeds full swath? | Unsampled lanes | Guaranteed complete coverage | More overlap | The uncovered strip is approximately spacing minus footprint on a straight pass.
! How many tracks cover 121 m with 20 m spacing using this rule? | 7 | Six cover 120 m and leave a strip.
= Calculate coverage and travel time together. Include room to turn.

## roc 10 fleet search | Trade detection against false alarms
+ Compare search sensors using counts, conditional probabilities and a receiver operating characteristic.
Imagine tuning a radio squelch. A lower threshold admits weak transmissions and more noise. A detector has the same trade-off. A receiver operating characteristic, or ROC, plots probability of detection against probability of false alarm as threshold varies.
: Actual class | Threshold | Detection count
$ P_D=TP/(TP+FN),\quad P_{FA}=FP/(FP+TN) | Detection probability is true positives divided by all real hazards. False alarm probability is false positives divided by all benign cases.
TP and FN count detected and missed hazards. FP and TN count false alarms and correct rejections. Divide by the actual class total in each expression. A probability needs a non-empty denominator.
> In 20 hazards detect 16. In 80 benign objects alert on 8. Detection is 0.8 and false alarm probability 0.1. Of 24 alerts only 16 are true, so precision is two thirds. Precision and detection answer different questions.
MIT’s first search offers width settings 10, 25 and 50 with exponents 6, 4 and 2 and classification probabilities 0.93, 0.80 and 0.60. Classification follows detection. A wider pass may increase coverage while reducing confidence. Respect the twenty-minute setting interval in simulated planning.
~ Run python3 search.py. Increase false positives while keeping the hazard counts fixed. Compare precision and detection. | Group counts by ground truth first. | Use alerts as the denominator only for precision. | Detection stays fixed while precision falls. Explain your choice of a broad first pass or a narrow confirmation pass. | Evaluating only objects that triggered the sensor hides every miss. Keep a separate truth file.
? Which chart axes describe an ROC? | False alarm and detection rates | Range and depth | Speed and time | Both axes are class-conditional rates at a chosen threshold.
! If 9 of 12 hazards are detected, give the detection probability as a decimal. | 0.75 | Divide true detections by actual hazards.
= Report both false alarms and misses, along with the truth set used to count them.

## l11 11 fleet avoid | Create and retire contact behaviours
+ Give each new contact a distinct behaviour and expire outdated evidence.
A contact is an object described by reports. Its identifier should survive repeated measurements. A behaviour template provides the settings for a new instance when an eligible contact appears. This creation at run time is called spawning.
: Contact ID | Update instance | Expire stale track
A contact manager receives node reports and evaluates range and freshness. A template with a unique name per contact prevents one report overwriting another. A behaviour can lose eligibility before it is removed. Preserve the history for assessment.
> At 2 m/s a ten-second-old report can be 20 m out of date even without navigation error. If the requested pass is 10 m from the contact, the age alone can exceed the entire margin. This is a classroom estimate, not a collision-avoidance system.
@ python | tracks = {}\nfor name, t in [('B',2),('B',4),('C',5)]:\n    tracks[name] = t\nlive = [name for name,t in tracks.items() if 10-t <= 5]\nprint(live)
A dictionary stores the latest time per name. At time 10 the filter keeps ages up to five seconds. B is six seconds old, C is five. Real code must also guard against delayed updates arriving out of order.
~ Run the snippet with python3 in a file, then add a delayed C report at time 1. Repair the assignment using max on the old and new times. | New arrival does not imply new measurement. | Use tracks.get(name,t) for a new ID. | Only C should remain live after the fix. Discuss the effect of a lost update during a close pass. | Using one timeout for every sensor may discard slower observations prematurely. Compare age with the expected sample interval.
? Repeated reports of the same contact normally cause what? | Refresh one instance | Spawn unlimited copies | Delete the entire track list | One stable identity prevents duplicate decisions and double counting.
! How many metres could a contact at 3 m/s move in 8 s? | 24 | Speed times elapsed time bounds travel at that speed.
= Treat identity and observation time as part of every contact.

## fuse 11 fleet search | Merge a hazard report and score it
+ Resolve duplicate detections and produce one accountable report.
The Lab 9 update replaces individual posts with a single set. Assign ownership of each label and record source, position, class, confidence and time. Reconcile competing observations before serialising. XYHazardSet in the geometry library can format a set for a native client.
@ ini | HAZARD_REPORT = source=alpha # x=50,y=70,type=hazard,label=12
The first field identifies the reporter. Each subsequent record describes an object. Keep label text intact, including leading zeroes. Shore must receive the full set before the deadline.
: Two reports | One record per ID | Score
> Under the first scoring rule a correctly reported hazard earns 10. Calling it benign loses 50 and omitting it loses 75. A benign object called a hazard costs 25, a correct benign label earns 5 and omission earns zero. Two correct hazards, one false alarm and one missing hazard give 20 minus 25 minus 75, or −80.
For a contact whose hazard probability is p, calling it hazardous earns an expected 35p minus 25. Calling it benign earns 5 minus 55p. Equality occurs at p equal to one third. Check omission separately before deciding. This calculation assumes a calibrated probability.
~ Modify search.py to score one repeated ID only once. Test contradictory labels and compare with omission. | Keep one dictionary entry per string label. | Decide how to resolve conflict before exporting. | A consistent repeat should not double the score. Flag unresolved disagreement and document the cost. | Two conflicting entries can be treated as no report. Count unique IDs after serialising.
? Which error costs the most for a real hazard in the first game? | Omission | Correct identification | A benign label | Missing loses 75. A wrong benign label loses 50 and a correct report earns 10.
! Score one correct hazard and one false alarm. | -15 | Ten minus twenty-five gives minus fifteen.
= A good trajectory needs a timely, unique and checkable report.
