import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CandlestickSeries, ColorType, LineSeries, createChart } from 'lightweight-charts';
import { buildIntervalCandles, calcRSI } from '../lib/indicators';
import { useLiveCandleStream } from '../hooks/useLiveCandleStream';
import '../styles/LiveCandlestickChart.css';

interface Props {
  selectedSymbol: string;
  onSymbolChange?: (symbol: string) => void;
  showControls?: boolean;
}

const intervalOptions = [
  { label: '1m', value: 60 },
  { label: '5m', value: 300 },
  { label: '15m', value: 900 },
];

const getSymbolLabel = (stock: { symbol?: string; name?: string; companyName?: string }): string => {
  return String(stock.symbol || stock.name || stock.companyName || '').trim();
};

const NEPAL_OFFSET_MS = (5 * 60 + 45) * 60 * 1000;

const getNepalNow = (): Date => {
  const now = new Date();
  const utc = now.getTime() + now.getTimezoneOffset() * 60 * 1000;
  return new Date(utc + NEPAL_OFFSET_MS);
};

const isMarketOpen = (nepalNow: Date): boolean => {
  const day = nepalNow.getUTCDay();
  const minutes = nepalNow.getUTCHours() * 60 + nepalNow.getUTCMinutes();
  return day >= 1 && day <= 5 && minutes >= 660 && minutes < 900;
};

const getNextMarketOpen = (nepalNow: Date): Date => {
  const nextOpen = new Date(nepalNow.getTime());
  nextOpen.setUTCSeconds(0, 0);
  nextOpen.setUTCHours(11, 0, 0, 0);

  const day = nepalNow.getUTCDay();
  const minutes = nepalNow.getUTCHours() * 60 + nepalNow.getUTCMinutes();
  const shouldMoveForward = day === 0 || day === 6 || minutes >= 900;

  if (!shouldMoveForward && minutes < 660) {
    return nextOpen;
  }

  if (day === 5 && minutes >= 900) {
    nextOpen.setUTCDate(nextOpen.getUTCDate() + 3);
    return nextOpen;
  }

  if (day === 6) {
    nextOpen.setUTCDate(nextOpen.getUTCDate() + 2);
    return nextOpen;
  }

  if (day === 0) {
    nextOpen.setUTCDate(nextOpen.getUTCDate() + 1);
    return nextOpen;
  }

  if (minutes >= 900) {
    nextOpen.setUTCDate(nextOpen.getUTCDate() + 1);
    return nextOpen;
  }

  return nextOpen;
};

