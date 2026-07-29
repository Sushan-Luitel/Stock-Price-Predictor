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

export interface EmaPoint {
  time: number;
  value: number;
}

export interface MacdPoint {
  time: number;
  macd: number;
  signal: number;
  histogram: number;
}

export interface BollingerBandPoint {
  time: number;
  middle: number;
  upper: number;
  lower: number;
}

export interface VolumePoint {
  time: number;
  value: number;
  color: string;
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

function calcEMAValues(values: number[], period: number): number[] {
  if (values.length < period || period <= 0) {
    return [];
  }

  const emaValues: number[] = [];
  const multiplier = 2 / (period + 1);
  let seed = 0;

  for (let index = 0; index < period; index += 1) {
    seed += values[index];
  }

  let previous = seed / period;
  emaValues.push(previous);

  for (let index = period; index < values.length; index += 1) {
    const current = (values[index] - previous) * multiplier + previous;
    emaValues.push(current);
    previous = current;
  }

  return emaValues;
}

export function calcEMA(candles: CandlePoint[], period: number): EmaPoint[] {
  const closes = candles.map((candle) => candle.close);
  const emaValues = calcEMAValues(closes, period);

  return emaValues.map((value, index) => ({
    time: candles[index + period - 1].time,
    value,
  }));
}

export function calcMACD(candles: CandlePoint[], fastPeriod = 12, slowPeriod = 26, signalPeriod = 9): MacdPoint[] {
  const closes = candles.map((candle) => candle.close);
  const fastEma = calcEMAValues(closes, fastPeriod);
  const slowEma = calcEMAValues(closes, slowPeriod);

  if (!fastEma.length || !slowEma.length) {
    return [];
  }

  const slowStartIndex = slowPeriod - 1;
  const macdLine = slowEma.map((slowValue, offset) => {
    const index = slowStartIndex + offset;
    const fastValue = fastEma[index - (fastPeriod - 1)];
    return {
      time: candles[index].time,
      value: fastValue - slowValue,
    };
  });

  const signalValues = calcEMAValues(macdLine.map((point) => point.value), signalPeriod);
  const signalStartIndex = signalPeriod - 1;
  const combined: MacdPoint[] = [];

  for (let index = signalStartIndex; index < macdLine.length; index += 1) {
    const signalIndex = index - signalStartIndex;
    const macdValue = macdLine[index].value;
    const signalValue = signalValues[signalIndex];
    combined.push({
      time: macdLine[index].time,
      macd: macdValue,
      signal: signalValue,
      histogram: macdValue - signalValue,
    });
  }

  return combined;
}

export function calcBollingerBands(candles: CandlePoint[], period = 20, multiplier = 2): BollingerBandPoint[] {
  if (candles.length < period) {
    return [];
  }

  const bands: BollingerBandPoint[] = [];

  for (let index = period - 1; index < candles.length; index += 1) {
    const window = candles.slice(index - period + 1, index + 1);
    const closes = window.map((candle) => candle.close);
    const middle = closes.reduce((sum, close) => sum + close, 0) / period;
    const variance = closes.reduce((sum, close) => sum + ((close - middle) ** 2), 0) / period;
    const deviation = Math.sqrt(variance);

    bands.push({
      time: candles[index].time,
      middle,
      upper: middle + multiplier * deviation,
      lower: middle - multiplier * deviation,
    });
  }

  return bands;
}

export function buildVolumeSeries(candles: CandlePoint[]): VolumePoint[] {
  return candles.map((candle) => ({
    time: candle.time,
    value: candle.volume,
    color: candle.close >= candle.open ? 'rgba(16, 185, 129, 0.75)' : 'rgba(239, 68, 68, 0.75)',
  }));
}