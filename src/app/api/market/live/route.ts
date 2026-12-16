import { NextRequest } from "next/server";
import { jsonError, jsonOk } from "@/lib/api-response";

interface CachedQuote {
  ts: number;
  data: {
    price: number;
    previousClose: number;
    change: number;
    changePct: number;
    candles: Array<{
      time: number;
      open: number;
      high: number;
      low: number;
      close: number;
      volume: number;
    }>;
    dayLow: number;
    dayHigh: number;
    news: Array<{
      title: string;
      publisher: string;
      link: string;
      publishedAt: number;
    }>;
    delayed: boolean;
  };
}

const CACHE = new Map<string, CachedQuote>();
const TTL_MS = 45_000;

function toYahooSymbol(symbol: string, exchange: string) {
  const clean = symbol.trim().toUpperCase();
  if (clean === "NIFTY50" || clean === "NIFTY") return "^NSEI";
  if (clean === "SENSEX") return "^BSESN";
  if (exchange.toUpperCase() === "NSE" && !clean.endsWith(".NS")) {
    return `${clean}.NS`;
  }
  return clean;
}

function toRangeInterval(timeframe: string): { range: string; interval: string } {
  switch (timeframe) {
    case "1D":
      return { range: "1d", interval: "5m" };
    case "1W":
      return { range: "5d", interval: "15m" };
    case "3M":
      return { range: "3mo", interval: "1d" };
    case "1Y":
      return { range: "1y", interval: "1d" };
    case "5Y":
      return { range: "5y", interval: "1wk" };
    default:
      return { range: "1mo", interval: "1d" };
  }
}

export async function GET(req: NextRequest) {
  const symbol = req.nextUrl.searchParams.get("symbol") ?? "";
  const exchange = req.nextUrl.searchParams.get("exchange") ?? "NSE";
  const timeframe = req.nextUrl.searchParams.get("timeframe") ?? "1M";

  if (!symbol) return jsonError("Symbol is required.", 400);

  const yahooSym = toYahooSymbol(symbol, exchange);
  const { range, interval } = toRangeInterval(timeframe);
  const cacheKey = `${yahooSym}:${range}:${interval}`;

  const cached = CACHE.get(cacheKey);
  if (cached && Date.now() - cached.ts < TTL_MS) {
    return jsonOk(cached.data);
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSym)}?range=${range}&interval=${interval}`;

    const res = await fetch(url, {
      signal: controller.signal,
      headers: { "User-Agent": "Mozilla/5.0" },
      cache: "no-store",
    });
    clearTimeout(timer);

    if (!res.ok) {
      return jsonError("Live feed temporarily unavailable.", 502);
    }

    const json = await res.json();
    const result = json?.chart?.result?.[0];
    if (!result) {
      return jsonError("No live data found for this symbol.", 404);
    }

    const meta = result.meta ?? {};
    const timestamps: number[] = result.timestamp ?? [];
    const quote = result.indicators?.quote?.[0] ?? {};
    const opens: Array<number | null> = quote.open ?? [];
    const highs: Array<number | null> = quote.high ?? [];
    const lows: Array<number | null> = quote.low ?? [];
    const closes: Array<number | null> = quote.close ?? [];
    const volumes: Array<number | null> = quote.volume ?? [];

    const candles = [];
    for (let i = 0; i < timestamps.length; i++) {
      const t = timestamps[i];
      const o = opens[i];
      const h = highs[i];
      const l = lows[i];
      const c = closes[i];
      if (t == null || o == null || h == null || l == null || c == null) continue;
      candles.push({
        time: t,
        open: Number(o.toFixed(2)),
        high: Number(h.toFixed(2)),
        low: Number(l.toFixed(2)),
        close: Number(c.toFixed(2)),
        volume: volumes[i] ?? 0,
      });
    }

    const price = Number(
      (meta.regularMarketPrice ?? candles[candles.length - 1]?.close ?? 0).toFixed(2)
    );
    const previousClose = Number((meta.chartPreviousClose ?? price).toFixed(2));
    const change = Number((price - previousClose).toFixed(2));
    const changePct =
      previousClose > 0 ? Number(((change / previousClose) * 100).toFixed(2)) : 0;

    const lastCandle = candles[candles.length - 1];
    const dayLow = Number(
      (meta.regularMarketDayLow ?? lastCandle?.low ?? price).toFixed(2)
    );
    const dayHigh = Number(
      (meta.regularMarketDayHigh ?? lastCandle?.high ?? price).toFixed(2)
    );

    let news: Array<{ title: string; publisher: string; link: string; publishedAt: number }> = [];
    try {
      const newsRes = await fetch(
        `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(yahooSym)}&quotesCount=0&newsCount=4`,
        { headers: { "User-Agent": "Mozilla/5.0" }, cache: "no-store" }
      );
      if (newsRes.ok) {
        const newsJson = await newsRes.json();
        news = (newsJson?.news ?? []).slice(0, 4).map((n: Record<string, unknown>) => ({
          title: String(n.title ?? ""),
          publisher: String(n.publisher ?? "Market News"),
          link: String(n.link ?? "#"),
          publishedAt: Number(n.providerPublishTime ?? 0),
        })).filter((n: { title: string }) => Boolean(n.title));
      }
    } catch {
      // Ignore news fetch failure
    }

    const payload = {
      price,
      previousClose,
      change,
      changePct,
      candles,
      dayLow,
      dayHigh,
      news,
      delayed: true,
    };

    CACHE.set(cacheKey, { ts: Date.now(), data: payload });
    return jsonOk(payload);
  } catch {
    return jsonError("Could not reach live market feed.", 502);
  }
}
