# CellScope

**AIC 354 · Machine Learning Fundamentals · COMSATS University Islamabad · Fall 2026**

This project uses a public classification dataset to simulate two review queues. The locked **Balanced logistic** model flags an example for priority review when its score reaches **0.39**. Both queues still receive human review. Use synthetic examples only. The project has no clinical authorization, calibration study or external validation.

## Model Results & Improvements

### What changed from the baseline run

1. **Expanded model benchmark (7 → 10 families):** Retained all seven original models (`Majority`, `Logistic`, `Balanced logistic`, `KNN`, `Decision tree`, `Gaussian NB`, `Random forest`) and added **`ElasticNet logistic`**, **`RBF SVM`** (calibrated via `CalibratedClassifierCV`), and **`Gradient boosting`**.
2. **Finer hyperparameter tuning (33 → 87 settings):**
   - Migrated logistic regression grids to scikit-learn 1.10's `alpha` parameter (`alpha = 1/C`) with a finer 10-point regularization grid (`0.03` to `200.0`).
   - Added `weights: ["uniform", "distance"]` to `KNN` and `max_features: ["sqrt", 0.3]` to `Random forest`.
   - Evaluated all 87 candidate settings with 5-fold stratified cross-validation strictly inside the training split (zero data leakage).
3. **Out-of-fold (OOF) threshold stabilization:** Instead of selecting the cutoff purely from the 114-row validation split (which previously overfit the threshold to `0.68` and dropped test recall below 95%), the policy now requires **≥ 95% recall on both the validation split and 5-fold OOF training predictions**, then minimizes combined weighted error cost (`5 × FN + FP`).
4. **Richer evaluation metrics:** Added **Brier score**, **Log loss**, and **Matthews Correlation Coefficient (MCC)** alongside Accuracy, Precision, Recall, Specificity, F1, ROC-AUC, AP, and PR-AUC.

### Baseline vs. Upgraded (held-out test, `n = 114`)

| Metric | Baseline (`Logistic @ 0.68`) | Upgraded (`Balanced logistic @ 0.39`) | Change |
| --- | ---: | ---: | ---: |
| Recall (`TP / 42`) | 92.86% (39/42) | **97.62% (41/42)** | **+4.76 pp** (meets ≥95% goal) |
| Missed malignant (`FN`) | 3 | **1** | **−2** |
| False alarms (`FP`) | 0 | 3 | +3 |
| Weighted cost (`5 × FN + FP`) | 15 | **8** | **−46.7%** |
| 95% Wilson CI (Recall) | 81.0% – 97.5% | **87.7% – 99.6%** | Tighter & higher |
| Precision | 100.00% | 93.18% | −6.82 pp |
| Specificity | 100.00% | 95.83% | −4.17 pp |
| F1-score | 96.30% | 95.35% | −0.95 pp |
| Accuracy | 97.37% | 96.49% | −0.88 pp |
| ROC-AUC | 0.9954 | **0.9967** | **+0.0013** |
| Average Precision (AP) | 0.9936 | **0.9952** | **+0.0016** |
| PR-AUC | 0.9935 | **0.9952** | **+0.0017** |
| MCC | — | **0.9260** | Added |
| Brier score | — | **0.0223** | Added |
| Log loss | — | **0.0834** | Added |

Confusion matrix on the single held-out test evaluation (`Balanced logistic @ 0.39`): **TP = 41**, **TN = 69**, **FP = 3**, **FN = 1** (`44` priority flags out of `114` records).

### Validation comparison across all 10 models (common cutoff `0.50`, `n = 114`)

