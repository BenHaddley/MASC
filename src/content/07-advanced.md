## l14 14 fleet search | Separate detection from classification
+ Build a state machine for the second collaborative search.
A detector answers whether something may be present. A classifier estimates what it is. In the revised assignment the first report contains location and label without type. A request joins a separate queue on each vehicle. A classification takes 30 s in the historical exercise.
: Detected | Requested | Classified
Store the label as a string. Keep arrival time, request time, source and current state. A repeated detection should refine the position without submitting another request. Correlate delayed answers by label. This logic is suitable for an application even if the helm changes which vehicle visits the site.
> At 2 m/s the boat moves 60 m during one classification. The returned answer belongs to the original contact, not the boat’s current position.
~ Simulate a classification by marking a site and running 30 simulated seconds at 2 m/s. Compare its coordinates with the latest vehicle position. | Record times in your notes. | Distance travelled differs from displacement on turns. | A straight segment in still water covers about 60 m. Your report should still name the original site. | A single global pending flag loses information once two labels are awaiting decisions. Index by vehicle and label.
? What should key a delayed classification? | Original contact ID | Current heading | Latest vehicle position | A persistent label links the class to the earlier detection despite movement.
! Three pending classifications at 30 s each require how many seconds on one serial worker? | 90 | Jobs run sequentially on that worker.
= Preserve the observation identity from first detection through the final report.

## queue 14 db search | Manage the classifier backlog
+ Decide which requests are worth submitting before a hard deadline.
A first-in, first-out queue serves requests in arrival order. In this lab the sensor exposes no live reordering or queue status. A clear request discards queued work. Maintain a local estimate and ask only for answers that could affect the result.
@ python | deadline = 180\nfree = 0\nfor arrival in [10, 15, 19, 95, 160]:\n    finish = max(free, arrival) + 30\n    if finish <= deadline:\n        free = finish\n        print(arrival, finish)
The server cannot start before both arrival and the previous finish. Adding service time predicts completion. Accept only jobs that fit and update free only on admission.
: Candidate | Finish estimate | Admit or defer
> The first three answers finish at 40, 70 and 100 s. The fourth finishes at 130. The last would finish at 190, beyond the deadline.
~ Save the loop in a Python file. Add another vehicle with its own free time. Assign a new request to the earliest available worker when both have seen that label. | Track two independent clocks. | Taking the smaller finish helps only if the second boat can classify that contact. | The first two jobs can finish at 40 and 45. Protect time for reporting too. | An unseen or unacknowledged request can make the local estimate diverge. Track request and response IDs.
? What should happen to a result due after the final report? | Exclude it from this decision budget | Treat it as already confirmed | Move the historical deadline | Scheduling must account for when evidence is usable.
! With a worker free at 90 and arrival at 95, when will a 30 s job finish? | 125 | It starts at the later of 90 and 95.
= Control the backlog at admission when the sensor cannot reorder it.

## l15 15 fleet avoid | Optimise conflicting behaviour scores
+ Calculate the winning decision and diagnose an ineffective behaviour.
A weight expresses how much a behaviour’s utility matters relative to others. A waypoint utility favours progress. A temporary survey turn favours a different heading. First give the functions comparable score ranges. Then compare weights.
: Normalise | Weight | Maximise
@ cpp | if (ipf) {\n    ipf->setPWT(m_priority_wt);\n}\nreturn ipf;
This fragment belongs inside a behaviour’s onRunState method. ipf points to an IvP function. A failed construction may return a null pointer. Test before accessing it. The setter transfers the configured priority weight. Returning passes the result to the helm.
> At north the waypoint scores 100 and a temporary turn scores 10. At east they score 40 and 90. With waypoint weight one the turn wins east when 40 plus 90w exceeds 100 plus 10w, so its weight w must exceed 0.75.
~ Run python3 helm.py. Try weights below, at and above 0.75 and inspect the tie rule. | List both combined scores. | Equal totals alone do not prescribe a unique heading. | The reference breaks ties towards north. Above the threshold east wins. Scope the behaviour state before blaming weight. | An idle behaviour has no vote. Check its run condition, then inspect null returns and the weight assignment.
? Which check prevents a crash when construction fails? | Test the pointer before dereference | Increase its priority | Raise vehicle speed | A null pointer has no member function to call. Weight cannot repair a missing object.
! What weight makes the two example totals equal? | 0.75 | Divide the 60 point waypoint deficit by the 80 point turn advantage.
= Verify eligibility and function construction before adjusting priorities.

