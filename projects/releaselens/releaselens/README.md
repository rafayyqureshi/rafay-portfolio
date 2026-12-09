# ReleaseLens

An evidence-linked Python upgrade reviewer built for Rafay Qureshi’s portfolio. The packaged web app runs locally without API keys.

Serve the project root with `python -m http.server --directory dist 8000` and open `http://localhost:8000/releases/`.

## Reproduce the benchmark

On Linux with Python 3.12, curl and sha256sum, run `bash releaselens/reproduce.sh`. The script downloads six pinned upstream archives, checks their SHA-256 hashes, verifies the labeled calls against the actual releases, and rebuilds the browser data and retrieval model. Build and verification never execute visitor input.

Click and Flask are development pairs. Werkzeug is the evaluation pair. The case list includes broken and supported calls. Missing definitions at tracked paths and failed Python argument binding generate warnings. Source moves, re-exports, inheritance, dynamic attributes, downstream control flow and behavioral changes require additional analysis. Scripts do not scan arbitrary repositories. Source-level evidence and behavior annotations are separate from predictions.

The baseline matches a symbol name and change-language cue in a target changelog bullet. The retrieval model fits TF-IDF and truncated SVD on the evidence index without compatibility labels. Retrieval quality and citation precision have not been independently benchmarked. Two runtime behavior cases document signature-analysis misses. The other oracle checks validate attribute presence and runtime signature binding rather than running whole applications.

Upstream projects: github.com/pallets/click, github.com/pallets/flask and github.com/pallets/werkzeug. Linked files point to the matching upstream version.