const formatMarketOpenMessage = (nextOpen: Date): string => {
  const dateText = nextOpen.toLocaleDateString('en-US', {
    timeZone: 'Asia/Kathmandu',
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  return `Share market will open on ${dateText} at 11:00 AM (NPT)`;
};

export const LiveCandlestickChart: React.FC<Props> = ({ selectedSymbol, onSymbolChange, showControls = true }) => {
  const { latestStocks, candlesBySymbol, connectionStatus, updatedAt } = useLiveCandleStream();
  const [intervalSeconds, setIntervalSeconds] = useState<number>(60);
  const [nepalNow, setNepalNow] = useState<Date>(() => getNepalNow());
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const mainChartContainerRef = useRef<HTMLDivElement | null>(null);
  const rsiChartContainerRef = useRef<HTMLDivElement | null>(null);
  const mainChartRef = useRef<any>(null);
  const rsiChartRef = useRef<any>(null);
  const candleSeriesRef = useRef<any>(null);
  const rsiSeriesRef = useRef<any>(null);
  const marketOpen = useMemo(() => isMarketOpen(nepalNow), [nepalNow]);
  const nextOpen = useMemo(() => getNextMarketOpen(nepalNow), [nepalNow]);
  const nextOpenMessage = useMemo(() => formatMarketOpenMessage(nextOpen), [nextOpen]);

  useEffect(() => {
    const timer = window.setInterval(() => setNepalNow(getNepalNow()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  const symbolOptions = useMemo(() => {
    const seen = new Set<string>();

    return latestStocks
      .map((stock) => getSymbolLabel(stock))
      .filter((symbol) => {
        if (!symbol || seen.has(symbol)) {
          return false;
        }

        seen.add(symbol);
        return true;
      });
  }, [latestStocks]);

  useEffect(() => {
    if (!selectedSymbol && symbolOptions.length > 0 && onSymbolChange) {
      onSymbolChange(symbolOptions[0]);
    }
  }, [selectedSymbol, symbolOptions, onSymbolChange]);

  const selectedSnapshot = latestStocks.find((stock) => getSymbolLabel(stock) === selectedSymbol) || null;
  const baseCandles = selectedSymbol ? candlesBySymbol[selectedSymbol] ?? [] : [];
  const chartCandles = useMemo(() => buildIntervalCandles(baseCandles, intervalSeconds), [baseCandles, intervalSeconds]);
  const rsiData = useMemo(() => calcRSI(chartCandles, 14), [chartCandles]);

  useEffect(() => {
    if (!wrapperRef.current) {
      return;
    }

    if (!mainChartContainerRef.current || !rsiChartContainerRef.current) {
      return;
    }

    const width = wrapperRef.current.clientWidth;
    const commonLayout = {
      background: { type: ColorType.Solid, color: '#0b1220' },
      textColor: '#cbd5e1',
    };
    const commonGrid = {
      vertLines: { color: 'rgba(148, 163, 184, 0.08)' },
      horzLines: { color: 'rgba(148, 163, 184, 0.08)' },
    };

    const mainChart = createChart(mainChartContainerRef.current, {
      width,
      height: 360,
      layout: commonLayout,
      grid: commonGrid,
      rightPriceScale: { borderVisible: false },
      timeScale: { borderVisible: false, timeVisible: true, secondsVisible: false },
      crosshair: {
        vertLine: { color: 'rgba(148, 163, 184, 0.28)', width: 1 },
        horzLine: { color: 'rgba(148, 163, 184, 0.28)', width: 1 },
      },
    });

    const rsiChart = createChart(rsiChartContainerRef.current, {
      width,
      height: 180,
      layout: commonLayout,
      grid: commonGrid,
      rightPriceScale: {
        borderVisible: false,
        scaleMargins: { top: 0.1, bottom: 0.1 },
      },
      timeScale: { borderVisible: false, timeVisible: true, secondsVisible: false },
      crosshair: {
        vertLine: { color: 'rgba(148, 163, 184, 0.28)', width: 1 },
        horzLine: { color: 'rgba(148, 163, 184, 0.28)', width: 1 },
      },
    });

    const candleSeries = mainChart.addSeries(CandlestickSeries, {
      upColor: '#10b981',
      downColor: '#ef4444',
      borderUpColor: '#10b981',
      borderDownColor: '#ef4444',
      wickUpColor: '#10b981',
      wickDownColor: '#ef4444',
    });

    const rsiSeries = rsiChart.addSeries(LineSeries, {
      color: '#60a5fa',
      lineWidth: 2,
    });

    rsiSeries.createPriceLine({
      price: 70,
      color: '#fb7185',
      lineWidth: 1,
      lineStyle: 2,
      axisLabelVisible: true,
      title: 'RSI 70',
    });

    rsiSeries.createPriceLine({
      price: 30,
      color: '#34d399',
      lineWidth: 1,
      lineStyle: 2,
      axisLabelVisible: true,
      title: 'RSI 30',
    });

    mainChartRef.current = mainChart;
    rsiChartRef.current = rsiChart;
    candleSeriesRef.current = candleSeries;
    rsiSeriesRef.current = rsiSeries;

    const syncRange = (range: any) => {
      if (range) {
        rsiChart.timeScale().setVisibleRange(range);
      }
    };

    mainChart.timeScale().subscribeVisibleTimeRangeChange(syncRange);

    const resizeObserver = new ResizeObserver(() => {
      const newWidth = wrapperRef.current?.clientWidth || width;
      mainChart.applyOptions({ width: newWidth });
      rsiChart.applyOptions({ width: newWidth });
    });

    resizeObserver.observe(wrapperRef.current);

    return () => {
      mainChart.timeScale().unsubscribeVisibleTimeRangeChange(syncRange);
      resizeObserver.disconnect();
      mainChart.remove();
      rsiChart.remove();
    };
  }, []);

  useEffect(() => {
    if (!candleSeriesRef.current || !rsiSeriesRef.current) {
      return;
    }

    candleSeriesRef.current.setData(chartCandles);
    rsiSeriesRef.current.setData(rsiData);
    mainChartRef.current?.timeScale().scrollToRealTime();
    rsiChartRef.current?.timeScale().scrollToRealTime();
  }, [chartCandles, rsiData]);

  const connectionLabel =
    !marketOpen
      ? 'Closed'
      : connectionStatus === 'connected'
      ? 'Live'
      : connectionStatus === 'connecting'
        ? 'Connecting'
        : 'Offline';

  const statusMessage = !marketOpen
    ? nextOpenMessage
    : updatedAt
      ? `Updated ${new Date(updatedAt).toLocaleTimeString('en-US', { timeZone: 'Asia/Kathmandu' })}`
      : 'Waiting for live updates...';

  return (
    <section className="live-chart-section">
      <div className="section-header">
        <h2>Live Candlestick Chart</h2>
        <span className={`section-badge chart-status-${connectionStatus}`}>{connectionLabel}</span>
      </div>

      <div className="live-chart-toolbar">
        {showControls && (
          <>
            <div className="live-chart-selector">
              <label htmlFor="live-chart-symbol">Company</label>
              <select
                id="live-chart-symbol"
                className="live-chart-select"
                value={selectedSymbol}
                onChange={(event) => onSymbolChange?.(event.target.value)}
              >
                <option value="">Select a company</option>
                {symbolOptions.map((symbol) => (
                  <option key={symbol} value={symbol}>
                    {symbol}
                  </option>
                ))}
              </select>
            </div>

            <div className="live-chart-intervals" role="group" aria-label="Chart interval">
              {intervalOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={`interval-pill ${intervalSeconds === option.value ? 'active' : ''}`}
                  onClick={() => setIntervalSeconds(option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      <div className="live-chart-meta">
        <span>
          {selectedSnapshot?.companyName || selectedSnapshot?.name || selectedSymbol || 'No company selected'}
        </span>
        <span>{statusMessage}</span>
      </div>

      <div className="chart-shell" ref={wrapperRef}>
        <div className="chart-panel chart-main" ref={mainChartContainerRef}></div>
        <div className="chart-panel chart-rsi" ref={rsiChartContainerRef}></div>
        {(!selectedSymbol || chartCandles.length === 0) && (
          <div className="chart-empty-state">
            {marketOpen ? (
              <>
                <h3>Select a company to view live candles</h3>
                <p>The chart follows the live websocket stream and builds OHLC candles from incoming snapshots.</p>
              </>
            ) : (
              <>
                <h3>Market is closed</h3>
                <p>{nextOpenMessage}</p>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
};