"""AIC 354 | CellScope. Run from any folder with python train.py."""
from pathlib import Path
from time import perf_counter
import json
import platform

import numpy as np
import pandas as pd
import sklearn
from sklearn.base import clone
from sklearn.datasets import load_breast_cancer
from sklearn.calibration import CalibratedClassifierCV
from sklearn.decomposition import PCA
from sklearn.dummy import DummyClassifier
from sklearn.ensemble import (ExtraTreesClassifier, GradientBoostingClassifier,
                              RandomForestClassifier, VotingClassifier)
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (average_precision_score, brier_score_loss, log_loss,
                             matthews_corrcoef, roc_auc_score, roc_curve,
                             precision_recall_curve, auc)
from sklearn.model_selection import (GridSearchCV, StratifiedKFold,
                                     cross_val_predict, train_test_split)
from sklearn.naive_bayes import GaussianNB
from sklearn.neighbors import KNeighborsClassifier
from sklearn.neural_network import MLPClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import FunctionTransformer, PowerTransformer, StandardScaler
from sklearn.svm import SVC
from sklearn.tree import DecisionTreeClassifier
from threadpoolctl import threadpool_limits

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "outputs"
SEED = 42
MISS_COST = 5   # assumed relative workload units for the classroom exercise
GRID = np.arange(1, 100) / 100
FLOOR = 0.95    # desired validation recall
TOLERANCE = 2   # allow two additional cost units for an auditable linear rule


def get_splits():
    """Use scikit-learn's public, ID-free copy. Never place diagnosis in X."""
    data = load_breast_cancer(as_frame=True)
    X = data.data.copy()
    y = (data.target == list(data.target_names).index("malignant")).astype(int)
    # Stop for inspection if there is a risk of identical examples crossing splits.
    if X.duplicated().any() or np.isinf(X.values).any() or (X < 0).any().any():
        raise ValueError("Audit duplicate, infinite or negative feature values before splitting.")
    dev, test = train_test_split(X.index, test_size=.2, stratify=y, random_state=SEED)
    train, val = train_test_split(dev, test_size=.25, stratify=y.loc[dev], random_state=SEED)
    return [(X.loc[idx], y.loc[idx]) for idx in (train, val, test)]


def explore(X, y):
    """Fit EDA statistics and PCA on training records alone."""
    stats = X.describe().T
    stats["missing"] = X.isna().sum()
    stats["dtype"] = X.dtypes.astype(str)
    q1, q3 = stats["25%"], stats["75%"]
    width = 1.5 * (q3 - q1)
    flags = (X < q1 - width) | (X > q3 + width)
    stats["iqr_flags"] = flags.sum()
    stats["benign_median"] = X[y == 0].median()
    stats["malignant_median"] = X[y == 1].median()
    corr = X.corr()
    pairs = corr.where(np.triu(np.ones(corr.shape), 1).astype(bool)).stack()
    pairs = pairs.sort_values(ascending=False, key=abs)
    Z = StandardScaler().fit_transform(SimpleImputer(strategy="median").fit_transform(X))
    pca = PCA(svd_solver="full")
    xy = pca.fit_transform(Z)[:, :2]
    # Bin observations for the visualization. No individual measurements leave Python.
    a, b = [np.linspace(v.min()-.01, v.max()+.01, 32) for v in xy.T]
    bins = []
    for label in (0, 1):
        counts = np.histogram2d(*xy[y == label].T, bins=[a, b])[0]
        for i, j in zip(*np.nonzero(counts)):
            bins.append([float((a[i]+a[i+1])/2), float((b[j]+b[j+1])/2),
                         label, int(counts[i, j])])
    feature_summary = [
        dict(
            feature=f,
            min=float(stats.loc[f, "min"]),
            max=float(stats.loc[f, "max"]),
            benign_median=float(stats.loc[f, "benign_median"]),
            malignant_median=float(stats.loc[f, "malignant_median"]),
            iqr_flags=int(stats.loc[f, "iqr_flags"]),
        )
        for f in X.columns
    ]
    info = dict(variance=pca.explained_variance_ratio_.tolist(), bins=bins,
                outliers=int(flags.any(axis=1).sum()), cells=int(flags.sum().sum()),
                missing=int(X.isna().sum().sum()), correlated=int((pairs.abs() >= .9).sum()),
                pairs=[[i,j,v] for (i,j),v in pairs.head(8).items()],
                feature_summary=feature_summary)
    return stats, corr, info


