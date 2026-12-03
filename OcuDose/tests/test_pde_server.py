import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from pde_server import solve_payload


class PdeEndpointTests(unittest.TestCase):
    def test_baseline_returns_resolved_fem_metrics_and_field(self):
        result = solve_payload({
            "a": 8.89,
            "D": 9.2448,
            "P_ant": 16.5024,
            "P_post": 0.156384,
            "rho": 0.25,
            "q": 0.0,
            "C_ref": 0.12,
        })

        self.assertEqual(result["metrics"]["status"], "resolved")
        self.assertEqual(result["metrics"]["horizon"], 120.0)
        self.assertLess(result["metrics"]["E_mass_max"], 1e-10)
        times = result["field"]["times_days"]
        self.assertEqual(times[0], 0.0)
        self.assertEqual(times[-1], 120.0)
        self.assertEqual(len([time for time in times if time <= 1.0]), 21)
        self.assertTrue(all(abs((right - left) - 0.05) < 1e-8 for left, right in zip(times[:20], times[1:21])))
        self.assertEqual(len(result["field"]["inside_mask"]), 42 * 50)
        self.assertEqual(len(result["field"]["concentration_ug_per_mL"][0]), 42 * 50)
        self.assertEqual(result["numerics"]["method"], "axisymmetric P1 FEM; consistent mass; backward Euler; sparse LU")

    def test_rejects_parameter_outside_study_range(self):
        params = {
            "a": 8.89,
            "D": 9.2448,
            "P_ant": 16.5024,
            "P_post": 0.156384,
            "rho": 0.25,
            "q": 0.0,
            "C_ref": 0.12,
        }
        params["D"] = 14.0
        with self.assertRaises(ValueError):
            solve_payload(params)


if __name__ == "__main__":
    unittest.main()