import type { StudyId } from './fieldStudies'
export const stations: { name: string; intro: string; tryIt: string; notes: string[]; sources: StudyId[] }[] = [
  {
    name: 'Check the assembled vehicle',
    intro:
      'Nautilus is about to map a chlorophyll front, the boundary between waters with different amounts of plant pigment. Before moving, check the circuit, hull and depth channel. Then balance the boat.',
    tryIt:
      'Shift the battery 6 cm towards the bow. Will a boat that weighs exactly as much as the water it displaces stay level? Centre it again and simulate a leak.',
    notes: [
      'Buoyancy cancels weight here. Moving a mass leaves the total force unchanged but creates a turning moment. Positive pitch means nose up. The horizontal battery offset is positive towards the bow.',
      'At 6 cm the 2 kg pack contributes −2 × 9.81 × 0.06 = −1.1772 N·m. Our restoring moment scale is 12 N·m. The equilibrium is arctan(−1.1772 / 12) = −5.60°. The simulated ±2° limit is exceeded.',
      'The power bus feeds the sensor electronics. A powered sensor can still return no reading. Any failed check holds this virtual launch. Use this logic exercise only in simulation.',
    ],
    sources: ['trim'],
  },
  {
    name: 'Check the steering equation',
    intro:
      'A heading is an angle measured clockwise from north. At the dock we ask for a 30° turn and measure the error left to remove. Gain k tells us how much of that error we try to remove per second.',
    tryIt:
      'Compare a 1 s step with a 0.25 s step. Then set gain to 1 per second and the step to 2 s. Why does the simulated error keep changing sign?',
    notes: [
      'Our first-order model has de/dt = −k e. Over h seconds the Euler method holds that slope constant. The new error is (1 − kh) times the old one. With k = 0.5 and h = 1, 30° becomes 15°. The exact result is 30 exp(−0.5) = 18.20°. The residual is −3.20°.',
      'The error shrinks only if |1 − kh| < 1. At −1 it alternates forever. At +1 nothing changes. Peak absolute residual must also stay at or below 3° over the eight-second check.',
      'A smaller step checks the arithmetic. Validation would compare a measured turn with the same command, speed and initial state. This equation has no fins or fluid inertia. Use the laboratory comparison for six degrees of freedom.',
    ],
    sources: ['turn', 'loop', 'check', 'validity'],
  },
  {
    name: 'Budget a shared acoustic channel',
    intro:
      'An acoustic modem sends bits using sound. Propagation is the travel time of a wave. Airtime is the time needed to put all the bits onto that wave. A second vehicle must wait for the reply before using our reserved channel.',
    tryIt:
      'At 3 km, predict whether a second sender can start after 4 s. Try 1.5 km with the same settings. Then ask a best-effort publisher to satisfy a reader that requires reliable delivery.',
    notes: [
      'A 64-byte packet at 512 bits per second takes 64 × 8 / 512 = 1 s. At 1,500 m/s over 3,000 m, the first bit arrives after 2 s. The last bit arrives at 3 s. Add 0.4 s processing, a 12-byte reply and the return trip. Total = 5.5875 s.',
      'We reserve two identical exchanges in each 10 s cycle. A conflicting reservation invalidates both. The peer must also finish within the cycle or its late report is discarded at the guard boundary. This conservative scheduler omits multipath and the detailed modem waveform.',
      'The depth and science messages are separate. Here the science reader accepts a reliable writer or a best-effort writer when best effort is sufficient. A local helm can use compatible onboard science readings when the shore route fails. A shore command needs the previous packet. This is a teaching trace of message ownership, without native MOOS or ROS processes.',
    ],
    sources: ['rays', 'queue', 'qos', 'nested'],
  },
  {
    name: 'Follow the bloom boundary',
    intro:
      'Compare a fixed line with a route that adapts after each sample. Both start at the same dock, advance east at 1 m/s and use the same river, current and power budget. Pick a winner before running the pair.',
    tryIt:
      'Compare fresh and eight-hour-old initial maps. Remove bottom lock, then repair the acoustic link. Distinguish a bad position estimate from a missing depth channel.',
    notes: [
      'A river seed selects a reproducible front shape. The front is stationary during a trial. The prior is an earlier map. It shifts south by 2 m per hour of age. Each 10 s leg advances 10 m east. The fixed pilot aims for north = 0 m. The adaptive pilot mixes 25% of the next prior with 75% of an observed edge. A reading below 5 µg/L moves the estimated edge north by 1 m per missing µg/L, capped at 3 m. Without the update it uses the prior.',
      'The vehicle steers towards the next target with the tested gain and step, limiting the requested north displacement to ±5 m per leg. East speed is imposed. The current adds northward speed. The Doppler velocity log measures motion over the bed. Losing bottom lock from 30 to 70 s hides 0.1 m/s of flow for 40 s in the default case. The estimate then trails the true position by 4 m.',
      'Each leg adds 0.04 m² to position variance with bottom lock and 1 m² without it. A fresh acoustic position observation at 80 s has variance 1 m². For prior variance P the scalar gain is P / (P + 1). Multiply the difference between observed and estimated position by the gain. Add that correction to the estimate. This simplified fix has a small deterministic offset. It is neither a raw range nor the research paper’s full navigation filter.',
      'Depth loss at the 60 s check stops new observations. The last trusted sample is at 50 s. The pilot sees the prior and the sensor observations. Only the evaluator gets the true boundary. The dock sample sets the initial course and is excluded from the hit count.',
    ],
    sources: ['drift', 'bloom', 'fleet', 'map'],
  },
  {
    name: 'Defend the expedition decision',
    intro:
      'Count samples within 2 m of the true boundary. A route must also preserve 0.5 Wh after the estimated return. Report a tie or a failed survey when the evidence calls for it.',
    tryIt:
      'Reduce the energy budget to 2 Wh. Is the route with more useful samples still a defensible choice? Save two trials and compare both explanations.',
    notes: [
      'Outbound power in watts is 24 + 16 v², with v the commanded north velocity in m/s. Multiply by elapsed seconds and divide by 3,600 for watt-hours. At 24 W for 120 s this gives 0.80 Wh. A 120 m straight return at 1 m/s and 24 W costs another 0.80 Wh. A 2 Wh budget then leaves at most 0.40 Wh.',
      'RMS miss is the square root of the mean squared distance north of the true front. It measures typical tracking error. Coverage counts distinct 20 m by 5 m cells visited. The final standard deviation describes the estimator’s uncertainty, not the error of a map. The scoring rule prioritises depth integrity, then reserve, then sample count.',
      'A replay answers whether the arithmetic is repeatable. Try a different river before generalising. The simulated front, second channel user and straight return are idealisations. A real survey would need field observations and a tested recovery plan.',
    ],
    sources: ['csv', 'notebook', 'bloom', 'validity'],
  },
]

