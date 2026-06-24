export interface CandlePoint {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface RsiPoint {
  time: number;
  value: number;
}

export function buildIntervalCandles(candles: CandlePoint[], intervalSeconds: number): CandlePoint[] {
  if (!candles.length) {
    return [];
  }

  const grouped = new Map<number, CandlePoint>();

  candles.forEach((candle) => {
    const bucketTime = Math.floor(candle.time / intervalSeconds) * intervalSeconds;
    const existing = grouped.get(bucketTime);

    if (!existing) {
      grouped.set(bucketTime, { ...candle, time: bucketTime });
      return;
    }

    existing.high = Math.max(existing.high, candle.high);
    existing.low = Math.min(existing.low, candle.low);
    existing.close = candle.close;
    existing.volume += candle.volume;
  });

  return Array.from(grouped.values()).sort((left, right) => left.time - right.time);
}

export function calcRSI(candles: CandlePoint[], period = 14): RsiPoint[] {
  if (candles.length <= period) {
    return [];
  }

  const closes = candles.map((candle) => candle.close);
  const points: RsiPoint[] = [];
  let gains = 0;
  let losses = 0;

  for (let index = 1; index <= period; index += 1) {
    const difference = closes[index] - closes[index - 1];
    gains += Math.max(difference, 0);
    losses += Math.max(-difference, 0);
  }

  let averageGain = gains / period;
  let averageLoss = losses / period;

  const firstRsi = averageLoss === 0 ? 100 : 100 - 100 / (1 + averageGain / averageLoss);
  points.push({ time: candles[period].time, value: firstRsi });

  for (let index = period + 1; index < closes.length; index += 1) {
    const difference = closes[index] - closes[index - 1];
    averageGain = (averageGain * (period - 1) + Math.max(difference, 0)) / period;
    averageLoss = (averageLoss * (period - 1) + Math.max(-difference, 0)) / period;

    const rs = averageLoss === 0 ? 100 : averageGain / averageLoss;
    points.push({ time: candles[index].time, value: 100 - 100 / (1 + rs) });
  }

  return points;
}