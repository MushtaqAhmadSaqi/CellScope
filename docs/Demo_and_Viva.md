# CellScope demonstration and viva notes

## Four-minute presentation

**0:00–0:35 · Start with the decision.** Open Data explorer. Explain that 212 of the 569 examples are malignant. The simulated laboratory reviews every example but needs a way to prioritize some. A false alarm uses a priority slot. A miss keeps a malignant example in the routine queue.

**0:35–1:10 · Explain the data split.** Show the 341 training, 114 validation and 114 test examples. Point to the PCA plot. Two directions retain 63.8% of variance and still overlap. Labels were used to color the points after fitting. The classifier gets 30 measurements.

**1:10–1:55 · Compare the models.** In Models, point out that always predicting benign gives 62.3% validation accuracy and detects nothing. The forest and logistic models both reach 97.4% accuracy at 0.50. Logistic misses one case and the forest misses two. At five units per miss, the logistic model costs 7 and the forest costs 11.

**1:55–2:40 · Show the trade-off.** In Threshold lab select Logistic. At 0.10, all 43 malignant cases are detected, but 13 benign examples are also flagged. At 0.50, there are two false alarms and one miss. Click Locked policy. The 0.68 cutoff removes both false alarms while keeping one miss on validation.

**2:40–3:20 · Explain a score.** Open Simulator and choose Near cutoff. Its score is about 0.662565. Open Largest values and increase worst texture by 1. The score rises above 0.68. Show how the decision changes. Reset the profile. Emphasize that the measurements are synthetic.

**3:20–4:00 · Finish with the independent result.** In Overview, report 39 true positives, 72 true negatives, three misses and zero false alarms. Test recall was 92.86%, below the 95% validation goal. The prototype is useful for demonstrating model selection. Clinical deployment would require independent validation and safeguards.

## Questions you should be ready to answer

**1. Why did you choose this dataset?**

It contains real examples, a clear binary target, 30 numeric inputs and a minority class. Its labels let us discuss two errors with unequal consequences.

**2. Why flip the labels?**

Scikit-learn encodes malignant as zero. I made it one so that the standard positive-class recall measures malignant cases detected.

**3. What is data leakage?**

Leakage occurs when training or selection uses information unavailable at prediction time. For example, a scaler fitted before separating the test set uses test statistics. The pipeline learns its statistics inside each training fold.

**4. Why include imputation when nothing is missing?**

It is a fallback for missing numeric entries. No values had to be filled in this run. The interactive simulator requires valid inputs and rejects blank fields.

**5. How did you handle imbalance?**

I compared ordinary and inversely class-weighted logistic regression, and searched decision thresholds. Balanced training gives more weight per minority example. The operating cutoff decides how many cases get flagged.

**6. Why use both cross-validation and a validation split?**

Cross-validation selects settings for each family using training records. The separate validation set compares the resulting models and their cutoffs. The test set estimates performance after these choices are fixed.

**7. What is regularization?**

L2 regularization penalizes large coefficients. A smaller C imposes stronger shrinkage. A very strong penalty can underfit. A weak penalty can let the model fit noise.

**8. Why does feature scaling change KNN?**

KNN compares distances. Features with larger numerical ranges can dominate raw distances. With k = 25, scaling reduced the validation miss count from nine to four.

**9. Why use an ensemble?**

A forest combines many decision trees trained with randomness in records and feature subsets. Averaging reduces dependence on a single tree, at the cost of extra computation and less direct explanation.

**10. How were the metrics calculated?**

For the test confusion matrix, TP = 39, TN = 72, FP = 0 and FN = 3.

| Metric | Calculation | Result |
| --- | --- | --- |
| Accuracy | (TP + TN) / 114 | 97.37% |
| Precision | TP / (TP + FP) | 100.00% |
| Recall | TP / (TP + FN) | 92.86% |
| Specificity | TN / (TN + FP) | 100.00% |
| F1 | 2TP / (2TP + FP + FN) | 96.30% |
| Classroom cost | 5 × FN + FP | 15 units |

**11. Why can ROC-AUC be high while recall is below target?**

ROC-AUC evaluates ranking across possible cutoffs. Recall here is measured at 0.68. Three malignant examples scored below that threshold.

**12. What is the difference between AP and PR-AUC?**

Average precision weights precision by each increase in recall. Trapezoidal PR-AUC connects successive points with straight lines. With tied scores, those lines can overstate achievable precision.

**13. Why choose 0.68 when more misses are expensive?**

The prediction scores are uncalibrated. We compared observed validation errors at each cutoff. Several cutoffs tied for the lowest cost, so the closest to 0.50 won after the miss-count tie-breaker. The cutoff has no universal medical meaning.

**14. Why avoid setting a new cutoff after seeing the test misses?**

Then the test set would influence selection and lose its independence. A revised policy needs fresh evaluation data.

**15. How do you explain one prediction?**

For each measurement, subtract its training mean, divide by its training standard deviation and multiply by its coefficient. Add all contributions and the intercept. The sigmoid maps this sum to a score from zero to one. The largest signed contributions help explain the result. They cannot establish causation.

**16. How do the complex computing attributes appear?**

CP1 covers the complete ML workflow. CP2 is the conflict between missed cases and queue workload. CP3 is comparing models and thresholds. CP4 includes leakage, imbalance and uncertainty about future data. CP7 is visible when scaling changes KNN distances or weighting changes the preferred cutoff.
