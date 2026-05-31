import React, { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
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
  marketCap: string | number;
  peRatio: number;
  eps: number;
  beta: number;
  bvps: number;
  pbRatio: number;
  dividend: number | string;
  bonus: string;
  yearHigh: number;
  yearLow: number;
  averageVolume: number;
  historicalData: Array<{ date: string; price: number; volume: number }>;
  _meta: { source: string; ts: string };
}

interface Props {
  symbol: string;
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

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-header">
          <div>
            <h2 className="modal-title">{loading ? 'Loading...' : stock?.companyName}</h2>
            <p className="modal-symbol">{symbol}</p>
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
                <span className="current-price">₹ {stock.lastPrice.toFixed(2)}</span>
                <span className={`price-change ${stock.pointChange >= 0 ? 'positive' : 'negative'}`}>
                  {stock.pointChange >= 0 ? '▲' : '▼'} {Math.abs(stock.pointChange).toFixed(2)}
                  {' '}({stock.percentChange >= 0 ? '+' : ''}{stock.percentChange.toFixed(2)}%)
                </span>
              </div>
              <p className="price-time">
                {stock._meta.source === 'nepalipaisa' ? '🟢 Live' : '🟡 Cached'} · {new Date(stock._meta.ts).toLocaleTimeString()}
              </p>
            </div>

            {/* Chart */}
            <div className="chart-section">
              <h3>Price Trend (30 Days)</h3>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={stock.historicalData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                  <XAxis 
                    dataKey="date" 
                    stroke="#999"
                    tick={{ fontSize: 12 }}
                  />
                  <YAxis 
                    stroke="#999"
                    tick={{ fontSize: 12 }}
                    domain={['dataMin - 10', 'dataMax + 10']}
                  />
                  <Tooltip 
                    contentStyle={{
                      backgroundColor: 'rgba(0,0,0,0.8)',
                      border: '1px solid #3b82f6',
                      borderRadius: '8px',
                      color: '#fff',
                    }}
                  />
                  <Legend />
                  <Line 
                    type="monotone" 
                    dataKey="price" 
                    stroke="#3b82f6" 
                    strokeWidth={2}
                    dot={false}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Key Metrics Grid */}
            <div className="metrics-grid">
              <div className="metric-card">
                <span className="metric-label">Open</span>
                <span className="metric-value">₹ {Number(stock.openPrice).toFixed(2)}</span>
              </div>
              <div className="metric-card">
                <span className="metric-label">High</span>
                <span className="metric-value">₹ {Number(stock.highPrice).toFixed(2)}</span>
              </div>
              <div className="metric-card">
                <span className="metric-label">Low</span>
                <span className="metric-value">₹ {Number(stock.lowPrice).toFixed(2)}</span>
              </div>
              <div className="metric-card">
                <span className="metric-label">Volume</span>
                <span className="metric-value">{(Number(stock.volume) / 1000).toFixed(0)}K</span>
              </div>
              <div className="metric-card">
                <span className="metric-label">Turnover</span>
                <span className="metric-value">₹ {(Number(stock.turnover) / 10000000).toFixed(1)}Cr</span>
              </div>
              <div className="metric-card">
                <span className="metric-label">Transactions</span>
                <span className="metric-value">{Number(stock.noOfTransactions).toLocaleString()}</span>
              </div>
            </div>

            {/* Financial Metrics */}
            <div className="financial-section">
              <h3>Market Summary</h3>
              <div className="metrics-grid">
                <div className="metric-card">
                  <span className="metric-label">Market Cap</span>
                  <span className="metric-value">₹ {typeof stock.marketCap === 'number' ? (Number(stock.marketCap) / 10000000).toFixed(1) + 'Cr' : stock.marketCap}</span>
                </div>
                <div className="metric-card">
                  <span className="metric-label">P/E Ratio</span>
                  <span className="metric-value">{Number(stock.peRatio).toFixed(2) || '-'}</span>
                </div>
                <div className="metric-card">
                  <span className="metric-label">EPS</span>
                  <span className="metric-value">₹ {Number(stock.eps).toFixed(2) || '-'}</span>
                </div>
                <div className="metric-card">
                  <span className="metric-label">Beta</span>
                  <span className="metric-value">{Number(stock.beta).toFixed(2) || '-'}</span>
                </div>
                <div className="metric-card">
                  <span className="metric-label">BVPS</span>
                  <span className="metric-value">₹ {Number(stock.bvps).toFixed(2) || '-'}</span>
                </div>
                <div className="metric-card">
                  <span className="metric-label">P/B Ratio</span>
                  <span className="metric-value">{Number(stock.pbRatio).toFixed(2) || '-'}</span>
                </div>
              </div>
            </div>

            {/* Dividend & Distribution */}
            <div className="dividend-section">
              <h3>Dividend & Distribution</h3>
              <div className="metrics-grid">
                <div className="metric-card">
                  <span className="metric-label">Recent Dividend</span>
                  <span className="metric-value">₹ {stock.dividend || '0'}</span>
                </div>
                <div className="metric-card">
                  <span className="metric-label">Bonus</span>
                  <span className="metric-value">{stock.bonus || '0%'}</span>
                </div>
              </div>
            </div>

            {/* 52-Week Range */}
            <div className="range-section">
              <h3>52-Week Range</h3>
              <div className="range-display">
                <div className="range-item">
                  <span className="range-label">Low</span>
                  <span className="range-value">₹ {Number(stock.yearLow).toFixed(2)}</span>
                </div>
                <div className="range-item">
                  <span className="range-label">High</span>
                  <span className="range-value">₹ {Number(stock.yearHigh).toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};
