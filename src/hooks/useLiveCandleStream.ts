import { useEffect, useRef, useState } from 'react';
import type { CandlePoint } from '../lib/indicators';

interface LiveStockSnapshot {
  symbol?: string;
  name?: string;
  companyName?: string;
  price?: number;
  lastTradedPrice?: number;
  tradedQuantity?: number;
  volume?: number;
  openingPrice?: number;
  openPrice?: number;
  maxPrice?: number;
  highPrice?: number;
  high?: number;
  minPrice?: number;
  lowPrice?: number;
  low?: number;
  closingPrice?: number;
  previousClosing?: number;
  asOfDate?: string;
}

interface StreamMessage {
  type?: string;
  updatedAt?: string;
  data?: LiveStockSnapshot[];
}

type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'error';

const STREAM_URL = import.meta.env.VITE_LIVE_STREAM_URL || 'ws://localhost:8000/ws/stocks';
const BASE_CANDLE_SECONDS = 60;
const MAX_CANDLES_PER_SYMBOL = 600;

const getStockKey = (stock: LiveStockSnapshot): string => {
  return String(stock.symbol || stock.name || stock.companyName || '').trim();
};

const getStockPrice = (stock: LiveStockSnapshot): number | null => {
  const value = Number(stock.lastTradedPrice ?? stock.closingPrice ?? stock.price);
  return Number.isFinite(value) ? value : null;
};

const getStockVolume = (stock: LiveStockSnapshot): number => {
  const value = Number(stock.tradedQuantity ?? stock.volume ?? 0);
  return Number.isFinite(value) ? value : 0;
};

const getSnapshotCandle = (stock: LiveStockSnapshot, timestampSeconds: number): CandlePoint | null => {
  const open = Number(stock.openPrice ?? stock.openingPrice ?? stock.price ?? stock.lastTradedPrice);
  const high = Number(stock.highPrice ?? stock.maxPrice ?? stock.high ?? open);
  const low = Number(stock.lowPrice ?? stock.minPrice ?? stock.low ?? open);
  const close = Number(stock.closingPrice ?? stock.lastTradedPrice ?? stock.price ?? open);
  const volume = getStockVolume(stock);

  if (!Number.isFinite(open) || !Number.isFinite(high) || !Number.isFinite(low) || !Number.isFinite(close)) {
    return null;
  }

  return {
    time: Math.floor(timestampSeconds / BASE_CANDLE_SECONDS) * BASE_CANDLE_SECONDS,
    open,
    high: Math.max(open, high, low, close),
    low: Math.min(open, high, low, close),
    close,
    volume,
  };
};

const applySnapshotToCandle = (existingCandle: CandlePoint, snapshotCandle: CandlePoint, price: number, volume: number): CandlePoint => {
  return {
    time: existingCandle.time,
    open: existingCandle.open,
    high: Math.max(existingCandle.high, snapshotCandle.high, price),
    low: Math.min(existingCandle.low, snapshotCandle.low, price),
    close: snapshotCandle.close || price,
    volume: existingCandle.volume + volume,
  };
};

const updateCandles = (
  existingCandles: CandlePoint[] | undefined,
  price: number,
  volume: number,
  timestampSeconds: number,
  snapshotCandle?: CandlePoint | null,
): CandlePoint[] => {
  const nextCandles = existingCandles ? [...existingCandles] : [];
  const bucketTime = Math.floor(timestampSeconds / BASE_CANDLE_SECONDS) * BASE_CANDLE_SECONDS;
  const lastCandle = nextCandles[nextCandles.length - 1];

  if (lastCandle && lastCandle.time === bucketTime) {
    nextCandles[nextCandles.length - 1] = snapshotCandle
      ? applySnapshotToCandle(lastCandle, snapshotCandle, price, volume)
      : {
          ...lastCandle,
          high: Math.max(lastCandle.high, price),
          low: Math.min(lastCandle.low, price),
          close: price,
          volume: lastCandle.volume + volume,
        };
  } else {
    nextCandles.push(snapshotCandle ?? {
      time: bucketTime,
      open: price,
      high: price,
      low: price,
      close: price,
      volume,
    });
  }

  if (nextCandles.length > MAX_CANDLES_PER_SYMBOL) {
    nextCandles.splice(0, nextCandles.length - MAX_CANDLES_PER_SYMBOL);
  }

  return nextCandles;
};

