import express from 'express';
import cors from 'cors';
import fetch from 'node-fetch';
import * as cheerio from 'cheerio';
import https from 'https';

const app = express();
const PORT = 3001;

const httpsAgent = new https.Agent({ rejectUnauthorized: false });

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

app.use(cors());
app.use(express.json());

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
  const npData = await safeFetch('https://nepalipaisa.com/api/GetStockLive');
  if (npData?.result?.stocks?.length) {
    const stocks = npData.result.stocks.map(s => ({
      symbol: s.stockSymbol,
      companyName: s.companyName,
      lastTradedPrice: s.closingPrice,
      pointChange: s.differenceRs,
      perChange: s.percentChange,
      openPrice: s.openingPrice,
      highPrice: s.maxPrice,
      lowPrice: s.minPrice,
      tradedQuantity: s.volume,
      previousClose: s.previousClosing,
      turnover: s.amount,
      noOfTransactions: s.noOfTransactions,
      asOfDate: s.asOfDate,
    }));

    return res.json({
      data: stocks,
      summary: npData.result.summary,
      _meta: {
        source: 'nepalipaisa',
        ts: stocks[0]?.asOfDate || new Date().toISOString(),
        asOfDateString: npData.result.stocks[0]?.asOfDateString || '',
      },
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