## threshold 15 fleet search | Choose a decision threshold
+ Translate the revised competition penalties into a rule under uncertainty.
The second competition awards 10 for a real hazard reported, subtracts 50 for a missed hazard and subtracts 25 for a benign object reported as hazardous. Correct benign reports earn nothing. A calibrated probability means a group assigned 0.7 should contain about 70 percent real hazards.
$ U_r=10p-25(1-p),\quad U_o=-50p | Reporting utility is ten times hazard probability minus twenty-five times benign probability. Omission utility is minus fifty times hazard probability.
These are expected points per label. Subscript r means report and o means omit. Choose the larger value. Moving terms gives 85 times p greater than 25, or p above about 0.294.
: Evidence | Estimate probability | Compare costs
> At p equal to 0.4 the expected reporting score is −11 and omission is −20. Both are negative, yet reporting avoids nine expected points of loss.
~ Extend search.py to print the two scores for 0.1, 0.3 and 0.8. Compare the choices with a majority threshold of 0.5. | A probability is not a score. | Check which action loses less at 0.3. | Report at 0.3 and 0.8. The penalty for misses changes the threshold. | These are exercise points only. They are unsuitable as physical safety limits.
? Why might reporting below 50 percent be rational? | Missing is more costly than a false alarm | Scores must be positive | Detection is perfect | Unequal costs shift the rule away from a simple majority.
! What is the omission score at probability 0.6? | -30 | Multiply minus fifty by 0.6.
= Choose the rule from the actual cost table and evaluate probability calibration separately.

## l16 16 fleet avoid | Build a heading preference
+ Sketch a peaked objective and deal with the north boundary correctly.
The IvP Build Toolbox provides ways to construct piecewise linear preference functions. A ZAIC builder shapes utility along one decision axis. A peak has a summit, a width and shoulders. A narrow peak insists on precision, while a wider peak leaves more options for other objectives.
$ f(h)=\max(0,100-2|\mathrm{wrap}(h-h_*)|)
| Subtract twice the absolute wrapped angular difference from one hundred and clip below at zero.
Heading h and target h star are degrees. The function scores utility points. Wrap selects the shortest signed difference. The slope here is two points per degree. This triangle is a teaching analogue of a shaped peak.
: Target 358° | Candidate 2° | Utility 92
> The signed difference is +4°. Utility is 92. Candidate 48° is 50° away and earns zero. Ordinary absolute subtraction would wrongly reject the course at 2°.
~ Edit the target and slope in helm.py. Compare the function at headings 359, 0 and 1. | Use modular arithmetic before the absolute value. | Shift by 180, reduce modulo 360, then subtract 180. | The scores should vary smoothly across north. Compare with removing the wrap. | A wrapped course axis makes sense. Wrapping a speed or depth axis would make opposite extremes look adjacent.
? Which axis should normally wrap? | Compass course | Speed | Depth | Course values 0 and 360 denote the same direction. Zero and maximum depth do not coincide.
! Give the triangular score at an angular error of 12°. | 76 | Subtract 24 from 100.
= Inspect the utility shape across the whole decision domain, especially its boundaries.