export function useLiveCandleStream() {
  const [latestStocks, setLatestStocks] = useState<LiveStockSnapshot[]>([]);
  const [candlesBySymbol, setCandlesBySymbol] = useState<Record<string, CandlePoint[]>>({});
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('connecting');
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);

  const fetchTodayPriceSnapshot = async (): Promise<void> => {
    try {
      const response = await fetch('http://localhost:3001/api/today-price');
      if (!response.ok) {
        return;
      }

      const payload = await response.json();
      if (!Array.isArray(payload?.data)) {
        return;
      }

      const timestampSeconds = Math.floor(Date.now() / 1000);
      setLatestStocks(payload.data);
      setUpdatedAt(new Date(timestampSeconds * 1000).toISOString());

      setCandlesBySymbol((currentCandles) => {
        const nextCandles = { ...currentCandles };

        payload.data.forEach((stock) => {
          const symbol = getStockKey(stock);
          const price = getStockPrice(stock);
          if (!symbol || price == null) {
            return;
          }

          const volume = getStockVolume(stock);
          const asOfDate = typeof stock.asOfDate === 'string' ? Date.parse(stock.asOfDate) : NaN;
          const effectiveTimestamp = Number.isFinite(asOfDate) ? Math.floor(asOfDate / 1000) : timestampSeconds;
          const snapshotCandle = getSnapshotCandle(stock, effectiveTimestamp);

          nextCandles[symbol] = updateCandles(nextCandles[symbol], price, volume, effectiveTimestamp, snapshotCandle);
        });

        return nextCandles;
      });
    } catch (error) {
      console.error('Error fetching fallback candle snapshot:', error);
    }
  };

    const fetchIntraday = async (symbol: string, date?: string): Promise<boolean> => {
      if (!symbol) return false;
      try {
        const url = date
          ? `http://localhost:3001/api/intraday/${encodeURIComponent(symbol)}?date=${encodeURIComponent(date)}`
          : `http://localhost:3001/api/intraday/${encodeURIComponent(symbol)}`;
        const resp = await fetch(url);
        if (!resp.ok) return false;
        const payload = await resp.json();
        if (!Array.isArray(payload?.data)) return false;

        const arr = payload.data.map((c: any) => ({
          time: Number(c.time),
          open: Number(c.open),
          high: Number(c.high),
          low: Number(c.low),
          close: Number(c.close),
          volume: Number(c.volume || 0),
        }));

        setCandlesBySymbol((current) => ({
          ...current,
          [symbol]: arr,
        }));

        return arr.length > 0;
      } catch (err) {
        console.error('fetchIntraday error', err);
        return false;
      }
    };

  useEffect(() => {
    let websocket: WebSocket | null = null;
    let isUnmounted = false;

    const connect = (): void => {
      setConnectionStatus('connecting');

      try {
        websocket = new WebSocket(STREAM_URL);
      } catch {
        if (!isUnmounted) {
          setConnectionStatus('disconnected');
          fetchTodayPriceSnapshot();
          reconnectTimerRef.current = window.setTimeout(connect, 2000);
        }
        return;
      }

      websocket.onopen = () => {
        if (!isUnmounted) {
          setConnectionStatus('connected');
        }
      };

      websocket.onmessage = (event: MessageEvent<string>) => {
        try {
          const payload = JSON.parse(event.data) as StreamMessage;
          if (payload.type !== 'stocks' || !Array.isArray(payload.data)) {
            return;
          }

          const timestampSeconds = payload.updatedAt ? Math.floor(Date.parse(payload.updatedAt) / 1000) : Math.floor(Date.now() / 1000);
          const normalizedTimestamp = Number.isFinite(timestampSeconds) ? timestampSeconds : Math.floor(Date.now() / 1000);

          setLatestStocks(payload.data);
          setUpdatedAt(payload.updatedAt || new Date(normalizedTimestamp * 1000).toISOString());

          setCandlesBySymbol((currentCandles) => {
            const nextCandles = { ...currentCandles };

            payload.data.forEach((stock) => {
              const symbol = getStockKey(stock);
              const price = getStockPrice(stock);

              if (!symbol || price == null) {
                return;
              }

              const volume = getStockVolume(stock);
              nextCandles[symbol] = updateCandles(nextCandles[symbol], price, volume, normalizedTimestamp);
            });

            return nextCandles;
          });
        } catch (error) {
          console.error('Error parsing live stock stream message:', error);
        }
      };

      websocket.onerror = () => {
        if (!isUnmounted) {
          setConnectionStatus('disconnected');
          fetchTodayPriceSnapshot();
        }
      };

      websocket.onclose = () => {
        if (isUnmounted) {
          return;
        }

        setConnectionStatus('disconnected');
        fetchTodayPriceSnapshot();
        reconnectTimerRef.current = window.setTimeout(connect, 2000);
      };
    };

    connect();
    fetchTodayPriceSnapshot();

    return () => {
      isUnmounted = true;
      if (reconnectTimerRef.current) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      websocket?.close();
    };
  }, []);

  return {
    latestStocks,
    candlesBySymbol,
    connectionStatus,
    updatedAt,
    fetchIntraday,
  };
}