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
  const day = nepalNow.getDay();
  const minutes = nepalNow.getHours() * 60 + nepalNow.getMinutes();
  return day >= 1 && day <= 5 && minutes >= 660 && minutes < 900;
};

const getNextMarketOpen = (nepalNow: Date): Date => {
  const nextOpen = new Date(nepalNow.getTime());
  nextOpen.setSeconds(0, 0);
  nextOpen.setHours(11, 0, 0, 0);

  const day = nepalNow.getDay();
  const minutes = nepalNow.getHours() * 60 + nepalNow.getMinutes();
  const shouldMoveForward = day === 0 || day === 6 || minutes >= 900;

  if (!shouldMoveForward && minutes < 660) {
    return nextOpen;
  }

  if (day === 5 && minutes >= 900) {
    nextOpen.setDate(nextOpen.getDate() + 3);
    return nextOpen;
  }

  if (day === 6) {
    nextOpen.setDate(nextOpen.getDate() + 2);
    return nextOpen;
  }

  if (day === 0) {
    nextOpen.setDate(nextOpen.getDate() + 1);
    return nextOpen;
  }

  if (minutes >= 900) {
    nextOpen.setDate(nextOpen.getDate() + 1);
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
  const { latestStocks, candlesBySymbol, connectionStatus, updatedAt, fetchIntraday } = useLiveCandleStream();
  const [intervalSeconds, setIntervalSeconds] = useState<number>(60);
  const [nepalNow, setNepalNow] = useState<Date>(() => getNepalNow());
  const [chartReady, setChartReady] = useState(false);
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

  // Fetch intraday minute candles from collector when symbol selected and no candles present
  useEffect(() => {
    if (!selectedSymbol) return;
    let mounted = true;
    const existing = candlesBySymbol[selectedSymbol];
    if (!existing || existing.length === 0) {
      // choose which date to request: if market is open or just closed, ask for today,
      // otherwise request previous trading day
      const nepalNowLocal = getNepalNow();
      const minutes = nepalNowLocal.getHours() * 60 + nepalNowLocal.getMinutes();

      const getPrevTradingDay = (d: Date): Date => {
        const prev = new Date(d.getTime());
        prev.setDate(prev.getDate() - 1);
        while (prev.getDay() === 0 || prev.getDay() === 6) {
          prev.setDate(prev.getDate() - 1);
        }
        return prev;
      };

      const dateToRequest = (minutes >= 660 && minutes < 900) || minutes >= 900 ? nepalNowLocal : getPrevTradingDay(nepalNowLocal);
      const dateStr = dateToRequest.toISOString().slice(0, 10);

      fetchIntraday(selectedSymbol, dateStr).then((ok) => {
        if (!mounted && ok) return;
        // if backfill empty and we requested today, try previous trading day
        if (!ok && dateToRequest.toISOString().slice(0,10) === nepalNowLocal.toISOString().slice(0,10)) {
          const prev = getPrevTradingDay(nepalNowLocal);
          const prevStr = prev.toISOString().slice(0,10);
          fetchIntraday(selectedSymbol, prevStr).catch(() => { /* ignore */ });
        }
      }).catch(() => { /* ignore */ });
    }
    return () => { mounted = false; };
  }, [selectedSymbol, candlesBySymbol, fetchIntraday]);
  const chartCandles = useMemo(() => buildIntervalCandles(baseCandles, intervalSeconds), [baseCandles, intervalSeconds]);
  const rsiData = useMemo(() => calcRSI(chartCandles, 14), [chartCandles]);

  // Chart initialization - uses a cleanup-and-recreate pattern to handle
  // remounting (e.g., inside a modal that opens/closes)
  useEffect(() => {
    let resizeObserver: ResizeObserver | null = null;
    let syncRangeHandler: ((range: any) => void) | null = null;

    // Small delay to ensure the DOM containers are laid out and have dimensions
    const initTimer = window.setTimeout(() => {
      try {
        if (!wrapperRef.current || !mainChartContainerRef.current || !rsiChartContainerRef.current) {
          return;
        }

        // Clean up any existing chart instances first
        if (mainChartRef.current) {
          try { mainChartRef.current.remove(); } catch { /* ignore */ }
          mainChartRef.current = null;
          candleSeriesRef.current = null;
        }
        if (rsiChartRef.current) {
          try { rsiChartRef.current.remove(); } catch { /* ignore */ }
          rsiChartRef.current = null;
          rsiSeriesRef.current = null;
        }

        // Clear any leftover chart DOM content
        mainChartContainerRef.current.innerHTML = '';
        rsiChartContainerRef.current.innerHTML = '';

        const width = wrapperRef.current.clientWidth || 600;
        const commonLayout = {
          background: { type: ColorType.Solid as const, color: '#0b1220' },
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
        setChartReady(true);

        syncRangeHandler = (range: any) => {
          if (range && range.from != null && range.to != null) {
            try {
              rsiChart.timeScale().setVisibleRange(range);
            } catch { /* ignore sync errors */ }
          }
        };

        mainChart.timeScale().subscribeVisibleTimeRangeChange(syncRangeHandler);

        resizeObserver = new ResizeObserver(() => {
          const newWidth = wrapperRef.current?.clientWidth || width;
          try {
            mainChart.applyOptions({ width: newWidth });
            rsiChart.applyOptions({ width: newWidth });
          } catch { /* chart may already be removed */ }
        });

        resizeObserver.observe(wrapperRef.current);
      } catch (err) {
        console.error('Failed to initialize chart:', err);
      }
    }, 50); // 50ms delay to allow DOM layout

    return () => {
      window.clearTimeout(initTimer);

      // Disconnect the resize observer
      if (resizeObserver) {
        resizeObserver.disconnect();
        resizeObserver = null;
      }

      // Clean up charts on unmount using refs (always up-to-date)
      if (mainChartRef.current) {
        if (syncRangeHandler) {
          try { mainChartRef.current.timeScale().unsubscribeVisibleTimeRangeChange(syncRangeHandler); } catch { /* ignore */ }
        }
        try { mainChartRef.current.remove(); } catch { /* ignore */ }
        mainChartRef.current = null;
        candleSeriesRef.current = null;
      }
      if (rsiChartRef.current) {
        try { rsiChartRef.current.remove(); } catch { /* ignore */ }
        rsiChartRef.current = null;
        rsiSeriesRef.current = null;
      }
      setChartReady(false);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Update chart data whenever candles or RSI data changes
  useEffect(() => {
    if (!chartReady || !candleSeriesRef.current || !rsiSeriesRef.current) {
      return;
    }

    try {
      candleSeriesRef.current.setData(chartCandles);
      rsiSeriesRef.current.setData(rsiData);

      if (marketOpen) {
        mainChartRef.current?.timeScale().scrollToRealTime();
        rsiChartRef.current?.timeScale().scrollToRealTime();
      } else if (chartCandles.length > 0) {
        mainChartRef.current?.timeScale().fitContent();
        rsiChartRef.current?.timeScale().fitContent();
      }
    } catch (err) {
      console.error('Failed to update chart data:', err);
    }
  }, [chartReady, chartCandles, rsiData, marketOpen]);

  const connectionLabel =
    marketOpen
      ? connectionStatus === 'connected'
        ? 'Live'
        : connectionStatus === 'connecting'
          ? 'Connecting'
          : 'Offline'
      : 'Closed';

  const statusMessage = updatedAt
    ? `${marketOpen ? 'Updated' : 'Last updated'} ${new Date(updatedAt).toLocaleTimeString('en-US', { timeZone: 'Asia/Kathmandu' })}`
    : !marketOpen
      ? nextOpenMessage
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
        {!selectedSymbol && (
          <div className="chart-empty-state">
            <>
              <h3>Select a company to view the chart</h3>
              <p>The chart follows the live websocket stream and builds OHLC candles from incoming snapshots.</p>
            </>
          </div>
        )}
      </div>
    </section>
  );
};