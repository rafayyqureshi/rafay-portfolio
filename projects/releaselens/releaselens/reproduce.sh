#!/usr/bin/env bash
set -euo pipefail
root=$(cd "$(dirname "$0")" && pwd)
cache=${1:-"$root/source-cache"}
cache=$(mkdir -p "$cache" && cd "$cache" && pwd)
python -m venv "$cache/venv"
py="$cache/venv/bin/python"
"$py" -m pip install -r "$root/requirements.txt"
while read -r expected name; do
  pkg=${name%%-*}
  version=${name#*-}
  version=${version%.tgz}
  curl -fLsS --retry 2 "https://codeload.github.com/pallets/$pkg/tar.gz/refs/tags/$version" -o "$cache/$name"
  (cd "$cache" && echo "$expected  $name" | sha256sum -c -)
  tar -xzf "$cache/$name" -C "$cache"
done < "$root/checksums.txt"
for pair in click:8.1.8:old click:8.2.0:new flask:2.2.5:old flask:2.3.0:new werkzeug:2.2.3:old werkzeug:2.3.0:new; do
  IFS=: read -r pkg version phase <<< "$pair"
  dependency=2.2.3
  if [[ "$phase" == new ]]; then dependency=2.3.0; fi
  PYTHONPATH="$cache/$pkg-$version/src:$cache/werkzeug-$dependency/src:$cache/click-8.1.8/src" "$py" "$root/verify.py" "$pkg" "$phase"
done
OPENBLAS_NUM_THREADS=1 "$py" "$root/build.py" "$cache" "$root/../dist/releases/review.json"
