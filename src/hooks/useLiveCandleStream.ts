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
}

interface StreamMessage {
  type?: string;
  updatedAt?: string;
  data?: LiveStockSnapshot[];
}

type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'error';

const STREAM_URL = 'ws://localhost:8000/ws/stocks';
const BASE_CANDLE_SECONDS = 60;
const MAX_CANDLES_PER_SYMBOL = 600;

const getStockKey = (stock: LiveStockSnapshot): string => {
  return String(stock.symbol || stock.name || stock.companyName || '').trim();
};

const getStockPrice = (stock: LiveStockSnapshot): number | null => {
  const value = Number(stock.lastTradedPrice ?? stock.price);
  return Number.isFinite(value) ? value : null;
};

const getStockVolume = (stock: LiveStockSnapshot): number => {
  const value = Number(stock.tradedQuantity ?? stock.volume ?? 0);
  return Number.isFinite(value) ? value : 0;
};

const updateCandles = (
  existingCandles: CandlePoint[] | undefined,
  price: number,
  volume: number,
  timestampSeconds: number,
): CandlePoint[] => {
  const nextCandles = existingCandles ? [...existingCandles] : [];
  const bucketTime = Math.floor(timestampSeconds / BASE_CANDLE_SECONDS) * BASE_CANDLE_SECONDS;
  const lastCandle = nextCandles[nextCandles.length - 1];

  if (lastCandle && lastCandle.time === bucketTime) {
    lastCandle.high = Math.max(lastCandle.high, price);
    lastCandle.low = Math.min(lastCandle.low, price);
    lastCandle.close = price;
    lastCandle.volume += volume;
    nextCandles[nextCandles.length - 1] = { ...lastCandle };
  } else {
    nextCandles.push({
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

  useEffect(() => {
    let websocket: WebSocket | null = null;
    let isUnmounted = false;

    const connect = (): void => {
      setConnectionStatus('connecting');
      websocket = new WebSocket(STREAM_URL);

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
          setConnectionStatus('error');
        }
      };

      websocket.onclose = () => {
        if (isUnmounted) {
          return;
        }

        setConnectionStatus('disconnected');
        reconnectTimerRef.current = window.setTimeout(connect, 2000);
      };
    };

    connect();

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
  };
}