from __future__ import annotations

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import sys
import threading
import traceback
from urllib.parse import urlsplit

import numpy as np

WORKSPACE = Path(__file__).resolve().parents[1]
SOLVER_DIR = WORKSPACE / "Solver_Visualization_Export"
sys.path.insert(0, str(SOLVER_DIR))

from pde_solver import BASELINE, FIXED, RANGES, simulate, well_mixed
from visualization_export import P1Sampler, validate_inputs

SOLVE_LOCK = threading.Lock()
ML_ROUTE = "/api/ml-solver"
GRID_NR = 42
GRID_NZ = 50
SOLVER_SETTINGS = {
    "h": 0.4,
    "dt": 0.05,
    "block_days": 60.0,
    "max_days": 480.0,
}
SNAPSHOT_DAYS = tuple(sorted(set(
    [round(float(day), 8) for day in np.arange(0.0, 1.0001, 0.05)]
    + [round(float(day), 8) for day in np.arange(1.25, 10.0001, 0.25)]
    + [float(day) for day in range(11, 61)]
    + [float(day) for day in range(62, 121, 2)]
    + [float(day) for day in range(124, 481, 4)]
)))
VERCEL_SNAPSHOT_DAYS = tuple(
    day for index, day in enumerate(SNAPSHOT_DAYS)
    # Keep the first four steps so that the fast initial spread matches
    # the local viewer. Sample the slow tail more sparsely to bound payloads.
    if day <= 0.2 or index % (4 if day <= 120 else 5) == 0 or index == len(SNAPSHOT_DAYS) - 1
)


def finite_or_none(value):
    value = float(value)
    return value if np.isfinite(value) else None


def solve_payload(payload: dict, snapshots=SNAPSHOT_DAYS) -> dict:
    params = {name: float(payload[name]) for name in BASELINE}
    validate_inputs(params)
    c_ref = float(payload.get("C_ref", FIXED["C_ref"]))
    if not np.isfinite(c_ref) or c_ref <= 0:
        raise ValueError("C_ref must be a positive finite value")

    result = simulate(
        **params,
        C_ref=c_ref,
        **SOLVER_SETTINGS,
        snapshots=snapshots,
        store_every=5,
    )
    mixed = well_mixed(params["a"], params["P_ant"], params["P_post"], C_ref=c_ref)
    mesh = result["mesh"]
    radial_mm = np.linspace(0, FIXED["b"], GRID_NR)
    axial_mm = np.linspace(-params["a"], params["a"], GRID_NZ)
    radial_grid, axial_grid = np.meshgrid(radial_mm, axial_mm, indexing="xy")
    points = np.column_stack([radial_grid.ravel(), axial_grid.ravel()])
    sampler = P1Sampler(mesh["nodes"], mesh["tri"], points)
    times = sorted(result["fields"])
    fields = [
        sampler.evaluate(result["fields"][time]).reshape(GRID_NZ, GRID_NR).astype(np.float32).ravel().tolist()
        for time in times
    ]

    metrics = {
        name: finite_or_none(result[name])
        for name in ("T", "t_half", "t_entry", "t_exit", "E_mass_max", "min_rel_c", "c_max_end", "runtime")
    }
    metrics.update({
        "n_intervals": int(result["n_intervals"]),
        "status": result["status"],
        "horizon": float(result["horizon"]),
        "n_nodes": int(result["n_nodes"]),
        "n_steps": int(result["n_steps"]),
        "Cmax": float(np.max(result["Cmac_full"])),
        "T_mix": float(result["T_mix"]),
    })

    return {
        "inputs": params,
        "fixed_parameters": {**FIXED, "C_ref": c_ref},
        "numerics": {
            **SOLVER_SETTINGS,
            "mesh_edge_mm": SOLVER_SETTINGS["h"],
            "grid_shape": [GRID_NZ, GRID_NR],
            "method": "axisymmetric P1 FEM; consistent mass; backward Euler; sparse LU",
        },
        "metrics": metrics,
        "curves": {
            "time_days": result["t"].astype(float).tolist(),
            "target_proxy_ug_per_mL": result["Cmac"].astype(float).tolist(),
            "well_mixed_ug_per_mL": (mixed["C_mix0"] * np.exp(-mixed["k_mix"] * result["t"])).astype(float).tolist(),
            "mass_ug": result["M"].astype(float).tolist(),
        },
        "field": {
            "times_days": [float(time) for time in times],
            "radial_mm": radial_mm.tolist(),
            "axial_mm": axial_mm.tolist(),
            "inside_mask": sampler.inside.astype(int).tolist(),
            "concentration_ug_per_mL": fields,
        },
        "limitations": [
            "The solve uses the full spheroid; the half-eye is only a display cut.",
            "The anatomical lens is not subtracted from the FEM domain.",
            "The target is the on-axis posterior proxy, not the off-axis anatomical macula.",
            "A 60-day censored result is not a resolved exposure duration.",
        ],
    }


class OcuDoseHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(WORKSPACE), **kwargs)

    def do_GET(self):
        if urlsplit(self.path).path == ML_ROUTE:
            self.send_json(200, self.server.ml_protocol)
        else:
            super().do_GET()

    def do_POST(self):
        if self.path == ML_ROUTE:
            self.solve_ml()
            return
        if self.path != "/api/solve":
            self.send_error(404)
            return
        if not SOLVE_LOCK.acquire(blocking=False):
            self.send_json(409, {"error": "A PDE solve is already running."})
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if length <= 0 or length > 16_384:
                self.send_json(400, {"error": "Invalid request body size."})
                return
            payload = json.loads(self.rfile.read(length))
            self.send_json(200, solve_payload(payload))
        except (KeyError, TypeError, ValueError, json.JSONDecodeError) as error:
            self.send_json(400, {"error": str(error)})
        except Exception as error:
            traceback.print_exc()
            self.send_json(500, {"error": f"PDE solve failed: {error}"})
        finally:
            SOLVE_LOCK.release()

    def solve_ml(self):
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= 4096:
                raise ValueError("Invalid request body size.")
            payload = json.loads(self.rfile.read(length))
            if (not isinstance(payload, dict) or payload.get("mode") not in ("predict", "compare")
                    or not isinstance(payload.get("inputs"), dict)):
                raise ValueError("Provide inputs and select predict or compare.")
            inputs = payload["inputs"]
            if any(type(value) not in (int, float) for value in inputs.values()):
                raise ValueError("Parameter values must be numbers.")
            run_pde = payload["mode"] == "compare"
            if run_pde and not SOLVE_LOCK.acquire(blocking=False):
                self.send_json(409, {"error": "A PDE solve is already running."})
                return
            try:
                result = self.server.ml_compare(self.server.ml_predictor, inputs, run_pde)
            finally:
                if run_pde:
                    SOLVE_LOCK.release()
            self.send_json(200, result)
        except (TypeError, ValueError, OverflowError) as error:
            self.send_json(400, {"error": str(error)})
        except Exception:
            traceback.print_exc()
            self.send_json(500, {"error": "The solver could not complete this request."})

    def send_json(self, status: int, payload: dict):
        body = json.dumps(payload, allow_nan=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)


def main():
    import argparse
    from threadpoolctl import threadpool_limits

    sys.path.insert(0, str(WORKSPACE / "ML_Integration"))
    from server import compare, load_service

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8000)
    args = parser.parse_args()
    with threadpool_limits(limits=1), ThreadingHTTPServer(("127.0.0.1", args.port), OcuDoseHandler) as server:
        server.ml_predictor, server.ml_protocol = load_service()
        server.ml_compare = compare
        print(f"OcuDose available at http://127.0.0.1:{server.server_port}/OcuDose/", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print("\nStopping OcuDose server.")


if __name__ == "__main__":
    main()
