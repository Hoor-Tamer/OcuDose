import json
import logging
from http.server import BaseHTTPRequestHandler
from urllib.parse import urlsplit

from vercel_api import (
    SOLVE_LOCK,
    compare_for_vercel,
    get_ml_service,
    read_json_body,
    send_json,
)


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if urlsplit(self.path).path != "/api/ml-solver":
            send_json(self, 404, {"error": "Endpoint not found."})
            return
        try:
            _, protocol = get_ml_service()
            send_json(self, 200, protocol)
        except Exception:
            logging.exception("ML service initialization failed")
            send_json(self, 500, {"error": "The ML service could not start."})

    def do_POST(self):
        if urlsplit(self.path).path != "/api/ml-solver":
            send_json(self, 404, {"error": "Endpoint not found."})
            return
        try:
            payload = read_json_body(self, 4096)
            if (not isinstance(payload, dict) or payload.get("mode") not in ("predict", "compare")
                    or not isinstance(payload.get("inputs"), dict)):
                raise ValueError("Provide inputs and select predict or compare.")
            inputs = payload["inputs"]
            if any(type(value) not in (int, float) for value in inputs.values()):
                raise ValueError("Parameter values must be numbers.")
        except (TypeError, ValueError, json.JSONDecodeError) as error:
            send_json(self, 400, {"error": str(error)})
            return

        run_pde = payload["mode"] == "compare"
        if run_pde and not SOLVE_LOCK.acquire(blocking=False):
            send_json(self, 409, {"error": "A PDE solve is already running."})
            return
        try:
            predictor, _ = get_ml_service()
            result = compare_for_vercel(predictor, inputs, run_pde)
            send_json(self, 200, result)
        except (TypeError, ValueError, OverflowError) as error:
            send_json(self, 400, {"error": str(error)})
        except Exception:
            logging.exception("ML solver request failed")
            send_json(self, 500, {"error": "The solver could not complete this request."})
        finally:
            if run_pde:
                SOLVE_LOCK.release()


handler = handler