def pipeline(model, scale=True):
    return Pipeline([("impute", SimpleImputer(strategy="median")),
                     ("scale", StandardScaler() if scale else "passthrough"),
                     ("model", model)])


def log_pipeline(model):
    return Pipeline([("impute", SimpleImputer(strategy="median")),
                     ("log", FunctionTransformer(np.log1p, validate=False)),
                     ("scale", StandardScaler()),
                     ("model", model)])


def candidates():
    """All search spaces are fixed before evaluating the holdout."""
    alphas = [0.03, 0.1, 0.3, 1.0, 2.0, 3.0, 10.0, 30.0, 100.0, 200.0]
    log_alphas = [0.1, 0.3, 1.0, 2.0, 3.0, 5.0, 10.0]
    return {
        "Majority": (pipeline(DummyClassifier(strategy="most_frequent"), False), {}),
        "Logistic": (pipeline(LogisticRegression(max_iter=3000)),
                     {"model__alpha": alphas}),
        "Balanced logistic": (pipeline(LogisticRegression(class_weight="balanced", max_iter=3000)),
                              {"model__alpha": alphas}),
        "Log-logistic": (log_pipeline(LogisticRegression(max_iter=3000)),
                         {"model__alpha": log_alphas}),
        "Log-balanced logistic": (log_pipeline(LogisticRegression(class_weight="balanced", max_iter=3000)),
                                  {"model__alpha": log_alphas}),
        "ElasticNet logistic": (pipeline(LogisticRegression(solver="saga", max_iter=3000, tol=1e-3,
                                                            random_state=SEED)),
                                {"model__alpha": [0.1, 0.3, 1.0, 3.0, 10.0],
                                 "model__l1_ratio": [0.2, 0.5, 0.8]}),
        "KNN": (pipeline(KNeighborsClassifier()),
                {"model__n_neighbors": [3, 5, 9, 15, 25],
                 "model__weights": ["uniform", "distance"]}),
        "Decision tree": (pipeline(DecisionTreeClassifier(random_state=SEED), False),
                          {"model__max_depth": [1, 2, 3, 5, None],
                           "model__min_samples_leaf": [1, 5]}),
        "Gaussian NB": (pipeline(GaussianNB()), {}),
        "RBF SVM": (Pipeline([("impute", SimpleImputer(strategy="median")),
                              ("scale", PowerTransformer(method="yeo-johnson")),
                              ("model", CalibratedClassifierCV(SVC(kernel="rbf", random_state=SEED),
                                                               method="sigmoid", cv=5))]),
                    {"model__estimator__C": [1.0, 5.0, 10.0, 20.0],
                     "model__estimator__gamma": ["scale", 0.01, 0.03]}),
        "Random forest": (pipeline(RandomForestClassifier(n_estimators=150, random_state=SEED,
                                                           n_jobs=1), False),
                          {"model__max_depth": [3, 6, None],
                           "model__min_samples_leaf": [1, 3],
                           "model__max_features": ["sqrt", 0.3]}),
        "Gradient boosting": (pipeline(GradientBoostingClassifier(random_state=SEED), False),
                              {"model__n_estimators": [100, 200],
                               "model__learning_rate": [0.05, 0.1],
                               "model__max_depth": [2, 3]}),
        "MLP neural net": (pipeline(MLPClassifier(max_iter=1500, random_state=SEED)),
                           {"model__hidden_layer_sizes": [(32,), (32, 16)],
                            "model__alpha": [0.1, 1.0]}),
        "Soft voting": (pipeline(VotingClassifier([
            ("log", LogisticRegression(alpha=2.0, max_iter=3000)),
            ("svm", CalibratedClassifierCV(SVC(kernel="rbf", C=5.0, gamma=0.01, random_state=SEED),
                                           method="sigmoid", cv=5)),
            ("et", ExtraTreesClassifier(n_estimators=200, random_state=SEED, n_jobs=1)),
        ], voting="soft", weights=[2, 2, 1])), {}),
    }


def metrics(y, score, t, miss_cost=MISS_COST):
    """Positive means a priority flag. Zero precision if no flags are issued."""
    pos, flag = np.asarray(y) == 1, np.asarray(score) >= t
    tn = int((~pos & ~flag).sum())
    fp = int((~pos & flag).sum())
    fn = int((pos & ~flag).sum())
    tp = int((pos & flag).sum())
    mcc = float(matthews_corrcoef(pos, flag)) if (len(np.unique(flag)) > 1 and len(np.unique(pos)) > 1) else 0.0
    return dict(t=float(t), tn=tn, fp=fp, fn=fn, tp=tp, flags=tp+fp,
                cost=miss_cost*fn+fp, accuracy=(tp+tn)/len(y),
                precision=tp/max(tp+fp,1), recall=tp/max(tp+fn,1),
                f1=2*tp/max(2*tp+fp+fn,1), specificity=tn/max(tn+fp,1), mcc=mcc)


