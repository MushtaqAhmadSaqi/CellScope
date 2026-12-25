# CellScope

**AIC 354 · Machine Learning Fundamentals · COMSATS University Islamabad · Fall 2026**

This project uses a public classification dataset to simulate two review queues. The locked **Log-balanced logistic** model (`log1p` transform + `StandardScaler` + class-balanced L2 logistic regression) flags an example for priority review when its score reaches **0.40**. Both queues still receive human review. Use synthetic examples only. The project has no clinical authorization, calibration study or external validation.

## Model Results & Improvements

### Evolution across iterations

1. **v1 (Baseline):** 7 model families, 33 CV settings, validation-only threshold selection → selected `Logistic @ 0.68`. Overfit the cutoff to the 114-row validation split (`92.86%` test recall, `3` missed malignant cases, `15` cost units).
2. **v2 (10 models + OOF threshold stabilization):** Added `ElasticNet logistic`, calibrated `RBF SVM`, and `Gradient boosting`, switched to scikit-learn 1.10's `alpha` parameter, added MCC/Brier/Log loss, and required `≥ 95%` recall on both validation and 5-fold OOF training predictions → selected `Balanced logistic @ 0.39` (`97.62%` test recall, `1` FN, `8` cost units, `0.0223` Brier, `0.0834` Log loss).
3. **v3 (Current — 14 models + `log1p` & `PowerTransformer` + upgraded GUI):**
   - Added **`Log-logistic`**, **`Log-balanced logistic`** (`FunctionTransformer(np.log1p)` before scaling to reduce right skew on size/area features), **`MLP neural net`**, and **`Soft voting`** (`Logistic` + `RBF SVM` + `ExtraTrees`).
   - Upgraded **`RBF SVM`** preprocessing to `PowerTransformer(method="yeo-johnson")` (cutting combined dev cost from `27` to `22`).
   - Evaluated **105 hyperparameter settings** with 5-fold stratified CV strictly inside the training split (zero data leakage).
   - Added robust 40-step bisection for near-cutoff synthetic profile generation and full `log1p` support in both [predict.py](predict.py) and the offline JS simulator.
   - Major offline dashboard upgrade: Light/Dark theme toggle, sticky frosted header, Wilson CI range bar, expandable 30-feature drivers, interactive miss-cost multiplier & Cost/F1 chart mode, sortable 14-model comparison table & visual bar chart, filterable tuning table, PCA scree plot, searchable 30-feature training audit, synced simulator sliders, and risk threshold gauge.

### Baseline vs. v2 vs. v3 (held-out test, `n = 114`)

| Metric | v1 Baseline (`Logistic @ 0.68`) | v2 (`Balanced logistic @ 0.39`) | v3 Current (`Log-balanced logistic @ 0.40`) |
| --- | ---: | ---: | ---: |
| Recall (`TP / 42`) | 92.86% (39/42) | **97.62% (41/42)** | **97.62% (41/42)** (meets ≥95% goal) |
| Missed malignant (`FN`) | 3 | **1** | **1** |
| False alarms (`FP`) | 0 | 3 | 3 |
| Weighted cost (`5 × FN + FP`) | 15 | **8** | **8** (−46.7% vs baseline) |
| 95% Wilson CI (Recall) | 81.0% – 97.5% | 87.7% – 99.6% | **87.7% – 99.6%** |
| Precision / Specificity | 100.00% / 100.00% | 93.18% / 95.83% | 93.18% / 95.83% |
| F1-score / Accuracy | 96.30% / 97.37% | 95.35% / 96.49% | 95.35% / 96.49% |
| MCC | — | 0.9260 | **0.9260** |
| ROC-AUC | 0.9954 | **0.9967** | 0.9960 |
| Average Precision (AP) | 0.9936 | **0.9952** | 0.9943 |
| PR-AUC | 0.9935 | **0.9952** | 0.9942 |
| Brier score (lower better) | — | 0.0223 | **0.0205** (−8.2% vs v2) |
| Log loss (lower better) | — | 0.0834 | **0.0736** (−11.7% vs v2) |
| Combined dev cost (val + OOF) | — | 26 | **24** (−2 units vs v2) |

