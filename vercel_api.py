from __future__ import annotations

import sys
import threading
from pathlib import Path

from threadpoolctl import threadpool_limits

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / "ML_Integration"))

from ML_Integration.server import compare, load_service
from OcuDose.pde_server import VERCEL_SNAPSHOT_DAYS, solve_payload

SOLVE_LOCK = threading.Lock()
_SERVICE_LOCK = threading.Lock()
_ML_PREDICTOR = None
_ML_PROTOCOL = None
MAX_RESPONSE_BYTES = 4_000_000


def get_ml_service():
    global _ML_PREDICTOR, _ML_PROTOCOL
    if _ML_PREDICTOR is None:
        with _SERVICE_LOCK:
            if _ML_PREDICTOR is None:
                with threadpool_limits(limits=1):
                    _ML_PREDICTOR, _ML_PROTOCOL = load_service()
    return _ML_PREDICTOR, _ML_PROTOCOL


def read_json_body(request, max_bytes: int) -> dict:
    size = int(request.headers.get("Content-Length", "0"))
    if not 0 < size <= max_bytes:
        raise ValueError("Invalid request body size.")
    return __import__("json").loads(request.rfile.read(size))


def send_json(request, status: int, payload: dict) -> None:
    import json

    body = json.dumps(payload, allow_nan=False).encode("utf-8")
    if len(body) > MAX_RESPONSE_BYTES:
        status = 413
        body = json.dumps({"error": "Response is too large. Reduce the field resolution."}).encode("utf-8")
    request.send_response(status)
    request.send_header("Content-Type", "application/json; charset=utf-8")
    request.send_header("Content-Length", str(len(body)))
    request.send_header("Cache-Control", "no-store")
    request.send_header("X-Content-Type-Options", "nosniff")
    request.end_headers()
    request.wfile.write(body)


def solve_for_vercel(payload: dict) -> dict:
    with threadpool_limits(limits=1):
        return solve_payload(payload, snapshots=VERCEL_SNAPSHOT_DAYS)


def compare_for_vercel(predictor, inputs: dict, run_pde: bool) -> dict:
    with threadpool_limits(limits=1):
        return compare(predictor, inputs, run_pde)