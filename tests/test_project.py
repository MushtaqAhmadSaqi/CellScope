"""Run with python -m unittest discover -s tests -v from the project root."""
import unittest
import json
import math
import numpy as np
import pandas as pd
from train import get_splits, OUT, ROOT, select, metrics, candidates
from predict import predict, MODEL


class ProjectTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.r = json.loads((OUT/"results.json").read_text(encoding="utf-8"))
        cls.splits = get_splits()

    def test_splits_and_label(self):
        ids = [i for X,y in self.splits for i in X.index]
        self.assertEqual(len(set(ids)), len(ids))
        self.assertEqual(len(ids),569)
        self.assertEqual([int(y.sum()) for X,y in self.splits], [127,43,42])
        self.assertEqual(self.splits[0][0].columns.to_list(),MODEL["features"])

    def test_scale_fitted_on_train(self):
        X,y = self.splits[0]
        if MODEL.get("transform") == "log1p":
            X = np.log1p(X)
        np.testing.assert_allclose(X.mean(), MODEL["mean"])
        np.testing.assert_allclose(X.std(ddof=0), MODEL["scale"])

    def test_scores_against_sklearn(self):
        X,y = self.splits[0]
        name = self.r["policy"]["name"]
        params = self.r["models"][name]["best_params"]
        clf = candidates()[name][0].set_params(**params).fit(X,y)
        examples = pd.DataFrame(MODEL["examples"],columns=X.columns)
        np.testing.assert_allclose([predict(row)[0] for row in MODEL["examples"]],
                                   clf.predict_proba(examples)[:,1], atol=1e-7)
        self.assertEqual([predict(row)[1] for row in MODEL["examples"]],[False,False,True])

    def test_new_models_and_metrics(self):
        expected = {
            "ElasticNet logistic", "RBF SVM", "Gradient boosting",
            "Log-logistic", "Log-balanced logistic", "MLP neural net", "Soft voting",
        }
        self.assertTrue(expected.issubset(self.r["models"].keys()))
        self.assertEqual(len(self.r["models"]), 14)
        self.assertEqual(len(self.r["eda"]["feature_summary"]), 30)
        for m in self.r["models"].values():
            self.assertTrue(math.isfinite(m["brier"]) and 0.0 <= m["brier"] <= 1.0)
            self.assertTrue(math.isfinite(m["log_loss"]) and m["log_loss"] >= 0.0)
            self.assertTrue(math.isfinite(m["grid"][49]["mcc"]) and -1.0 <= m["grid"][49]["mcc"] <= 1.0)
        f = self.r["final"]
        self.assertTrue(math.isfinite(f["brier"]) and 0.0 <= f["brier"] <= 1.0)
        self.assertTrue(math.isfinite(f["log_loss"]) and f["log_loss"] >= 0.0)
        self.assertTrue(math.isfinite(f["mcc"]) and -1.0 <= f["mcc"] <= 1.0)

    def test_bad_inputs(self):
        for row in [[], [float("nan")]*30, [-1.]*30, [1e12]*30]:
            self.assertRaises(ValueError,predict,row)

    def test_equality_and_cost(self):
        r=metrics([0,0,1,1],[.1,.7,.5,.4],.5)
        self.assertEqual([r[k] for k in ["tn","fp","fn","tp","cost"]],[1,1,1,1,6])

    def test_policy(self):
        self.assertEqual(select(self.r["models"]),self.r["policy"])
        self.assertEqual(self.r["policy"]["threshold"],MODEL["threshold"])
        self.assertEqual(self.r["final"]["t"],MODEL["threshold"])

    def test_sweep(self):
        for m in self.r["models"].values():
            g=m["grid"]
            self.assertEqual(len(g),99)
            for a,b in zip(g,g[1:]):
                self.assertLessEqual(b["fp"],a["fp"])
                self.assertGreaterEqual(b["fn"],a["fn"])
                self.assertEqual(b["tn"]+b["fp"],71)
                self.assertEqual(b["fn"]+b["tp"],43)

    def test_artifacts(self):
        html=(ROOT/"CellScope.html").read_text(encoding="utf-8")
        embedded=json.loads(html.split("const D=",1)[1].split(";\n",1)[0])
        self.assertEqual(embedded,self.r)
        self.assertEqual(embedded["linear"],MODEL)
        f=self.r["final"]
        self.assertEqual(f["tp"]+f["fn"],42)
        self.assertEqual(f["tn"]+f["fp"],72)
        self.assertAlmostEqual(f["accuracy"],(f["tp"]+f["tn"])/114)
        self.assertEqual(sum(b[3] for b in self.r["eda"]["bins"]),341)

if __name__=="__main__":
    unittest.main()
