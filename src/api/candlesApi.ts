export interface DailyCandle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export async function fetchDailyCandles(symbol: string): Promise<DailyCandle[]> {
  const res = await fetch(`http://localhost:5000/api/daily-candles?symbol=${encodeURIComponent(symbol)}`);
  if (!res.ok) {
    const errorPayload = await res.json().catch(() => null);
    throw new Error(errorPayload?.message ?? `Failed to fetch daily candles: ${res.status}`);
  }
  const json = await res.json();
  if (json?.status !== 'success' || !Array.isArray(json?.data)) {
    throw new Error('Invalid daily candles response');
  }
  return json.data as DailyCandle[];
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
