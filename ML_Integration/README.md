# OcuDose ML solver

This panel predicts exposure duration with the trained Gaussian process regression (GPR) model. **Compare with PDE** runs the repository's original finite-element solver for the same six inputs and reports exposure duration, numerical difference, and measured computation time side by side.

## Run the local preview

From the repository root with Python 3.13:

```sh
python -m pip install -r ML_Integration/requirements.txt
python ML_Integration/server.py
```

Open `http://127.0.0.1:8765/`. The preview uses the included trained model and the existing `Solver_Visualization_Export/pde_solver.py`.

## Run the integrated third tab

After installing the ML requirements, start the existing site from the repository root with `python OcuDose/pde_server.py`. Open `http://127.0.0.1:8000/OcuDose/` and select **3. ML Solver**. Both endpoints are served on the same port. The 3D Lab continues to use its existing visualization settings. The comparison panel uses the discretization that generated the ML training labels.

## Embed in another frontend

Serve `web/solver-panel.js` and `web/solver-panel.css` alongside each other and load the module from your frontend. Mount the element inside the third tab's panel:

```html
<script type="module" src="/ml/solver-panel.js"></script>
<ocudose-ml-solver endpoint="/api/ml-solver"></ocudose-ml-solver>
```

Route same-origin requests for `/api/ml-solver` to the Python service. The supplied server is a local preview. In a hosted app, mount the API in the site's backend or put it behind the site's application server. The shared comparison function is `compare(predictor, parameters, run_pde)` in `server.py`.

- `GET /api/ml-solver` returns baseline values, input ranges, PDE settings and the held-out evaluation.
- `POST /api/ml-solver` expects `{"mode":"predict","inputs":{"a":8.89,"D":9.2448,"P_ant":16.5024,"P_post":0.156384,"rho":0.25,"q":0}}`. Use `"compare"` to also run the live PDE. The response gives exposure days and server-side runtime for each solver that ran.

The ML model is loaded once and accepts the original physical inputs. Both paths use the project's single 500 µg ranibizumab scenario and the 0.12 µg/mL exposure reference. The comparison uses the training solver grid settings of 0.2 mm and 0.025 days. Runtime is measured per request and depends on the host. The displayed held-out MAE is a separate, 200-case evaluation against the PDE data. Concentration curves and spatial heatmaps use the PDE visualization exports.

## Verified comparison

The 1,000 CSV records in the checkout match the solver export used for the training run. The HTTP smoke test exercised the preview routes, inference, two live comparisons, and rejection of an out-of-range input.

| Case | PDE exposure | ML exposure | Absolute difference |
|---|---:|---:|---:|
| Baseline | 72.97170 days | 72.96809 days | 0.00361 days |
| Baseline with diffusivity set to 6 mm²/day | 88.88610 days | 88.87958 days | 0.00653 days |

In that local run, the baseline took about 3.33 s for the PDE and 0.67 ms for warmed ML inference. The panel measures these times on each comparison request. The GPR mean absolute error across the 200 held-out simulations was 0.01333 days.

Run `python ML_Integration/tests/smoke_http.py` to reproduce the checks.
Add `--frontend` to exercise the integrated website's endpoints, tab order, and original 3D Lab.