Held-out test confusion matrix (`Log-balanced logistic @ 0.40`): **TP = 41**, **TN = 69**, **FP = 3**, **FN = 1** (`44` priority flags out of `114` records).

### Validation comparison across all 14 models (common cutoff `0.50`, `n = 114`)

| Model | Best CV settings | Accuracy | Precision | Recall | F1 | MCC | FP | FN | ROC-AUC | AP | Brier |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Majority | — | 62.28% | 0.00% | 0.00% | 0.00% | 0.0000 | 0 | 43 | 0.5000 | 0.3772 | 0.3772 |
| Logistic | `alpha=2.0` | 97.37% | 95.45% | 97.67% | 96.55% | 0.9444 | 2 | 1 | 0.9964 | 0.9953 | 0.0200 |
| Balanced logistic | `alpha=2.0` | 97.37% | 95.45% | 97.67% | 96.55% | 0.9444 | 2 | 1 | 0.9964 | 0.9953 | 0.0252 |
| Log-logistic | `alpha=1.0` | 97.37% | 95.45% | 97.67% | 96.55% | 0.9444 | 2 | 1 | 0.9964 | 0.9953 | 0.0212 |
| **Log-balanced logistic** (selected @ 0.40) | `alpha=1.0` | 97.37% | 95.45% | 97.67% | 96.55% | 0.9444 | 2 | 1 | 0.9964 | 0.9953 | 0.0263 |
| ElasticNet logistic | `alpha=3.0, l1_ratio=0.8` | 97.37% | 97.62% | 95.35% | 96.47% | 0.9439 | 1 | 2 | 0.9892 | 0.9871 | 0.0287 |
| KNN | `n_neighbors=25, weights='distance'` | 96.49% | 100.00% | 90.70% | 95.12% | 0.9266 | 0 | 4 | 0.9941 | 0.9922 | 0.0304 |
| Decision tree | `max_depth=3, min_samples_leaf=5` | 92.11% | 90.48% | 88.37% | 89.41% | 0.8313 | 4 | 5 | 0.9589 | 0.9039 | 0.0639 |
| Gaussian NB | — | 95.61% | 95.24% | 93.02% | 94.12% | 0.9064 | 2 | 3 | 0.9895 | 0.9876 | 0.0398 |
| RBF SVM (PowerTransformer) | `C=5.0, gamma=0.01` | 96.49% | 95.35% | 95.35% | 95.35% | 0.9253 | 2 | 2 | **0.9967** | 0.9953 | 0.0236 |
| Random forest | `max_depth=6, max_features='sqrt', min_samples_leaf=1` | 97.37% | 97.62% | 95.35% | 96.47% | 0.9439 | 1 | 2 | 0.9921 | 0.9903 | 0.0284 |
| Gradient boosting | `n_estimators=100, learning_rate=0.1, max_depth=3` | 96.49% | 95.35% | 95.35% | 95.35% | 0.9253 | 2 | 2 | 0.9905 | 0.9870 | 0.0367 |
| MLP neural net | `hidden_layer_sizes=(32, 16), alpha=1.0` | **98.25%** | 97.67% | 97.67% | **97.67%** | **0.9627** | 1 | 1 | **0.9967** | **0.9956** | **0.0199** |
| Soft voting | `weights=[2, 2, 1]` | **98.25%** | 97.67% | 97.67% | **97.67%** | **0.9627** | 1 | 1 | 0.9961 | 0.9949 | 0.0216 |

*Policy note:* `RBF SVM` achieved the lowest raw combined dev cost (`22` units vs. `24` for `Log-balanced logistic`), and `MLP neural net` / `Soft voting` achieved the highest single-threshold validation accuracy at 0.50 (`98.25%`). Because `Log-balanced logistic @ 0.40` was within the configured `2 × TOLERANCE = 4` combined-unit auditability margin, it was selected so every decision remains 100% linear, transparent, and exportable offline.

