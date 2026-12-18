"""Smoke-test the real model, PDE comparison, and preview routes on loopback."""
import json
import subprocess
import sys
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
integrated = "--frontend" in sys.argv
entrypoint = ROOT.parent / "OcuDose/pde_server.py" if integrated else ROOT / "server.py"
with subprocess.Popen(
    [sys.executable, str(entrypoint), "--port", "0"],
    stdout=subprocess.PIPE,
    text=True,
) as server:
    try:
        from urllib.parse import urljoin
        preview = server.stdout.readline().split()[-1]
        endpoint = urljoin(preview, "/api/ml-solver")
        with urlopen(preview, timeout=10) as response:
            html = response.read()
            assert b"<ocudose-ml-solver" in html
            if integrated:
                assert html.index(b'id="rail-math"') < html.index(b'id="rail-ml"') < html.index(b'id="rail-simulator"')
                assert b'aria-controls="tab-ml"' in html and b'id="tab-ml"' in html
                assert b'id="eye3dCanvas"' in html and b'id="section-mode"' not in html
        script = "../ML_Integration/web/solver-panel.js" if integrated else "solver-panel.js"
        with urlopen(urljoin(preview, script), timeout=10) as response:
            assert b"Same-input comparison" in response.read()
        with urlopen(urljoin(preview, script.replace(".js", ".css")), timeout=10) as response:
            assert response.headers.get_content_type() == "text/css"
        with urlopen(endpoint, timeout=10) as response:
            settings = json.load(response)

        def run(mode, inputs):
            payload = json.dumps({"mode": mode, "inputs": inputs}).encode()
            req = Request(endpoint, payload, {"Content-Type": "application/json"})
            with urlopen(req, timeout=60) as response:
                return json.load(response)

        baseline = settings["baseline"]
        prediction = run("predict", baseline)
        compare = run("compare", baseline)
        perturbed = run("compare", {**baseline, "D": 6})
        assert prediction["pde"] is None
        assert abs(compare["ml"]["exposure_days"] - 72.96809495) < 1e-5
        assert abs(compare["pde"]["exposure_days"] - 72.97170275) < 1e-5
        assert compare["ml"]["exposure_days"] == prediction["ml"]["exposure_days"]
        assert perturbed["absolute_difference_days"] < 1
        assert perturbed["ml"]["exposure_days"] != prediction["ml"]["exposure_days"]
        if integrated:
            request = Request(urljoin(preview, "/api/solve"),
                              json.dumps(baseline).encode(),
                              {"Content-Type": "application/json"})
            with urlopen(request, timeout=60) as response:
                lab = json.load(response)
            assert lab["metrics"]["status"] == "resolved"
            assert lab["numerics"]["h"] == .4 and lab["numerics"]["dt"] == .05
            assert len(lab["field"]["times_days"]) > 1
        try:
            run("compare", {**baseline, "D": 0})
        except HTTPError as error:
            assert error.code == 400
        else:
            raise AssertionError("Out-of-range input was accepted")
        print(json.dumps({"baseline": compare, "diffusion_6": perturbed, "invalid_input_status": 400,
                          "original_3d_lab_checked": integrated}, indent=2))
    finally:
        server.terminate()
