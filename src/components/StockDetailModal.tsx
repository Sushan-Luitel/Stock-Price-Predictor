import React, { useEffect, useState } from 'react';
import axios from 'axios';
import '../styles/StockDetailModal.css';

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
  _meta: { source: string; ts: string };
}

interface Props {
  symbol: string | null;
  isOpen: boolean;
  onClose: () => void;
}

export const StockDetailModal: React.FC<Props> = ({ symbol, isOpen, onClose }) => {
  const [stock, setStock] = useState<StockDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !symbol) return;
    setLoading(true);
    setError(null);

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

  if (!isOpen) return null;

  const getChangeColor = (value: number) => {
    if (!value) return '#999';
    return value >= 0 ? '#10b981' : '#ef4444';
  };

  const formatNumber = (num: number | string | null) => {
    if (num == null) return '-';
    const n = Number(num);
    if (isNaN(n)) return '-';
    return n.toFixed(2);
  };

  const formatVolume = (num: number | string | null) => {
    if (num == null) return '-';
    const n = Number(num);
    if (isNaN(n)) return '-';
    if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
    if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
    return n.toLocaleString();
  };

  const formatCurrency = (num: number | string | null) => {
    if (num == null) return '-';
    const n = Number(num);
    if (isNaN(n)) return '-';
    if (n >= 10000000) return '₨ ' + (n / 10000000).toFixed(1) + 'Cr';
    if (n >= 100000) return '₨ ' + (n / 100000).toFixed(1) + 'L';
    return '₨ ' + n.toFixed(0);
  };

  // Extract values for conditional rendering
  const marketCap = stock?.marketCap != null;
  const peRatio = stock?.peRatio != null;
  const eps = stock?.eps != null;
  const beta = stock?.beta != null;
  const bvps = stock?.bvps != null;
  const pbRatio = stock?.pbRatio != null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-header">
          <div>
            <h2 className="modal-title">{loading ? 'Loading...' : stock?.companyName || symbol}</h2>
            <p className="modal-symbol">{symbol || 'N/A'}</p>
          </div>
          <button className="modal-close" onClick={onClose}>✕</button>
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
                  className={`price-change ${stock.pointChange >= 0 ? 'positive' : 'negative'}`}
                  style={{ color: getChangeColor(stock.pointChange) }}
                >
                  {stock.pointChange >= 0 ? '▲' : '▼'} {formatNumber(Math.abs(stock.pointChange))}
                  {' '}({stock.percentChange >= 0 ? '+' : ''}{formatNumber(stock.percentChange)}%)
                </span>
              </div>
              <p className="price-time">
                {stock._meta.source === 'nepalipaisa' ? '🟢 Live' : '🟡 Cached'} · {new Date(stock._meta.ts).toLocaleTimeString('en-US', {
                  timeZone: 'Asia/Kathmandu',
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                  hour12: true,
                })}
              </p>
            </div>

            {/* Today's Summary */}
            <div className="financial-section">
              <h3>📈 Market Summary - Today</h3>
              <div className="metrics-grid">
                <div className="metric-card">
                  <span className="metric-label">Open</span>
                  <span className="metric-value">₨ {formatNumber(stock.openPrice)}</span>
                </div>
                <div className="metric-card">
                  <span className="metric-label">High</span>
                  <span className="metric-value" style={{ color: '#10b981' }}>₨ {formatNumber(stock.highPrice)}</span>
                </div>
                <div className="metric-card">
                  <span className="metric-label">Low</span>
                  <span className="metric-value" style={{ color: '#ef4444' }}>₨ {formatNumber(stock.lowPrice)}</span>
                </div>
                <div className="metric-card">
                  <span className="metric-label">Close</span>
                  <span className="metric-value">₨ {formatNumber(stock.lastPrice)}</span>
                </div>
                <div className="metric-card">
                  <span className="metric-label">Volume</span>
                  <span className="metric-value">{formatVolume(stock.volume)}</span>
                </div>
                <div className="metric-card">
                  <span className="metric-label">Transactions</span>
                  <span className="metric-value">{Number(stock.noOfTransactions).toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* Financial Metrics */}
            {(stock.marketCap || stock.peRatio || stock.eps || stock.beta || stock.bvps || stock.pbRatio) && (
              <div className="financial-section">
                <h3>📋 Financial Metrics</h3>
                <div className="metrics-grid">
                  {stock.marketCap && (
                    <div className="metric-card">
                      <span className="metric-label">Market Cap</span>
                      <span className="metric-value">{formatCurrency(stock.marketCap)}</span>
                    </div>
                  )}
                  {stock.peRatio && (
                    <div className="metric-card">
                      <span className="metric-label">P/E Ratio</span>
                      <span className="metric-value">{formatNumber(stock.peRatio)}</span>
                    </div>
                  )}
                  {stock.eps && (
                    <div className="metric-card">
                      <span className="metric-label">EPS</span>
                      <span className="metric-value">₨ {formatNumber(stock.eps)}</span>
                    </div>
                  )}
                  {stock.beta && (
                    <div className="metric-card">
                      <span className="metric-label">Beta</span>
                      <span className="metric-value">{formatNumber(stock.beta)}</span>
                    </div>
                  )}
                  {stock.bvps && (
                    <div className="metric-card">
                      <span className="metric-label">BVPS</span>
                      <span className="metric-value">₨ {formatNumber(stock.bvps)}</span>
                    </div>
                  )}
                  {stock.pbRatio && (
                    <div className="metric-card">
                      <span className="metric-label">P/B Ratio</span>
                      <span className="metric-value">{formatNumber(stock.pbRatio)}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Additional Metrics */}
            {(stock.shareOutstanding || stock.paidUpCapital || stock.vwap180 || stock.avgPrice30 || stock.priceChange1Year) && (
              <div className="financial-section">
                <h3>📊 Market Information</h3>
                <div className="metrics-grid">
                  {stock.shareOutstanding && (
                    <div className="metric-card">
                      <span className="metric-label">Share Outstanding</span>
                      <span className="metric-value">{formatVolume(stock.shareOutstanding)}</span>
                    </div>
                  )}
                  {stock.paidUpCapital && (
                    <div className="metric-card">
                      <span className="metric-label">Paid Up Capital</span>
                      <span className="metric-value">{formatCurrency(stock.paidUpCapital)}</span>
                    </div>
                  )}
                  {stock.vwap180 && (
                    <div className="metric-card">
                      <span className="metric-label">180 Day VWAP</span>
                      <span className="metric-value">₨ {formatNumber(stock.vwap180)}</span>
                    </div>
                  )}
                  {stock.avgPrice30 && (
                    <div className="metric-card">
                      <span className="metric-label">30 Days Avg Volume</span>
                      <span className="metric-value">{formatVolume(stock.avgPrice30)}</span>
                    </div>
                  )}
                  {stock.priceChange1Year && (
                    <div className="metric-card">
                      <span className="metric-label">1 Year Price Change</span>
                      <span className="metric-value" style={{ color: stock.priceChange1Year >= 0 ? '#10b981' : '#ef4444' }}>
                        {stock.priceChange1Year >= 0 ? '+' : ''}{formatNumber(stock.priceChange1Year)}%
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Dividend & Bonus */}
            {(stock.dividend || stock.bonus) && (
              <div className="dividend-section">
                <h3>🎁 Dividend & Bonus</h3>
                <div className="metrics-grid">
                  <div className="metric-card">
                    <span className="metric-label">Dividend</span>
                    <span className="metric-value" style={{ color: '#10b981' }}>
                      {stock.dividend ? `₨ ${formatNumber(stock.dividend)}` : 'N/A'}
                    </span>
                  </div>
                  <div className="metric-card">
                    <span className="metric-label">Bonus</span>
                    <span className="metric-value" style={{ color: '#10b981' }}>
                      {stock.bonus || 'N/A'}
                    </span>
                  </div>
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
