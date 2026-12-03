# OcuDose ML Solver

This folder contains the research code for training and evaluating the OcuDose exposure-duration surrogate. Given six physical inputs, it predicts **T_days**, the simulated time that the macular-proxy concentration is at or above 0.12 µg/mL after a single 500 µg ranibizumab injection.

The repository's [data folder](../data) contains the PDE labels and their original 800/200 development/test split. The [website integration](../ML_Integration) contains the deployed model, API, and browser panel.

## Train and evaluate

Run these commands from the repository root with Python 3.13. The first command installs the research dependencies, and the second packages the original Git-tracked dataset into the archive layout expected by the scripts.

~~~sh
python -m pip install -r "ML solver/requirements.txt"
git archive --format=zip -o "ML solver/pde-export.zip" HEAD data
python "ML solver/audit_solver_export.py" "ML solver/pde-export.zip" "Solver_Visualization_Export/data/PDE_solver_and_dataset_original.ipynb"
python "ML solver/train_surrogate.py" "ML solver/pde-export.zip" "ML solver/results"
python "ML solver/plot_surrogate_results.py" "ML solver/results"
python "ML solver/check_surrogate_domain.py" simulate "ML solver/pde-export.zip" "Solver_Visualization_Export/data/PDE_solver_and_dataset_original.ipynb" "ML solver/results"
python "ML solver/check_surrogate_domain.py" evaluate "ML solver/results"
~~~

Training compares polynomial Ridge, Gaussian process regression (GPR), and XGBoost on five common development folds. The selected model is then refitted and evaluated on the 200 held-out PDE cases. The independent evaluation uses the 50 boundary-focused cases in `data/inputs/external_check_cases.csv` and computes Sobol sensitivity estimates. The output folder holds the fitted estimator, trial scores, test predictions, diagnostics, and figures.

The original GPR run achieved an MAE of 0.01333 days on the held-out cases and 0.01700 days on the boundary-focused cases. These errors measure agreement with the numerical PDE.

## Run one prediction

~~~sh
python "ML solver/predict_exposure.py" --model "ML_Integration/model/exposure_surrogate.joblib" --a 8.89 --D 9.2448 --P_ant 16.5024 --P_post 0.156384 --rho 0.25 --q 0
~~~

## Parameter design

`prepare_inputs.py` and `dataset_config.json` record the earlier parameter-design workflow. Recreating that design requires the source workbook and supporting specification named in the configuration. The training workflow above uses the PDE team's final exported cases and labels directly.