def ranking(y, score):
    precision, recall, _ = precision_recall_curve(y, score)
    return dict(roc=float(roc_auc_score(y, score)), ap=float(average_precision_score(y, score)),
                pr_auc=float(auc(recall, precision)),
                brier=float(brier_score_loss(y, score)),
                log_loss=float(log_loss(y, np.clip(score, 1e-15, 1 - 1e-15), labels=[0, 1])))


def evaluate_candidates(train, val):
    X, y = train
    V, z = val
    pos_train = int((np.asarray(y) == 1).sum())
    pos_val = int((np.asarray(z) == 1).sum())
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=SEED)
    fitted, results, tuning = {}, {}, []
    for name, (pipe, grid) in candidates().items():
        best_params = {}
        if grid:
            search = GridSearchCV(pipe, grid, scoring="average_precision", cv=cv,
                                  return_train_score=True, refit=False, error_score="raise")
            search.fit(X, y)
            r = search.cv_results_
            for i, params in enumerate(r["params"]):
                tuning.append(dict(model=name, params=str(params).replace("model__", ""),
                                   train_ap=r["mean_train_score"][i], cv_ap=r["mean_test_score"][i],
                                   sd=r["std_test_score"][i], chosen=i == search.best_index_))
            best_params = dict(search.best_params_)
            pipe.set_params(**best_params)
        # Compute 5-fold out-of-fold predictions strictly on train to stabilize threshold choice.
        oof_scores = cross_val_predict(clone(pipe), X, y, cv=cv, method="predict_proba")[:, 1]
        # Time final refits separately from CV. Repeated fits use identical training data.
        timings = []
        for _ in range(3):
            model = clone(pipe)
            start = perf_counter()
            model.fit(X, y)
            timings.append(1000*(perf_counter()-start))
        fitted[name] = model
        scores = model.predict_proba(V)[:, 1]
        times = []
        for _ in range(15):
            start = perf_counter()
            model.predict_proba(V)
            times.append(1000*(perf_counter()-start))
        sweep = []
        for t in GRID:
            row = metrics(z, scores, t)
            oof = metrics(y, oof_scores, t)
            row.update(
                oof_tn=oof["tn"], oof_fp=oof["fp"], oof_fn=oof["fn"], oof_tp=oof["tp"],
                oof_recall=oof["recall"], oof_cost=oof["cost"],
                dev_recall=(row["tp"] + oof["tp"]) / (pos_val + pos_train),
                dev_cost=row["cost"] + oof["cost"],
            )
            sweep.append(row)
        results[name] = dict(**ranking(z, scores), fit_ms=float(np.median(timings)),
                             batch_ms=float(np.median(times)), best_params=best_params,
                             grid=sweep)
    # A controlled ablation, not an additional candidate in the selection rule.
    raw = clone(fitted["KNN"]).set_params(scale="passthrough").fit(X,y)
    scores = raw.predict_proba(V)[:,1]
    ablation = dict(**metrics(z,scores,.5), **ranking(z,scores))
    return fitted, results, pd.DataFrame(tuning), ablation


def select(results, miss_cost=MISS_COST):
    """Meet recall on both validation and OOF train folds, then minimize combined dev cost.
    Give linear logistic models a small simplicity margin for auditability."""
    both, val_only = [], []
    for name, result in results.items():
        for row in result["grid"]:
            if row["recall"] >= FLOOR:
                val_loss = row["fp"] + miss_cost * row["fn"]
                dev_fn = row["fn"] + row["oof_fn"]
                dev_fp = row["fp"] + row["oof_fp"]
                dev_loss = dev_fp + miss_cost * dev_fn
                entry = (dev_loss, dev_fn, abs(round(row["t"]*100)-50), name, row["t"], val_loss)
                val_only.append(entry)
                if row["oof_recall"] >= FLOOR:
                    both.append(entry)
    options = both or val_only
    if not options:
        raise ValueError("Recall target infeasible. Revisit the validation policy.")
    best = min(options)
    simple = [v for v in options if "logistic" in v[3].lower() and v[0] <= best[0] + TOLERANCE * 2]
    dev_loss, _, _, name, threshold, val_loss = min(simple or options)
    return dict(name=name, threshold=threshold, cost=val_loss, dev_cost=dev_loss,
                minimum=best[0], cheapest=best[3])


