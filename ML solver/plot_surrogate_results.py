"""Plot the held-out exposure predictions and signed residuals."""
import csv
import sys
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np


out = Path(sys.argv[1])
with (out / "test_predictions.csv").open() as f:
    rows = list(csv.DictReader(f))
actual = np.array([float(r["T_days"]) for r in rows])
predicted = np.array([float(r["predicted_T_days"]) for r in rows])
limits = [min(actual.min(), predicted.min())-2, max(actual.max(), predicted.max())+2]
fig, (left, right) = plt.subplots(1, 2, figsize=(9, 3.6), layout="constrained")
left.scatter(actual, predicted, s=13, alpha=.65, color="#235789")
left.plot(limits, limits, "--", color="#707b85")
left.set(xlabel="PDE exposure (days)", ylabel="Surrogate exposure (days)", xlim=limits, ylim=limits,
         title="Predictions on 200 held-out cases")
right.scatter(actual, predicted-actual, s=13, alpha=.65, color="#235789")
right.axhline(0, ls="--", color="#707b85")
right.set(xlabel="PDE exposure (days)", ylabel="Prediction minus PDE (days)", title="Signed prediction errors")
for ax in (left, right):
    ax.spines[["right", "top"]].set_visible(False)
    ax.grid(alpha=.18)
    ax.set_axisbelow(True)
fig.savefig(out / "heldout_diagnostics.png", dpi=200, bbox_inches="tight")
