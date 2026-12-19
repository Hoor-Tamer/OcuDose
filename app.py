from __future__ import annotations

import asyncio
import json
import logging

from fastapi import FastAPI, Request
from fastapi.responses import Response

from vercel_api import (
    MAX_RESPONSE_BYTES,
    SOLVE_LOCK,
    compare_for_vercel,
    get_ml_service,
    solve_for_vercel,
)

app = FastAPI()


def json_response(status: int, payload: dict) -> Response:
    body = json.dumps(payload, allow_nan=False).encode("utf-8")
    if len(body) > MAX_RESPONSE_BYTES:
        status = 413
        body = json.dumps({"error": "Response is too large. Reduce the field resolution."}).encode("utf-8")
    return Response(
        content=body,
        status_code=status,
        media_type="application/json",
        headers={"Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"},
    )


async def read_json_body(request: Request, max_bytes: int) -> dict:
    try:
        size = int(request.headers.get("content-length", "0"))
    except ValueError as error:
        raise ValueError("Invalid request body size.") from error
    if not 0 < size <= max_bytes:
        raise ValueError("Invalid request body size.")
    body = await request.body()
    if len(body) != size:
        raise ValueError("Invalid request body size.")
    payload = json.loads(body)
    if not isinstance(payload, dict):
        raise ValueError("Request body must be a JSON object.")
    return payload


class SolverBusy(Exception):
    pass


def run_serialized(compute, *args):
    # Wait in the worker, keeping the event loop available for ML-only calls.
    # The worker owns the lock even if the client disconnects mid-simulation.
    if not SOLVE_LOCK.acquire(timeout=35):
        raise SolverBusy
    try:
        return compute(*args)
    finally:
        SOLVE_LOCK.release()


@app.post("/api/solve")
async def solve(request: Request) -> Response:
    try:
        payload = await read_json_body(request, 16_384)
    except (TypeError, ValueError, json.JSONDecodeError) as error:
        return json_response(400, {"error": str(error)})

    try:
        result = await asyncio.to_thread(run_serialized, solve_for_vercel, payload)
        return json_response(200, result)
    except SolverBusy:
        return json_response(503, {"error": "The PDE solver is busy. Please try again in a moment."})
    except (KeyError, TypeError, ValueError) as error:
        return json_response(400, {"error": str(error)})
    except Exception:
        logging.exception("PDE solver request failed")
        return json_response(500, {"error": "PDE solve failed."})


@app.get("/api/ml-solver")
async def ml_protocol() -> Response:
    try:
        _, protocol = await asyncio.to_thread(get_ml_service)
        return json_response(200, protocol)
    except Exception:
        logging.exception("ML service initialization failed")
        return json_response(500, {"error": "The ML service could not start."})


@app.post("/api/ml-solver")
async def ml_solve(request: Request) -> Response:
    try:
        payload = await read_json_body(request, 4096)
        if (payload.get("mode") not in ("predict", "compare")
                or not isinstance(payload.get("inputs"), dict)):
            raise ValueError("Provide inputs and select predict or compare.")
        inputs = payload["inputs"]
        if any(type(value) not in (int, float) for value in inputs.values()):
            raise ValueError("Parameter values must be numbers.")
    except (TypeError, ValueError, json.JSONDecodeError) as error:
        return json_response(400, {"error": str(error)})

    run_pde = payload["mode"] == "compare"
    try:
        predictor, _ = await asyncio.to_thread(get_ml_service)
        if run_pde:
            result = await asyncio.to_thread(run_serialized, compare_for_vercel, predictor, inputs, True)
        else:
            result = await asyncio.to_thread(compare_for_vercel, predictor, inputs, False)
        return json_response(200, result)
    except SolverBusy:
        return json_response(503, {"error": "The PDE solver is busy. Please try again in a moment."})
    except (TypeError, ValueError, OverflowError) as error:
        return json_response(400, {"error": str(error)})
    except Exception:
        logging.exception("ML solver request failed")
        return json_response(500, {"error": "The solver could not complete this request."})