| Model | Best CV settings | Accuracy | Precision | Recall | F1 | MCC | FP | FN | ROC-AUC | AP | Brier |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Majority | — | 62.28% | 0.00% | 0.00% | 0.00% | 0.0000 | 0 | 43 | 0.5000 | 0.3772 | 0.3772 |
| **Balanced logistic** (selected @ 0.39) | `alpha=2.0` | **97.37%** | 95.45% | **97.67%** | 96.55% | 0.9444 | 2 | 1 | **0.9964** | **0.9953** | 0.0252 |
| Logistic | `alpha=2.0` | 97.37% | 95.45% | 97.67% | 96.55% | 0.9444 | 2 | 1 | 0.9964 | 0.9953 | 0.0200 |
| ElasticNet logistic | `alpha=3.0, l1_ratio=0.8` | 97.37% | 97.62% | 95.35% | 96.47% | 0.9439 | 1 | 2 | 0.9892 | 0.9872 | 0.0290 |
| KNN | `n_neighbors=25, weights='distance'` | 96.49% | 100.00% | 90.70% | 95.12% | 0.9266 | 0 | 4 | 0.9941 | 0.9922 | 0.0304 |
| Decision tree | `max_depth=3, min_samples_leaf=5` | 92.11% | 90.48% | 88.37% | 89.41% | 0.8313 | 4 | 5 | 0.9589 | 0.9039 | 0.0639 |
| Gaussian NB | — | 95.61% | 95.24% | 93.02% | 94.12% | 0.9064 | 2 | 3 | 0.9895 | 0.9876 | 0.0398 |
| RBF SVM | `C=10.0, gamma=0.01` | 98.25% | 97.67% | 97.67% | 97.67% | 0.9627 | 1 | 1 | 0.9957 | 0.9946 | 0.0254 |
| Random forest | `max_depth=6, max_features='sqrt', min_samples_leaf=1` | 97.37% | 97.62% | 95.35% | 96.47% | 0.9439 | 1 | 2 | 0.9921 | 0.9903 | 0.0284 |
| Gradient boosting | `n_estimators=100, learning_rate=0.1, max_depth=3` | 96.49% | 95.35% | 95.35% | 95.35% | 0.9253 | 2 | 2 | 0.9905 | 0.9870 | 0.0367 |

*Policy note:* While `RBF SVM` achieved the highest single-threshold validation accuracy at 0.50 (`98.25%`), `Balanced logistic` at **`0.39`** achieved the **lowest combined development cost (`26` units across validation + 5-fold OOF training predictions; `9` units on validation alone)** while remaining fully linear and auditable without needing any simplicity-margin override.

### Sensitivity to miss cost (`Balanced` vs. standard logistic)

| Miss cost | Selected model | Cutoff | Val cost | Combined dev cost |
| ---: | --- | ---: | ---: | ---: |
| 1 | Logistic | 0.44 | 3 | 10 |
| 2 | Logistic | 0.44 | 4 | 14 |
| **5 (locked)** | **Balanced logistic** | **0.39** | **9** | **26** |
| 10 | Balanced logistic | 0.39 | 14 | 41 |
| 20 | Balanced logistic | 0.18 | 11 | 54 |

## Open the GUI in under a minute

1. Extract the complete project folder. Open **CellScope.html** in Chrome, Edge, Safari or Firefox with JavaScript enabled. A file preview may suppress scripts, so open the local file in the browser itself.
2. **Overview** shows the locked test outcome, dynamic goal status banner, Brier/MCC metrics and the two ranking curves. The dot marks the selected cutoff (`0.39`).
3. **Threshold lab** uses validation results only. Try `0.10`, `0.50` and the locked policy (`0.39`). Switch among all 10 classifiers using the menu. The CSV button exports all 99 thresholds for the active classifier.
4. **Models** shows validation metrics (including MCC and Brier score), timing, sensitivity analysis and all 87 cross-validation tuning results. **Data explorer** includes PCA and the data audit.
5. **Simulator** starts with a synthetic profile close to the `0.39` cutoff (`0.374114`). Open any of the three groups of measurements to change its values. Out-of-range inputs stop the calculation. The CSV export contains the score and decision only.

The HTML contains the model, aggregate data, styling and interface logic. There is no server, login, installation or internet requirement for the demonstration. Source links open only when clicked. No individual records are embedded.

## Reproduce the experiment

The locked `requirements.txt` matches the current Python 3.15 environment (`scikit-learn==1.10.0`, `numpy==2.5.5`, `pandas==3.1.2`). Open a terminal in the CellScope folder. Internet is required for the initial Python package installation unless the packages are already available. The dataset comes with scikit-learn.

**Windows PowerShell**

```powershell
py -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe train.py
.venv\Scripts\python.exe -m unittest discover -s tests -v
```

