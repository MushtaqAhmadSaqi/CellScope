"""Combine the dashboard source and aggregate results in one portable HTML file."""
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent


def build(report):
    def read(name):
        return (ROOT/"web"/name).read_text(encoding="utf-8")
    html = (read("index.html").replace("/*STYLE*/", read("style.css"))
            .replace("/*DATA*/", json.dumps(report,separators=(",",":")))
            .replace("/*SCRIPT*/", read("app.js")))
    (ROOT/"CellScope.html").write_text(html, encoding="utf-8")


if __name__ == "__main__":
    build(json.loads((ROOT/"outputs/results.json").read_text(encoding="utf-8")))
