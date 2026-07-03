# Stock Price Predictor

A NEPSE stock dashboard built with React and Vite, backed by a Flask API and a small Node proxy for live market data. The app shows live stock tables, stock detail modals, historical daily candles, intraday charts, and a next-day price prediction panel.

## What It Does

- Shows live NEPSE index and stock rows in the main dashboard.
- Opens a stock detail modal with company metrics, price movement, and a live candlestick chart.
- Renders historical daily candles from the committed backfill data in `data/daily/`.
- Serves live market data through the Node proxy in `server.js`.
- Predicts the next trading day price from the Flask backend in `backend/app.py`.

## Main Features

- Live market table with search and sorting.
- Stock detail modal with key metrics, volume, market information, dividend and bonus fields.
- Historical daily candle chart powered by local JSON files.
- Live intraday candlestick chart with polling updates.
- Next-day prediction endpoint for supported symbols.
- Flask API for daily candle read/write operations.
- Docker support for backend and database deployment.

## Project Layout

- `src/` - React frontend.
- `src/App.tsx` - main dashboard.
- `src/components/` - charts and modal UI.
- `src/hooks/` - live stream hook.
- `src/api/` - frontend API helpers.
- `backend/` - Flask backend, ML helper code, and optional production entrypoint.
- `data/daily/` - backfilled daily candle JSON files.
- `data/intraday/` - intraday sample files written by the proxy collector.
- `server.js` - Node proxy for live market endpoints.
- `docker-compose.yml` - optional containerized setup.

## Requirements

- Node.js 18+.
- Python environment from `.venv` or a compatible Python 3 environment.

## Run Locally

1. Install frontend dependencies:
  ```bash
  npm install
  ```

2. Start the frontend and Node proxy:
  ```bash
  npm run dev
  ```

3. In a separate terminal, start the Flask backend:
  ```bash
  c:/Users/Swift/Stock-Price-Predictor/.venv/Scripts/python.exe backend/app.py
  ```

4. Open the app in the browser:
  ```text
  http://localhost:5173
  ```

## Useful Scripts

- `npm run dev` - starts `server.js` and Vite together.
- `npm run build` - builds the frontend for production.
- `npm run lint` - runs ESLint.
- `npm run server` - runs only the Node proxy.

## Backend Endpoints

- `GET /api/health` - backend health check.
- `GET /api/daily-candles?symbol=EBL` - returns local daily candles for a symbol.
- `POST /api/daily-candles` - adds or updates a daily candle.
- `POST /api/predict` - returns a next-day prediction for a symbol.

Example daily candle request:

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

## Notes

- The prediction path now falls back to the local daily JSON data when CSV or committed model files are missing.
- `server.js` keeps intraday samples under `data/intraday/` and powers the live chart routes.
- The committed daily candle files are the source of truth for historical chart rendering.
