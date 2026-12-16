import { NextRequest } from "next/server";
import { jsonOk } from "@/lib/api-response";

interface QuoteEntry {
  price: number;
  changePct: number;
}

const LIST_CACHE = new Map<string, { ts: number; data: QuoteEntry }>();
const TTL_MS = 60_000;

function toYahooSymbol(symbol: string) {
  const clean = symbol.trim().toUpperCase();
  if (clean === "NIFTY50" || clean === "NIFTY") return "^NSEI";
  if (clean === "SENSEX") return "^BSESN";
  return clean;
}

async function fetchOne(symbol: string): Promise<[string, QuoteEntry] | null> {
  const cached = LIST_CACHE.get(symbol);
  if (cached && Date.now() - cached.ts < TTL_MS) {
    return [symbol, cached.data];
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const ySym = toYahooSymbol(symbol);
    const res = await fetch(
      `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(ySym)}?range=2d&interval=1d`,
      { signal: controller.signal, headers: { "User-Agent": "Mozilla/5.0" }, cache: "no-store" }
    );
    clearTimeout(timer);
    if (!res.ok) return null;
    const json = await res.json();
    const meta = json?.chart?.result?.[0]?.meta;
    if (!meta?.regularMarketPrice) return null;

    const price = Number(Number(meta.regularMarketPrice).toFixed(2));
    const prev = Number(meta.chartPreviousClose ?? meta.previousClose ?? price);
    const changePct = prev > 0 ? Number((((price - prev) / prev) * 100).toFixed(2)) : 0;

    const entry = { price, changePct };
    LIST_CACHE.set(symbol, { ts: Date.now(), data: entry });
    return [symbol, entry];
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("symbols") ?? "";
  const symbols = raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 30);

  const results = await Promise.all(symbols.map(fetchOne));
  const quotes: Record<string, QuoteEntry> = {};
  for (const r of results) {
    if (r) quotes[r[0]] = r[1];
  }
  return jsonOk({ quotes });
}
