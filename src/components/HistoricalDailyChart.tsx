import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CandlestickSeries, ColorType, createChart } from 'lightweight-charts';
import { fetchDailyCandles, fetchSymbols, DailyCandle } from '../api/candlesApi';
import '../styles/HistoricalDailyChart.css';

const formatSymbol = (symbol: string): string => symbol.trim().toUpperCase();

interface HistoricalDailyChartProps {
  selectedSymbol?: string;
}

export const HistoricalDailyChart: React.FC<HistoricalDailyChartProps> = ({ selectedSymbol: externalSymbol }) => {
  const [symbols, setSymbols] = useState<string[]>([]);
  const [internalSymbol, setInternalSymbol] = useState<string>('');
  const [candles, setCandles] = useState<DailyCandle[]>([]);
  const [loadingSymbols, setLoadingSymbols] = useState<boolean>(false);
  const [loadingCandles, setLoadingCandles] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const chartContainerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<any>(null);
  const candleSeriesRef = useRef<any>(null);

  useEffect(() => {
    const loadSymbols = async () => {
      setLoadingSymbols(true);
      setError(null);
      try {
        const result = await fetchSymbols();
        setSymbols(result);
        if (result.length > 0) {
          setInternalSymbol(formatSymbol(result[0]));
        }
      } catch (err) {
        setError((err as Error).message || 'Failed to load symbol list');
      } finally {
        setLoadingSymbols(false);
      }
    };

    loadSymbols();
  }, []);

  const selectedSymbol = externalSymbol?.trim() ? formatSymbol(externalSymbol) : internalSymbol;

  useEffect(() => {
    if (externalSymbol?.trim()) {
      setInternalSymbol(formatSymbol(externalSymbol));
    }
  }, [externalSymbol]);

  useEffect(() => {
    if (!selectedSymbol) {
      setCandles([]);
      return;
    }

    const loadCandles = async () => {
      setLoadingCandles(true);
      setError(null);
      try {
        const result = await fetchDailyCandles(selectedSymbol);
        setCandles(result);
      } catch (err) {
        setError((err as Error).message || `Failed to load candles for ${selectedSymbol}`);
        setCandles([]);
      } finally {
        setLoadingCandles(false);
      }
    };

    loadCandles();
  }, [selectedSymbol]);

  useEffect(() => {
    if (!chartContainerRef.current) {
      return;
    }

    if (chartRef.current) {
      try {
        chartRef.current.remove();
      } catch {
        // ignore cleanup errors
      }
      chartRef.current = null;
      candleSeriesRef.current = null;
    }

    const chart = createChart(chartContainerRef.current, {
      width: chartContainerRef.current.clientWidth || 600,
      height: 420,
      layout: {
        background: { type: ColorType.Solid, color: '#0b1220' },
        textColor: '#d1d5db',
      },
      grid: {
        vertLines: { color: 'rgba(148, 163, 184, 0.08)' },
        horzLines: { color: 'rgba(148, 163, 184, 0.08)' },
      },
      rightPriceScale: { borderVisible: false },
      timeScale: { borderVisible: false },
      crosshair: {
        vertLine: { color: 'rgba(148, 163, 184, 0.28)', width: 1 },
        horzLine: { color: 'rgba(148, 163, 184, 0.28)', width: 1 },
      },
    });

    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#16a34a',
      downColor: '#dc2626',
      borderUpColor: '#16a34a',
      borderDownColor: '#dc2626',
      wickUpColor: '#16a34a',
      wickDownColor: '#dc2626',
    });

    chartRef.current = chart;
    candleSeriesRef.current = candleSeries;

    const handleResize = () => {
      if (!chartContainerRef.current) return;
      chart.applyOptions({ width: chartContainerRef.current.clientWidth });
    };

    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      try { chart.remove(); } catch { /* ignore */ }
    };
  }, []);

  useEffect(() => {
    if (!candleSeriesRef.current) {
      return;
    }

    if (candles.length === 0) {
      candleSeriesRef.current.setData([]);
      return;
    }
// console.log(JSON.stringify(candles[0], null, 2));
// console.log(JSON.stringify(candles[1], null, 2));
// console.log(JSON.stringify(candles[candles.length - 1], null, 2));
// const invalid = candles.filter(c => c.time == null);
// console.log("Invalid candles:", invalid.length);
// console.log("All invalid candles:", JSON.stringify(invalid, null, 2));
// console.log("Invalid candle:", invalid);
// console.log("Selected symbol:", selectedSymbol);

const invalid = candles.filter(c => c.time == null);

if (invalid.length > 0) {
    console.log("Bad symbol:", selectedSymbol);
    console.log("Bad candles:", invalid);
}

    candleSeriesRef.current.setData(candles);
    try {
      chartRef.current.timeScale().fitContent();
    } catch {
      // ignore chart fitting errors
    }
  }, [candles]);

  const symbolOptions = useMemo(() => symbols.map((symbol) => formatSymbol(symbol)), [symbols]);

  return (
    <div className="historical-chart-card">
      <div className="section-header">
        <h2>Historical Daily Candles</h2>
        <span className="section-badge">Backfill Data</span>
      </div>

      <div className="historical-chart-toolbar">
        {externalSymbol ? (
          <div className="historical-chart-selected-symbol">
            <span className="historical-chart-label">Selected Company</span>
            <strong>{selectedSymbol}</strong>
          </div>
        ) : (
          <>
            <label htmlFor="historical-chart-symbol" className="historical-chart-label">
              Company symbol
            </label>
            <select
              id="historical-chart-symbol"
              value={selectedSymbol}
              onChange={(event) => setInternalSymbol(event.target.value)}
              className="historical-chart-select"
              disabled={loadingSymbols}
            >
              <option value="" disabled>
                {loadingSymbols ? 'Loading symbols...' : 'Select a company'}
              </option>
              {symbolOptions.map((symbol) => (
                <option key={symbol} value={symbol}>
                  {symbol}
                </option>
              ))}
            </select>
          </>
        )}
      </div>

      <div className="historical-chart-content">
        {error && <div className="historical-chart-error">{error}</div>}
        {loadingCandles && <div className="historical-chart-loading">Loading candle history...</div>}
        {!loadingCandles && !selectedSymbol && (
          <div className="historical-chart-empty">Select a company to render its daily candlesticks.</div>
        )}
        <div ref={chartContainerRef} className="historical-chart-container" />
      </div>
    </div>
  );
};