def export_linear(model, X, y, threshold):
    """Portable model parameters for the offline JavaScript and Python demos."""
    scaler, clf = model["scale"], model["model"]
    if not isinstance(clf, LogisticRegression):
        raise TypeError("The offline simulator supports logistic models only.")
    transform = "log1p" if "log" in model.named_steps else "none"
    # Synthesize profiles using class-level means, never individual examples.
    low, high = (X[y == c].mean().values for c in (0, 1))
    target_prob = max(0.01, threshold - 0.015)
    lo, hi = 0.0, 1.0
    for _ in range(40):
        mid = (lo + hi) / 2.0
        p = low + mid * (high - low)
        prob = model.predict_proba(pd.DataFrame([p], columns=X.columns))[0, 1]
        if prob < target_prob:
            lo = mid
        else:
            hi = mid
    near = low + ((lo + hi) / 2.0) * (high - low)
    return dict(features=X.columns.tolist(), threshold=threshold, transform=transform,
                mean=scaler.mean_.tolist(), scale=scaler.scale_.tolist(),
                coef=clf.coef_[0].tolist(), intercept=float(clf.intercept_[0]),
                minimum=X.min().tolist(), maximum=X.max().tolist(),
                examples=[p.round(7).tolist() for p in [low, near, high]])


def wilson(x, n, z=1.96):
    center = (x+z*z/2)/(n+z*z)
    delta = z*np.sqrt(x*(n-x)/n+z*z/4)/(n+z*z)
    return [float(center-delta), float(center+delta)]


def run():
    OUT.mkdir(exist_ok=True)
    train, val, test = get_splits()
    X, y = train
    stats, corr, eda = explore(X, y)
    models, results, tuning, raw = evaluate_candidates(train, val)
    policy = select(results)
    model = models[policy["name"]]
    t = policy["threshold"]
    linear = export_linear(model, X, y, t)
    sensitivity = [{**select(results,c), "miss_cost":c} for c in (1,2,5,10,20)]
    # No further model fitting or threshold changes. Test scores are computed once.
    T, truth = test
    scores = model.predict_proba(T)[:,1]
    final = {**metrics(truth, scores, t), **ranking(truth,scores)}
    final["interval"] = wilson(final["tp"], final["tp"]+final["fn"])
    fpr, tpr, _ = roc_curve(truth,scores)
    precision, recall, _ = precision_recall_curve(truth,scores)
    curves = dict(roc=list(zip(fpr,tpr)), pr=list(zip(recall,precision)))
    split = [dict(n=len(z), positive=int(z.sum()), negative=int((z==0).sum()),
                  missing=int(A.isna().sum().sum())) for A,z in (train,val,test)]
    report = dict(policy=policy, final=final, split=split, eda=eda, raw=raw, curves=curves,
                  sensitivity=sensitivity, models=results, linear=linear,
                  tuning=tuning.to_dict("records"), seed=SEED, miss_cost=MISS_COST, floor=FLOOR,
                  versions=dict(python=platform.python_version(), sklearn=sklearn.__version__,
                                numpy=np.__version__, pandas=pd.__version__))
    for filename, data in [("results",report),("model",linear)]:
        (OUT / (filename+".json")).write_text(json.dumps(data, indent=2, allow_nan=False),
                                               encoding="utf-8")
    stats.to_csv(OUT/"feature_audit.csv")
    corr.to_csv(OUT/"correlation.csv")
    tuning.to_csv(OUT/"tuning.csv", index=False)
    pd.DataFrame([dict(model=k, **row, **{a:b for a,b in r.items() if a!="grid"})
                  for k,r in results.items() for row in r["grid"]]).to_csv(
                      OUT/"validation.csv", index=False)
    pd.DataFrame([final]).to_csv(OUT/"test.csv", index=False)
    pd.DataFrame(dict(feature=X.columns,coefficient=linear["coef"])).sort_values(
        "coefficient",key=abs,ascending=False).to_csv(OUT/"coefficients.csv",index=False)
    from build_gui import build
    build(report)
    print("Locked validation policy",policy)
    print("Held-out test",final)
    return report


if __name__ == "__main__":
    with threadpool_limits(limits=1):
        run()
