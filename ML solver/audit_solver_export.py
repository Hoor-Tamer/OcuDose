"""Audit a teammate's solver export and reproduce selected labels."""
import csv
import hashlib
import io
import json
import sys
import zipfile
from collections import Counter
from pathlib import Path

import numpy as np


def audit(archive, notebook):
    with zipfile.ZipFile(archive) as z:
        def rows(name):
            return list(csv.DictReader(io.StringIO(z.read(f"data/{name}.csv").decode())))
        data = rows("exposure_dataset")
        refinement = rows("refinement_study")
        meta = json.loads(z.read("data/dataset_metadata.json"))
        with np.load(io.BytesIO(z.read("data/exposure_curves.npz")), allow_pickle=False) as curves:
            t, c, m, ids = (curves[k] for k in ("time_days", "C_mac_ug_per_mL", "M_ug", "case_id"))
    config = json.loads(Path(__file__).with_name("dataset_config.json").read_text(encoding="utf-8"))
    features = meta["inputs"]
    for name, spec in zip(features, config["features"], strict=True):
        r = meta["ranges"][name]
        assert (r["lo"], r["hi"], r["scale"]) == (
            spec["low"], spec["high"], "log" if spec["distribution"] == "log_uniform" else "uniform")
        x = np.array([float(row[name]) for row in data])
        assert np.all((x >= r["lo"]) & (x <= r["hi"]))
        u = np.log(x / r["lo"]) / np.log(r["hi"] / r["lo"]) if r["scale"] == "log" else (x-r["lo"])/(r["hi"]-r["lo"])
        assert len(set(np.floor(len(data)*u))) == len(data)
    fixed_names = dict(b="b_mm", R_L="R_L_mm", alpha="alpha", M0="M0_ug",
                       sigma="sigma_mm", r_mac="r_mac_mm", C_ref="C_ref_ug_ml")
    assert {fixed_names[k]: v for k,v in meta["fixed"].items()} == config["fixed"]
    assert np.array_equal(ids, [int(r["case_id"]) for r in data])
    assert len(set(ids)) == len(data) == 1000
    assert len({tuple(r[k] for k in features) for r in data}) == len(data)
    counts = Counter(r["split"] for r in data)
    assert counts == {"development": 800, "test": 200}
    expected = set(np.random.RandomState(42).permutation(len(data))[:200])
    assert expected == {int(r["case_id"]) for r in data if r["split"] == "test"}
    assert np.allclose(t, np.arange(len(t))*0.5)
    errors, half_errors = [], []
    for i, row in enumerate(data):
        T = float(row["T_days"])
        assert row["complete"] == "True" and row["status"] == "resolved"
        assert float(row["E_mass_max"]) < .001 and float(row["min_rel_c"]) > -.001
        assert 0 <= float(row["c_max_end"]) < .12
        assert np.isclose(float(row["y_log1p_T"]), np.log1p(T), rtol=1e-7)
        assert np.isclose(T, float(row["t_exit"])-float(row["t_entry"]), atol=3e-5)
        valid = t <= float(row["horizon_days"])
        ci, mi, ti = c[i, valid], m[i, valid], t[valid]
        assert np.isfinite(ci).all() and np.isfinite(mi).all()
        assert np.isnan(c[i, ~valid]).all() and np.isnan(m[i, ~valid]).all()
        assert np.isclose(mi[0], 500) and np.max(np.diff(mi)) <= 1e-5
        assert 0 <= ci[-1] <= float(row["c_max_end"]) + 1e-6
        above = ci >= .12
        both = above[:-1] & above[1:]
        cross = above[:-1] != above[1:]
        fraction = (np.maximum(ci[:-1], ci[1:])[cross]-.12)/np.abs(np.diff(ci)[cross])
        errors.append(abs(.5*(both.sum()+fraction.sum())-T))
        j = np.flatnonzero(mi <= 250)[0]
        half_errors.append(abs(np.interp(250, mi[j-1:j+1][::-1], ti[j-1:j+1][::-1])-float(row["t_half"])))
    ref = {(r["case"], float(r["h"]), float(r["dt"])): r for r in refinement}
    cases = {k[0] for k in ref}
    assert len(cases) == 13 and len(ref) == len(refinement) == 117
    def compare(a, b):
        pairs = [(ref[(k,*a)],ref[(k,*b)]) for k in cases]
        return [max(abs(float(x["T"])-float(y["T"])) for x,y in pairs),
                max(abs(float(x["t_half"])/float(y["t_half"])-1)*100 for x,y in pairs)]
    mesh, timestep = compare((.2,.025),(.1,.025)), compare((.1,.05),(.1,.025))
    assert all(d[0] < .25 and d[1] < 1 for d in (mesh,timestep))
    assert all(float(r["E_mass"]) < .001 and r["status"] == "resolved" for r in refinement)
    scope = load_reviewed_solver(notebook, meta)
    reproduced = []
    for i in (0, 2, 500, 999):
        row = data[i]
        if row["split"] != "development":
            continue
        result = scope["simulate"](**{k:float(row[k]) for k in features}, h=.2, dt=.025)
        error = abs(result["T"]-float(row["T_days"]))
        assert error < .01 and abs(result["t_half"]-float(row["t_half"])) < .01
        reproduced.append({"case_id": i, "abs_T_difference_days": error})
    mode = [scope["exact_mode_test"](nz=n, dt=dt) for n,dt in [(20,.1),(40,.05),(80,.025)]]
    assert mode[0] > mode[1] > mode[2]
    return dict(rows=len(data), split=dict(counts), mesh_comparison_days_percent=mesh,
                time_comparison_days_percent=timestep, max_export_mass_error=max(float(r["E_mass_max"]) for r in data),
                coarse_curve_T_mae_days=float(np.mean(errors)), coarse_curve_T_max_error_days=max(errors),
                coarse_curve_half_life_max_error_days=max(half_errors), reproduced=reproduced, exact_mode_errors=mode)


def load_reviewed_solver(notebook, meta):
    """Load solver definitions from the reviewed copy only, never an unreviewed notebook."""
    import ast
    import time
    import scipy.sparse as sp
    import scipy.sparse.linalg as spla
    from scipy.spatial import Delaunay, cKDTree
    from scipy.special import ive
    from scipy.integrate import quad
    notebook_bytes = Path(notebook).read_bytes().replace(b"\r\n", b"\n")
    if hashlib.sha256(notebook_bytes).hexdigest() != "8f2ab7a957d63e156985e2ae0f65d53926e39cf5a115044d4aaba19a7afdb11e":
        raise ValueError("Notebook differs from the reviewed solver copy.")
    cells = json.loads(notebook_bytes)["cells"]
    scope = dict(np=np, sp=sp, spla=spla, Delaunay=Delaunay, cKDTree=cKDTree,
                 ive=ive, quad=quad, time=time, FIXED=meta["fixed"], BASELINE=meta["baseline"])
    for i in (6,8,10,12,14,16,27):
        code = ast.parse("".join(cells[i]["source"]))
        assert all(isinstance(node, ast.FunctionDef) for node in code.body)
        exec(compile(code, f"reviewed cell {i}", "exec"), scope)
    return scope


if __name__ == "__main__":
    print(json.dumps(audit(*sys.argv[1:]), indent=2))
