# Stock Price Predictor

This project is a NEPSE stock dashboard and prediction system. The active app is split into a Vite React frontend, a Node proxy for live market data, a Flask prediction backend, and an optional FastAPI live-stream service.

This README is the single project guide in the repository.

## What The Project Does

- Shows live NEPSE index data and stock prices in the browser.
- Fetches market data through a local proxy instead of calling public APIs from the frontend.
- Sends prediction requests to a Flask backend.
- Supports a stream service for polling or WebSocket-based stock updates.

## Active Services

### Frontend

- Entry point: `src/main.jsx`
- Main UI: `src/App.tsx`
- Styling: `src/App.css` and `src/index.css`
- Build system: Vite

### Market Data Proxy

- File: `server.js`
- Port: `3001`
- Purpose: fetch and normalize live NEPSE / NepaliPaisa data for the frontend

### Prediction Backend

- File: `backend/app.py`
- Port: `5000`
- Purpose: exposes health, stock list, and prediction endpoints

### Live Stream Service

- File: `backend/live_stream.py`
- Port: `8000`
- Purpose: provides a stream-friendly stock snapshot API and WebSocket endpoint

## Data Flow

1. The React frontend loads in the browser from `src/main.jsx`.
2. `src/App.tsx` polls `http://localhost:3001/api/live` for the NEPSE index.
3. `src/App.tsx` polls `http://localhost:3001/api/today-price` for stock rows.
4. When a row is clicked, the app requests detail data from `server.js` at `http://localhost:3001/api/stock-detail/:symbol`.
5. Prediction actions call `http://localhost:5000/api/predict` in the Flask backend.
6. The stream service can also pull from `http://localhost:5000/api/stocks` and broadcast snapshots over WebSocket.

## Where The Data Comes From

### Live market proxy sources

`server.js` gets market data from external sources in this order:

1. NepaliPaisa live APIs.
2. Official NEPSE APIs as a fallback.

### Prediction backend data

`backend/app.py` currently exposes placeholder endpoints. The prediction route exists, but it does not yet return a trained model output.

### Stream fallback data

`backend/live_stream.py` can generate fallback sample stock rows if the configured source does not return data.

## Current Folder Map

- `src/` - active React frontend
- `backend/` - Flask and FastAPI backend services plus ML utilities
- `scraper/` - standalone scraper helper scripts
- `server.js` - local market proxy
- `README.md` - this guide

## Important Endpoints

- `GET /health` on `server.js` - proxy health check
- `GET /api/live` on `server.js` - live NEPSE index
- `GET /api/today-price` on `server.js` - live stock table
- `GET /api/stock-detail/:symbol` on `server.js` - detailed stock metrics
- `GET /api/health` on `backend/app.py` - backend health check
- `GET /api/stocks` on `backend/app.py` - stock list placeholder
- `POST /api/predict` on `backend/app.py` - prediction placeholder
- `GET /api/health` on `backend/live_stream.py` - stream health check
- `GET /api/stocks` on `backend/live_stream.py` - streamed stock snapshot
- `WS /ws/stocks` on `backend/live_stream.py` - stock WebSocket stream

## Run Notes

- Start the frontend with the root Vite scripts in `package.json`.
- Start the proxy with `node server.js`.
- Start the Flask backend with `python backend/app.py`.
- Start the stream service with `uvicorn backend.live_stream:app --reload --port 8000`.

## Removed Duplicate Docs

The old markdown files were removed to keep this repository easy to understand:

- `PROJECT_ARCHITECTURE.md`
- `PROJECT_COMPLETE.md`
- `QUICK_START.md`
- `SETUP_SUMMARY.md`
- `TEAM_GUIDE.md`
- `NEPSE_DASHBOARD.md`
- `NEPSE_INTEGRATION.md`
- `scraper/README.md`

## Notes

- The repository previously contained a duplicate standalone `frontend/` project. The active frontend now lives at the repository root in `src/`.
- The prediction backend still needs a real model wired into `/api/predict`.
