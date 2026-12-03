"""Generate parameter cases only. No PDE concentration or target is synthesized."""
import csv
import hashlib
import json
import math
import platform
import random
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def transform(unit, features):
    result = []
    for sample in unit:
        row = []
        for value, f in zip(sample, features):
            low, high = f["low"], f["high"]
            row.append(math.exp(math.log(low) + value * math.log(high / low))
                       if f["distribution"] == "log_uniform" else low + value * (high - low))
        result.append(row)
    return result


def lhs(n, features, stream):
    rng = random.Random(stream)
    unit = [[0.0] * len(features) for _ in range(n)]
    for j in range(len(features)):
        ranks = list(range(n))
        rng.shuffle(ranks)
        for i, rank in enumerate(ranks):
            unit[i][j] = (rank + rng.random()) / n
    # Exactly one randomized point per marginal stratum: plain scrambled LHS.
    assert all(len({math.floor(row[j] * n) for row in unit}) == n for j in range(len(features)))
    return transform(unit, features)


def main():
    config_path = HERE / "dataset_config.json"
    config = json.loads(config_path.read_text(encoding="utf-8"))
    source_path = ROOT / config["source_workbook"]
    if not source_path.exists():
        raise FileNotFoundError(source_path)
    features, fixed = config["features"], config["fixed"]
    names = [f["name"] for f in features]
    streams = [int(hashlib.sha256(f'{config["seed"]}:{label}'.encode()).hexdigest(), 16)
               for label in ("pilot", "production", "split_permutation", "external_check")]
    main_samples = lhs(config["counts"]["production"], features, streams[1])
    permutation = list(range(len(main_samples)))
    random.Random(streams[2]).shuffle(permutation)
    test_indices = set(permutation[:len(main_samples) // 5])
    pilot = lhs(config["counts"]["pilot"], features, streams[0])
    # Independent checks put exactly one coordinate at a bound; other coordinates vary.
    checks = lhs(config["counts"]["external_check"], features, streams[3])
    for i, row in enumerate(checks):
        j = i % len(features)
        row[j] = features[j]["low" if (i // len(features)) % 2 == 0 else "high"]
    baseline = [float(f["baseline"]) for f in features]
    verification = [baseline.copy()]
    for j, f in enumerate(features):
        for bound in ("low", "high"):
            row = baseline.copy()
            row[j] = f[bound]
            verification.append(row)
    out = HERE / "data" / "inputs"
    out.mkdir(parents=True, exist_ok=True)
    columns = ["case_id", "cohort", "split"] + names + list(fixed) + [
        "r0_mm", "z0_mm", "volume_ml", "protocol_id"
    ]
    all_rows = []

    def save(filename, samples, cohort, prefix):
        rows = []
        for i, sample in enumerate(samples):
            split = ("test" if i in test_indices else "development") if cohort == "production" else "not_training"
            row = dict(zip(names, map(float, sample)))
            assert all(f["low"] - 1e-12 <= row[f["name"]] <= f["high"] + 1e-12 for f in features)
            assert row["rho"] ** 2 + row["q"] ** 2 < 1
            row.update(fixed)
            row.update(case_id=f"{prefix}{i+1:04d}", cohort=cohort, split=split,
                       r0_mm=fixed["b_mm"] * row["rho"], z0_mm=row["a_mm"] * row["q"],
                       volume_ml=4 * math.pi * row["a_mm"] * fixed["b_mm"] ** 2 / 3000,
                       protocol_id=config["protocol_id"])
            rows.append(row)
        with (out / filename).open("w", newline="", encoding="utf-8") as handle:
            writer = csv.DictWriter(handle, fieldnames=columns)
            writer.writeheader()
            writer.writerows(rows)
        all_rows.extend(rows)
        return rows

    save("pilot_cases.csv", pilot, "pilot", "P")
    save("verification_cases.csv", verification, "verification", "V")
    production = save("production_cases.csv", main_samples, "production", "M")
    save("external_check_cases.csv", checks, "external_check", "E")
    ids = [r["case_id"] for r in all_rows]
    assert len(ids) == len(set(ids)) == 1083
    feature_vectors = [tuple(r[k] for k in names) for r in all_rows]
    assert len(set(feature_vectors)) == len(feature_vectors), "Duplicate feature vectors across cohorts"
    assert sum(r["split"] == "test" for r in production) == 200
    manifest = {
        "status": "parameter_cases_only_no_pde_labels",
        "protocol_id": config["protocol_id"],
        "source_workbook": config["source_workbook"],
        "source_workbook_sha256": sha256(source_path),
        "supporting_model_pdf": config["supporting_model_pdf"],
        "supporting_model_pdf_sha256": sha256(ROOT / config["supporting_model_pdf"]),
        "config_sha256": sha256(config_path),
        "seed": config["seed"],
        "streams": dict(zip(("pilot", "production", "split_permutation", "external_check"), map(str, streams))),
        "sampling": "One uniformly randomized point per marginal stratum, with independent shuffled stratum assignments in each dimension. Python standard library implementation.",
        "stream_derivation": "integer SHA256 of UTF-8 string '42:<stream_name>'",
        "versions": {"python": platform.python_version()},
        "feature_columns": names,
        "row_counts": {"pilot": 20, "verification": 13, "production": 1000, "external_check": 50},
        "production_split": {"development": 800, "test": 200},
        "files_sha256": {p.name: sha256(p) for p in sorted(out.glob("*_cases.csv"))},
        "source_policy": "Source workbook unchanged. Methodology-column values retained; alternative paper values not substituted.",
        "pending": ["agreed PDE solver or exports", "solver convergence and verified mesh/time step", "simulation provenance for each exported case"]
    }
    (out / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(json.dumps({"status": manifest["status"], "counts": manifest["row_counts"], "split": manifest["production_split"]}, indent=2))


if __name__ == "__main__":
    main()
