Backend scripts and utilities
===========================

This README describes the purpose and usage of the scripts in the backend/ folder.
Keep this file updated when adding/removing helper scripts.

Important: always activate the project's virtual environment before running any scripts:

PowerShell example:
  & .venv\Scripts\Activate.ps1

Common commands
---------------
- Run the Flask dev server (app.py):
  python backend/app.py

- Run the production Flask app (prod_app.py) with a WSGI server (example only):
  gunicorn -w 4 -b 0.0.0.0:8000 backend.prod_app:app

- Train all models (long):
  python backend/train_real.py

- Train a single symbol (fast):
  python backend/scripts/train_one.py SYMBOL
  Example: python backend/scripts/train_one.py ADBL

- Train any missing models (convenience):
  python backend/scripts/train_missing.py
  This will call train_one for any symbol listed in the DB that is missing model files in ml-model/<SYMBOL>.

- Quick HTTP test for the predict endpoint:
  python backend/scripts/predict_test.py
  (Sends a POST to http://localhost:5000/api/predict with symbol/model payload)

- Backfill / scraping helper (prototype):
  python backend/backfill_nepsealapha.py --symbols ADBL,NABIL --start 2000-01-01
  (This is a template and requires configuring endpoints and installing dependencies like requests/beautifulsoup4)

Files of interest
-----------------
- app.py           : Development Flask app for the Stock Price Predictor (main API used in dev).
- prod_app.py      : Production-oriented Flask app using SQLAlchemy engine (alternative entrypoint).
- db.py            : Minimal DB helper functions (psycopg2) used by training and APIs.
- db_api.py        : Optional DB-backed API blueprint; registered by app.py when available.
- ml_pipeline.py   : Self-contained ML pipeline demonstrating LR/RF/LSTM training (demo/sample data).
- train_real.py    : Batch trainer that reads symbols from the DB and saves models to ml-model/<SYMBOL>.
- scripts/train_one.py    : Train a single symbol and write linear_regression.pkl, random_forest.pkl, scaler.pkl, metrics.json.
- scripts/train_missing.py: Find symbols missing model files and run train_one for each.
- scripts/predict_test.py  : Simple HTTP test script that posts to /api/predict (non-destructive).
- scripts/fix.py           : One-off utility to patch ml_pipeline.py in-place for a known pattern.
- backfill_nepsealapha.py : Prototype backfiller/scraper helper (needs configuration for real use).
- sql_models.py     : SQLAlchemy helpers for upserting daily candles to a SQL DB.

Notes and safety
----------------
- test_insert.py (previously present) was removed because it performed a direct DB insert and could be dangerous if run accidentally.
- Keep all one-off or test utilities in backend/scripts to avoid accidental execution and to make the core backend surface clear.

If anything here should be removed or consolidated further (for example, consolidating train_real.py and ml_pipeline.py), tell me how you'd like them simplified and I will apply the changes and update this README.