### Sensitivity to miss cost

| Miss cost | Selected model | Cutoff | Val cost | Dev cost | Minimum dev cost (cheapest) |
| ---: | --- | ---: | ---: | ---: | --- |
| 1 | Logistic | 0.44 | 3 | 10 | 9 (`RBF SVM`) |
| 2 | Logistic | 0.44 | 4 | 14 | 13 (`RBF SVM`) |
| **5 (locked)** | **Log-balanced logistic** | **0.40** | **10** | **24** | 22 (`RBF SVM`) |
| 10 | Log-balanced logistic | 0.40 | 15 | 39 | 37 (`RBF SVM`) |
| 20 | Log-logistic | 0.11 | 11 | 52 | 52 (`Log-logistic`) |

## Open the GUI in under a minute

Open **CellScope.html** directly in Chrome, Edge, Safari or Firefox with JavaScript enabled (no server, login, installation or internet required). Use the **Dark / Light** toggle in the sticky header at any time; your preference is saved locally.

1. **Overview:** Held-out test recall hero card with a visual **95% Wilson CI bar** vs. the 95% goal line, 4-KPI strip (`Accuracy`, `Precision`, `F1-score`, `MCC`), dynamic goal status banner, confusion matrix, expandable **Top 8 / All 30 feature drivers**, and **ROC / Precision–Recall** curves with Brier score and Log loss.
2. **Threshold lab:** Validation-only interactive explorer for all 14 classifiers. Adjust the **threshold slider** (`0.01–0.99`), switch the **miss-cost multiplier** (`1×`, `2×`, `5×`, `10×`, `20×`), and toggle between **Recall & Precision** (with the shaded `≥ 95%` zone) and **Cost & F1** curves. Export all 99 rows as CSV.
3. **Models:** Interactive **Visual Model Comparison** bar chart (switch between `ROC-AUC`, `AP`, `F1`, `MCC`, `Brier`, and `Fit time`), **sortable 14-model comparison table**, fit/inference timings, miss-cost sensitivity table, and **filterable hyperparameter search table** (model dropdown + "Chosen only" toggle across all 105 settings).
4. **Data explorer:** **PCA scatter** (binned) paired with a **PCA Cumulative Variance Scree Plot** (first 10 components), stratified split & data quality checks, KNN scaling ablation, top correlated pairs, and a **searchable 30-feature training audit table**.
5. **Simulator:** Starts near the locked cutoff (`0.384997`). Adjust any of the 30 measurements with **synced numeric boxes and range sliders**, watch the **Visual Risk Threshold Gauge** and top signed `log1p`-transformed log-odds contributions update live. Out-of-range inputs halt calculation and disable CSV export.

No individual dataset records are embedded anywhere in `CellScope.html`.

## Reproduce the experiment

The locked `requirements.txt` matches the installed Python 3.15 environment (`scikit-learn==1.10.0`, `numpy==2.5.5`, `pandas==3.1.2`). Open a terminal in the CellScope folder.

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

