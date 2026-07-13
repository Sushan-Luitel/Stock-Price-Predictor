import express from 'express';
import cors from 'cors';
import fetch from 'node-fetch';
import https from 'https';
import fs from 'fs';
import path from 'path';

const app = express();
const PORT = 3001;

const httpsAgent = new https.Agent({ rejectUnauthorized: false });

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

app.use(cors());
app.use(express.json());

// ─── Intraday samples storage (file-backed with fixes) ───────────────
const DATA_DIR = path.join(process.cwd(), 'data', 'intraday');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

// ─── Daily candle storage (used by the historical chart) ─────────────
const DAILY_DIR = path.join(process.cwd(), 'data', 'daily');
if (!fs.existsSync(DAILY_DIR)) fs.mkdirSync(DAILY_DIR, { recursive: true });

const MARKET_TIME_ZONE = 'Asia/Kathmandu';
const MARKET_CLOSE_HOUR = 15;
const MARKET_CLOSE_MINUTE = 15;

function getNepalDateParts(date = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: MARKET_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const map = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return {
    date: `${map.year}-${map.month}-${map.day}`,
    hour: Number(map.hour || 0),
    minute: Number(map.minute || 0),
  };
}

function isAfterMarketClose(date = new Date()) {
  const { hour, minute } = getNepalDateParts(date);
  return hour > MARKET_CLOSE_HOUR || (hour === MARKET_CLOSE_HOUR && minute >= MARKET_CLOSE_MINUTE);
}

