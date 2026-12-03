"""Generate independently simulated boundary cases and evaluate Sobol convergence."""
import csv
import json
import os
import sys
import zipfile
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from audit_solver_export import load_reviewed_solver

FEATURES = ("a", "D", "P_ant", "P_post", "rho", "q")
INPUT_COLUMNS = ("a_mm", "D_mm2_day", "P_ant_mm_day", "P_post_mm_day", "rho", "q")


def init(notebook, meta):
    global simulate
    simulate = load_reviewed_solver(notebook, meta)["simulate"]


def solve(row):
    x = {name:float(row[key]) for name,key in zip(FEATURES,INPUT_COLUMNS)}
    result = simulate(**x, h=.2, dt=.025)
    assert result["status"] == "resolved" and result["E_mass_max"] < .001 and result["min_rel_c"] > -.001
    return dict(case_id=row["case_id"], **x, T_days=result["T"], half_life_days=result["t_half"],
                pde_seconds=result["runtime"], mass_error=result["E_mass_max"])


def check(archive, notebook, out):
    with zipfile.ZipFile(archive) as z:
        meta = json.loads(z.read("data/dataset_metadata.json"))
    with Path(__file__).with_name("data").joinpath("inputs/external_check_cases.csv").open() as f:
        cases = list(csv.DictReader(f))
    out.mkdir(parents=True, exist_ok=True)
    with ProcessPoolExecutor(max_workers=min(os.cpu_count() or 1, 4), initializer=init, initargs=(notebook,meta)) as pool:
        with (out/"independent_pde_cases.csv").open("w", newline="") as f:
            writer = None
            for i, result in enumerate(pool.map(solve,cases),1):
                if writer is None:
                    writer = csv.DictWriter(f, fieldnames=list(result))
                    writer.writeheader()
                writer.writerow(result)
                if i % 10 == 0:
                    print(f"Independent PDE cases: {i}/{len(cases)}", flush=True)
    init(notebook,meta)
    timings = [solve(row)["pde_seconds"] for row in cases[:5]]
    (out/"local_pde_timing.json").write_text(json.dumps(timings),encoding="utf-8")


def evaluate(out):
    import joblib
    import numpy as np
    from SALib.sample import sobol as sample_sobol
    from SALib.analyze import sobol as analyze_sobol
    from train_surrogate import metrics, predict, write_csv
    from threadpoolctl import threadpool_limits
    artifact = joblib.load(out/"exposure_surrogate.joblib")
    model = artifact["estimator"]
    with (out/"independent_pde_cases.csv").open() as f:
        rows = list(csv.DictReader(f))
    assert len(rows) == 50
    x = np.array([[float(r[k]) for k in FEATURES] for r in rows])
    y = np.array([float(r["T_days"]) for r in rows])
    yp = predict(model,x)
    write_csv(out/"independent_predictions.csv",[dict(case_id=r["case_id"],T_days=a,predicted_T_days=b)
              for r,a,b in zip(rows,y,yp)])
    def physical(u):
        x = np.empty_like(u)
        for j,k in enumerate(FEATURES):
            r = artifact["ranges"][k]
            lo, hi = r["lo"],r["hi"]
            x[:,j] = lo*(hi/lo)**u[:,j] if r["scale"]=="log" else lo+(hi-lo)*u[:,j]
        return x
    samples = []
    problem = dict(num_vars=6, names=list(FEATURES), bounds=[[0, 1]]*6)
    with threadpool_limits(limits=1):
        for n in (512, 1024, 2048):
            u = sample_sobol.sample(problem, n, calc_second_order=False, seed=42)
            effects = analyze_sobol.analyze(problem, predict(model, physical(u)),
                                             calc_second_order=False, seed=42)
            for j,k in enumerate(FEATURES):
                samples.append(dict(base_size=n, feature=k, S1=effects["S1"][j], ST=effects["ST"][j],
                                    S1_conf=effects["S1_conf"][j], ST_conf=effects["ST_conf"][j]))
    write_csv(out/"sobol_convergence.csv",samples)
    timing = json.loads((out/"local_pde_timing.json").read_text())
    result = dict(independent_cases=len(rows), independent_metrics=metrics(y,yp),
                  local_serial_pde_median_seconds=float(np.median(timing)),
                  timing_sample_size=len(timing),
                  sobol_rankings={str(n):[r["feature"] for r in sorted(
                      (r for r in samples if r["base_size"]==n), key=lambda r:-r["ST"])] for n in (512,1024,2048)})
    (out/"domain_checks.json").write_text(json.dumps(result,indent=2),encoding="utf-8")
    print(json.dumps(result,indent=2))


if __name__ == "__main__":
    if sys.argv[1] == "simulate":
        check(*map(Path, sys.argv[2:]))
    else:
        evaluate(Path(sys.argv[2]))
