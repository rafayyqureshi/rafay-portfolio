"""Build the static Studio with pinned, independently versioned product demos."""
import argparse
import io
import json
import os
from pathlib import Path
import shutil
from urllib.request import urlopen
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "dist"
PINS = json.loads((ROOT / "products.json").read_text(encoding="utf8"))


def product_files(name, sha, checkout_root):
    if checkout_root:
        folder = checkout_root / name
        yield "card.webp", (folder / "card.webp").read_bytes()
        for path in (folder / "web").rglob("*"):
            if path.is_file() and not path.is_symlink():
                yield path.relative_to(folder).as_posix(), path.read_bytes()
        return
    url = f"https://codeload.github.com/rafayyqureshi/{name}/zip/{sha}"
    with urlopen(url, timeout=60) as response:
        archive = io.BytesIO(response.read())
    with ZipFile(archive) as data:
        for entry in data.infolist():
            path = Path(*Path(entry.filename).parts[1:])
            if entry.is_dir() or path.is_absolute() or ".." in path.parts:
                continue
            if path.as_posix() == "card.webp" or path.parts[:1] == ("web",):
                yield path.as_posix(), data.read(entry)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--checkouts", type=Path, help="Local snapshots at the pinned commits")
    args = parser.parse_args()
    OUT.mkdir(exist_ok=True)
    for folder in ("assets", "demos"):
        shutil.copytree(ROOT / folder, OUT / folder, dirs_exist_ok=True)
    for pattern in ("*.html", "*.js", "*.css"):
        for file in ROOT.glob(pattern):
            shutil.copyfile(file, OUT / file.name)
    public_email = os.getenv("STUDIO_PUBLIC_EMAIL", "").strip()
    if public_email:
        config = OUT / "site-config.js"
        text = config.read_text(encoding="utf8")
        config.write_text(text + "\nwindow.PORTFOLIO_CONFIG.email = " +
                          json.dumps(public_email) + ";\n", encoding="utf8")
    for name, sha in PINS.items():
        live = OUT / "live"
        live.mkdir(exist_ok=True)
        for rel, data in product_files(name, sha, args.checkouts):
            if rel == "card.webp":
                (live / (name + ".webp")).write_bytes(data)
                continue
            target = live / name / Path(rel).relative_to("web")
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(data)
        assert (live / name / "index.html").exists()
        assert (live / name / "lab.html").exists()
        assert (live / (name + ".webp")).exists()
    print(f"Built {len(PINS)} products under {OUT}")


if __name__ == "__main__":
    main()
