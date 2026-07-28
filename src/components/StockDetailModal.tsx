import React, { useEffect, useState } from 'react';
import axios from 'axios';
import '../styles/StockDetailModal.css';
import { LiveCandlestickChart } from './LiveCandlestickChart';

const getNepalTime = (): Date => {
  const now = new Date();
  const utc = now.getTime() + now.getTimezoneOffset() * 60 * 1000;
  const nepOffsetMs = (5 * 60 + 45) * 60 * 1000;
  return new Date(utc + nepOffsetMs);
};

const isMarketOpen = (): boolean => {
  const t = getNepalTime();
  const day = t.getDay();
  const mins = t.getHours() * 60 + t.getMinutes();
  return day >= 1 && day <= 5 && mins >= 660 && mins < 900;
};

interface StockDetail {
  symbol: string;
  companyName: string;
  sector: string;
  lastPrice: number;
  openPrice: number;
  highPrice: number;
  lowPrice: number;
  volume: number;
  turnover: number;
  pointChange: number;
  percentChange: number;
  previousClose: number;
  noOfTransactions: number;
  marketCap: number | null;
  peRatio: number | null;
  eps: number | null;
  beta: number | null;
  bvps: number | null;
  pbRatio: number | null;
  dividend: string | number | null;
  bonus: string | null;
  yearHigh: number;
  yearLow: number;
  averageVolume: number;
  shareOutstanding: number | null;
  paidUpCapital: number | null;
  vwap180: number | null;
  avgPrice120: number | null;
  avgPrice30: number | null;
  priceChange1Year: number | null;
  historicalData: Array<{ date: string; price: number; volume: number }>;
  _meta?: { source?: string; ts?: string };
}

interface Props {
  symbol: string | null;
  isOpen: boolean;
  onClose: () => void;
}

/* ─── Error Boundary for Chart ─────────────────────────────────── */
class ChartErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error('Chart rendering error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="chart-error-fallback">
          <p>⚠️ Chart could not be loaded.</p>
        </div>
      );
    }
    return this.props.children;
  }
}

