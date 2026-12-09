# Clean-source reproduction

Assessed implementation: [`478a5ae2ffd715ca1912d59152fa79dd223ae48b`](https://github.com/qah5030/IST402-MarketWorkstation/commit/478a5ae2ffd715ca1912d59152fa79dd223ae48b).

The implementation tree was materialized from the exact text entries sent to GitHub, committed to a separate local verification repository, and extracted with `git archive` into an empty directory. Its Git tree hash was `5e69be644ef66a8927be6de32434dd5e60057306`, identical to the tree in the assessed GitHub commit. This was a content-identical local clean source extraction; it was not a claimed authenticated network clone.

No `.env`, local market database, node_modules, or existing build output was carried into the clean source directory. A fresh Python virtual environment installed the locked requirements. The final exact-source check used that fresh environment with the same unchanged lockfile.

Verified:

- Backend suite: **23 passed**; one library deprecation warning, no failures.
- `npm ci` followed by production build: passed from the clean directory.
- Database initialization and `python -m scripts.load_recording`: passed; loaded 20 public recorded observations with original source and receipt timestamps.
- FastAPI startup on a separate verification port: passed. `/api/state` returned the persisted records with both AI providers unconfigured, as expected without credentials.
- GitHub Actions for the assessed implementation: [run 2 passed](https://github.com/qah5030/IST402-MarketWorkstation/actions/runs/48222228680), including automated backend, build and browser checks.

Raw results: [clean backend tests](evidence/clean-pytest.txt), [clean frontend build](evidence/clean-build.txt). The main documentation describes normal ports 8004 and 5174; the temporary verification server used 8005 to avoid disturbing the running demonstration app.

The later report/video artifact commit does not change the assessed application code. It packages the reports, media and verification account around this pinned implementation.
