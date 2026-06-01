import { useState, useEffect, useMemo } from 'react';
import { useNepseData } from './hooks/useNepseData';
import { StockDetailModal } from './components/StockDetailModal';
import './App.css';

/* ─── Utilities ───────────────────────────────────────────────── */

function isMarketOpen(date = new Date()) {
  // Shift to UTC+5:45 (Nepal Time) to correctly identify trading day/time regardless of client timezone
  const nepalTime = new Date(date.getTime() + 5.75 * 60 * 60 * 1000);
  const day = nepalTime.getUTCDay(); // 0 = Sunday, 1 = Monday, ..., 4 = Thursday
  const hours = nepalTime.getUTCHours();
  const mins = nepalTime.getUTCMinutes();
  const totalMins = hours * 60 + mins;
  // Sunday-Thursday (0-4), 11:00 AM (660 mins) to 3:00 PM (900 mins)
  return day >= 0 && day <= 4 && totalMins >= 660 && totalMins < 900;
}

function fmt(n) {
  return n == null ? '-' : Number(n).toFixed(2);
}

function fmtVol(n) {
  return n == null ? '-' : Number(n).toLocaleString();
}

function changeColor(v) {
  if (!v) return '#999';
  return v >= 0 ? '#10b981' : '#ef4444';
}

/* ─── Market Status Badge ─────────────────────────────────────── */

function MarketStatus({ dataSource, lastUpdated }) {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const open = isMarketOpen(now);
  const sourceLabel =
    dataSource === 'live'
      ? 'Live'
      : dataSource === 'cache'
        ? 'Last Close'
        : '';

  // Get current Nepal Time string in the specific 'Asia/Kathmandu' timezone
  const nepalTimeStr = now.toLocaleTimeString('en-US', {
    timeZone: 'Asia/Kathmandu',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });

  // Format lastUpdated (if available) in 'Asia/Kathmandu' timezone
  let lastUpdatedStr = '';
  if (lastUpdated) {
    try {
      lastUpdatedStr = new Date(lastUpdated).toLocaleTimeString('en-US', {
        timeZone: 'Asia/Kathmandu',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      });
    } catch (e) {
      console.error(e);
    }
  }

  return (
    <div className="market-status">
      <div className={`status-badge ${open ? 'open' : 'closed'}`}>
        <span className={`status-dot ${open ? 'open' : 'closed'}`} />
        {open ? 'Market Open' : 'Market Closed'}
      </div>
      {sourceLabel && (
        <p className={`source-tag ${dataSource}`}>
          {dataSource === 'live' ? '🟢' : '🟡'} {sourceLabel}
          {lastUpdatedStr && ` · ${lastUpdatedStr}`}
        </p>
      )}
      <p className="market-time">
        Nepal Time: {nepalTimeStr}
      </p>
    </div>
  );
}

/* ─── NEPSE Index Card ────────────────────────────────────────── */

function NepseIndexCard({ liveData, dataSource, lastUpdated }) {
  const index = liveData?.data?.[0];

  if (!index) {
    return (
      <div className="nepse-card">
        <p className="no-data">No index data available</p>
      </div>
    );
  }

  const ptChg = index.pointChange || 0;
  const pctChg = index.perChangeIndex || 0;
  const color = changeColor(ptChg);

  return (
    <div className="nepse-card">
      <div className="nepse-header">
        <h1>NEPSE Index</h1>
        <MarketStatus dataSource={dataSource} lastUpdated={lastUpdated} />
      </div>
      <div className="nepse-value">
        <span className="current-index">{fmt(index.currentIndex)}</span>
      </div>
      <div className="nepse-changes">
        <div className="change-item">
          <span style={{ color }}>
            {ptChg >= 0 ? '▲' : '▼'} {fmt(Math.abs(ptChg))} points
          </span>
        </div>
        <div className="change-item">
          <span style={{ color }}>
            {pctChg >= 0 ? '+' : ''}
            {fmt(pctChg)}%
          </span>
        </div>
      </div>
    </div>
  );
}