export const StockDetailModal: React.FC<Props> = ({ symbol, isOpen, onClose }) => {
  const [stock, setStock] = useState<StockDetail | null>(null);
  const [predicting, setPredicting] = useState(false);
  // structured prediction data for interactive UI
  interface PredictionData {
    predictedPrice: number;
    currentPrice: number;
    change: number;
    changePercent: number;
    usedFallback: boolean;
    model?: string;
  }
  const [predictionData, setPredictionData] = useState<PredictionData | null>(null);
  const [predictionError, setPredictionError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const marketOpen = isMarketOpen();

  useEffect(() => {
    if (!isOpen || !symbol) return;
    setLoading(true);
    setError(null);
    setStock(null);
    setPredictionData(null);
    setPredictionError(null);

    const fetchStockDetail = async () => {
      try {
        const response = await axios.get(
          `http://localhost:3001/api/stock-detail/${symbol}`
        );
        console.log('📊 Stock detail response:', response.data);
        setStock(response.data);
      } catch (err) {
        setError('Failed to load stock details');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchStockDetail();

    // Poll for updates every 5 seconds
    const interval = setInterval(fetchStockDetail, 5000);
    return () => clearInterval(interval);
  }, [isOpen, symbol]);

  const handlePredictNextDay = async () => {
    if (!symbol) return;
    setPredicting(true);
    setPredictionError(null);
    setPredictionData(null);
    try {
      const resp = await axios.post('http://localhost:5000/api/predict', {
        symbol,
        horizon: '1d',
      });
      const data = resp.data || {};
      const currentPrice = Number(data.current_price ?? data.currentPrice ?? 0);
      const predictedPrice = Number(data.predicted_price ?? data.predictedPrice ?? 0);
      const change = Number((predictedPrice || 0) - (currentPrice || 0));
      const changePercent = Number(data.change_percent ?? data.changePercent ?? ((currentPrice ? (change / currentPrice) * 100 : 0)) );
      const usedFallback = Boolean(data.used_fallback || data.usedFallback || false);
      const model = data.model || undefined;

      setPredictionData({ predictedPrice, currentPrice, change, changePercent, usedFallback, model });
    } catch (err) {
      console.error('Prediction error', err);
      const serverMessage = (err as any).response?.data?.message;
      setPredictionError(serverMessage || 'Failed to get prediction.');
    } finally {
      setPredicting(false);
    }
  };

  if (!isOpen) return null;

  const getChangeColor = (value: number | undefined | null) => {
    if (value == null || !value) return '#999';
    return value >= 0 ? '#10b981' : '#ef4444';
  };

  const formatNumber = (num: number | string | null | undefined) => {
    if (num == null) return '-';
    const n = Number(num);
    if (isNaN(n)) return '-';
    return n.toFixed(2);
  };

  const formatVolume = (num: number | string | null | undefined) => {
    if (num == null) return '-';
    const n = Number(num);
    if (isNaN(n)) return '-';
    if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
    if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
    return n.toLocaleString();
  };

  const formatCurrency = (num: number | string | null | undefined) => {
    if (num == null) return '-';
    const n = Number(num);
    if (isNaN(n)) return '-';
    if (n >= 10000000) return '₨ ' + (n / 10000000).toFixed(1) + 'Cr';
    if (n >= 100000) return '₨ ' + (n / 100000).toFixed(1) + 'L';
    return '₨ ' + n.toFixed(0);
  };

  const renderMetricCard = (
    key: string,
    label: string,
    value: React.ReactNode,
    color?: string,
  ) => (
    <div key={key} className="metric-card">
      <span className="metric-label">{label}</span>
      <span className="metric-value" style={color ? { color } : undefined}>
        {value}
      </span>
    </div>
  );

  // Extract values for conditional rendering
  const hasMarketCap = stock?.marketCap != null;
  const hasPeRatio = stock?.peRatio != null;
  const hasEps = stock?.eps != null;
  const hasBeta = stock?.beta != null;
  const hasBvps = stock?.bvps != null;
  const hasPbRatio = stock?.pbRatio != null;

  const todaySummaryCards = [
    { label: 'Open', value: `₨ ${formatNumber(stock?.openPrice)}` },
    { label: 'High', value: `₨ ${formatNumber(stock?.highPrice)}`, color: '#10b981' },
    { label: 'Low', value: `₨ ${formatNumber(stock?.lowPrice)}`, color: '#ef4444' },
    { label: 'Close', value: `₨ ${formatNumber(stock?.lastPrice)}` },
    { label: 'Volume', value: formatVolume(stock?.volume) },
    { label: 'Transactions', value: Number(stock?.noOfTransactions || 0).toLocaleString() },
  ];

  const financialCards = [
    hasMarketCap && { label: 'Market Cap', value: formatCurrency(stock!.marketCap) },
    hasPeRatio && { label: 'P/E Ratio', value: formatNumber(stock!.peRatio) },
    hasEps && { label: 'EPS', value: `₨ ${formatNumber(stock!.eps)}` },
    hasBeta && { label: 'Beta', value: formatNumber(stock!.beta) },
    hasBvps && { label: 'BVPS', value: `₨ ${formatNumber(stock!.bvps)}` },
    hasPbRatio && { label: 'P/B Ratio', value: formatNumber(stock!.pbRatio) },
  ].filter(Boolean) as Array<{ label: string; value: string }>;

  const marketInfoCards = [
    stock?.shareOutstanding != null && { label: 'Share Outstanding', value: formatVolume(stock.shareOutstanding) },
    stock?.paidUpCapital != null && { label: 'Paid Up Capital', value: formatCurrency(stock.paidUpCapital) },
    stock?.vwap180 != null && { label: '180 Day VWAP', value: `₨ ${formatNumber(stock.vwap180)}` },
    stock?.avgPrice30 != null && { label: '30 Day Avg Price', value: `₨ ${formatNumber(stock.avgPrice30)}` },
    stock?.priceChange1Year != null && {
      label: '1 Year Price Change',
      value: `${stock.priceChange1Year >= 0 ? '+' : ''}${formatNumber(stock.priceChange1Year)}%`,
      color: stock.priceChange1Year >= 0 ? '#10b981' : '#ef4444',
    },
  ].filter(Boolean) as Array<{ label: string; value: string; color?: string }>;

  const dividendCards = [
    stock?.dividend != null && { label: 'Dividend', value: `₨ ${formatNumber(stock.dividend)}`, color: '#10b981' },
    stock?.bonus != null && { label: 'Bonus', value: stock.bonus || 'N/A', color: '#10b981' },
  ].filter(Boolean) as Array<{ label: string; value: string; color?: string }>;

  // Safe access for _meta fields - prevents crash if _meta is undefined
  const metaSource = stock?._meta?.source ?? 'unknown';
  const metaTs = stock?._meta?.ts ?? new Date().toISOString();

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-header">
          <div>
            <h2 className="modal-title">{loading ? 'Loading...' : stock?.companyName || symbol}</h2>
            <p className="modal-symbol">{symbol || 'N/A'}</p>
          </div>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <button
              className="predict-btn-modal"
              onClick={handlePredictNextDay}
              disabled={predicting}
              title="Generate a short-term market forecast"
            >
              {predicting ? 'Forecasting…' : 'Generate Forecast'}
            </button>
            <button className="modal-close" onClick={onClose}>✕</button>
          </div>
        </div>

        {/* Error State */}
        {error && (
          <div className="error-message">
            <p>⚠️ {error}</p>
          </div>
        )}

        {/* Content */}
        {loading ? (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading stock data...</p>
          </div>
        ) : stock ? (
          <div className="modal-body">
            {/* Price Section */}
            <div className="price-section">
              <div className="price-display">
                <span className="current-price">₨ {formatNumber(stock.lastPrice)}</span>
                <span 
                  className={`price-change ${(stock.pointChange ?? 0) >= 0 ? 'positive' : 'negative'}`}
                  style={{ color: getChangeColor(stock.pointChange) }}
                >
                  {(stock.pointChange ?? 0) >= 0 ? '▲' : '▼'} {formatNumber(Math.abs(stock.pointChange ?? 0))}
                  {' '}({(stock.percentChange ?? 0) >= 0 ? '+' : ''}{formatNumber(stock.percentChange)}%)
                </span>
              </div>
              <p className="price-time">
                {metaSource === 'nepalipaisa' ? '🟢 Live' : '🟡 Cached'} · {new Date(metaTs).toLocaleTimeString('en-US', {
                  timeZone: 'Asia/Kathmandu',
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                  hour12: true,
                })}
              </p>
            </div>

            {/* Prediction Result */}
            <div style={{ marginBottom: 16 }}>
              {predicting && <div className="prediction-inline">Predicting next-day price…</div>}
              {predictionError && <div className="prediction-error">{predictionError}</div>}
              {predictionData && (
                <div className={`prediction-result-card ${predictionData.change >= 0 ? 'prediction-card-up' : 'prediction-card-down'}`}>
                  <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%'}}>
                    <div>
                      <div style={{fontSize: 12, color: 'rgba(255,255,255,0.75)', textTransform: 'uppercase', letterSpacing: '0.6px'}}>Predicted</div>
                      <div className="prediction-price">₨ {predictionData.predictedPrice.toFixed(2)}</div>
                      <div style={{fontSize: 13, color: 'rgba(255,255,255,0.8)'}}>Model: {predictionData.model ?? 'random_forest'} {predictionData.usedFallback ? '· fallback used' : ''}</div>
                    </div>

                    <div style={{textAlign: 'right'}}>
                      <div style={{fontSize: 12, color: 'rgba(255,255,255,0.7)'}}>Current</div>
                      <div style={{fontSize: 18, fontWeight: 800}}>₨ {predictionData.currentPrice.toFixed(2)}</div>
                      <div className={`prediction-delta ${predictionData.change >= 0 ? 'positive' : 'negative'}`}> 
                        {predictionData.change >= 0 ? '▲' : '▼'} {Math.abs(predictionData.change).toFixed(2)} ({predictionData.changePercent >= 0 ? '+' : ''}{predictionData.changePercent.toFixed(2)}%)
                      </div>
                      <div style={{marginTop:8}}>
                        <button className="predict-btn-modal" onClick={() => navigator.clipboard?.writeText(`${predictionData.predictedPrice.toFixed(2)}`)}>Copy</button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Candlestick Chart - always shown, not gated by marketOpen */}
            <div className="chart-section modal-chart-section">
              <h3>📉 {marketOpen ? 'Live ' : ''}Candlestick Chart</h3>
              <ChartErrorBoundary>
                <LiveCandlestickChart
                  selectedSymbol={symbol || ''}
                  onSymbolChange={() => {}}
                  showControls={false}
                />
              </ChartErrorBoundary>
            </div>

            {/* Today's Summary */}
            <div className="financial-section">
              <h3>📈 Market Summary - Today</h3>
              <div className="metrics-grid">
                {todaySummaryCards.map((card) => renderMetricCard(card.label, card.label, card.value, card.color))}
              </div>
            </div>

            {/* Financial Metrics */}
            {financialCards.length > 0 && (
              <div className="financial-section">
                <h3>📋 Financial Metrics</h3>
                <div className="metrics-grid">
                  {financialCards.map((card) => renderMetricCard(card.label, card.label, card.value))}
                </div>
              </div>
            )}

            {/* Additional Metrics */}
            {marketInfoCards.length > 0 && (
              <div className="financial-section">
                <h3>📊 Market Information</h3>
                <div className="metrics-grid">
                  {marketInfoCards.map((card) => renderMetricCard(card.label, card.label, card.value, card.color))}
                </div>
              </div>
            )}

            {/* Dividend & Bonus */}
            {dividendCards.length > 0 && (
              <div className="dividend-section">
                <h3>🎁 Dividend & Bonus</h3>
                <div className="metrics-grid">
                  {dividendCards.map((card) => renderMetricCard(card.label, card.label, card.value, card.color))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="loading-state">
            <p>No data available</p>
          </div>
        )}
      </div>
    </div>
  );
};
