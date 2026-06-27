import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';
import { StockDetailModal } from './components/StockDetailModal';
import { useLiveCandleStream } from './hooks/useLiveCandleStream';
import { HistoricalDailyChart } from './components/HistoricalDailyChart';

interface StockData {
  name?: string;
  symbol?: string;
  price?: number;
  change?: number;
  companyName?: string;
  lastTradedPrice?: number;
  pointChange?: number;
  perChange?: number;
  openPrice?: number;
  highPrice?: number;
  lowPrice?: number;
  tradedQuantity?: number;
  turnover?: number;
}

interface MarketHours {
  day: string;
  open: string;
  close: string;
}

interface LiveIndexData {
  currentIndex?: number;
  pointChange?: number;
  perChangeIndex?: number;
  openIndex?: number;
  highIndex?: number;
  lowIndex?: number;
  previousIndex?: number;
}

type SortKey =
  | 'symbol'
  | 'name'
  | 'companyName'
  | 'lastTradedPrice'
  | 'pointChange'
  | 'perChange'
  | 'openPrice'
  | 'highPrice'
  | 'lowPrice'
  | 'tradedQuantity'
  | 'turnover';

type SortDirection = 'asc' | 'desc';

const App: React.FC = () => {
  const [stocks, setStocks] = useState<StockData[]>([]);
  const [hasTableApiStocks, setHasTableApiStocks] = useState<boolean>(false);
  const [selectedStock, setSelectedStock] = useState<string>('');
  const [prediction, setPrediction] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [liveIndex, setLiveIndex] = useState<LiveIndexData | null>(null);
  const [nepaliTime, setNepaliTime] = useState<Date>(new Date());
  const [selectedDetailStock, setSelectedDetailStock] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [sortKey, setSortKey] = useState<SortKey>('name');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const { latestStocks } = useLiveCandleStream();

  // ─── Helper: Get Nepal Time (UTC+5:45) ───────────────────────────
  const getNepalTime = (): Date => {
    const now = new Date();
    const utc = now.getTime() + now.getTimezoneOffset() * 60 * 1000;
    const nepOffsetMs = (5 * 60 + 45) * 60 * 1000; // 5 hours 45 minutes
    return new Date(utc + nepOffsetMs);
  };

  // ─── Helper: Check if market is open (Mon-Fri 11:00-15:00 NPT) ────
  const isMarketOpen = (): boolean => {
    const t = getNepalTime();
    const day = t.getDay(); // 0=Sun, 1=Mon, ..., 5=Fri
    const mins = t.getHours() * 60 + t.getMinutes();
    return day >= 1 && day <= 5 && mins >= 660 && mins < 900; // Mon-Fri, 11:00-15:00
  };

  const marketHours: MarketHours[] = [
    { day: 'Monday', open: '11:00 AM', close: '3:00 PM' },
    { day: 'Tuesday', open: '11:00 AM', close: '3:00 PM' },
    { day: 'Wednesday', open: '11:00 AM', close: '3:00 PM' },
    { day: 'Thursday', open: '11:00 AM', close: '3:00 PM' },
    { day: 'Friday', open: '11:00 AM', close: '3:00 PM' },
  ];

  // ─── Update Nepal time every second ──────────────────────────────
  useEffect(() => {
    const timer = setInterval(() => setNepaliTime(getNepalTime()), 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchStocks = async (): Promise<void> => {
    try {
      const response = await axios.get('http://localhost:3001/api/today-price');
      const stocksData = response.data.data || [];
      setHasTableApiStocks(stocksData.length > 0);
      setStocks(stocksData);
    } catch (error) {
      console.error('Error fetching stocks:', error);
    }
  };

  const fetchLiveIndex = async (): Promise<void> => {
    try {
      const response = await axios.get('http://localhost:3001/api/live');
      const indexData = response.data.data?.[0];
      if (indexData) {
        setLiveIndex(indexData);
      }
    } catch (error) {
      console.error('Error fetching live index:', error);
    }
  };

  // ─── Fetch stocks on mount ────────────────────────────────────────
  useEffect(() => {
    fetchStocks();
    fetchLiveIndex();

    // Poll for updates every 5 seconds
    const interval = setInterval(() => {
      fetchStocks();
      fetchLiveIndex();
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (hasTableApiStocks || latestStocks.length === 0) {
      return;
    }

    setStocks(
      latestStocks.map((stock) => ({
        name: stock.name || stock.symbol,
        symbol: stock.symbol,
        companyName: stock.companyName || stock.name || stock.symbol,
        price: stock.price ?? stock.lastTradedPrice,
        lastTradedPrice: stock.lastTradedPrice ?? stock.price,
        tradedQuantity: stock.tradedQuantity ?? stock.volume,
      }))
    );
  }, [hasTableApiStocks, latestStocks]);

  const handlePredict = async (): Promise<void> => {
    if (!selectedStock) return;
    setLoading(true);
    try {
      const response = await axios.post('http://localhost:5000/api/predict', {
        symbol: selectedStock
      });
      setPrediction(JSON.stringify(response.data.prediction));
    } catch (error) {
      console.error('Error getting prediction:', error);
      setPrediction('Error getting prediction. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getTodayMarketStatus = (): string => {
    return isMarketOpen() ? 'Open' : 'Closed';
  };

  const handleSort = (key: SortKey): void => {
    if (sortKey === key) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
      return;
    }

    setSortKey(key);
    setSortDirection('asc');
  };

  const getStockText = (stock: StockData): string => {
    return [stock.name, stock.symbol, stock.companyName]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
  };

  const getComparableNumber = (value?: number): number | null => {
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
  };

  const filteredAndSortedStocks = [...stocks]
    .filter((stock) => {
      const normalizedSearch = searchTerm.trim().toLowerCase();
      if (!normalizedSearch) {
        return true;
      }

      return getStockText(stock).includes(normalizedSearch);
    })
    .sort((left, right) => {
      let comparison = 0;

      switch (sortKey) {
        case 'symbol':
          comparison = (left.symbol || '').localeCompare(right.symbol || '', undefined, {
            sensitivity: 'base',
          });
          break;
        case 'companyName':
          comparison = (left.companyName || '').localeCompare(right.companyName || '', undefined, {
            sensitivity: 'base',
          });
          break;
        case 'lastTradedPrice':
          comparison = (getComparableNumber(left.lastTradedPrice) ?? getComparableNumber(left.price) ?? null) === null
            ? 1
            : (getComparableNumber(right.lastTradedPrice) ?? getComparableNumber(right.price) ?? null) === null
              ? -1
              : (getComparableNumber(left.lastTradedPrice) ?? getComparableNumber(left.price) ?? 0) -
                (getComparableNumber(right.lastTradedPrice) ?? getComparableNumber(right.price) ?? 0);
          break;
        case 'pointChange':
          comparison = (getComparableNumber(left.pointChange) ?? null) === null
            ? 1
            : (getComparableNumber(right.pointChange) ?? null) === null
              ? -1
              : (getComparableNumber(left.pointChange) ?? 0) - (getComparableNumber(right.pointChange) ?? 0);
          break;
        case 'perChange':
          comparison = (getComparableNumber(left.perChange) ?? null) === null
            ? 1
            : (getComparableNumber(right.perChange) ?? null) === null
              ? -1
              : (getComparableNumber(left.perChange) ?? 0) - (getComparableNumber(right.perChange) ?? 0);
          break;
        case 'openPrice':
          comparison = (getComparableNumber(left.openPrice) ?? null) === null
            ? 1
            : (getComparableNumber(right.openPrice) ?? null) === null
              ? -1
              : (getComparableNumber(left.openPrice) ?? 0) - (getComparableNumber(right.openPrice) ?? 0);
          break;
        case 'highPrice':
          comparison = (getComparableNumber(left.highPrice) ?? null) === null
            ? 1
            : (getComparableNumber(right.highPrice) ?? null) === null
              ? -1
              : (getComparableNumber(left.highPrice) ?? 0) - (getComparableNumber(right.highPrice) ?? 0);
          break;
        case 'lowPrice':
          comparison = (getComparableNumber(left.lowPrice) ?? null) === null
            ? 1
            : (getComparableNumber(right.lowPrice) ?? null) === null
              ? -1
              : (getComparableNumber(left.lowPrice) ?? 0) - (getComparableNumber(right.lowPrice) ?? 0);
          break;
        case 'tradedQuantity':
          comparison = (getComparableNumber(left.tradedQuantity) ?? null) === null
            ? 1
            : (getComparableNumber(right.tradedQuantity) ?? null) === null
              ? -1
              : (getComparableNumber(left.tradedQuantity) ?? 0) - (getComparableNumber(right.tradedQuantity) ?? 0);
          break;
        case 'turnover':
          comparison = (getComparableNumber(left.turnover) ?? null) === null
            ? 1
            : (getComparableNumber(right.turnover) ?? null) === null
              ? -1
              : (getComparableNumber(left.turnover) ?? 0) - (getComparableNumber(right.turnover) ?? 0);
          break;
        case 'name':
        default:
          comparison = (left.name || '').localeCompare(right.name || '', undefined, {
            sensitivity: 'base',
          });
          break;
      }

      if (comparison === 0) {
        comparison = (left.companyName || '').localeCompare(right.companyName || '', undefined, {
          sensitivity: 'base',
        });
      }

      return sortDirection === 'asc' ? comparison : -comparison;
    });

  return (
    <div className="app-wrapper">
      {/* Header */}
      <header className="app-header-premium">
        <div className="header-glow"></div>
        <div className="header-content">
          <h1 className="header-title">Stock AI Predictor</h1>
          <p className="header-subtitle">Intelligent Market Analysis & Predictions</p>
        </div>
      </header>

      <main className="app-container">
        {/* Dashboard Section */}
        <section className="dashboard-section">
          <div className="dashboard-title">
            <h2>Dashboard</h2>
            <span className="title-accent"></span>
          </div>

          <div className="dashboard-grid">
            {/* Market Status Card */}
            <div className="dashboard-card status-card">
              <div className="card-icon">📊</div>
              <div className="card-content">
                <h3>Market Status</h3>
                <p className="status-text">Today: <span className="status-value">{getTodayMarketStatus()}</span></p>
              </div>
            </div>

            {/* Nepal Time Card */}
            <div className="dashboard-card time-card">
              <div className="card-icon">🕐</div>
              <div className="card-content">
                <h3>Nepal Time (NPT)</h3>
                <p className="time-value">
                  {nepaliTime.toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                    hour12: true,
                  })}
                </p>
              </div>
            </div>

            {/* NEPSE Index Card */}
            <div className="dashboard-card nepse-card">
              <div className="card-icon">📈</div>
              <div className="card-content">
                <h3>NEPSE Index</h3>
                <p className="nepse-value">
                  {liveIndex?.currentIndex?.toFixed(2) || '-'}
                </p>
                <p className={`nepse-change ${(liveIndex?.pointChange || 0) >= 0 ? 'positive' : 'negative'}`}>
                  {(liveIndex?.pointChange || 0) >= 0 ? '▲' : '▼'} {Math.abs(liveIndex?.pointChange || 0).toFixed(2)}
                  {' '}({(liveIndex?.perChangeIndex || 0) >= 0 ? '+' : ''}{liveIndex?.perChangeIndex?.toFixed(2)}%)
                </p>
              </div>
            </div>

            {/* Trading Days Card */}
            <div className="dashboard-card trading-card">
              <div className="card-icon">📅</div>
              <div className="card-content">
                <h3>Trading Days</h3>
                <p className="trading-days">Mon - Fri</p>
              </div>
            </div>

            {/* Active Stocks Card */}
            <div className="dashboard-card stocks-count-card">
              <div className="card-icon">📊</div>
              <div className="card-content">
                <h3>Active Stocks</h3>
                <p className="stock-count">{stocks.length}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Live Stocks Section */}
        <section className="stocks-section">
          <div className="section-header">
            <h2>Live Market Data</h2>
            <span className="section-badge">Real-Time Prices</span>
          </div>

          <div className="stocks-toolbar">
            <div className="stocks-search-group">
              <label className="stocks-search-label" htmlFor="stocks-search">
                Search company
              </label>
              <input
                id="stocks-search"
                type="search"
                className="stocks-search-input"
                placeholder="Search by symbol or company name"
                value={searchTerm}
                onChange={(event: React.ChangeEvent<HTMLInputElement>) => setSearchTerm(event.target.value)}
              />
            </div>
            <div className="stocks-result-count">
              Showing {filteredAndSortedStocks.length} of {stocks.length} stocks
            </div>
          </div>

          <div className="stocks-table-wrapper">
            {stocks.length > 0 ? (
              <table className="stocks-data-table">
                <thead>
                  <tr>
                    <th>
                      <button type="button" className="sort-header-button" onClick={() => handleSort('symbol')}>
                        Symbol <span className="sort-indicator">{sortKey === 'symbol' ? (sortDirection === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </button>
                    </th>
                    <th>
                      <button type="button" className="sort-header-button" onClick={() => handleSort('companyName')}>
                        Company Name <span className="sort-indicator">{sortKey === 'companyName' ? (sortDirection === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </button>
                    </th>
                    <th>
                      <button type="button" className="sort-header-button" onClick={() => handleSort('lastTradedPrice')}>
                        LTP <span className="sort-indicator">{sortKey === 'lastTradedPrice' ? (sortDirection === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </button>
                    </th>
                    <th>
                      <button type="button" className="sort-header-button" onClick={() => handleSort('pointChange')}>
                        Change <span className="sort-indicator">{sortKey === 'pointChange' ? (sortDirection === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </button>
                    </th>
                    <th>
                      <button type="button" className="sort-header-button" onClick={() => handleSort('perChange')}>
                        % Change <span className="sort-indicator">{sortKey === 'perChange' ? (sortDirection === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </button>
                    </th>
                    <th>
                      <button type="button" className="sort-header-button" onClick={() => handleSort('openPrice')}>
                        Open <span className="sort-indicator">{sortKey === 'openPrice' ? (sortDirection === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </button>
                    </th>
                    <th>
                      <button type="button" className="sort-header-button" onClick={() => handleSort('highPrice')}>
                        High <span className="sort-indicator">{sortKey === 'highPrice' ? (sortDirection === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </button>
                    </th>
                    <th>
                      <button type="button" className="sort-header-button" onClick={() => handleSort('lowPrice')}>
                        Low <span className="sort-indicator">{sortKey === 'lowPrice' ? (sortDirection === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </button>
                    </th>
                    <th>
                      <button type="button" className="sort-header-button" onClick={() => handleSort('tradedQuantity')}>
                        Traded Qty <span className="sort-indicator">{sortKey === 'tradedQuantity' ? (sortDirection === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </button>
                    </th>
                    <th>
                      <button type="button" className="sort-header-button" onClick={() => handleSort('turnover')}>
                        Turnover <span className="sort-indicator">{sortKey === 'turnover' ? (sortDirection === 'asc' ? '▲' : '▼') : '↕'}</span>
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAndSortedStocks.length > 0 ? (
                    filteredAndSortedStocks.map((stock: StockData, idx: number) => (
                      <tr
                        key={`${stock.symbol || stock.name || idx}-${idx}`}
                        onClick={() => {
                          setSelectedDetailStock(stock.symbol || stock.name || '');
                        }}
                        style={{ cursor: 'pointer' }}
                        className="clickable-row"
                      >
                        <td className="symbol-cell">{stock.symbol || stock.name || '-'}</td>
                        <td className="company-cell" title={stock.companyName || ''}>{stock.companyName || '-'}</td>
                        <td className="price-cell">₨ {stock.lastTradedPrice?.toFixed(2) || stock.price?.toFixed(2) || '-'}</td>
                        <td className={`change-cell ${(stock.pointChange || 0) >= 0 ? 'positive' : 'negative'}`}>
                          {(stock.pointChange || 0) >= 0 ? '▲' : '▼'} {Math.abs(stock.pointChange || 0).toFixed(2)}
                        </td>
                        <td className={`percent-cell ${(stock.perChange || 0) >= 0 ? 'positive' : 'negative'}`}>
                          {(stock.perChange || 0) >= 0 ? '+' : ''}{(stock.perChange || 0).toFixed(2)}%
                        </td>
                        <td className="open-cell">{stock.openPrice?.toFixed(2) || '-'}</td>
                        <td className="high-cell">{stock.highPrice?.toFixed(2) || '-'}</td>
                        <td className="low-cell">{stock.lowPrice?.toFixed(2) || '-'}</td>
                        <td className="qty-cell">{(stock.tradedQuantity || 0).toLocaleString()}</td>
                        <td className="turnover-cell">{(stock.turnover || 0).toLocaleString()}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td className="no-results-cell" colSpan={10}>
                        {searchTerm.trim()
                          ? 'No companies match your search.'
                          : 'No stock data available yet.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            ) : (
              <div className="no-data">
                <p>⏳ Loading stock data...</p>
              </div>
            )}
          </div>
        </section>

        {/* Historical Daily Candle Chart */}
        <section className="chart-section">
          <div className="section-header">
            <h2>Historical Daily Candle Chart</h2>
            <span className="section-badge">Backfill Data</span>
          </div>

          <div className="chart-demo-card">
            <HistoricalDailyChart selectedSymbol={selectedDetailStock ?? ''} />
          </div>
        </section>

        {/* Market Hours Section */}
        <section className="market-hours-section">
          <div className="section-header">
            <h2>Market Opening Hours</h2>
            <span className="section-badge">Nepal Stock Exchange</span>
          </div>
          <div className="market-hours-grid">
            {marketHours.map((hour, idx) => (
              <div key={idx} className="market-hour-card">
                <div className="hour-day">{hour.day}</div>
                <div className="hour-time">
                  <span className="time-label">Open:</span>
                  <span className="time-value">{hour.open}</span>
                </div>
                <div className="hour-time">
                  <span className="time-label">Close:</span>
                  <span className="time-value">{hour.close}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Stock Prediction Section */}
        <section className="prediction-section">
          <div className="section-header">
            <h2>AI Price Prediction</h2>
            <span className="section-badge">Machine Learning</span>
          </div>

          <div className="prediction-card">
            <div className="prediction-form">
              <div className="form-group">
                <label htmlFor="stock-select">Select a Stock</label>
                <select
                  id="stock-select"
                  value={selectedStock}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setSelectedStock(e.target.value)}
                  className="stock-select-premium"
                >
                  <option value="">🔍 Choose a stock...</option>
                  {stocks.map((stock: StockData, idx: number) => (
                    <option key={idx} value={stock.name}>
                      {stock.name} - {stock.companyName}
                    </option>
                  ))}
                </select>
              </div>

              <button
                onClick={handlePredict}
                className="predict-btn-premium"
                disabled={!selectedStock || loading}
              >
                {loading ? (
                  <>
                    <span className="spinner"></span>
                    Analyzing...
                  </>
                ) : (
                  <>
                    <span>✨</span> Get Prediction
                  </>
                )}
              </button>
            </div>

            {prediction && (
              <div className="prediction-result">
                <div className="result-label">Prediction Result:</div>
                <div className="result-value">{prediction}</div>
              </div>
            )}
          </div>
        </section>

        {/* Features Section */}
        <section className="features-section">
          <div className="section-header">
            <h2>Why Choose Us?</h2>
          </div>
          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon">🤖</div>
              <h3>AI-Powered</h3>
              <p>Advanced machine learning models for accurate predictions</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">⚡</div>
              <h3>Real-Time Data</h3>
              <p>Live market data from Nepal Stock Exchange</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">📊</div>
              <h3>Analytics</h3>
              <p>Comprehensive technical analysis and insights</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">🎯</div>
              <h3>Accuracy</h3>
              <p>Trained on years of historical market data</p>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="app-footer-premium">
        <div className="footer-content">
          <p>© 2026 Stock AI Predictor | Powered by Machine Learning</p>
          <p className="footer-note">Kathmandu University Project</p>
        </div>
      </footer>

      {/* Stock Detail Modal */}
      <StockDetailModal
        symbol={selectedDetailStock || ''}
        isOpen={!!selectedDetailStock}
        onClose={() => setSelectedDetailStock(null)}
      />
    </div>
  );
};

export default App;
