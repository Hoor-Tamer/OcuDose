<div align="center">
  <img src="assets/ocudose-mark.svg" alt="OcuDose eye mark" width="84" height="84" />

  # OcuDose

  ### Seeing the science behind the treatment

  An interactive introduction to wet AMD, the macula, and how anti-VEGF medicine moves through the eye.

  <br />

  <a href="#meet-mohsen">Meet Mohsen</a> &nbsp; · &nbsp;
  <a href="#explore-ocudose">Explore</a> &nbsp; · &nbsp;
  <a href="#run-it-locally">Run it locally</a>
</div>

---

## Meet Mohsen

Mohsen is the person at the heart of OcuDose. One morning, while reading the newspaper over tea, he notices that the words he looks at directly seem bent and blurred. His story gives the science a human starting point, following the experience from a change in central vision to the biology of the macula and the movement of treatment through the eye.

As you explore, you can compare Mohsen’s distorted and clear vision, see how retinal fluid can warp a grid, and follow an injection as it spreads toward the macula. Mohsen is a teaching character; the model is for learning and does not represent an individual’s clinical care.

## Explore OcuDose

| Start here | What you’ll find |
| --- | --- |
| **Mohsen’s story** | Eight illustrated scenes about central vision, retinal fluid, and treatment. |
| **Equations and symbols** | The transport model, its parameters, and the ideas behind the equations. |
| **ML solver** | Predict exposure and compare it with a live PDE calculation for the same inputs. |
| **3D eye and simulator** | Interactive views of drug distribution and exposure over time. |
| **Literature and results** | A guided look at published benchmarks and model outputs. |

The experience also includes interactive anatomy and treatment views, patient-specific exposure curves, and light and dark themes.

## Run it locally

The FEM solver needs NumPy and SciPy. The 3D viewer uses the bundled Three.js 0.180.0 modules.

From the repository root, install the PDE and ML dependencies with Python 3.13:

```sh
python -m pip install -r ML_Integration/requirements.txt
python OcuDose/pde_server.py
```

Open `http://127.0.0.1:8000/OcuDose/`. Adjust the six study parameters; **Recalculate on changes** runs the supplied axisymmetric FEM solver after a short pause. Turn it off to compare settings before selecting **Run scenario** manually. The anatomy updates as you adjust inputs, and the concentration field, profile and results update from the matching FEM run. Stop the local server with Ctrl+C.

Select **ML solver** to predict exposure duration or compare it with a live PDE run. The comparison uses the 0.20 mm mesh and 0.025 day step used to generate the ML training labels. The Eye lab uses its interactive settings described below.

The Eye lab uses a 0.40 mm mesh and 0.05 day time step and continues in 60-day blocks up to 480 days. The UI reports these settings, the mass-balance diagnostic, and whether the result was resolved or censored.

In the Eye lab, drag the 3D model to rotate it and select a point to inspect its concentration. Open **Concentration display** for volume and slice overlays or **Anatomical visibility** to adjust individual layers.

The FEM domain remains the full spheroid; the pre-cut half-eye is display geometry only. The anatomical lens is not subtracted from the FEM domain, and the numerical exposure target is the on-axis posterior proxy rather than the off-axis anatomical macula. The model is illustrative, not patient-specific or clinically validated.

## Project files

| File | Purpose |
| --- | --- |
| `index.html` | Page content and interactive controls |
| `styles.css` | Layout, responsive styling, and themes |
| `app.js` | Illustrations, interactions, and visualizations |
| `assets/ocudose-mark.svg` | Small project mark used on this page |

<div align="center">
  <sub>An educational visualization of ocular drug delivery.</sub>
</div>
