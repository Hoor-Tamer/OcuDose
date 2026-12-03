"""Website-facing inference for the locally trained exposure surrogate."""
import argparse
import json
import math
from pathlib import Path

import joblib
import numpy as np
from threadpoolctl import threadpool_limits


MODEL_PATH = Path(__file__).with_name("model") / "exposure_surrogate.joblib"


class ExposurePredictor:
    def __init__(self, artifact_path):
        # Load only the trusted artifact produced by the project's training script.
        self.artifact = joblib.load(artifact_path)

    def predict(self, **parameters):
        names = self.artifact["features"]
        if set(parameters) != set(names):
            raise ValueError(f"Expected exactly these fields: {', '.join(names)}")
        values = []
        for name in names:
            value = float(parameters[name])
            limits = self.artifact["ranges"][name]
            if not math.isfinite(value) or not limits["lo"] <= value <= limits["hi"]:
                raise ValueError(f"{name} must be within [{limits['lo']}, {limits['hi']}]")
            values.append(value)
        features = np.array([values])
        columns = self.artifact["preprocessing"]["log_columns"]
        features[:, columns] = np.log(features[:, columns])
        prediction = self.artifact["estimator"].predict(features)[0]
        return {"T_days": float(max(0, np.expm1(prediction))),
                "reference_ug_ml": self.artifact["reference_ug_ml"]}


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--model", type=Path, default=MODEL_PATH)
    for name in ("a", "D", "P_ant", "P_post", "rho", "q"):
        parser.add_argument(f"--{name}", type=float, required=True)
    args = vars(parser.parse_args())
    model = args.pop("model")
    with threadpool_limits(limits=1):
        print(json.dumps(ExposurePredictor(model).predict(**args)))