export const pythonCheck = `"""Run next to river.csv with python3 check_river.py. Only standard modules are needed."""
import csv
import math
import unittest
from pathlib import Path

def in_band(north, boundary):
    # abs makes a miss on either side positive. Exactly two metres counts.
    return abs(north - boundary) <= 2

def summarise(rows):
    if not rows:
        raise ValueError("No observations")
    # The log excludes the dock. Each row represents one completed leg.
    errors = [float(r["north_m"]) - float(r["front_m"]) for r in rows]
    hits = sum(in_band(float(r["north_m"]), float(r["front_m"])) for r in rows)
    rms = math.sqrt(sum(e*e for e in errors) / len(errors))
    return hits, rms

class CheckSurvey(unittest.TestCase):
    def test_boundary(self):
        self.assertTrue(in_band(-2, 0))
        self.assertTrue(in_band(2, 0))
        self.assertFalse(in_band(2.001, 0))

    def test_zero_and_missing(self):
        self.assertEqual(summarise([dict(north_m="0", front_m="0")]), (1, 0))
        with self.assertRaises(ValueError):
            summarise([])

    def test_replay(self):
        with Path(__file__).with_name("river.csv").open(newline="") as f:
            log = list(csv.DictReader(f))
        for mode in ("Fixed", "Adaptive"):
            rows = [r for r in log if r["policy"] == mode]
            hits, rms = summarise(rows)
            self.assertEqual(hits, sum(int(r["in_band"]) for r in rows))
            print(f"{mode}  {hits}/{len(rows)} in band  RMS {rms:.2f} m")

if __name__ == "__main__":
    unittest.main()
`
