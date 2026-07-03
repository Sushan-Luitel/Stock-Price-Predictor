# Stock Price Predictor

A working NEPSE dashboard and historical candle viewer built with React, Vite, and a local Flask backend.

## Current Focus

- Click a company row in the stock table to render that symbol's historical daily candle chart.
- The historical chart is powered by local JSON backfill data in `data/daily/`.
- A Flask backend serves daily candle history through `backend/app.py`.
- `server.js` provides the frontend proxy for live market endpoints.

## Project Structure

- `src/`
  - `App.tsx` � main dashboard UI and stock table.
  - `components/HistoricalDailyChart.tsx` � historical daily candle chart component.
  - `components/LiveCandlestickChart.tsx` � chart component used inside the stock detail modal.
  - `components/StockDetailModal.tsx` � stock detail modal and chart container.
  - `api/candlesApi.ts` � frontend API helper for the Flask daily candle endpoint.
  - `hooks/useLiveCandleStream.ts` � live candle stream hook for active market data.
  - `styles/` � component styles.

- `backend/`
  - `app.py` � Flask backend providing `/api/daily-candles` and other endpoints.
  - `prod_app.py` � production Flask entrypoint used by Docker.
  - `Dockerfile` � backend container build instructions.
  - `requirements.txt` � backend Python dependencies.
  - `db_api.py` � optional database blueprint for SQL storage.

- `data/daily/` � backfilled daily candle JSON files used by the historical chart.
- `server.js` � Node proxy for live market endpoints and intraday sample collection.
- `docker-compose.yml` � optional Postgres + backend compose configuration.

## How to Run

1. Install frontend dependencies:
   ```bash
   npm install
   ```

2. Start the local frontend and proxy:
   ```bash
   npm run dev
   ```

3. Start the Flask backend separately (if required):
   ```bash
   python backend/app.py
   ```

4. For production Docker usage:
   ```bash
   docker-compose up --build
   ```

## Notes

- This repository now focuses on the live dashboard and historical daily candle chart path.
- Unused/legacy artifacts such as `README_PROD.md`, `Documentation.pdf`, `APP_CONVERSION_EXAMPLE.js`, `test_setup.py`, `scripts/migrate-to-pg.js`, and `src/hooks/useNepseData.ts` have been removed.
- The Flask daily candle endpoint expects local JSON files in `data/daily/{symbol}.json`.
- A new backend endpoint supports appending or updating end-of-day daily candles for a symbol.

## Daily candle update API

- `POST /api/daily-candles`
- Request body:
  ```json
  {
    "symbol": "EBL",
    "data": {
      "time": 1714123200,
      "open": 520.0,
      "high": 530.0,
      "low": 515.0,
      "close": 527.0,
      "volume": 18300
    }
  }
  ```
- This appends the candle if the timestamp is new, or updates the existing candle for that day.

## Active Files

- `src/App.tsx`
- `src/components/HistoricalDailyChart.tsx`
- `src/components/LiveCandlestickChart.tsx`
- `src/components/StockDetailModal.tsx`
- `src/api/candlesApi.ts`
- `src/hooks/useLiveCandleStream.ts`
- `backend/app.py`
- `server.js`

## Cleaned Files

Removed files not used by the current UI/workflow:
- `README_PROD.md`
- `Documentation.pdf`
- `APP_CONVERSION_EXAMPLE.js`
- `test_setup.py`
- `scripts/migrate-to-pg.js`
- `src/hooks/useNepseData.ts`
- `.nepse-cache.json`
- empty directories: `lib/`, `src/types/`
