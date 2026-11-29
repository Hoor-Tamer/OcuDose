# PDE spatial export for your eye website

The existing solver and dataset are preserved. These additions export actual finite-element concentration fields, rather than reconstructing an animation from concentration/mass curves.

## Start here

Extract this entire package to a folder. Keep the Python files beside the updated notebook.

In the terminal, enter that folder, then install the export dependencies:

```powershell
py -m pip install -r requirements.txt
```

Open `PDE_solver_with_visualization_exports.ipynb`. Run **only the two new example cells in section 10**, one at a time. They import the extracted module directly, so you do not need to execute earlier notebook cells. Do not use Run All unless you intend to run the original analysis and 1,000-case generation too.

Alternatively, use the terminal:

```powershell
py visualization_export.py --output exports/baseline
```

For one existing dataset case:

```powershell
py visualization_export.py --case-id 0 --data-dir data --output exports/case_0
```

**Already generated:** `examples/baseline` and `examples/case_0` are ready to use. You do not need to run the notebook just to inspect them.

## Files

- `pde_solver.py`: importable mesh, assembly, initial condition, solver and post-processing. Importing it launches no computation. All scientific formulas are unchanged. When snapshots are requested, the final reached concentration is also saved.
- `visualization_export.py`: baseline/custom-case export, exact case-ID lookup, dataset comparisons and binary validation.
- `PDE_solver_with_visualization_exports.ipynb`: original notebook cells preserved, with an introductory note and section 10 added.
- `examples/baseline`: real baseline spatial export.
- `examples/case_0`: real case 0 export plus `dataset_comparison.json`.
- `data`: byte-identical copies of the original dataset, curves, metadata, refinement table and original notebook.
- `EXPORT_FORMAT.md`: files, units, axes, ordering, website coordinate mapping and rendering limits.
- `VERIFICATION.md`: checks performed and actual numerical comparisons.
- `tests`: executable numerical/export tests.

## Custom snapshot times

```python
from visualization_export import export_run
from pde_solver import BASELINE

manifest = export_run(
    BASELINE,
    output_dir='exports/custom',
    snapshot_times=[0, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2, 5, 10, 20, 60, 120],
    nr=112,
    nz=160,
)
```

Snapshot times must align with the integration step (default 0.025 days). The exporter includes zero and the maximum allowed time, but exports only reached states, including the actual final state. If the solver extends beyond 120 days, this custom schedule needs later times for smooth playback; the default schedule already covers extensions to 480 days.

## Connect to the website

1. Copy one complete export directory into your website's `public/pde/baseline/`.
2. Fetch `/pde/baseline/manifest.json`.
3. Load its referenced grid binary and inside mask. Use the recorded dimensions, axes and times.
4. Use one grid frame per bracketing time, interpolating actual concentration values before mapping to color/opacity. Revolve the field using the documented r,z mapping. Keep anatomy and data in the same coordinate system.
5. Display the matching full-resolution curves and scalar metrics. These are not inferred from the rendering.

This package exports files. It does not add a live HTTP API or modify your website. Changing website inputs requires loading another matching export or adding a separate solver API later. Do not keep displaying one run's field while implying it belongs to new parameters.

Do not generate spatial fields from `exposure_curves.npz`; it contains only integrated target concentration and total mass. An ML model predicting exposure duration also cannot supply spatial fields.

## Important model boundaries

The solver uses the methodology's full spheroid and reflecting outer lens proxy. It does not subtract the anatomical lens volume. The display GLB is illustrative and may overlap the solver domain. Do not hide this mismatch and claim an internal reflecting lens boundary was solved.

The target is an on-axis posterior surface proxy, not the anatomical off-axis macula. An axisymmetric off-axis source is an angularly averaged ring, not a single localized blob. Half-eye mode is a viewing cut only.

Study input ranges mix literature-based values and assumptions; export verification does not validate them clinically.

## Tests

```powershell
py -m unittest discover -s tests -v
```

The export-only workflow requires NumPy and SciPy. Running the preserved original notebook's full analysis additionally requires its original pandas, matplotlib, joblib, scikit-learn and Jupyter dependencies.
