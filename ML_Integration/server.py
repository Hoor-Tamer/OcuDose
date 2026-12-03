"""Local preview and JSON API for the OcuDose ML solver panel."""
import argparse
import json
import logging
import math
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Lock
from time import perf_counter

from threadpoolctl import threadpool_limits

from predict_exposure import MODEL_PATH, ExposurePredictor

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT.parent / "Solver_Visualization_Export"))
from pde_solver import BASELINE, FIXED, RANGES, simulate

RUN_LOCK = Lock()
ROUTE = "/api/ml-solver"
PDE_SETTINGS = {"h": 0.2, "dt": 0.025}
STATIC = {
    "/": ("index.html", "text/html; charset=utf-8"),
    "/solver-panel.js": ("solver-panel.js", "text/javascript; charset=utf-8"),
    "/solver-panel.css": ("solver-panel.css", "text/css; charset=utf-8"),
}


def compare(predictor, parameters, run_pde):
    start = perf_counter()
    prediction = predictor.predict(**parameters)
    elapsed = 1000 * (perf_counter() - start)
    response = {
        "ml": {"exposure_days": prediction["T_days"], "runtime_ms": elapsed},
        "pde": None,
    }
    if run_pde:
        inputs = {name: float(parameters[name]) for name in RANGES}
        start = perf_counter()
        result = simulate(**inputs, **PDE_SETTINGS, store_every=20)
        elapsed = 1000 * (perf_counter() - start)
        if (result["status"] != "resolved" or not math.isfinite(result["T"])
                or not 0 <= result["E_mass_max"] < .001
                or not -.001 < result["min_rel_c"] <= 0):
            response["comparison_message"] = "The PDE run did not pass its completion or numerical checks."
            return response
        error = abs(prediction["T_days"] - result["T"])
        response["pde"] = {"exposure_days": result["T"], "runtime_ms": elapsed}
        response["absolute_difference_days"] = error
        response["relative_difference_pct"] = 100 * error / result["T"] if result["T"] > 0 else None
        response["runtime_ratio"] = elapsed / response["ml"]["runtime_ms"]
    return response


class Handler(BaseHTTPRequestHandler):
    def respond(self, status, body, content_type):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(body)

    def json_response(self, status, data):
        self.respond(status, json.dumps(data, allow_nan=False).encode(), "application/json")

    def do_GET(self):
        if self.path == ROUTE:
            self.json_response(200, self.server.protocol)
        elif self.path in STATIC:
            file, mime = STATIC[self.path]
            self.respond(200, (ROOT / "web" / file).read_bytes(), mime)
        else:
            self.json_response(404, {"error": "Page not found."})

    def do_POST(self):
        if self.path != ROUTE:
            self.json_response(404, {"error": "Endpoint not found."})
            return
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 4096:
                raise ValueError("Send a JSON request of up to 4096 bytes.")
            body = json.loads(self.rfile.read(size))
            if (not isinstance(body, dict) or not isinstance(body.get("inputs"), dict)
                    or body.get("mode") not in ("predict", "compare")):
                raise ValueError("Provide inputs and select predict or compare.")
            inputs = body["inputs"]
            if any(type(value) not in (int, float) for value in inputs.values()):
                raise ValueError("Parameter values must be numbers.")
            if not RUN_LOCK.acquire(blocking=False):
                self.json_response(503, {"error": "A solver request is running. Try again shortly."})
                return
            try:
                result = compare(self.server.predictor, inputs, body["mode"] == "compare")
            finally:
                RUN_LOCK.release()
        except (ValueError, OverflowError) as error:
            self.json_response(400, {"error": str(error)})
            return
        except Exception:
            logging.exception("Solver request failed")
            self.json_response(500, {"error": "The solver could not complete this request."})
            return
        self.json_response(200, result)


def load_service():
    model = ExposurePredictor(MODEL_PATH)
    artifact = model.artifact
    recorded = artifact["solver_settings"]
    if (artifact["ranges"] != RANGES or tuple(artifact["features"]) != tuple(RANGES)
            or artifact["reference_ug_ml"] != FIXED["C_ref"]
            or {"h": recorded["mesh_h_mm"], "dt": recorded["dt_day"]} != PDE_SETTINGS):
        raise ValueError("ML artifact and PDE solver settings do not match.")
    protocol = {"baseline": BASELINE, "ranges": RANGES, "reference_ug_ml": FIXED["C_ref"],
                           "dose_ug": FIXED["M0"], "mesh_mm": PDE_SETTINGS["h"],
                           "time_step_days": PDE_SETTINGS["dt"],
                           "evaluation": json.loads((ROOT / "model/evaluation.json").read_text(encoding="utf-8"))}
    model.predict(**BASELINE)
    return model, protocol


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", default=8765, type=int)
    args = parser.parse_args()
    with threadpool_limits(limits=1), ThreadingHTTPServer(("127.0.0.1", args.port), Handler) as server:
        server.predictor, server.protocol = load_service()
        print(f"OcuDose ML solver preview: http://127.0.0.1:{server.server_port}/", flush=True)
        server.serve_forever()


if __name__ == "__main__":
    main()
