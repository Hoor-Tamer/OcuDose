"""Train and evaluate the exposure-duration surrogate on solver-labelled cases."""
import csv
import hashlib
import io
import itertools
import json
import math
import random
import statistics
import sys
import time
import zipfile
from pathlib import Path

import joblib
import numpy as np
import scipy
import sklearn
import xgboost
from sklearn.base import clone
from sklearn.gaussian_process import GaussianProcessRegressor
from sklearn.gaussian_process.kernels import ConstantKernel, Matern
from sklearn.linear_model import Ridge
from sklearn.metrics import r2_score
from sklearn.model_selection import KFold
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import PolynomialFeatures, StandardScaler
from threadpoolctl import threadpool_limits
from xgboost import XGBRegressor

FEATURES = ("a", "D", "P_ant", "P_post", "rho", "q")
SEED = 42


def transform(x):
    v = np.array(x, dtype=float, copy=True)
    v[..., 1:4] = np.log(v[..., 1:4])
    return v


def predict(model, x):
    return np.maximum(0, np.expm1(model.predict(transform(x))))


def metrics(y, pred):
    err = np.abs(y - pred)
    return dict(mae_days=float(err.mean()), rmse_days=float(np.sqrt(np.mean(err**2))),
                p95_absolute_error_days=float(np.quantile(err, .95)), r2=float(r2_score(y, pred)))


def candidates():
    for degree, exponent in itertools.product((1, 2), range(-3, 4)):
        params = dict(degree=degree, alpha=10.0**exponent)
        yield "Ridge", params, make_pipeline(StandardScaler(), PolynomialFeatures(degree, include_bias=False),
                                              StandardScaler(), Ridge(alpha=params["alpha"]))
    kernel = ConstantKernel(1., (1e-3, 1e4))*Matern(np.ones(6), (.01, 1000), nu=2.5)
    yield "GPR", {"kernel": "ARD Matern 5/2", "alpha": 1e-8}, make_pipeline(
        StandardScaler(), GaussianProcessRegressor(kernel=kernel, normalize_y=True, alpha=1e-8, random_state=SEED))
    rng = np.random.RandomState(SEED)
    for _ in range(30):
        # Same search space and seeded draws as the teammate's prototype.
        params = dict(max_depth=int(rng.randint(2, 5)), n_estimators=int(rng.randint(100, 501)),
                      learning_rate=float(np.round(rng.uniform(.03,.10),4)))
        yield "XGBoost", params, XGBRegressor(**params, random_state=SEED, n_jobs=1, tree_method="hist")


def fit(model, x, y):
    return clone(model).fit(transform(x), np.log1p(y))


def write_csv(path, rows):
    with path.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)


def run(archive, out):
    out.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(archive) as z:
        raw = z.read("data/exposure_dataset.csv")
        meta = json.loads(z.read("data/dataset_metadata.json"))
    rows = list(csv.DictReader(io.StringIO(raw.decode())))
    dev = [r for r in rows if r["split"] == "development" and r["complete"] == "True"]
    test = [r for r in rows if r["split"] == "test" and r["complete"] == "True"]
    assert len(dev) == 800 and len(test) == 200
    def arrays(records):
        return np.array([[float(r[k]) for k in FEATURES] for r in records]), np.array([float(r["T_days"]) for r in records])
    x, y = arrays(dev)
    folds = list(KFold(5, shuffle=True, random_state=SEED).split(x))
    trials, best = [], {}
    for name, params, estimator in candidates():
        scores = [metrics(y[b], predict(fit(estimator, x[a], y[a]), x[b]))["mae_days"] for a,b in folds]
        trial = dict(model=name, parameters=json.dumps(params), cv_mae_days=np.mean(scores),
                     **{f"fold_{i+1}_mae_days": s for i,s in enumerate(scores)})
        trials.append(trial)
        if name not in best or trial["cv_mae_days"] < best[name][0]["cv_mae_days"]:
            best[name] = trial, estimator
        print(name, f'{trial["cv_mae_days"]:.5f}', flush=True)
    winner = min(best, key=lambda k: best[k][0]["cv_mae_days"])
    write_csv(out / "cv_trials.csv", trials)
    fold_ids = [{"training": [int(dev[i]["case_id"]) for i in a], "validation": [int(dev[i]["case_id"]) for i in b]} for a,b in folds]
    (out/"cv_folds.json").write_text(json.dumps(fold_ids), encoding="utf-8")
    learning = []
    for size in (100, 200, 400, 640):
        errors = []
        for i,(a,b) in enumerate(folds):
            subset = np.random.default_rng(SEED+i).permutation(a)[:size]
            model = fit(best[winner][1], x[subset], y[subset])
            errors.append(metrics(y[b], predict(model, x[b]))["mae_days"])
        learning.append(dict(training_cases=size, mean_validation_mae_days=np.mean(errors), std_days=np.std(errors)))
    write_csv(out/"learning_curve.csv", learning)
    t0 = time.perf_counter()
    model = fit(best[winner][1], x, y)
    fit_time = time.perf_counter()-t0
    artifact = dict(estimator=model, features=FEATURES, ranges=meta["ranges"], model=winner,
                    preprocessing={"log_columns": [1,2,3], "inverse_target": "max(0, expm1(y))"},
                    target="T_days", reference_ug_ml=.12,
                    solver_settings=meta["numerics"])
    joblib.dump(artifact, out/"exposure_surrogate.joblib")
    # The test outcomes are accessed after model selection and refitting.
    xt, yt = arrays(test)
    pred = predict(model, xt)
    np.testing.assert_allclose(pred, predict(joblib.load(out/"exposure_surrogate.joblib")["estimator"], xt))
    timings = []
    for i in range(500):
        case = xt[i % len(xt):i % len(xt)+1]
        start = time.perf_counter()
        predict(model, case)
        timings.append(time.perf_counter()-start)
    write_csv(out/"test_predictions.csv", [dict(case_id=r["case_id"], T_days=t, predicted_T_days=p,
              residual_days=p-t, T_mix_days=r["T_mix"]) for r,t,p in zip(test,yt,pred)])
    result = dict(selected_model=winner, model_cv=[v[0] for v in best.values()],
                  test=metrics(yt,pred), well_mixed_test=metrics(yt,np.array([float(r["T_mix"]) for r in test])),
                  development_cases=len(dev), test_cases=len(test), seed=SEED, fit_seconds=fit_time,
                  median_warmed_single_case_inference_ms=1e3*statistics.median(timings),
                  supplied_pde_median_seconds=statistics.median(float(r["runtime_s"]) for r in rows),
                  data_sha256=hashlib.sha256(raw).hexdigest(), archive_sha256=hashlib.sha256(archive.read_bytes()).hexdigest(),
                  versions=dict(python=sys.version.split()[0], numpy=np.__version__, scipy=scipy.__version__,
                                scikit_learn=sklearn.__version__, xgboost=xgboost.__version__, joblib=joblib.__version__))
    (out/"results.json").write_text(json.dumps(result,indent=2), encoding="utf-8")
    print(json.dumps(result,indent=2), flush=True)


if __name__ == "__main__":
    with threadpool_limits(limits=1):
        run(*map(Path,sys.argv[1:]))
