"""Dependency-free reference for the offline simulator. Use synthetic profiles only."""
import json
import math
from pathlib import Path

MODEL = json.loads((Path(__file__).parent/"outputs/model.json").read_text(encoding="utf-8"))


def predict(values):
    if len(values) != len(MODEL["features"]):
        raise ValueError("Expected 30 features in the order specified in model.json.")
    transform = MODEL.get("transform", "none")
    contributions = {}
    for i, (x, name) in enumerate(zip(values, MODEL["features"])):
        if not math.isfinite(x) or not MODEL["minimum"][i] <= x <= MODEL["maximum"][i]:
            raise ValueError(f"{name} lies outside the training range.")
        val = math.log1p(x) if transform == "log1p" else x
        z = (val - MODEL["mean"][i]) / MODEL["scale"][i]
        contributions[name] = z * MODEL["coef"][i]
    logit = MODEL["intercept"] + sum(contributions.values())
    score = 1 / (1 + math.exp(-logit))
    return score, score >= MODEL["threshold"], contributions


if __name__ == "__main__":
    for name, values in zip(["Lower", "Near cutoff", "Higher"], MODEL["examples"]):
        score, flag, parts = predict(values)
        print(f"{name}  |  {score:.8f}  |  {'Priority' if flag else 'Routine'} review")
        for feature in sorted(parts, key=lambda k: abs(parts[k]), reverse=True)[:3]:
            print(f"  {feature:<25} {parts[feature]:+.3f}")