/* ─── Stock Table ─────────────────────────────────────────────── */

function StockTable({ todayPrices, loading, onStockClick }) {
  const stocks = useMemo(() => {
    if (!todayPrices) return [];
    const arr = Array.isArray(todayPrices) ? todayPrices : todayPrices?.data || [];
    return arr;
  }, [todayPrices]);

  if (loading) {
    return (
      <div className="table-container">
        <div className="loading-state">
          <div className="spinner" />
          <p>Loading stock data...</p>
        </div>
      </div>
    );
  }

  if (stocks.length === 0) {
    return (
      <div className="table-container">
        <p className="no-data">No stock data available</p>
      </div>
    );
  }

  return (
    <div className="table-container">
      <h2>Today's Stock Prices</h2>
      <div className="table-wrapper">
        <table className="stocks-table">
          <thead>
            <tr>
              <th>Symbol</th>
              <th>LTP</th>
              <th>Point Change</th>
              <th>% Change</th>
              <th>Open</th>
              <th>High</th>
              <th>Low</th>
              <th>Volume</th>
            </tr>
          </thead>
          <tbody>
            {stocks.map((s, i) => {
              const ptChg = s.pointChange ?? s.priceChange ?? 0;
              const pctChg = s.perChange ?? s.percentChange ?? 0;
              const color = changeColor(ptChg);
              return (
                <tr 
                  key={i} 
                  className="stock-row" 
                  onClick={() => onStockClick(s.symbol || s.sym)}
                  style={{ cursor: 'pointer' }}
                >
                  <td className="symbol" title={s.companyName || s.securityName || s.name || s.symbol || s.sym}>
                    {s.symbol || s.sym || '-'}
                  </td>
                  <td className="ltp">
                    {fmt(s.lastTradedPrice ?? s.ltp ?? s.price)}
                  </td>
                  <td style={{ color }} className="point-change">
                    {ptChg >= 0 ? '▲' : '▼'} {fmt(Math.abs(ptChg))}
                  </td>
                  <td style={{ color }} className="percent-change">
                    {pctChg >= 0 ? '+' : ''}
                    {fmt(pctChg)}%
                  </td>
                  <td className="open">{fmt(s.openPrice ?? s.open)}</td>
                  <td className="high">{fmt(s.highPrice ?? s.high)}</td>
                  <td className="low">{fmt(s.lowPrice ?? s.low)}</td>
                  <td className="volume">
                    {fmtVol(s.tradedQuantity ?? s.volume)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ─── Main App ────────────────────────────────────────────────── */

export default function App() {
  const { liveData, todayPrices, loading, error, dataSource, lastUpdated, refetch } =
    useNepseData();
  
  const [selectedStock, setSelectedStock] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);

  const handleStockClick = (symbol) => {
    setSelectedStock(symbol);
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>📈 NEPSE Stock Market Dashboard</h1>
        <p className="subtitle">Real-time Nepal Stock Exchange Data</p>
      </header>

      {error && (
        <div className="error-banner">
          <p>⚠️ {error} — showing last available data</p>
          <button onClick={refetch} className="retry-btn">
            Retry
          </button>
        </div>
      )}

      <NepseIndexCard liveData={liveData} dataSource={dataSource} lastUpdated={lastUpdated} />

      <StockTable todayPrices={todayPrices} loading={loading} onStockClick={handleStockClick} />

      <StockDetailModal 
        symbol={selectedStock} 
        isOpen={modalOpen} 
        onClose={handleCloseModal} 
      />

      <footer className="app-footer">
        <p>
          Data updates every 5 seconds during market hours (Sun–Thu 11 AM – 3 PM
          NPT) &middot; Previous close shown outside market hours
        </p>
      </footer>
    </div>
  );
}