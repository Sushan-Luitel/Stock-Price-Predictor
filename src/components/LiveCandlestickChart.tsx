import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CandlestickSeries, ColorType, HistogramSeries, LineSeries, createChart } from 'lightweight-charts';
import { fetchCandles, DailyCandle } from '../api/candlesApi';
import { buildIntervalCandles, buildVolumeSeries, calcBollingerBands, calcEMA, calcMACD, calcRSI, CandlePoint } from '../lib/indicators';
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

type IndicatorMode = 'rsi' | 'trend' | 'momentum' | 'volatility';

const indicatorOptions: Array<{ value: IndicatorMode; label: string; description: string }> = [
  { value: 'rsi', label: 'RSI', description: 'Momentum oscillator with overbought and oversold zones.' },
  { value: 'trend', label: 'Trend Following', description: 'EMA 20/50 with MACD confirmation.' },
  { value: 'momentum', label: 'Momentum & Reversal', description: 'RSI plus volume confirmation.' },
  { value: 'volatility', label: 'Volatility', description: 'Bollinger Bands on price with volume context.' },
];

const indicatorModeLabel: Record<IndicatorMode, string> = {
  rsi: 'RSI',
  trend: 'EMA + MACD',
  momentum: 'RSI + Volume',
  volatility: 'Bollinger Bands',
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

export const LiveCandlestickChart: React.FC<Props> = ({ selectedSymbol, onSymbolChange, showControls = true }) => {
  const [intervalSeconds, setIntervalSeconds] = useState<number>(60);
  const [indicatorMode, setIndicatorMode] = useState<IndicatorMode>('rsi');
  const [nepalNow, setNepalNow] = useState<Date>(() => getNepalNow());
  const [chartReady, setChartReady] = useState(false);
  const [dailyCandles, setDailyCandles] = useState<DailyCandle[]>([]);
  const [loadingCandles, setLoadingCandles] = useState<boolean>(false);
  const [candlesError, setCandlesError] = useState<string | null>(null);

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const mainChartContainerRef = useRef<HTMLDivElement | null>(null);
  const indicatorChartContainerRef = useRef<HTMLDivElement | null>(null);
  const secondaryChartContainerRef = useRef<HTMLDivElement | null>(null);
  const mainChartRef = useRef<any>(null);
  const indicatorChartRef = useRef<any>(null);
  const secondaryChartRef = useRef<any>(null);
  const candleSeriesRef = useRef<any>(null);
  const ema20SeriesRef = useRef<any>(null);
  const ema50SeriesRef = useRef<any>(null);
  const bollingerUpperSeriesRef = useRef<any>(null);
  const bollingerMiddleSeriesRef = useRef<any>(null);
  const bollingerLowerSeriesRef = useRef<any>(null);
  const primaryLineSeriesRef = useRef<any>(null);
  const secondaryLineSeriesRef = useRef<any>(null);
  const primaryHistogramSeriesRef = useRef<any>(null);
  const secondaryHistogramSeriesRef = useRef<any>(null);

  const marketOpen = useMemo(() => isMarketOpen(nepalNow), [nepalNow]);

  useEffect(() => {
    const timer = window.setInterval(() => setNepalNow(getNepalNow()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  const symbolOptions: string[] = [];
  const baseCandles = selectedSymbol ? dailyCandles : [];

  useEffect(() => {
    if (!selectedSymbol) {
      setDailyCandles([]);
      setCandlesError(null);
      return;
    }

    let isMounted = true;

    const loadHistory = async () => {
      setLoadingCandles(true);
      setCandlesError(null);
      try {
        const preferIntraday = marketOpen;
        const result = await fetchCandles(selectedSymbol, { preferIntraday });
        if (!isMounted) return;
        setDailyCandles(result);
      } catch (err) {
        if (!isMounted) return;
        setDailyCandles([]);
        setCandlesError((err as Error).message || `Failed to load history for ${selectedSymbol}`);
      } finally {
        if (isMounted) {
          setLoadingCandles(false);
        }
      }
    };

    loadHistory();

    if (marketOpen) {
      const timer = window.setInterval(() => {
        void loadHistory();
      }, 60 * 1000);

      return () => {
        isMounted = false;
        window.clearInterval(timer);
      };
    }

    return () => {
      isMounted = false;
    };
  }, [selectedSymbol, marketOpen]);

  const chartCandles = useMemo(() => {
    const normalized = (baseCandles || [])
      .map((candle) => ({
        ...candle,
        time: Math.max(1, Math.floor(candle.time)),
        open: Number(candle.open),
        high: Number(candle.high),
        low: Number(candle.low),
        close: Number(candle.close),
        volume: Number(candle.volume || 0),
      }))
      .filter((candle) => Number.isFinite(candle.time) && Number.isFinite(candle.open) && Number.isFinite(candle.high) && Number.isFinite(candle.low) && Number.isFinite(candle.close));

    return buildIntervalCandles(normalized, intervalSeconds);
  }, [baseCandles, intervalSeconds]);
  const rsiData = useMemo(() => calcRSI(chartCandles, 14), [chartCandles]);
  const ema20Data = useMemo(() => calcEMA(chartCandles, 20), [chartCandles]);
  const ema50Data = useMemo(() => calcEMA(chartCandles, 50), [chartCandles]);
  const macdData = useMemo(() => calcMACD(chartCandles), [chartCandles]);
  const bollingerData = useMemo(() => calcBollingerBands(chartCandles, 20, 2), [chartCandles]);
  const volumeData = useMemo(() => buildVolumeSeries(chartCandles), [chartCandles]);

  useEffect(() => {
    let resizeObserver: ResizeObserver | null = null;
    let syncRangeHandler: ((range: any) => void) | null = null;

    const initTimer = window.setTimeout(() => {
      try {
        if (!wrapperRef.current || !mainChartContainerRef.current || !indicatorChartContainerRef.current) {
          return;
        }

        if (mainChartRef.current) {
          try { mainChartRef.current.remove(); } catch { /* ignore */ }
          mainChartRef.current = null;
        }
        if (indicatorChartRef.current) {
          try { indicatorChartRef.current.remove(); } catch { /* ignore */ }
          indicatorChartRef.current = null;
        }
        if (secondaryChartRef.current) {
          try { secondaryChartRef.current.remove(); } catch { /* ignore */ }
          secondaryChartRef.current = null;
        }

        candleSeriesRef.current = null;
        ema20SeriesRef.current = null;
        ema50SeriesRef.current = null;
        bollingerUpperSeriesRef.current = null;
        bollingerMiddleSeriesRef.current = null;
        bollingerLowerSeriesRef.current = null;
        primaryLineSeriesRef.current = null;
        secondaryLineSeriesRef.current = null;
        primaryHistogramSeriesRef.current = null;
        secondaryHistogramSeriesRef.current = null;

        mainChartContainerRef.current.innerHTML = '';
        indicatorChartContainerRef.current.innerHTML = '';
        if (secondaryChartContainerRef.current) {
          secondaryChartContainerRef.current.innerHTML = '';
        }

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
          height: indicatorMode === 'momentum' ? 320 : 360,
          layout: commonLayout,
          grid: commonGrid,
          rightPriceScale: { borderVisible: false },
          timeScale: { borderVisible: false, timeVisible: true, secondsVisible: false },
          crosshair: {
            vertLine: { color: 'rgba(148, 163, 184, 0.28)', width: 1 },
            horzLine: { color: 'rgba(148, 163, 184, 0.28)', width: 1 },
          },
        });

        const indicatorChart = createChart(indicatorChartContainerRef.current, {
          width,
          height: indicatorMode === 'momentum' ? 170 : 180,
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

        let secondaryChart: any = null;
        if (indicatorMode === 'momentum' && secondaryChartContainerRef.current) {
          secondaryChart = createChart(secondaryChartContainerRef.current, {
            width,
            height: 140,
            layout: commonLayout,
            grid: commonGrid,
            rightPriceScale: { borderVisible: false, scaleMargins: { top: 0.2, bottom: 0.1 } },
            timeScale: { borderVisible: false, timeVisible: true, secondsVisible: false },
            crosshair: {
              vertLine: { color: 'rgba(148, 163, 184, 0.28)', width: 1 },
              horzLine: { color: 'rgba(148, 163, 184, 0.28)', width: 1 },
            },
          });
        }

        candleSeriesRef.current = mainChart.addSeries(CandlestickSeries, {
          upColor: '#10b981',
          downColor: '#ef4444',
          borderUpColor: '#10b981',
          borderDownColor: '#ef4444',
          wickUpColor: '#10b981',
          wickDownColor: '#ef4444',
        });

        if (indicatorMode === 'trend') {
          ema20SeriesRef.current = mainChart.addSeries(LineSeries, { color: '#f59e0b', lineWidth: 2 });
          ema50SeriesRef.current = mainChart.addSeries(LineSeries, { color: '#60a5fa', lineWidth: 2 });

          primaryLineSeriesRef.current = indicatorChart.addSeries(LineSeries, { color: '#8b5cf6', lineWidth: 2 });
          secondaryLineSeriesRef.current = indicatorChart.addSeries(LineSeries, { color: '#f59e0b', lineWidth: 2 });
          primaryHistogramSeriesRef.current = indicatorChart.addSeries(HistogramSeries, {
            priceFormat: { type: 'volume' },
            priceScaleId: '',
          });
        } else if (indicatorMode === 'volatility') {
          bollingerUpperSeriesRef.current = mainChart.addSeries(LineSeries, { color: 'rgba(96, 165, 250, 0.9)', lineWidth: 1 });
          bollingerMiddleSeriesRef.current = mainChart.addSeries(LineSeries, { color: 'rgba(148, 163, 184, 0.9)', lineWidth: 1 });
          bollingerLowerSeriesRef.current = mainChart.addSeries(LineSeries, { color: 'rgba(96, 165, 250, 0.9)', lineWidth: 1 });

          primaryHistogramSeriesRef.current = indicatorChart.addSeries(HistogramSeries, {
            priceFormat: { type: 'volume' },
            priceScaleId: '',
          });
        } else {
          primaryLineSeriesRef.current = indicatorChart.addSeries(LineSeries, { color: '#60a5fa', lineWidth: 2 });
          primaryLineSeriesRef.current.createPriceLine({
            price: 70,
            color: '#fb7185',
            lineWidth: 1,
            lineStyle: 2,
            axisLabelVisible: true,
            title: 'RSI 70',
          });
          primaryLineSeriesRef.current.createPriceLine({
            price: 30,
            color: '#34d399',
            lineWidth: 1,
            lineStyle: 2,
            axisLabelVisible: true,
            title: 'RSI 30',
          });

          if (indicatorMode === 'momentum' && secondaryChart) {
            secondaryHistogramSeriesRef.current = secondaryChart.addSeries(HistogramSeries, {
              priceFormat: { type: 'volume' },
              priceScaleId: '',
            });
          }
        }

        mainChartRef.current = mainChart;
        indicatorChartRef.current = indicatorChart;
        secondaryChartRef.current = secondaryChart;
        setChartReady(true);

        syncRangeHandler = (range: any) => {
          if (range && range.from != null && range.to != null) {
            try {
              indicatorChart.timeScale().setVisibleRange(range);
            } catch { /* ignore sync errors */ }
            if (secondaryChart) {
              try {
                secondaryChart.timeScale().setVisibleRange(range);
              } catch { /* ignore sync errors */ }
            }
          }
        };

        mainChart.timeScale().subscribeVisibleTimeRangeChange(syncRangeHandler);

        resizeObserver = new ResizeObserver(() => {
          const newWidth = wrapperRef.current?.clientWidth || width;
          try {
            mainChart.applyOptions({ width: newWidth });
            indicatorChart.applyOptions({ width: newWidth });
            if (secondaryChart) {
              secondaryChart.applyOptions({ width: newWidth });
            }
          } catch { /* chart may already be removed */ }
        });

        resizeObserver.observe(wrapperRef.current);
      } catch (err) {
        console.error('Failed to initialize chart:', err);
      }
    }, 50);

    return () => {
      window.clearTimeout(initTimer);

      if (resizeObserver) {
        resizeObserver.disconnect();
        resizeObserver = null;
      }

      if (mainChartRef.current) {
        if (syncRangeHandler) {
          try { mainChartRef.current.timeScale().unsubscribeVisibleTimeRangeChange(syncRangeHandler); } catch { /* ignore */ }
        }
        try { mainChartRef.current.remove(); } catch { /* ignore */ }
        mainChartRef.current = null;
      }
      if (indicatorChartRef.current) {
        try { indicatorChartRef.current.remove(); } catch { /* ignore */ }
        indicatorChartRef.current = null;
      }
      if (secondaryChartRef.current) {
        try { secondaryChartRef.current.remove(); } catch { /* ignore */ }
        secondaryChartRef.current = null;
      }

      candleSeriesRef.current = null;
      ema20SeriesRef.current = null;
      ema50SeriesRef.current = null;
      bollingerUpperSeriesRef.current = null;
      bollingerMiddleSeriesRef.current = null;
      bollingerLowerSeriesRef.current = null;
      primaryLineSeriesRef.current = null;
      secondaryLineSeriesRef.current = null;
      primaryHistogramSeriesRef.current = null;
      secondaryHistogramSeriesRef.current = null;
      setChartReady(false);
    };
  }, [indicatorMode]);

  useEffect(() => {
    if (!chartReady || !candleSeriesRef.current || !indicatorChartRef.current) {
      return;
    }

    try {
      const safeChartCandles = chartCandles.map((candle) => ({
        time: candle.time,
        open: Number(candle.open),
        high: Number(candle.high),
        low: Number(candle.low),
        close: Number(candle.close),
        volume: Number(candle.volume || 0),
      }));

      candleSeriesRef.current.setData(safeChartCandles);

      if (indicatorMode === 'trend') {
        ema20SeriesRef.current?.setData(ema20Data);
        ema50SeriesRef.current?.setData(ema50Data);
        primaryLineSeriesRef.current?.setData(macdData.map((point) => ({ time: point.time, value: point.macd })));
        secondaryLineSeriesRef.current?.setData(macdData.map((point) => ({ time: point.time, value: point.signal })));
        primaryHistogramSeriesRef.current?.setData(macdData.map((point) => ({
          time: point.time,
          value: point.histogram,
          color: point.histogram >= 0 ? 'rgba(16, 185, 129, 0.75)' : 'rgba(239, 68, 68, 0.75)',
        })));
      } else if (indicatorMode === 'volatility') {
        bollingerUpperSeriesRef.current?.setData(bollingerData.map((point) => ({ time: point.time, value: point.upper })));
        bollingerMiddleSeriesRef.current?.setData(bollingerData.map((point) => ({ time: point.time, value: point.middle })));
        bollingerLowerSeriesRef.current?.setData(bollingerData.map((point) => ({ time: point.time, value: point.lower })));
        primaryHistogramSeriesRef.current?.setData(volumeData);
      } else {
        primaryLineSeriesRef.current?.setData(rsiData);
        if (indicatorMode === 'momentum') {
          secondaryHistogramSeriesRef.current?.setData(volumeData);
        }
      }

      if (chartCandles.length > 0) {
        mainChartRef.current?.timeScale().fitContent();
        indicatorChartRef.current?.timeScale().fitContent();
        if (secondaryChartRef.current) {
          secondaryChartRef.current.timeScale().fitContent();
        }
      }
    } catch (err) {
      console.error('Failed to update chart data:', err);
    }
  }, [chartReady, chartCandles, rsiData, ema20Data, ema50Data, macdData, bollingerData, volumeData, indicatorMode]);

const connectionLabel = selectedSymbol ? (marketOpen ? 'Live Market' : 'Historical') : 'No symbol selected';
  const statusMessage = selectedSymbol
    ? loadingCandles
      ? marketOpen
        ? 'Loading live intraday candles...'
        : 'Loading historical daily candles...'
      : candlesError
        ? candlesError
        : chartCandles.length > 0
          ? `Showing ${marketOpen ? 'live intraday' : 'historical daily'} ${indicatorModeLabel[indicatorMode]} for ${selectedSymbol}`
          : 'No candle history available for this symbol.'
    : 'Select a company to load daily history.';

  return (
    <section className="live-chart-section">
      <div className="section-header">
        <h2>Historical Daily Candle Chart</h2>
        <span className="section-badge">{indicatorModeLabel[indicatorMode]}</span>
      </div>

      <div className="live-chart-toolbar">
        {showControls ? (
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
        ) : null}

        {showControls ? (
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
        ) : null}
      </div>

      <div className="indicator-switcher" role="group" aria-label="Indicator preset">
        <label htmlFor="indicator-select">Indicator</label>
        <select
          id="indicator-select"
          className="indicator-select"
          value={indicatorMode}
          onChange={(event) => setIndicatorMode(event.target.value as IndicatorMode)}
        >
          {indicatorOptions.map((option) => (
            <option key={option.value} value={option.value} title={option.description}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div className="live-chart-meta">
        <span>{selectedSymbol || 'No company selected'}</span>
        <span>{statusMessage}</span>
      </div>

      <div className="chart-shell" ref={wrapperRef}>
        <div className="chart-panel chart-main" ref={mainChartContainerRef}></div>
        <div className="chart-panel chart-indicator" ref={indicatorChartContainerRef}></div>
        {indicatorMode === 'momentum' && <div className="chart-panel chart-secondary" ref={secondaryChartContainerRef}></div>}
        {!selectedSymbol && (
          <div className="chart-empty-state">
            <>
              <h3>Select a company to view the chart</h3>
              <p>The chart displays historical daily candles from your backfilled dataset.</p>
            </>
          </div>
        )}
      </div>
    </section>
  );
};