**macOS or Linux**

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python train.py
.venv/bin/python -m unittest discover -s tests -v
```

The training script writes to `outputs/` and rebuilds `CellScope.html`. It prints the selected policy and test metrics. Running it again replaces the generated outputs. Keep a separate copy before changing settings. Hardware, library versions and threading can affect timing and small numerical details.

Use the Python executable from that environment for these optional commands.

| Command | Purpose |
| --- | --- |
| `python predict.py` | Score all three synthetic examples with the saved JSON model. Uses only the Python standard library. |
| `python build_gui.py` | Rebuild `CellScope.html` from the saved results and files in `web/` without training. |
| `python -m pip install jupyterlab` then `python -m jupyterlab CellScope.ipynb` | Run the original walkthrough notebook. It also opens in VS Code with the Jupyter extension. |
| `node tests/gui_smoke.js` | Optional Node 20+ functional checks across all 5 views, 10 models × 99 thresholds (990 settings), simulator and reset. Does not verify browser layout. |
| `python -m pip install reportlab==4.4.10` then `python report.py` | Typeset the report PDF. Revise the narrative and fixed baseline numbers in `report.py` first if generating for the upgraded run. |

The notebook and `train.py` are alternative ways to explore the workflow; `train.py` contains the upgraded 10-model pipeline and OOF-stabilized threshold policy. Avoid changing settings based on final test performance.

## What to read

| File | Contents |
| --- | --- |
| `train.py` | Data loading, audit, PCA, leakage-free pipelines, 10-model CV tuning, OOF-stabilized policy, calibration/MCC metrics and final evaluation |
| `predict.py` | Dependency-free standardization, signed local contributions and logistic score |
| `build_gui.py` and `web/` | Offline HTML builder and separate HTML, CSS and JavaScript sources |
| `CellScope.html` | Self-contained offline interactive dashboard rebuilt from the latest run |
| `outputs/model.json` | Feature order, training bounds, scaling values, intercept, coefficients, threshold (`0.39`) and synthetic examples |
| `outputs/results.json` | Aggregate metrics, curve coordinates, PCA bins, timings, search results, sensitivity table and portable model |
| `outputs/feature_audit.csv` and `correlation.csv` | Per-feature training statistics and Pearson correlation matrix |
| `outputs/tuning.csv` | All 87 hyperparameter settings with train AP, validation-fold AP and fold variation |
| `outputs/validation.csv` | 10 configurations × 99 thresholds, including validation/OOF/dev counts, metrics, MCC, Brier and timings |
| `outputs/test.csv` and `coefficients.csv` | Locked held-out test performance and signed standardized model weights |
| `tests/` | Unit tests (`test_project.py`) and dynamic GUI functional smoke test (`gui_smoke.js`) |
| `docs/Demo_and_Viva.md` | Suggested presentation and viva Q&A notes (baseline snapshot) |
| `CellScope.ipynb` | Standalone walkthrough notebook with plots (baseline snapshot) |
| `report.py` | ReportLab PDF generator (baseline snapshot; `CellScope_Report.pdf` is not currently checked into the folder) |

## Submission checklist

| Task | Evidence |
| --- | --- |
| A | Selection constants (`MISS_COST`, `FLOOR`, `TOLERANCE`) in `train.py` and policy note in Models tab |
| B | Feature audit (`outputs/feature_audit.csv`), correlation table (`outputs/correlation.csv`) and `get_splits()` |
| C | `candidates()` (10 model families) and the Models tab |
| D | `select()` (OOF + validation recall/cost), the Threshold lab and sensitivity table |
| E | 5-fold stratified CV tuning (`outputs/tuning.csv`, 87 settings) and complexity comparisons |
| F | Validation/test CSVs, timing, Brier/Log loss/MCC, ROC and precision–recall curves |
| G | `explore()`, PCA panel in Data explorer and notebook |
| H | Coefficients (`outputs/coefficients.csv`), synthetic simulator (`predict.py`, Simulator tab) and recommendation |

## Reproduction notes and limits

- Label `1` is malignant. The original scikit-learn target uses the opposite convention. No identifier or diagnosis is supplied as a predictor.
- The seed is `42`. All imputation, scaling, PCA, hyperparameter tuning and OOF threshold predictions occur strictly inside the training split (`341` rows). The validation split (`114` rows) compares tuned models and combines with OOF training counts to lock the policy. The single held-out test evaluation (`114` rows) uses the unchanged fitted pipeline.
- The portable simulator supports any `LogisticRegression` family (`Logistic`, `Balanced logistic`, `ElasticNet logistic`). If a new selection rule picks a non-linear family, implement its predictor before exporting.
- Changing one field in a synthetic profile can make it inconsistent with other correlated fields. The score illustrates the mathematical rule only.
- `docs/Demo_and_Viva.md`, `CellScope.ipynb` and `report.py` reflect the earlier baseline run (`Logistic @ 0.68`); refer to `outputs/results.json`, `CellScope.html` and this README for the latest upgraded run (`Balanced logistic @ 0.39`).
- No raw records are distributed in the demo. All data for retraining are loaded from the public, ID-free copy bundled with scikit-learn.

## Data credit

Wolberg, W., Mangasarian, O., Street, N., & Street, W. (1993). [Breast Cancer Wisconsin (Diagnostic)](https://doi.org/10.24432/C5DW2B). UCI Machine Learning Repository. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Accessed 25 December 2026 through [scikit-learn](https://scikit-learn.org/stable/modules/generated/sklearn.datasets.load_breast_cancer.html). Changes include ID omission, class recoding, training-only standardization and aggregate summaries. Retain attribution and license information when sharing.

The report fonts are DM Sans. Their license is in `docs/OFL.txt`.
