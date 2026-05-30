# NEPSE Stock Price Predictor — Full Project Documentation

> **University Project** | AI-Powered Nepal Stock Exchange Dashboard  
> Stack: React (JSX) · Recharts · Python Flask · BeautifulSoup · GBM Algorithm

---

## Table of Contents

1. [What This Project Is](#1-what-this-project-is)
2. [What Is Currently Happening (Right Now)](#2-what-is-currently-happening-right-now)
3. [Project File Structure](#3-project-file-structure)
4. [Frontend — NEPSEApp.jsx Deep Dive](#4-frontend--nepseappjsx-deep-dive)
5. [The GBM Price Algorithm — Explained](#5-the-gbm-price-algorithm--explained)
6. [All NEPSE Stocks Included](#6-all-nepse-stocks-included)
7. [Backend — Flask Scraper (app.py)](#7-backend--flask-scraper-apppy)
8. [Data Flow Diagram](#8-data-flow-diagram)
9. [How Prices Update — Timeline](#9-how-prices-update--timeline)
10. [Features Checklist](#10-features-checklist)
11. [How to Run Everything](#11-how-to-run-everything)
12. [Switching from Simulated to Real Data](#12-switching-from-simulated-to-real-data)
13. [Known Limitations](#13-known-limitations)

---

## 1. What This Project Is

A full-stack web dashboard that:

- Displays **all NEPSE-listed companies** with live-updating prices
- Lets users **select a stock + AI model** and run a **price prediction**
- Shows **charts** (historical price, predicted vs actual, volume)
- Shows **technical indicators** (RSI, MACD, Bollinger Bands, Moving Average)
- Has a **Buy / Hold / Sell signal** with confidence score
- Has a **Flask backend** that can scrape real data from Merolagani/Sharesansar

Right now the frontend runs **fully standalone** using a mathematical simulation (GBM) for prices. The Flask backend is ready but optional — plug it in when you need real data.

---

## 2. What Is Currently Happening (Right Now)

### The honest answer:

| Thing | Real or Simulated? |
|---|---|
| Stock prices (NABIL, NICA, etc.) | ✅ Base prices are real (approx. 2024–25 values) |
| Price movement every 1.8 seconds | 🔁 Simulated via GBM algorithm |
| % change, high, low, volume | 🔁 Simulated (derived from GBM) |
| NEPSE Index (2341.xx) | 🔁 Calculated from simulated prices |
| Historical chart | 🔁 Randomly generated at page load |
| Predicted vs Actual chart | 🔁 Randomly generated at page load |
| Technical indicators (RSI etc.) | 🔁 Hardcoded demo values |
| Prediction result (Buy signal) | 🔁 Hardcoded demo output |
| Flask backend scraper | ✅ Real code, scrapes Merolagani/Sharesansar |

### What happens every 1.8 seconds:

```
setInterval fires
  → GBM engine ticks
  → all 110+ stocks get new prices calculated
  → flash animations trigger (green/red) on changed rows
  → sidebar prices update
  → ticker bar updates
  → overview cards update
  → NEPSE index recalculates
```

---

## 3. Project File Structure

```
project/
│
├── frontend/
│   └── src/
│       ├── NEPSEApp_GBM.jsx        ← MAIN FILE (everything is here)
│       └── useLiveMarket.jsx       ← hook for real backend polling
│
├── backend/
│   ├── app.py                      ← Flask scraper server
│   ├── requirements.txt            ← Python dependencies
│   └── README.md                   ← backend setup guide
│
└── DOCUMENTATION.md                ← this file
```

### NEPSEApp_GBM.jsx contains:

| Section | Lines (approx.) | Purpose |
|---|---|---|
| `ALL_NEPSE_BASE` | 1–130 | All 110+ stock definitions |
| `gaussianRandom()` | ~135 | Box-Muller transform |
| `createMarketEngine()` | ~145 | Bull/bear regime logic |
| `createPriceEngine()` | ~160 | GBM tick calculator |
| `usePriceEngine()` | ~220 | React hook, setInterval |
| `mkSeries()` / `mkPredVsActual()` | ~235 | Mock chart data generators |
| `CSS` string | ~250 | All styles (inline) |
| `CTip` | ~390 | Chart tooltip component |
| `LiveClock` | ~400 | Real-time clock (NPT) |
| `TickerBar` | ~410 | Scrolling price ticker |
| `MarketTable` | ~430 | Full sortable stock table |
| `SidebarList` | ~530 | Sidebar stock list |
| `NEPSEApp` (main) | ~590 | Root component, home + dashboard |

---

## 4. Frontend — NEPSEApp.jsx Deep Dive

### 4.1 Pages

The app has **2 pages** controlled by `useState("home")`:

```
page === "home"       → Hero landing page
page === "dashboard"  → Full trading dashboard
```

No router is used. A simple state variable swaps them.

### 4.2 State Variables

```js
const [page, setPage]       // "home" | "dashboard"
const [sel, setSel]         // selected stock symbol e.g. "NABIL"
const [model, setModel]     // selected AI model e.g. "lstm"
const [range, setRange]     // chart range "1M" | "3M" | "6M" | "1Y"
const [dateFrom, setDF]     // date picker start
const [dateTo, setDT]       // date picker end
const [loading, setLoading] // prediction button spinner
const [predicted, setPred]  // show/hide prediction result card
const [tickCount, setTick]  // 1-second counter (for "X seconds ago" display)
```

### 4.3 Component Tree

```
NEPSEApp
├── Navbar (inline)
│   ├── Brand logo + pulse dot
│   ├── Nav links (Home / Dashboard)
│   └── Right: LIVE badge · LiveClock · NEPSE Index
│
├── [HOME PAGE]
│   ├── TickerBar
│   ├── Hero section
│   │   ├── Pill badge
│   │   ├── Title + gradient text
│   │   ├── Subtitle
│   │   ├── CTA buttons
│   │   └── Stats strip (stock count, index, models, algorithm)
│   └── Features grid (6 cards)
│
└── [DASHBOARD PAGE]
    ├── Sidebar (aside.sb)
    │   ├── SidebarList
    │   │   ├── Search input
    │   │   ├── Sector filter pills
    │   │   └── Scrollable company list (live prices)
    │   ├── Date range inputs
    │   └── Run Prediction button
    │
    └── Main area (div.main)
        ├── Algorithm info banner
        ├── Overview Cards (5 cards: LTP, Predicted, Change, Volume, Trend)
        ├── AI Model Selector (5 model cards)
        ├── Historical Price chart (AreaChart)
        ├── 2-column: Predicted vs Actual + Volume BarChart
        ├── Technical Indicators (4 cards)
        ├── MarketTable (full sortable paginated table)
        └── Prediction Result (conditional, shows after button click)
```

### 4.4 Styling Approach

- **No Tailwind, no CSS modules** — all styles are in one big `CSS` string injected via `<style>{CSS}</style>`
- Font: **Syne** (display) + **JetBrains Mono** (numbers/prices) from Google Fonts
- Theme: dark `#080C14` background, blue `#2563EB` accent, green `#10B981` positive, red `#EF4444` negative
- CSS variables used for dynamic accent color on overview cards: `--ac`

---

## 5. The GBM Price Algorithm — Explained

### What is GBM?

**Geometric Brownian Motion** is the mathematical model behind the famous Black-Scholes options pricing formula. It's used by quantitative analysts worldwide to simulate realistic stock price paths.

### The Formula

```
S(t + dt) = S(t) × exp( (μ - σ²/2) × dt  +  σ × √dt × Z )
```

Where:
- `S(t)` = current price
- `μ` = drift (market trend direction — bull or bear)
- `σ` = volatility (how much the stock moves, scaled by its `beta`)
- `dt` = tiny time step (1 tick per second, 6.5 hour session)
- `Z` = standard normal random variable (generated by Box-Muller transform)

### Box-Muller Transform

Standard `Math.random()` gives uniform random numbers (flat distribution). Stock prices need a **normal (bell curve) distribution** — most moves are small, rare moves are large. Box-Muller converts two uniform randoms into one normally distributed random:

```js
function gaussianRandom() {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();  // avoid log(0)
  while (v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}
```

### Market Regime Engine

All stocks share a **common market factor** — when the market is bullish, most stocks go up together:

```
regime = one of: -1 (bear), -0.5, 0 (neutral), +0.5, +1 (bull)
```

- Regime shifts randomly every **80–200 ticks** (~2–6 minutes)
- Each tick generates `marketZ` = shared shock affecting all stocks
- Each stock also has its own `stockZ` = idiosyncratic (company-specific) shock
- Combined: `totalZ = 0.45 × marketZ + 0.55 × stockZ`

### Mean Reversion

Without mean reversion, GBM prices drift to 0 or infinity over time. We pull prices back toward the running **VWAP** (Volume Weighted Average Price):

```js
newPrice += 0.003 × (vwap - newPrice)
```

### NEPSE Circuit Breaker

NEPSE rules cap daily moves at **±5%** from previous close. We enforce this hard:

```js
const maxMove = prevClose × 0.05
newPrice = clamp(newPrice, prevClose - maxMove, prevClose + maxMove)
```

### Per-Stock Volatility (Beta)

Each stock has a `beta` value that scales its volatility:

| Beta | Typical stocks | Behaviour |
|---|---|---|
| 0.3 | Mutual Funds | Almost no movement |
| 0.5–0.6 | SCB, NTC, LICN | Very stable, blue chip |
| 0.8–0.9 | NABIL, EBL, NLIC | Moderate movement |
| 1.0–1.1 | Most banks | Average market movement |
| 1.2–1.4 | Hydropower, Finance | More volatile |
| 1.5–1.7 | Small hydro, NHPC | Most volatile |

```js
const sigma = (0.35 + stock.beta × 0.12) × sqrtDt
```

### Flash Animation Logic

Every tick, each stock's new price is compared to its old price:

```js
const flash = newPrice > oldPrice ? "up" : newPrice < oldPrice ? "dn" : null
```

- `"up"` → CSS class `fl-up` → green flash animation (0.7s)
- `"dn"` → CSS class `fl-dn` → red flash animation (0.7s)
- Applied to both sidebar list items AND full market table rows

---

## 6. All NEPSE Stocks Included

**Total: 110+ stocks across 11 sectors**

| Sector | Count | Examples |
|---|---|---|
| Commercial Bank | 25 | NABIL, NICA, EBL, HBL, SCB, NIMB, LBBL, MEGA... |
| Dev. Bank | 10 | SHINE, MNBBL, JBBL, GRDBL, GILB, KMBL, EDBL... |
| Hydropower | 23 | HIDCL, UPPER, BPCL, NHPC, DORDI, BARUN, CHCL, KBSH... |
| Finance | 11 | ICFC, MFIL, SIFC, GUFL, BFC, CFL, GFCL, RLFL... |
| Life Insurance | 8 | NLIC, LICN, NLICL, ALICL, SJLIC, GLICL, PLICL... |
| Non-Life Insurance | 8 | NICL, PLIC, HGI, IGI, SGIC, SICL, PIC, SIC |
| Microfinance | 11 | CBBL, NESDO, SMFBS, SKBBL, FOWAD, MLBL, MERO... |
| Mutual Fund | 8 | NMB50, SEOS, NMBSF1, SEF, NIBLPF, NABILB, LICT... |
| Manufacturing | 5 | UNL, SHIVAM, HDL, HTSL, BSML |
| Hotels | 2 | SHL, OHL |
| Infrastructure/Inv. | 3 | NRN, ANLB, NIBL |

Each stock has: `sym, name, sector, price, chg, vol, open, high, low, pe, beta`

---

## 7. Backend — Flask Scraper (app.py)

### What it does

Runs as a separate Python server on `localhost:5000`. Scrapes real live data from Merolagani and serves it as JSON to the React frontend.

### Scraping Strategy

```
1. Try Merolagani JSON endpoint (fast, structured)
   GET https://merolagani.com/handlers/webrequests.ashx?type=live_market
   → Returns JSON array of all stocks directly

2. If 403/timeout → fallback to Sharesansar HTML scrape
   GET https://www.sharesansar.com/live-trading
   → Parse <table id="headFixed"> with BeautifulSoup

3. Cache result in memory for 30 seconds
4. Background thread re-scrapes every 30 seconds automatically
```

### API Endpoints

| Endpoint | Returns |
|---|---|
| `GET /api/live` | All stocks with live prices |
| `GET /api/live/NABIL` | Single stock data |
| `GET /api/market-status` | Open/closed + NEPSE index |
| `GET /api/top-gainers` | Top 10 gainers |
| `GET /api/top-losers` | Top 10 losers |
| `GET /api/indices` | NEPSE, Sensitive, Float indices |
| `GET /api/health` | Backend health check |
| `GET /api/refresh` | Force immediate re-scrape |

### Sample Response — /api/live

```json
{
  "ok": true,
  "count": 231,
  "market_open": true,
  "last_update": "2025-05-17T13:24:11+05:45",
  "source": "merolagani",
  "stocks": [
    {
      "sym": "NABIL",
      "name": "Nabil Bank Ltd.",
      "price": 1432.0,
      "change": 2.4,
      "open": 1400.0,
      "high": 1445.0,
      "low": 1398.0,
      "volume": 1204800,
      "sector": "Commercial Bank"
    },
    ...
  ]
}
```

### NEPSE Market Hours

```
Trading days : Sunday – Thursday
Trading hours: 11:00 AM – 3:00 PM NPT (UTC+5:45)
Weekend      : Friday, Saturday (closed)
```

The backend automatically detects market hours and labels responses accordingly. Outside market hours, last available prices are still served.

---

## 8. Data Flow Diagram

```
╔══════════════════════════════════════════════════════════╗
║                    WITH FLASK BACKEND                    ║
╠══════════════════════════════════════════════════════════╣
║                                                          ║
║  Merolagani.com ──scrape──► Flask app.py (port 5000)    ║
║  Sharesansar.com (fallback)    │                         ║
║                                │ every 30s cache refresh ║
║                                ▼                         ║
║              /api/live JSON endpoint                     ║
║                                │                         ║
║                     poll every 30s                       ║
║                                ▼                         ║
║              useLiveMarket() React hook                  ║
║                                │                         ║
║                          setStocks()                     ║
║                                ▼                         ║
║              NEPSEApp renders updated UI                 ║
╚══════════════════════════════════════════════════════════╝

╔══════════════════════════════════════════════════════════╗
║              WITHOUT FLASK (current mode)                ║
╠══════════════════════════════════════════════════════════╣
║                                                          ║
║  ALL_NEPSE_BASE (hardcoded base prices)                  ║
║          │                                               ║
║          ▼                                               ║
║  createPriceEngine() initialised with base prices        ║
║          │                                               ║
║  setInterval every 1800ms                                ║
║          │                                               ║
║          ▼                                               ║
║  engine.tick()                                           ║
║    → market regime tick (bull/bear factor)               ║
║    → for each stock:                                     ║
║        gaussianRandom() × 2 (Box-Muller)                 ║
║        GBM formula → newPrice                            ║
║        mean reversion toward VWAP                        ║
║        circuit breaker clamp ±5%                         ║
║        update high/low/vwap/vol                          ║
║        compute flash direction (up/dn)                   ║
║          │                                               ║
║          ▼                                               ║
║  setPrices() → React re-render                           ║
║          │                                               ║
║          ▼                                               ║
║  All components see updated prices:                      ║
║    TickerBar, SidebarList, MarketTable,                  ║
║    OverviewCards, NEPSEIndex in Navbar                   ║
╚══════════════════════════════════════════════════════════╝
```

---

## 9. How Prices Update — Timeline

```
t = 0ms    Page loads
           → ALL_NEPSE_BASE prices set as initial state
           → createPriceEngine() built with all 110+ stocks
           → First render: prices show base values

t = 1800ms First GBM tick
           → ~110 stocks recalculated
           → ~8-15 stocks will show visible price change
           → Flash animations fire on changed rows
           → NEPSE index updates in navbar

t = 3600ms Second tick
           → Prices continue random walk within ±5% band
           → Market regime is still the same (changes every ~80-200 ticks)

... every 1800ms ...

t = ~144s  (~80 ticks) Market regime may shift
           → Bull → Neutral → Bear etc.
           → All stocks' drift direction changes

t = ∞      Prices stay bounded by:
           - ±5% circuit breaker (hard floor/ceiling)
           - Mean reversion toward VWAP
           - Never go below Rs 1
```

---

## 10. Features Checklist

### ✅ Completed

- [x] Navbar with live clock (NPT), NEPSE index, LIVE badge
- [x] Scrolling ticker bar (top 22 stocks, live prices)
- [x] Hero landing page with animated sections
- [x] Dashboard layout (sidebar + main area)
- [x] Sidebar: search, sector filter, 110+ company list, live prices
- [x] 5 AI model selection cards (LSTM, GRU, XGBoost, RF, Linear Reg.)
- [x] Date range picker
- [x] Run Prediction button with loading state
- [x] 5 Overview cards (LTP, Predicted, Change, Volume, Trend)
- [x] Historical price chart (Area chart, 1M/3M/6M/1Y)
- [x] Predicted vs Actual line chart
- [x] Trading volume bar chart
- [x] Technical indicators (RSI, MACD, MA, Bollinger)
- [x] Full market table: sortable, filterable, paginated, sector tabs
- [x] Green/red flash on price change (rows + sidebar)
- [x] Prediction result card (price, %, signal, confidence)
- [x] GBM algorithm with beta, circuit breaker, mean reversion
- [x] Flask backend scraper (Merolagani + Sharesansar fallback)
- [x] CORS enabled on backend
- [x] 30-second auto-refresh cache on backend

### 🔲 To Do (for real data)

- [ ] Connect `useLiveMarket.jsx` hook to Flask backend
- [ ] Replace hardcoded technical indicators with calculated values
- [ ] Connect real ML models (train LSTM/GRU on historical NEPSE data)
- [ ] Real prediction output from trained model
- [ ] Historical data from NEPSE API for charts
- [ ] Candlestick chart (OHLC)
- [ ] User authentication (login to save watchlist)

---

## 11. How to Run Everything

### Frontend only (simulation mode — works right now)

```bash
# In your React project
npm install
npm run dev

# Open http://localhost:5173
# Prices simulate automatically — no backend needed
```

### Frontend + Real Data (full stack)

```bash
# Terminal 1 — Backend
cd backend/
pip install -r requirements.txt
python app.py
# → Server starts at http://localhost:5000

# Terminal 2 — Frontend
cd frontend/
npm run dev
# → App at http://localhost:5173

# In NEPSEApp_GBM.jsx, replace usePriceEngine with useLiveMarket:
# import { useLiveMarket } from "./useLiveMarket"
# const { stocks, indices, ... } = useLiveMarket()
```

### Test Backend is Working

```bash
curl http://localhost:5000/api/health
curl http://localhost:5000/api/live
curl http://localhost:5000/api/live/NABIL
curl http://localhost:5000/api/top-gainers
```

---

## 12. Switching from Simulated to Real Data

Only 3 changes needed in `NEPSEApp_GBM.jsx`:

### Change 1 — Replace the hook call

```jsx
// REMOVE this:
const prices = usePriceEngine(ALL_NEPSE_BASE, 1800);

// ADD this:
import { useLiveMarket } from "./useLiveMarket";
const { stocks, indices, marketOpen, lastUpdate, source } = useLiveMarket();
```

### Change 2 — Replace ALL_NEPSE_BASE references

```jsx
// REMOVE:
ALL_NEPSE_BASE.map(...)
ALL_NEPSE_BASE.find(...)
ALL_NEPSE_BASE.filter(...)

// REPLACE WITH:
stocks.map(...)
stocks.find(...)
stocks.filter(...)
```

### Change 3 — Update NEPSE index display

```jsx
// REMOVE:
<div className="nb-idx">NEPSE ▲ {nepseIdx}</div>

// ADD:
<div className="nb-idx">
  NEPSE {indices.nepse ? `▲ ${indices.nepse.toLocaleString()}` : "—"}
</div>
```

---

## 13. Known Limitations

| Limitation | Reason | Fix |
|---|---|---|
| Prices are simulated | No real-time data connection in frontend | Run Flask backend |
| Historical charts are random | No historical data API connected | Use NEPSE API or stored CSV |
| Technical indicators are static | Not calculated from real price series | Compute from historical data |
| Prediction is a demo | No trained ML model connected | Train & serve LSTM/XGBoost model |
| Merolagani may block | They sometimes block non-browser requests | Run backend on local machine |
| Market closed = no update | NEPSE only trades Sun–Thu 11am–3pm NPT | Last price still shown |
| ~110 stocks, not 230+ | Full NEPSE list is ~230, we have ~110 | Add remaining symbols to `ALL_NEPSE_BASE` |

---

## Summary

```
What you have right now:
  ✅ Beautiful, professional fintech dashboard
  ✅ 110+ NEPSE stocks with realistic GBM price simulation
  ✅ Updates every 1.8 seconds with flash animations
  ✅ Full market table: sortable, filterable, paginated
  ✅ All UI features: charts, indicators, model selection, prediction
  ✅ Flask backend ready to plug in real Merolagani data

What you need to add for real data:
  → Run app.py (python app.py)
  → Import useLiveMarket hook
  → Train actual ML models on NEPSE historical data
```

---

*Generated for university project documentation purposes.*  
*Data simulation is for educational demonstration only.*  
*For commercial use, obtain a data license from Nepal Stock Exchange (NEPSE).*