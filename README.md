# CellScope

**AIC 354 · Machine Learning Fundamentals · COMSATS University Islamabad · Fall 2026**

This project uses a public classification dataset to simulate two review queues. The model flags an example for priority review when its score reaches 0.68. Both queues still receive human review. Use synthetic examples only. The project has no clinical authorization, calibration study or external validation.

## Open the GUI in under a minute

1. Extract the complete ZIP. Open **CellScope.html** in Chrome, Edge, Safari or Firefox with JavaScript enabled. A file preview may suppress scripts, so open the downloaded file in the browser itself.
2. **Overview** shows the locked test outcome and the two ranking curves. The dot marks the selected cutoff.
3. **Threshold lab** uses validation results only. Try 0.10, 0.50 and the locked policy. Switch classifiers using the menu. The CSV button exports all 99 thresholds for the active classifier.
4. **Models** shows metrics, timing and cross-validation results. **Data explorer** includes PCA and the data audit.
5. **Simulator** starts with a synthetic profile close to the cutoff. Open any of the three groups of measurements to change its values. Out-of-range inputs stop the calculation. The CSV export contains the score and decision only.

The HTML contains the model, aggregate data, styling and interface logic. There is no server, login, installation or internet requirement for the demonstration. Source links open only when clicked. No individual records are embedded.

## Reproduce the experiment

Use Python 3.12 for the supplied dependency versions. Open a terminal in the extracted CellScope folder. Internet is required for the initial Python package installation unless the packages are already available. The dataset comes with scikit-learn.

**Windows PowerShell**

```powershell
py -3.12 -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe train.py
.venv\Scripts\python.exe -m unittest discover -s tests -v
```

**macOS or Linux**

```bash
python3.12 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python train.py
.venv/bin/python -m unittest discover -s tests -v
```

The training script writes to outputs/ and rebuilds CellScope.html. It prints the selected policy and test metrics. Running it again replaces the generated outputs. Keep a separate copy before changing settings. Hardware, library versions and threading can affect timing and small numerical details.

Use the Python executable from that environment for these optional commands.

| Command | Purpose |
| --- | --- |
| `python predict.py` | Score all three synthetic examples with the saved JSON model. Uses only the Python standard library. |
| `python build_gui.py` | Rebuild the HTML from the saved results and files in web/ without training. |
| `python -m pip install jupyterlab` then `python -m jupyterlab CellScope.ipynb` | Run the self-contained notebook. It also opens in VS Code with the Jupyter extension. |
| `node tests/gui_smoke.js` | Optional Node 20+ functional checks with a small DOM test double. This does not verify browser layout. |
| `python -m pip install reportlab==4.4.10` then `python report.py` | Typeset the included report. Edit the author or narrative in report.py first if needed. |

The notebook and train.py are alternative ways to reproduce the same experiment. Repeating the same split gives no new independent evidence. Avoid changing settings based on final test performance.

## What to read

| File | Contents |
| --- | --- |
| CellScope_Report.pdf | Nine-page report with stakeholder analysis, design choices, results and references |
| docs/Demo_and_Viva.md | Suggested presentation and short answers for likely questions |
| CellScope.ipynb | Executed standalone walkthrough with plots and inline Python |
| train.py | Data loading, audit, PCA, pipelines, tuning, decision policy and final evaluation |
| predict.py | Standardization, signed local contributions and the logistic score |
| build_gui.py and web/ | Offline HTML builder and separate HTML, CSS and JavaScript sources |
| outputs/model.json | Feature order, training bounds, scaling values, intercept, coefficients and synthetic examples |
| outputs/results.json | Aggregate metrics, curve coordinates, PCA bins, timings, search results and portable model |
| outputs/feature_audit.csv and correlation.csv | Per-feature training statistics and Pearson correlation matrix |
| outputs/tuning.csv | All 33 settings with train AP, validation-fold AP and fold variation |
| outputs/validation.csv | Seven configurations × 99 thresholds, including counts, metrics and timings |
| outputs/test.csv and coefficients.csv | Locked performance and signed standardized model weights |
| tests/ | Independent checks for splits, scoring, export consistency and GUI behavior |

## Submission checklist

| Task | Evidence |
| --- | --- |
| A | Report p. 2 and the selection constants in train.py |
| B | Report pp. 3–4, feature audit, correlation table and get_splits() |
| C | Report pp. 5–6, candidates() and the Models tab |
| D | Report p. 7, select(), the threshold lab and sensitivity table |
| E | Report p. 5, five-fold tuning and complexity comparisons |
| F | Report pp. 6–8, validation and test CSVs, timing, ROC and precision–recall curves |
| G | Report p. 4, explore(), notebook and PCA panel |
| H | Report p. 9, coefficients, synthetic simulator and recommendation |

## Reproduction notes and limits

- Label 1 is malignant. The original scikit-learn target uses the opposite convention. No identifier or diagnosis is supplied as a predictor.
- The seed is 42. All fitting occurs on the training split. The validation set selects the policy. The single held-out evaluation uses the unchanged fitted pipeline.
- The presentation and report reflect the submitted run. Some narrative, labels and summary values are fixed to this dataset and split. For a different experiment, update the report, dashboard copy and regression tests. The portable simulator currently supports logistic models. If a new selection rule picks a different family, implement its predictor before exporting.
- Changing one field in a synthetic profile can make it inconsistent with other correlated fields. The score illustrates the mathematical rule only.
- No raw records are distributed in the demo. All data for retraining are loaded from the public, ID-free copy bundled with scikit-learn.

## Data credit

Wolberg, W., Mangasarian, O., Street, N., & Street, W. (1993). [Breast Cancer Wisconsin (Diagnostic)](https://doi.org/10.24432/C5DW2B). UCI Machine Learning Repository. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Accessed 25 December 2026 through [scikit-learn](https://scikit-learn.org/stable/modules/generated/sklearn.datasets.load_breast_cancer.html). Changes include ID omission, class recoding, training-only standardization and aggregate summaries. Retain attribution and license information when sharing.

The report fonts are DM Sans. Their license is in docs/OFL.txt.
