from http.server import BaseHTTPRequestHandler
from urllib.parse import urlsplit

from vercel_api import SOLVE_LOCK, read_json_body, send_json, solve_for_vercel


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        if urlsplit(self.path).path != "/api/solve":
            send_json(self, 404, {"error": "Endpoint not found."})
            return
        try:
            payload = read_json_body(self, 16_384)
        except (TypeError, ValueError) as error:
            send_json(self, 400, {"error": str(error)})
            return
        if not SOLVE_LOCK.acquire(blocking=False):
            send_json(self, 409, {"error": "A PDE solve is already running."})
            return
        try:
            result = solve_for_vercel(payload)
            send_json(self, 200, result)
        except (KeyError, TypeError, ValueError) as error:
            send_json(self, 400, {"error": str(error)})
        except Exception:
            send_json(self, 500, {"error": "PDE solve failed."})
        finally:
            SOLVE_LOCK.release()

    def do_GET(self):
        send_json(self, 405, {"error": "Method not allowed."})


handler = handler