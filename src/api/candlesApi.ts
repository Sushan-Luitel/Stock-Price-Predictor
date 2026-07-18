export interface DailyCandle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

interface CandleFetchOptions {
  preferIntraday?: boolean;
}

const mergeCandleLists = (historical: DailyCandle[], live: DailyCandle[]): DailyCandle[] => {
  const merged = new Map<number, DailyCandle>();

  for (const candle of historical) {
    merged.set(candle.time, candle);
  }

  for (const candle of live) {
    merged.set(candle.time, candle);
  }

  return Array.from(merged.values()).sort((left, right) => left.time - right.time);
};

const collapseToSingleLiveCandle = (candles: DailyCandle[]): DailyCandle[] => {
  if (candles.length === 0) {
    return [];
  }

  if (candles.length === 1) {
    return candles;
  }

  const first = candles[0];
  const last = candles[candles.length - 1];
  const high = candles.reduce((max, candle) => Math.max(max, candle.high), first.high);
  const low = candles.reduce((min, candle) => Math.min(min, candle.low), first.low);
  const volume = candles.reduce((sum, candle) => sum + candle.volume, 0);

  // Align the live candle to the day's midnight timestamp so it replaces the
  // historical daily candle (which uses 00:00 UTC / date-aligned timestamps).
  const dayStart = Math.floor(last.time / 86400) * 86400;
  return [{
    time: dayStart,
    open: first.open,
    high,
    low,
    close: last.close,
    volume,
  }];
};

const normalizeDailyCandle = (candle: unknown): DailyCandle | null => {
  if (!candle || typeof candle !== 'object') {
    return null;
  }

  const record = candle as Record<string, unknown>;
  const rawTime = record.time;
  const rawOpen = record.open;
  const rawHigh = record.high;
  const rawLow = record.low;
  const rawClose = record.close;
  const rawVolume = record.volume ?? 0;

  const open = Number(rawOpen);
  const high = Number(rawHigh);
  const low = Number(rawLow);
  const close = Number(rawClose);
  const volume = Number(rawVolume);

  let time = Number(rawTime);
  if (!Number.isFinite(time)) {
    const parsed = typeof rawTime === 'string' ? Date.parse(rawTime) : NaN;
    time = Number.isFinite(parsed) ? parsed / 1000 : NaN;
  }

  if (!Number.isFinite(time) || time <= 0 || !Number.isFinite(open) || !Number.isFinite(high) || !Number.isFinite(low) || !Number.isFinite(close) || !Number.isFinite(volume)) {
    return null;
  }

  const normalizedTime = Math.floor(time);
  return {
    time: normalizedTime,
    open,
    high,
    low,
    close,
    volume,
  };
};

const sanitizeCandleSeries = (candles: DailyCandle[]): DailyCandle[] => {
  const deduped = new Map<number, DailyCandle>();

  candles.forEach((candle) => {
    if (!Number.isFinite(candle.time) || candle.time <= 0) {
      return;
    }

    deduped.set(candle.time, candle);
  });

  return Array.from(deduped.values()).sort((left, right) => left.time - right.time);
};

export async function fetchCandles(symbol: string, options: CandleFetchOptions = {}): Promise<DailyCandle[]> {
  const preferIntraday = options.preferIntraday ?? false;
  const dailyUrl = `http://localhost:5000/api/daily-candles?symbol=${encodeURIComponent(symbol)}`;
  const intradayUrl = `http://localhost:3001/api/intraday/${encodeURIComponent(symbol)}`;

  let historical: DailyCandle[] = [];
  try {
    const res = await fetch(dailyUrl);
    if (res.ok) {
      const json = await res.json();
      const payload = Array.isArray(json?.data) ? json.data : Array.isArray(json) ? json : null;
      if (payload) {
        historical = sanitizeCandleSeries(
          payload
            .map(normalizeDailyCandle)
            .filter((candle): candle is DailyCandle => candle !== null),
        );
      }
    }
  } catch {
    historical = [];
  }

  if (!preferIntraday) {
    if (historical.length > 0) {
      return historical;
    }

    try {
      const res = await fetch(intradayUrl);
      if (!res.ok) {
        throw new Error('intraday unavailable');
      }

      const json = await res.json();
      const payload = Array.isArray(json?.data) ? json.data : Array.isArray(json) ? json : null;
      if (!payload) {
        throw new Error('intraday payload missing');
      }

      const intraday = sanitizeCandleSeries(
        payload
          .map(normalizeDailyCandle)
          .filter((candle): candle is DailyCandle => candle !== null),
      );

      return collapseToSingleLiveCandle(intraday);
    } catch {
      throw new Error(`Failed to fetch candles for ${symbol}`);
    }
  }

  let intraday: DailyCandle[] = [];
  try {
    const res = await fetch(intradayUrl);
    if (res.ok) {
      const json = await res.json();
      const payload = Array.isArray(json?.data) ? json.data : Array.isArray(json) ? json : null;
      if (payload) {
        intraday = sanitizeCandleSeries(
          payload
            .map(normalizeDailyCandle)
            .filter((candle): candle is DailyCandle => candle !== null),
        );
      }
    }
  } catch {
    intraday = [];
  }

  if (historical.length > 0 || intraday.length > 0) {
    if (intraday.length > 0) {
      const intradayCollapsed = collapseToSingleLiveCandle(intraday);
      const merged = mergeCandleLists(historical, intradayCollapsed);
      return merged;
    }
    const merged = mergeCandleLists(historical, intraday);
    return merged;
  }

  throw new Error(`Failed to fetch candles for ${symbol}`);
}

export async function fetchDailyCandles(symbol: string): Promise<DailyCandle[]> {
  return fetchCandles(symbol, { preferIntraday: false });
}

export async function fetchIntradayCandles(symbol: string): Promise<DailyCandle[]> {
  return fetchCandles(symbol, { preferIntraday: true });
}

export async function fetchSymbols(): Promise<string[]> {
  const res = await fetch('http://localhost:5000/api/symbols');
  if (!res.ok) {
    const errorPayload = await res.json().catch(() => null);
    throw new Error(errorPayload?.message ?? `Failed to fetch symbols: ${res.status}`);
  }
  const json = await res.json();
  if (json?.status !== 'success' || !Array.isArray(json?.data?.symbols)) {
    throw new Error('Invalid symbols response');
  }
  return json.data.symbols as string[];
}