## policy 16 fleet search | Choose a link policy and sensor pair
+ Allocate scarce sensor and communications opportunities across two vehicles.
The original second search offers either a 100 m link without a rate or size restriction, or a 250 m link limited to one message every 20 seconds and 100 characters per message. A high-resolution width 5, exponent 8 and classification 0.98 setting can be assigned to one vehicle.
: Broad detection | Priority message | Narrow revisit
@ python | payload = 'v=2,id=017,x=92,y=51,t=310,p=73'\nprint(len(payload),len(payload.encode('utf-8')))
The record carries version, label, coordinates, collection time and a percentage. len counts characters and encoding produces bytes. The ASCII example has matching counts. A non-ASCII label can require more bytes. Document scaling and field limits before transmission.
> A 100-character record every 20 s averages five characters per second. Three equal-priority detections just after a slot can wait close to 60 s if each needs a separate message.
~ In Area search arrange a simulated rendezvous within 250 m. Create two reports, transmit the higher expected score first and log the age on arrival. | Mark slot boundaries at 0, 20, 40 and 60. | Use the link switch to model outages. The simulator itself has an ideal recovery channel. | Under the long policy the second message waits at least one more slot. Compare with a close rendezvous under the short policy. | A range increase does not remove the character cap. Include framing in the real modem budget.
? Two vehicles are 180 m apart. Which competition link permits a message now if its slot is free? | The 250 m policy | The 100 m policy | Both | Only the longer range covers the separation.
! How many characters per second can the long policy sustain at its limit? | 5 | One hundred divided by twenty.
= Coordinate where to meet, what to send and when a specialist vehicle should revisit.

## l17 17 fleet search | Estimate object resemblance
+ Predict which benign objects will consume disproportionate classification time.
In the revised simulation a benign object can resemble a hazard. Resemblance R runs from zero to one. Near one means a confusing object. The handout depicts low resemblance with more transparent benign markers. Appearance in the instructor’s truth display is unavailable to the planner.
$ F_i=(F+R_i)/2,\quad C_i=C+(1-C)(1-R_i)
| Local false alarm probability averages the base rate and resemblance. Correct classification adds the remaining error times one minus resemblance to the base accuracy.
F is the base false alarm probability and C the base classification accuracy. Index i selects a benign object. When F is exactly one, the exercise sets every local false alarm probability to one.
: Resemblance | Detection bias | Revisit demand
> At F equal to 0.2, C equal to 0.8 and resemblance 0.6, the local probabilities are 0.4 and 0.88. The same background object may repeatedly trigger a request.
~ Run search.py and compare the endpoint values for zero and one resemblance. Infer resemblance from an observed false-alarm fraction of 0.35 with base 0.2. | Rearrange the first equation. | Twice 0.35 minus 0.2. | The estimate is 0.5. State the number of repeat visits before trusting it. | The special case F equal to one contains no information about resemblance. Do not invert it.
? Why might a second pass repeat a false alarm? | Persistent resemblance | Guaranteed independent errors | A perfect classifier | A shared object property can bias multiple visits. Independent noise alone misses that structure.
! At base 0.2 and resemblance 0.8 what is the local false alarm probability? | 0.5 | Average 0.2 and 0.8.
= Separate persistent object difficulty from random observation noise.

## competition 17 fleet search | Run a paired search trial
+ Conduct a controlled comparison and defend the stronger policy.
Compare the same two policies on the same hidden fields. A paired comparison subtracts baseline points from candidate points for each field, removing part of the effect of field difficulty. Keep the deadline and maximum speed identical.
: Baseline | Same field again | Paired difference
@ python | base = [20, -15, 5, 35]\nnew = [25, 5, 0, 35]\ndelta = [b-a for a,b in zip(base,new)]\nprint(delta, sum(delta)/len(delta))
zip pairs scores in field order. Subtract baseline and divide the sum by the number of trials. Check lengths before using zip because it stops at the shorter list.
> The changes are +5, +20, −5 and 0 points. Mean improvement is five. One policy still loses on the third field. Four trials are weak evidence about rare failures.
~ Run two Area search trials at 2 m/s with identical routes and different planned link windows. Log missed visits and estimated late classifications. Present implementation, competition performance and one failure case. | Keep the ground truth and starting positions fixed. | Separate sensor misses from messages lost before the deadline. | Your briefing should name one winning condition and one case needing further investigation. | A different random field for every policy confounds mission difficulty with the design change.
? Which comparison isolates the policy most closely? | Same field and launch conditions | Different maps and speeds | Best trial from each team | Matching inputs removes known sources of variation. Cherry-picking the best hides failures.
! Give the mean change for 5, 20, −5 and 0. | 5 | The sum is 20 spread over four fields.
= Report paired changes, sample count and the worst case alongside the mean.