function getDailyFilePath(symbol) {
  const sanitized = String(symbol).replace(/[\:*?"<>|/]/g, '').toUpperCase();
  return path.join(DAILY_DIR, `${sanitized}.json`);
}

function loadDailyCandles(symbol) {
  try {
    const filePath = getDailyFilePath(symbol);
    if (!fs.existsSync(filePath)) return [];
    const text = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(text || '[]');
  } catch (error) {
    console.error('loadDailyCandles error', error.message);
    return [];
  }
}

function saveDailyCandles(symbol, candles) {
  try {
    const filePath = getDailyFilePath(symbol);
    fs.writeFileSync(filePath, JSON.stringify(candles || []));
  } catch (error) {
    console.error('saveDailyCandles error', error.message);
  }
}

function updateDailyManifest(symbols) {
  try {
    const manifestPath = path.join(DAILY_DIR, '_manifest.json');
    const manifestSymbols = new Set();

    if (fs.existsSync(manifestPath)) {
      try {
        const existing = JSON.parse(fs.readFileSync(manifestPath, 'utf8') || '{}');
        if (Array.isArray(existing.symbols)) {
          existing.symbols.forEach((symbol) => manifestSymbols.add(symbol));
        }
      } catch {
        // Ignore malformed manifest and rebuild from scratch.
      }
    }

    symbols.forEach((symbol) => manifestSymbols.add(symbol));

    const normalized = Array.from(manifestSymbols)
      .map((symbol) => String(symbol).trim().toUpperCase())
      .filter(Boolean)
      .sort();

    const manifest = {
      updatedAt: new Date().toISOString(),
      total: normalized.length,
      symbols: normalized,
    };

    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  } catch (error) {
    console.error('updateDailyManifest error', error.message);
  }
}

function toUnixFromDateString(dateString) {
  return Math.floor(new Date(`${dateString}T00:00:00Z`).getTime() / 1000);
}

function buildDailyCandleFromStock(stock, dateString) {
  const open = Number(stock.openingPrice ?? stock.openPrice ?? stock.open ?? 0);
  const high = Number(stock.maxPrice ?? stock.highPrice ?? stock.high ?? open);
  const low = Number(stock.minPrice ?? stock.lowPrice ?? stock.low ?? open);
  const close = Number(stock.closingPrice ?? stock.lastTradedPrice ?? stock.close ?? open);
  const volume = Number(stock.volume ?? stock.tradedQuantity ?? stock.traded_quantity ?? 0);

  if (![open, high, low, close].every(Number.isFinite)) {
    return null;
  }

  return {
    time: toUnixFromDateString(dateString),
    open,
    high,
    low,
    close,
    volume: Number.isFinite(volume) ? volume : 0,
  };
}

function persistDailyCandlesForStocks(stocks, dateString) {
  const updatedSymbols = [];

  for (const stock of stocks) {
    const symbol = String(stock.stockSymbol || stock.symbol || '').trim().toUpperCase();
    if (!symbol) {
      continue;
    }

    const candle = buildDailyCandleFromStock(stock, dateString);
    if (!candle) {
      continue;
    }

    const candles = loadDailyCandles(symbol);
    const existingIndex = candles.findIndex((entry) => Number(entry.time) === candle.time);
    if (existingIndex >= 0) {
      candles[existingIndex] = candle;
    } else {
      candles.push(candle);
    }

    candles.sort((left, right) => Number(left.time) - Number(right.time));
    saveDailyCandles(symbol, candles);
    updatedSymbols.push(symbol);
  }

  if (updatedSymbols.length > 0) {
    updateDailyManifest(updatedSymbols);
  }

  return updatedSymbols;
}

async function fetchNepaliPaisaTodayPriceSnapshot() {
  const npData = await safeFetch('https://nepalipaisa.com/api/GetStockLive');
  if (!npData?.result?.stocks?.length) {
    return null;
  }

  const stocks = npData.result.stocks.map((stock) => ({
    symbol: stock.stockSymbol,
    companyName: stock.companyName,
    lastTradedPrice: stock.closingPrice,
    pointChange: stock.differenceRs,
    perChange: stock.percentChange,
    openPrice: stock.openingPrice,
    highPrice: stock.maxPrice,
    lowPrice: stock.minPrice,
    tradedQuantity: stock.volume,
    previousClose: stock.previousClosing,
    turnover: stock.amount,
    noOfTransactions: stock.noOfTransactions,
    asOfDate: stock.asOfDate,
    asOfDateString: stock.asOfDateString || '',
    openingPrice: stock.openingPrice,
    closingPrice: stock.closingPrice,
    maxPrice: stock.maxPrice,
    minPrice: stock.minPrice,
    volume: stock.volume,
  }));

  return {
    stocks,
    summary: npData.result.summary,
    meta: {
      source: 'nepalipaisa',
      ts: stocks[0]?.asOfDate || new Date().toISOString(),
      asOfDateString: npData.result.stocks[0]?.asOfDateString || '',
    },
  };
}

let dailySyncInFlight = false;

async function syncDailyCandlesAfterClose() {
  if (dailySyncInFlight || !isAfterMarketClose()) {
    return { updated: 0, skipped: true };
  }

  dailySyncInFlight = true;
  try {
    const snapshot = await fetchNepaliPaisaTodayPriceSnapshot();
    if (!snapshot?.stocks?.length) {
      return { updated: 0, skipped: true };
    }

    const dateString = snapshot.meta.asOfDateString || getNepalDateParts().date;
    const updatedSymbols = persistDailyCandlesForStocks(snapshot.stocks, dateString);
    console.log(`🗓️ Daily candles synced for ${updatedSymbols.length} stocks (${dateString})`);
    return { updated: updatedSymbols.length, skipped: false, dateString };
  } catch (error) {
    console.error('syncDailyCandlesAfterClose error', error.message);
    return { updated: 0, skipped: true };
  } finally {
    dailySyncInFlight = false;
  }
}

function samplesFilePath(symbol) {
  // Sanitize symbol to remove invalid path characters (/, \, :, *, ?, ", <, >, |)
  const sanitized = String(symbol).replace(/[\\:*?"<>|/]/g, '').toUpperCase();
  return path.join(DATA_DIR, `${sanitized}.json`);
}

function loadSamples(symbol) {
  try {
    const p = samplesFilePath(symbol);
    if (!fs.existsSync(p)) return [];
    const txt = fs.readFileSync(p, 'utf8');
    return JSON.parse(txt || '[]');
  } catch (e) {
    console.error('loadSamples error', e.message);
    return [];
  }
}

function isCandleArray(payload) {
  return Array.isArray(payload) && payload.some((item) => {
    if (!item || typeof item !== 'object') return false;
    return [item.time, item.open, item.high, item.low, item.close].every((value) => Number.isFinite(Number(value)));
  });
}

function loadIntradayPayload(symbol, dateParam) {
  const candidates = [];
  if (dateParam && typeof dateParam === 'string') {
    const compact = dateParam.replace(/-/g, '');
    candidates.push(path.join(DATA_DIR, `${symbol}-${compact}.json`));
  }
  candidates.push(path.join(DATA_DIR, `${symbol}.json`));

  for (const candidate of candidates) {
    if (!fs.existsSync(candidate)) continue;
    try {
      const raw = JSON.parse(fs.readFileSync(candidate, 'utf8') || '[]');
      if (Array.isArray(raw)) {
        if (isCandleArray(raw)) {
          return { data: raw, source: 'candle-file', path: candidate };
        }
        if (raw.some((item) => item && typeof item === 'object' && Number.isFinite(Number(item.ts)) && Number.isFinite(Number(item.price)))) {
          return { data: buildMinuteCandles(raw), source: 'sample-file', path: candidate };
        }
      }
    } catch (error) {
      console.error('loadIntradayPayload error', error.message);
    }
  }

  return null;
}

function saveSamples(symbol, arr) {
  try {
    const p = samplesFilePath(symbol);
    fs.writeFileSync(p, JSON.stringify(arr || []));
  } catch (e) {
    console.error('saveSamples error', e.message);
  }
}

// Helper: aggregate today's live samples into a single rolling OHLC candle
function buildMinuteCandles(samples) {
  const valid = (samples || [])
    .filter((sample) => sample && typeof sample === 'object' && Number.isFinite(Number(sample.ts)) && Number.isFinite(Number(sample.price)))
    .map((sample) => ({
      ts: Number(sample.ts) > 1e10 ? Math.floor(Number(sample.ts) / 1000) : Number(sample.ts),
      price: Number(sample.price),
      volume: Number(sample.volume) || 0,
    }))
    .sort((left, right) => left.ts - right.ts);

  if (!valid.length) {
    return [];
  }

  const first = valid[0];
  const last = valid[valid.length - 1];
  const open = first.price;
  const close = last.price;
  const high = valid.reduce((max, sample) => Math.max(max, sample.price), open);
  const low = valid.reduce((min, sample) => Math.min(min, sample.price), open);
  const volume = valid.reduce((sum, sample) => sum + sample.volume, 0);

  return [{ time: last.ts, open, high, low, close, volume }];
}

// Periodically poll NepaliPaisa and append samples (best-effort collector)
async function pollAndStoreIntraday() {
  try {
    const snapshot = await fetchNepaliPaisaTodayPriceSnapshot();
    if (!snapshot?.stocks?.length) return;
    const ts = Math.floor(Date.now() / 1000);
    let stored = 0;
    for (const s of snapshot.stocks) {
      try {
        const symbol = (s.symbol || '').toUpperCase();
        if (!symbol) continue;
        const price = Number(s.closingPrice || s.lastTradedPrice || 0) || 0;
        const volume = Number(s.volume || 0) || 0;
        const samples = loadSamples(symbol);
        samples.push({ ts: ts, price, volume });
        // keep only today's samples to avoid growing forever
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        const startSec = Math.floor(startOfDay.getTime() / 1000);
        const filtered = samples.filter(x => x.ts >= startSec);
        saveSamples(symbol, filtered);
        stored++;
      } catch {
        /* ignore per-symbol errors */
      }
    }
    console.log(`📊 Stored candles for ${stored} stocks at ${new Date(ts * 1000).toISOString()}`);
    if (isAfterMarketClose()) {
      await syncDailyCandlesAfterClose();
    }
  } catch {
    // poll failure is non-fatal
  }
}

// Start polling every 60 seconds
setInterval(() => {
  pollAndStoreIntraday();
}, 60 * 1000);

// Refresh daily chart files after market close so the historical chart updates automatically.
setInterval(() => {
  syncDailyCandlesAfterClose();
}, 5 * 60 * 1000);

// Trigger an immediate poll on startup
pollAndStoreIntraday().catch(() => { /* ignore */ });
syncDailyCandlesAfterClose().catch(() => { /* ignore */ });

// Expose intraday endpoint that returns minute OHLC candles
app.get('/api/intraday/:symbol', async (req, res) => {
  const symbol = (req.params.symbol || '').toUpperCase();
  if (!symbol) return res.status(400).json({ error: 'Symbol required' });
  try {
    const dateParam = req.query.date;
    if (dateParam && typeof dateParam === 'string') {
      const payload = loadIntradayPayload(symbol, dateParam);
      if (payload) {
        return res.json({ symbol, data: payload.data, _meta: { source: payload.source, date: dateParam, path: payload.path } });
      }
      return res.status(404).json({ error: 'No intraday data for requested date' });
    }

    const payload = loadIntradayPayload(symbol);
    if (payload) {
      return res.json({ symbol, data: payload.data, _meta: { source: payload.source, ts: new Date().toISOString(), path: payload.path } });
    }

    const samples = loadSamples(symbol);
    if (!samples.length) return res.status(404).json({ error: 'No intraday samples available' });
    const candles = buildMinuteCandles(samples);
    return res.json({ symbol, data: candles, _meta: { source: 'collector', ts: new Date().toISOString() } });
  } catch (e) {
    console.error('intraday endpoint error', e.message);
    return res.status(500).json({ error: 'Internal error' });
  }
});

// ─── Health check ────────────────────────────────────────────────
app.get('/health', (_req, res) => res.json({ status: 'ok' }));

// ─── Helper: fetch with timeout ──────────────────────────────────
async function safeFetch(url, opts = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const r = await fetch(url, {
      ...opts,
      signal: controller.signal,
      agent: url.startsWith('https') ? httpsAgent : undefined,
      headers: { 'User-Agent': UA, Accept: 'application/json', ...(opts.headers || {}) },
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const text = await r.text();
    if (!text || text.length === 0) return null; // empty body
    return JSON.parse(text);
  } catch (e) {
    console.error(`  ✗ ${url}: ${e.message}`);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// Fetch raw text/HTML with timeout
async function safeFetchText(url, opts = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const r = await fetch(url, {
      ...opts,
      signal: controller.signal,
      agent: url.startsWith('https') ? httpsAgent : undefined,
      headers: { 'User-Agent': UA, Accept: 'text/html', ...(opts.headers || {}) },
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const text = await r.text();
    return text || null;
  } catch (e) {
    console.error(`  ✗ ${url}: ${e.message}`);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// ─── NEPSE official API (needs token, only works during market hours) ──
let nepseToken = null;
let tokenTime = 0;

async function getNepseToken() {
  if (nepseToken && Date.now() - tokenTime < 4 * 60 * 1000) return nepseToken;
  try {
    const data = await safeFetch('https://nepalstock.com.np/api/authenticate/prove');
    if (data?.accessToken) {
      nepseToken = data.accessToken;
      tokenTime = Date.now();
      console.log('🔑 NEPSE token acquired');
    }
  } catch { /* ignore */ }
  return nepseToken;
}

async function fetchNepse(endpoint) {
  const token = await getNepseToken();
  if (!token) return null;
  return safeFetch(`https://nepalstock.com.np${endpoint}`, {
    headers: { Authorization: `Salter ${token}` },
  });
}

// ─── GET /api/live  →  NEPSE Index data ──────────────────────────
app.get('/api/live', async (_req, res) => {
  // 1️⃣ Try NepaliPaisa (works 24/7, returns last close when market closed)
  const npData = await safeFetch('https://nepalipaisa.com/api/GetIndexLive');
  if (npData?.result?.length) {
    const idx = npData.result[0];
    return res.json({
      data: [{
        currentIndex: idx.indexValue,
        pointChange: idx.difference,
        perChangeIndex: idx.percentChange,
        openIndex: idx.openingValue,
        highIndex: idx.dayHigh,
        lowIndex: idx.dayLow,
        previousIndex: idx.previousValue,
        turnover: idx.turnover,
        volume: idx.volume,
        noOfTransactions: idx.noOfTransactions,
        asOfDate: idx.asOfDate,
      }],
      _meta: { source: 'nepalipaisa', ts: idx.asOfDate || new Date().toISOString() },
    });
  }

  // 2️⃣ Fallback: official NEPSE API (only during market hours)
  const nepseData = await fetchNepse('/api/nots/market/data/live');
  if (nepseData) {
    return res.json({
      ...nepseData,
      _meta: { source: 'live', ts: new Date().toISOString() },
    });
  }

  res.status(503).json({ error: 'No index data available from any source' });
});

// ─── GET /api/today-price  →  Stock prices ──────────────────────
app.get('/api/today-price', async (_req, res) => {
  // 1️⃣ Try NepaliPaisa (works 24/7)
  const snapshot = await fetchNepaliPaisaTodayPriceSnapshot();
  if (snapshot?.stocks?.length) {
    const { stocks, summary, meta } = snapshot;

    return res.json({
      data: stocks,
      summary,
      _meta: meta,
    });
  }

  // 2️⃣ Fallback: official NEPSE API
  const nepseData = await fetchNepse('/api/nots/nepse-data/today-price');
  if (nepseData) {
    return res.json({
      data: nepseData,
      _meta: { source: 'live', ts: new Date().toISOString() },
    });
  }

  res.status(503).json({ error: 'No stock data available from any source' });
});

// ─── GET /api/stock-detail/:symbol  →  Detailed stock data ───────
app.get('/api/stock-detail/:symbol', async (req, res) => {
  const symbol = req.params.symbol?.toUpperCase();
  if (!symbol) return res.status(400).json({ error: 'Symbol required' });

  try {
    // Fetch today's price data from NepaliPaisa API
    const todayRes = await safeFetch('https://nepalipaisa.com/api/GetStockLive');
    if (!todayRes?.result?.stocks?.length) {
      return res.status(503).json({ error: 'No stock data available' });
    }

    const stock = todayRes.result.stocks.find(s => s.stockSymbol === symbol);
    if (!stock) {
      return res.status(404).json({ error: 'Stock not found' });
    }

    // Fetch company page to extract financial metrics
    const companyPageUrl = `https://nepalipaisa.com/company/${symbol}`;
    const companyHtml = await safeFetchText(companyPageUrl);

    let marketCap = null;
    let peRatio = null;
    let eps = null;
    let beta = null;
    let bvps = null;
    let pbRatio = null;
    let shareOutstanding = null;
    let paidUpCapital = null;
    let vwap180 = null;
    let avgPrice30 = null;
    let yearHigh = stock.maxPrice;
    let yearLow = stock.minPrice;
    let priceChange1Year = null;

    if (companyHtml) {
      try {
        const pageText = companyHtml;

        // Simple extraction using regex patterns for key metrics
        const parseNumber = (s) => {
          if (!s) return null;
          const m = String(s).match(/([0-9,.]+(?:\.\d+)?)/);
          if (!m) return null;
          return parseFloat(m[1].replace(/,/g, ''));
        };

        // Extract Share Outstanding
        const soMatch = pageText.match(/Share\s+Outstanding[\s\S]*?([0-9,]+(?:\.\d+)?)/i);
        shareOutstanding = soMatch ? parseNumber(soMatch[1]) : null;

        // Extract Beta
        const betaMatch = pageText.match(/Beta[\s\S]*?([0-9.]+)/i);
        beta = betaMatch ? parseFloat(betaMatch[1]) : null;

        // Extract Paid Up Capital
        const pucMatch = pageText.match(/Paid\s+Up\s+Capital[\s\S]*?([0-9,]+(?:\.\d+)?)/i);
        paidUpCapital = pucMatch ? parseNumber(pucMatch[1]) : null;

        // Extract 1 Year Price Change
        const priceChangeMatch = pageText.match(/1\s+Year\s+Price\s+Change[\s\S]*?(-?[0-9.]+)\s*%/i);
        priceChange1Year = priceChangeMatch ? parseFloat(priceChangeMatch[1]) : null;

        // Extract Market Cap
        const mcMatch = pageText.match(/Market\s+Cap[\s\S]*?([0-9,]+(?:\.\d+)?)/i);
        marketCap = mcMatch ? parseNumber(mcMatch[1]) : null;

        // Extract 180 Day VWAP
        const vwapMatch = pageText.match(/180\s+Day\s+VWAP[\s\S]*?([0-9,]+(?:\.\d+)?)/i);
        vwap180 = vwapMatch ? parseNumber(vwapMatch[1]) : null;

        // Extract EPS
        const epsMatch = pageText.match(/EPS[\s\S]*?([0-9.]+)/i);
        eps = epsMatch ? parseFloat(epsMatch[1]) : null;

        // Extract 30 Days AV (Average Volume)
        const av30Match = pageText.match(/30\s+Days\s+(?:Av|AV|Average)[\s\S]*?([0-9,]+(?:\.\d+)?)/i);
        avgPrice30 = av30Match ? parseNumber(av30Match[1]) : null;

        // Extract P/E Ratio
        const peMatch = pageText.match(/P\/E\s+Ratio[\s\S]*?([0-9.]+)/i);
        peRatio = peMatch ? parseFloat(peMatch[1]) : null;

        // Extract BVPS
        const bvpsMatch = pageText.match(/BVPS[\s\S]*?([0-9.]+)/i);
        bvps = bvpsMatch ? parseFloat(bvpsMatch[1]) : null;

        // Extract P/B Ratio
        const pbMatch = pageText.match(/P\/B[\s\S]*?([0-9.]+)/i);
        pbRatio = pbMatch ? parseFloat(pbMatch[1]) : null;

        console.log(`📊 Extracted metrics for ${symbol}: MC=${marketCap}, PE=${peRatio}, EPS=${eps}, Beta=${beta}, BVPS=${bvps}, PB=${pbRatio}`);
      } catch (err) {
        console.error('Error parsing company page:', err.message);
      }
    }

    // Historical data - just today's price
    const historicalData = [{
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      price: stock.closingPrice,
      volume: stock.volume
    }];

    console.log(`✅ Fetched ${symbol}: ₨${stock.closingPrice.toFixed(2)} (${stock.percentChange > 0 ? '+' : ''}${stock.percentChange.toFixed(2)}%)`);

    return res.json({
      symbol,
      companyName: stock.companyName,
      sector: null,
      lastPrice: stock.closingPrice,
      openPrice: stock.openingPrice,
      highPrice: stock.maxPrice,
      lowPrice: stock.minPrice,
      volume: stock.volume,
      turnover: stock.amount,
      pointChange: stock.differenceRs,
      percentChange: stock.percentChange,
      previousClose: stock.previousClosing,
      noOfTransactions: stock.noOfTransactions,
      // Financial metrics from scraping
      marketCap,
      peRatio,
      eps,
      beta,
      bvps,
      pbRatio,
      dividend: null,
      bonus: null,
      // Additional metrics
      shareOutstanding,
      paidUpCapital,
      vwap180,
      avgPrice120: null,
      avgPrice30,
      priceChange1Year,
      // Range
      yearHigh,
      yearLow,
      averageVolume: null,
      historicalData,
      _meta: {
        source: 'nepalipaisa',
        ts: stock.asOfDate || new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error(`Error fetching stock detail: ${error.message}`);
    res.status(503).json({ error: 'Unable to fetch stock details' });
  }
});

// ─── Start server ────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`🚀 Proxy server running on http://localhost:${PORT}`);
  console.log('📡 Primary: NepaliPaisa API | Fallback: NEPSE official API');
});
