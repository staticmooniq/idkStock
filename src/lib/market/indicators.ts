export interface CandleInput {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface LinePoint {
  time: number;
  value: number;
}

export interface MacdPoint {
  time: number;
  macd: number;
  signal: number;
  histogram: number;
}

export const INDICATOR_EXPLAINERS = {
  SMA: {
    plainLabel: "Smooth average price",
    formalTerm: "Simple Moving Average (SMA 20)",
    explanation:
      "Averages the last 20 closing prices so daily noise fades away and you can spot the overall direction more calmly.",
  },
  EMA: {
    plainLabel: "Fast trend line",
    formalTerm: "Exponential Moving Average (EMA 12)",
    explanation:
      "Works like the smooth average, but gives extra weight to the latest days so it reacts faster when prices shift direction.",
  },
  RSI: {
    plainLabel: "Hot or cold meter",
    formalTerm: "Relative Strength Index (RSI 14)",
    explanation:
      "Scores recent buying vs selling pressure from 0 to 100. Above 70 can mean things ran up fast; below 30 can mean heavy recent selling.",
  },
  MACD: {
    plainLabel: "Trend speed shift",
    formalTerm: "MACD (12, 26, 9)",
    explanation:
      "Compares a fast average against a slower average to hint when upward or downward momentum is speeding up or cooling down.",
  },
  VOLUME: {
    plainLabel: "Trading activity",
    formalTerm: "Volume",
    explanation:
      "Counts how many shares changed hands during each bar. Big price moves with high activity usually carry more conviction.",
  },
  BB: {
    plainLabel: "Price stretch bands",
    formalTerm: "Bollinger Bands (20, 2)",
    explanation:
      "Draws upper and lower bands around the 20-day average. Prices near the top band are stretched high; near the bottom are stretched low.",
  },
  VWAP: {
    plainLabel: "Volume-weighted fair price",
    formalTerm: "VWAP",
    explanation:
      "The average price weighted by how many shares traded at each level. Institutions often watch whether price is above or below VWAP.",
  },
  SUPERTREND: {
    plainLabel: "Trend direction line",
    formalTerm: "Supertrend (10, 3)",
    explanation:
      "Popular on Groww and TradingView: turns green below price during uptrends and red above price during downtrends.",
  },
  ATR: {
    plainLabel: "Daily swing size",
    formalTerm: "Average True Range (ATR 14)",
    explanation:
      "Measures how much a stock typically moves up or down in a single session — useful for setting sensible safety exits.",
  },
} as const;

export function calcSMA(candles: CandleInput[], period = 20): LinePoint[] {
  if (candles.length < period) return [];
  const out: LinePoint[] = [];
  let sum = 0;
  for (let i = 0; i < candles.length; i++) {
    sum += candles[i]!.close;
    if (i >= period) {
      sum -= candles[i - period]!.close;
    }
    if (i >= period - 1) {
      out.push({
        time: candles[i]!.time,
        value: Number((sum / period).toFixed(2)),
      });
    }
  }
  return out;
}

export function calcEMA(candles: CandleInput[], period = 12): LinePoint[] {
  if (candles.length < period) return [];
  const k = 2 / (period + 1);
  let ema = candles.slice(0, period).reduce((acc, c) => acc + c.close, 0) / period;
  const out: LinePoint[] = [{ time: candles[period - 1]!.time, value: Number(ema.toFixed(2)) }];

  for (let i = period; i < candles.length; i++) {
    ema = candles[i]!.close * k + ema * (1 - k);
    out.push({ time: candles[i]!.time, value: Number(ema.toFixed(2)) });
  }
  return out;
}

export function calcRSI(candles: CandleInput[], period = 14): LinePoint[] {
  if (candles.length <= period) return [];
  let gains = 0;
  let losses = 0;
  for (let i = 1; i <= period; i++) {
    const diff = candles[i]!.close - candles[i - 1]!.close;
    if (diff >= 0) gains += diff;
    else losses -= diff;
  }

  let avgGain = gains / period;
  let avgLoss = losses / period;
  const out: LinePoint[] = [];

  const firstRs = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  out.push({ time: candles[period]!.time, value: Number(firstRs.toFixed(2)) });

  for (let i = period + 1; i < candles.length; i++) {
    const diff = candles[i]!.close - candles[i - 1]!.close;
    const gain = diff > 0 ? diff : 0;
    const loss = diff < 0 ? -diff : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
    const rsi = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
    out.push({ time: candles[i]!.time, value: Number(rsi.toFixed(2)) });
  }
  return out;
}

export function calcMACD(
  candles: CandleInput[],
  fast = 12,
  slow = 26,
  signalPeriod = 9
): MacdPoint[] {
  const fastSeries = calcEMA(candles, fast);
  const slowSeries = calcEMA(candles, slow);
  if (slowSeries.length === 0) return [];

  const fastMap = new Map(fastSeries.map((p) => [p.time, p.value]));
  const macdLine: LinePoint[] = [];
  for (const s of slowSeries) {
    const f = fastMap.get(s.time);
    if (f !== undefined) {
      macdLine.push({ time: s.time, value: Number((f - s.value).toFixed(3)) });
    }
  }
  if (macdLine.length < signalPeriod) return [];

  const k = 2 / (signalPeriod + 1);
  let signal = macdLine.slice(0, signalPeriod).reduce((acc, p) => acc + p.value, 0) / signalPeriod;
  const out: MacdPoint[] = [
    {
      time: macdLine[signalPeriod - 1]!.time,
      macd: macdLine[signalPeriod - 1]!.value,
      signal: Number(signal.toFixed(3)),
      histogram: Number((macdLine[signalPeriod - 1]!.value - signal).toFixed(3)),
    },
  ];

  for (let i = signalPeriod; i < macdLine.length; i++) {
    const m = macdLine[i]!;
    signal = m.value * k + signal * (1 - k);
    out.push({
      time: m.time,
      macd: m.value,
      signal: Number(signal.toFixed(3)),
      histogram: Number((m.value - signal).toFixed(3)),
    });
  }
  return out;
}


export interface BollingerPoint {
  time: number;
  upper: number;
  middle: number;
  lower: number;
}

export interface SupertrendPoint {
  time: number;
  value: number;
  direction: 1 | -1; // 1 = bullish (green), -1 = bearish (red)
}

export function calcBollingerBands(
  candles: CandleInput[],
  period = 20,
  mult = 2
): BollingerPoint[] {
  if (candles.length < period) return [];
  const out: BollingerPoint[] = [];
  for (let i = period - 1; i < candles.length; i++) {
    let sum = 0;
    for (let j = i - period + 1; j <= i; j++) {
      sum += candles[j]!.close;
    }
    const mean = sum / period;
    let sq = 0;
    for (let j = i - period + 1; j <= i; j++) {
      const diff = candles[j]!.close - mean;
      sq += diff * diff;
    }
    const std = Math.sqrt(sq / period);
    out.push({
      time: candles[i]!.time,
      upper: Number((mean + mult * std).toFixed(2)),
      middle: Number(mean.toFixed(2)),
      lower: Number((mean - mult * std).toFixed(2)),
    });
  }
  return out;
}

export function calcVWAP(candles: CandleInput[]): LinePoint[] {
  if (candles.length === 0) return [];
  const out: LinePoint[] = [];
  let cumPV = 0;
  let cumV = 0;
  for (const c of candles) {
    const typical = (c.high + c.low + c.close) / 3;
    const vol = Math.max(1, c.volume);
    cumPV += typical * vol;
    cumV += vol;
    out.push({
      time: c.time,
      value: Number((cumPV / cumV).toFixed(2)),
    });
  }
  return out;
}

export function calcATR(candles: CandleInput[], period = 14): LinePoint[] {
  if (candles.length <= period) return [];
  const trs: number[] = [];
  for (let i = 1; i < candles.length; i++) {
    const cur = candles[i]!;
    const prev = candles[i - 1]!;
    const tr = Math.max(
      cur.high - cur.low,
      Math.abs(cur.high - prev.close),
      Math.abs(cur.low - prev.close)
    );
    trs.push(tr);
  }
  const out: LinePoint[] = [];
  let atr = trs.slice(0, period).reduce((a, b) => a + b, 0) / period;
  out.push({ time: candles[period]!.time, value: Number(atr.toFixed(2)) });
  for (let i = period; i < trs.length; i++) {
    atr = (atr * (period - 1) + trs[i]!) / period;
    out.push({ time: candles[i + 1]!.time, value: Number(atr.toFixed(2)) });
  }
  return out;
}

export function calcSupertrend(
  candles: CandleInput[],
  period = 10,
  mult = 3
): SupertrendPoint[] {
  const atrSeries = calcATR(candles, period);
  if (atrSeries.length === 0) return [];

  const atrMap = new Map<number, number>();
  for (const p of atrSeries) atrMap.set(p.time, p.value);

  const out: SupertrendPoint[] = [];
  let prevUpper = 0;
  let prevLower = 0;
  let prevDir: 1 | -1 = 1;

  for (let i = period; i < candles.length; i++) {
    const c = candles[i]!;
    const prevC = candles[i - 1]!;
    const atr = atrMap.get(c.time) ?? 0;
    const hl2 = (c.high + c.low) / 2;
    let upper = hl2 + mult * atr;
    let lower = hl2 - mult * atr;

    if (i > period) {
      upper = upper < prevUpper || prevC.close > prevUpper ? upper : prevUpper;
      lower = lower > prevLower || prevC.close < prevLower ? lower : prevLower;
    }

    let dir: 1 | -1 = prevDir;
    if (prevDir === -1 && c.close > prevUpper) dir = 1;
    else if (prevDir === 1 && c.close < prevLower) dir = -1;

    prevUpper = upper;
    prevLower = lower;
    prevDir = dir;

    out.push({
      time: c.time,
      value: Number((dir === 1 ? lower : upper).toFixed(2)),
      direction: dir,
    });
  }
  return out;
}

export interface SignalSummary {
  bias: "Bullish" | "Bearish" | "Neutral";
  bullishCount: number;
  totalChecks: number;
  bullets: string[];
}

export function computeSignalSummary(candles: CandleInput[]): SignalSummary | null {
  if (candles.length < 26) return null;
  const last = candles[candles.length - 1]!;
  const sma20 = calcSMA(candles, 20);
  const ema12 = calcEMA(candles, 12);
  const rsi14 = calcRSI(candles, 14);
  const macd = calcMACD(candles, 12, 26, 9);
  const st = calcSupertrend(candles, 10, 3);

  let bullish = 0;
  let total = 0;
  const bullets: string[] = [];

  const lastSma = sma20[sma20.length - 1]?.value;
  if (lastSma !== undefined) {
    total++;
    if (last.close >= lastSma) {
      bullish++;
      bullets.push(`Price is above its 20-day average (${lastSma}).`);
    } else {
      bullets.push(`Price is below its 20-day average (${lastSma}).`);
    }
  }

  const lastEma = ema12[ema12.length - 1]?.value;
  if (lastEma !== undefined) {
    total++;
    if (last.close >= lastEma) {
      bullish++;
      bullets.push("Short-term trend (EMA 12) is pointing up.");
    } else {
      bullets.push("Short-term trend (EMA 12) is cooling off.");
    }
  }

  const lastRsi = rsi14[rsi14.length - 1]?.value;
  if (lastRsi !== undefined) {
    total++;
    if (lastRsi >= 50 && lastRsi <= 70) {
      bullish++;
      bullets.push(`RSI is ${lastRsi} — healthy upward momentum.`);
    } else if (lastRsi > 70) {
      bullets.push(`RSI is ${lastRsi} — stretched hot (overbought zone).`);
    } else if (lastRsi < 30) {
      bullets.push(`RSI is ${lastRsi} — stretched low (oversold zone).`);
    } else {
      bullets.push(`RSI is ${lastRsi} — subdued momentum.`);
    }
  }

  const lastMacd = macd[macd.length - 1];
  if (lastMacd) {
    total++;
    if (lastMacd.histogram >= 0) {
      bullish++;
      bullets.push("MACD histogram is positive (momentum building).");
    } else {
      bullets.push("MACD histogram is negative (momentum fading).");
    }
  }

  const lastSt = st[st.length - 1];
  if (lastSt) {
    total++;
    if (lastSt.direction === 1) {
      bullish++;
      bullets.push(`Supertrend is green (support near ${lastSt.value}).`);
    } else {
      bullets.push(`Supertrend is red (resistance near ${lastSt.value}).`);
    }
  }

  const ratio = total > 0 ? bullish / total : 0.5;
  const bias: SignalSummary["bias"] =
    ratio >= 0.6 ? "Bullish" : ratio <= 0.4 ? "Bearish" : "Neutral";

  return { bias, bullishCount: bullish, totalChecks: total, bullets };
}
