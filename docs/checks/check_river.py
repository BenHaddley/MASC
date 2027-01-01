"""Run next to river.csv with python3 check_river.py. Only standard modules are needed."""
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