| Command | Purpose |
| --- | --- |
| `python predict.py` | Score all three synthetic examples with `outputs/model.json` (handles `log1p` transform using only Python's standard library). |
| `python build_gui.py` | Rebuild `CellScope.html` from saved `outputs/results.json` and `web/` without retraining. |
| `node tests/gui_smoke.js` | Node 20+ functional checks covering theme toggle, all 5 views, curves, cost mode, 14 × 99 = **1,386** validation settings, simulator & reset. |
| `python -m pip install jupyterlab` then `python -m jupyterlab CellScope.ipynb` | Run the original walkthrough notebook (baseline snapshot). |
| `python -m pip install reportlab==4.4.10` then `python report.py` | Typeset the report PDF (revise narrative/baseline figures in `report.py` first if updating for v3). |

## What to read

| File | Contents |
| --- | --- |
| `train.py` | Data loading, audit, PCA + `feature_summary`, leakage-free pipelines (`StandardScaler`, `log1p`, `PowerTransformer`), 14-model CV tuning, OOF-stabilized policy, bisection synthesis & final evaluation |
| `predict.py` | Zero-dependency scoring supporting both linear and `log1p` logistic models |
| `build_gui.py` and `web/` | Offline HTML builder and modular `index.html`, `style.css` (Light/Dark theme), and `app.js` |
| `CellScope.html` | Self-contained offline interactive dashboard rebuilt from the latest run |
| `outputs/model.json` | Feature order, `transform` (`log1p`), training bounds, scaling stats, intercept, coefficients, threshold (`0.40`) and synthetic examples |
| `outputs/results.json` | Aggregate metrics, curve coordinates, PCA bins & feature summary, timings, tuning results, sensitivity table and portable model |
| `outputs/feature_audit.csv` and `correlation.csv` | Per-feature training statistics and Pearson correlation matrix |
| `outputs/tuning.csv` | All 105 hyperparameter settings with train AP, CV AP and fold SD |
| `outputs/validation.csv` | 14 configurations × 99 thresholds (1,386 rows), including validation/OOF/dev counts, MCC, Brier and timings |
| `outputs/test.csv` and `coefficients.csv` | Locked held-out test performance and signed standardized model weights |
| `tests/` | Unit tests (`test_project.py`) and dynamic GUI functional smoke test (`gui_smoke.js`) |
| `docs/Demo_and_Viva.md`, `CellScope.ipynb`, `report.py` | Earlier baseline snapshot (`Logistic @ 0.68`); refer to `outputs/results.json`, `CellScope.html`, and this README for v3 |

## Submission checklist

| Task | Evidence |
| --- | --- |
| A | Selection constants (`MISS_COST`, `FLOOR`, `TOLERANCE`) in `train.py` and policy note in Models tab |
| B | Feature audit (`outputs/feature_audit.csv`, searchable UI table), correlation table and `get_splits()` |
| C | `candidates()` (14 model families) and the sortable Models tab |
| D | `select()` (OOF + validation recall/cost), Threshold lab (miss-cost multiplier + Cost/F1 chart) and sensitivity table |
| E | 5-fold stratified CV tuning (`outputs/tuning.csv`, 105 settings) with filterable UI table |
| F | Validation/test CSVs, timing, Brier/Log loss/MCC, Wilson CI bar, ROC and precision–recall curves |
| G | `explore()`, PCA scatter & cumulative scree plot in Data explorer |
| H | Coefficients (`outputs/coefficients.csv`), expandable drivers, synthetic simulator (`predict.py`, synced sliders & risk gauge) |

## Reproduction notes and limits

- Label `1` is malignant. No identifier or diagnosis is supplied as a predictor.
- Seed is `42`. All imputation, transforms (`log1p`, `PowerTransformer`, `StandardScaler`), PCA, CV tuning, and OOF threshold predictions occur strictly inside the training split (`341` rows). The single held-out test evaluation (`114` rows) uses the unchanged fitted pipeline.
- The portable simulator supports any `LogisticRegression` pipeline (standard or `log1p`-transformed). If a future policy selects a non-linear model, implement its predictor before exporting.
- Changing one feature in a synthetic profile can make it inconsistent with other correlated features. The score illustrates the mathematical rule only.
- No raw records are distributed in the demo. All data for retraining are loaded from scikit-learn's public copy of WDBC.

## Data credit

Wolberg, W., Mangasarian, O., Street, N., & Street, W. (1993). [Breast Cancer Wisconsin (Diagnostic)](https://doi.org/10.24432/C5DW2B). UCI Machine Learning Repository. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Accessed 25 December 2026 through [scikit-learn](https://scikit-learn.org/stable/modules/generated/sklearn.datasets.load_breast_cancer.html). Changes include ID omission, class recoding, training-only transformations/standardization and aggregate summaries. Retain attribution and license information when sharing.

The report fonts are DM Sans. Their license is in `docs/OFL.txt`.
