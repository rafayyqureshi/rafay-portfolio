"""Build a standalone portfolio from local assets."""
import json
import os
from pathlib import Path
import shutil

root = Path(__file__).resolve().parent
out = root / "dist"
if out.exists():
    shutil.rmtree(out)
for name in (
    "index.html", "styles.css", "app.js", "site-config.js",
    "assets/favicon.svg", "assets/rafay-portrait.webp", "assets/classifier.json", "assets/cases.json",
    "assets/projects/creventa.webp", "assets/projects/kokobeo.webp",
    "assets/projects/buycondo.webp",
):
    (out / name).parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(root / name, out / name)

email = os.getenv("STUDIO_PUBLIC_EMAIL", "").strip()
if email:
    with (out / "site-config.js").open("a", encoding="utf-8") as config:
        config.write("window.PORTFOLIO_CONFIG.email = " + json.dumps(email) + ";\n")
