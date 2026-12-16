"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDownRight,
  ArrowUpRight,
  Download,
  Lock,
  Newspaper,
  NotebookPen,
  Plus,
  Search,
  SlidersHorizontal,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Disclaimer } from "@/components/disclaimer";
import { TermTooltip } from "@/components/glossary/term-tooltip";
import { ChartTimeframe, PriceChart } from "@/components/charts/price-chart";
import { SuccessCheck } from "@/components/motion/primitives";
import { useUiStore } from "@/stores/ui-store";
import { cn } from "@/lib/utils";

interface InstrumentRow {
  id: string;
  symbol: string;
  name: string;
  exchange: string;
  assetType: string;
  sector: string;
  currency: "INR" | "USD";
  unlockFeature?: string | null;
  isLocked?: boolean;
  unlockRequirement?: { label: string; courseSlug: string; requirementText: string } | null;
  priceMinor: string;
  priceDisplay: string;
  changePercent: number;
  isDelayed: boolean;
  marketStatus: { isOpen: boolean; label: string; nextSessionNote: string };
}

interface InstrumentDetail {
  instrument: InstrumentRow & {
    description: string;
    plainExplainer: string;
    peRatio: string | null;
    previousCloseDisplay: string;
    dayHighDisplay: string;
    dayLowDisplay: string;
    volume: string;
    news: Array<{
      id: string;
      headline: string;
      summary: string;
      sourceName: string;
      publishedAt: string;
    }>;
  };
}

interface OrderRow {
  id: string;
  symbol: string;
  name: string;
  side: "BUY" | "SELL" | "SHORT" | "COVER";
  orderType: "MARKET" | "LIMIT" | "STOP_LOSS" | "TAKE_PROFIT";
  orderTypeLabel?: string;
  quantity: string;
  limitPriceDisplay: string | null;
  fillPriceDisplay: string | null;
  feeDisplay: string;
  status: "WAITING" | "DONE" | "CANCELLED" | "REJECTED";
  statusReason: string;
  createdAt: string;
}

interface WatchlistData {
  id: string;
  name: string;
  isDefault: boolean;
  items: Array<{
    id: string;
    symbol: string;
    name: string;
    priceDisplay: string;
    changePercent: number;
  }>;
}

function TradeContent() {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const setTutorContext = useUiStore((s) => s.setTutorContext);

  const initialSymbol = searchParams.get("symbol")?.toUpperCase() ?? "RELIANCE.NS";
  const [selectedSymbol, setSelectedSymbol] = useState(initialSymbol);
  const [searchTerm, setSearchTerm] = useState("");
  const [timeframe, setTimeframe] = useState<ChartTimeframe>("1M");
  const [panelTab, setPanelTab] = useState<"all" | "watchlists">("all");
  const liveMarketMode = true;
  const [selectedWatchlistId, setSelectedWatchlistId] = useState<string>("");
  const [newWatchlistName, setNewWatchlistName] = useState("");

  // Live tick state from SSE
  const [livePrices, setLivePrices] = useState<
    Record<
      string,
      { priceDisplay: string; priceMinor: string; changePercent: number; dir?: "up" | "down" }
    >
  >({});
  const prevPriceRef = useRef<Record<string, number>>({});

  // Order ticket state
  const [selectedPortfolioId, setSelectedPortfolioId] = useState<string>("");
  const [side, setSide] = useState<"BUY" | "SELL" | "SHORT" | "COVER">("BUY");
  const [leverage, setLeverage] = useState<1 | 2>(1);
  const [gateHint, setGateHint] = useState<{
    label: string;
    courseSlug: string;
    requirementText: string;
  } | null>(null);
  const [orderType, setOrderType] = useState<"MARKET" | "LIMIT" | "STOP_LOSS" | "TAKE_PROFIT">(
    "MARKET"
  );
  const [quantity, setQuantity] = useState("1");
  const [triggerPrice, setTriggerPrice] = useState("");
  const [journalNote, setJournalNote] = useState("");
  const [confidenceLevel, setConfidenceLevel] = useState(3);
  const [submitting, setSubmitting] = useState(false);
  const [orderFeedback, setOrderFeedback] = useState<{
    ok: boolean;
    message: string;
    status?: string;
  } | null>(null);
  const [mobileTicketOpen, setMobileTicketOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState("ALL");

  useEffect(() => {
    setTutorContext({ symbol: selectedSymbol });
    return () => setTutorContext({});
  }, [selectedSymbol, setTutorContext]);

  const meQuery = useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      const r = await fetch("/api/auth/me");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const portfoliosListQuery = useQuery<{
    portfolios: Array<{ id: string; name: string; currency: "INR" | "USD"; isDefault: boolean }>;
  }>({
    queryKey: ["portfolios"],
    queryFn: async () => {
      const r = await fetch("/api/portfolios");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const instrumentsQuery = useQuery<{ instruments: InstrumentRow[] }>({
    queryKey: ["instruments", searchTerm],
    queryFn: async () => {
      const r = await fetch(`/api/instruments?q=${encodeURIComponent(searchTerm)}`);
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const watchlistsQuery = useQuery<{ watchlists: WatchlistData[] }>({
    queryKey: ["watchlists"],
    queryFn: async () => {
      const r = await fetch("/api/watchlists");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  useEffect(() => {
    if (!selectedPortfolioId && meQuery.data?.user?.defaultPortfolioId) {
      setSelectedPortfolioId(meQuery.data.user.defaultPortfolioId);
    }
  }, [meQuery.data, selectedPortfolioId]);

  useEffect(() => {
    if (!selectedWatchlistId && watchlistsQuery.data?.watchlists?.[0]?.id) {
      setSelectedWatchlistId(watchlistsQuery.data.watchlists[0].id);
    }
  }, [watchlistsQuery.data, selectedWatchlistId]);

  const detailQuery = useQuery<InstrumentDetail>({
    queryKey: ["instrument", selectedSymbol],
    queryFn: async () => {
      const r = await fetch(`/api/instruments/${encodeURIComponent(selectedSymbol)}`);
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const candlesQuery = useQuery({
    queryKey: ["candles", selectedSymbol, timeframe],
    queryFn: async () => {
      const r = await fetch(
        `/api/instruments/${encodeURIComponent(selectedSymbol)}/candles?tf=${timeframe}`
      );
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const ordersQuery = useQuery<{ orders: OrderRow[] }>({
    queryKey: ["orders", statusFilter],
    queryFn: async () => {
      const r = await fetch(`/api/orders?status=${statusFilter}`);
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  // SSE stream
  useEffect(() => {
    const syms = (instrumentsQuery.data?.instruments ?? [])
      .slice(0, 12)
      .map((i) => i.symbol)
      .join(",");
    if (!syms || liveMarketMode) return;

    const es = new EventSource(`/api/market/stream?symbols=${encodeURIComponent(syms)}`);
    es.onmessage = (evt) => {
      try {
        const parsed = JSON.parse(evt.data) as {
          quotes: Array<{
            symbol: string;
            priceMinor: string;
            priceDisplay: string;
            changePercent: number;
          }>;
        };
        setLivePrices((prev) => {
          const next = { ...prev };
          for (const q of parsed.quotes) {
            const num = Number(q.priceMinor);
            const old = prevPriceRef.current[q.symbol];
            const dir = old !== undefined && num !== old ? (num > old ? "up" : "down") : undefined;
            prevPriceRef.current[q.symbol] = num;
            next[q.symbol] = {
              priceDisplay: q.priceDisplay,
              priceMinor: q.priceMinor,
              changePercent: q.changePercent,
              dir,
            };
          }
          return next;
        });
      } catch {
        // ignore parse issues
      }
    };
    return () => es.close();
  }, [instrumentsQuery.data?.instruments, liveMarketMode]);

  const portfolioId =
    selectedPortfolioId || (meQuery.data?.user?.defaultPortfolioId as string | undefined);
  const afterHoursPractice = Boolean(meQuery.data?.user?.profile?.afterHoursPractice);
  const unlocks: { SHORTING: boolean; LEVERAGE: boolean; OPTIONS_STYLE: boolean } = meQuery.data
    ?.user?.unlocks ?? {
    SHORTING: false,
    LEVERAGE: false,
    OPTIONS_STYLE: false,
  };
  const activePortfolioObj = portfoliosListQuery.data?.portfolios.find((p) => p.id === portfolioId);
  const portfolioCurrency = (activePortfolioObj?.currency ??
    meQuery.data?.user?.profile?.preferredCurrency ??
    "INR") as "INR" | "USD";

  const portSummaryQuery = useQuery<{ portfolio: { cashDisplay: string } }>({
    queryKey: ["portfolio", portfolioId],
    enabled: Boolean(portfolioId),
    queryFn: async () => {
      const r = await fetch(`/api/portfolios/${portfolioId}`);
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const inst = detailQuery.data?.instrument;

  const liveMarketQuery = useQuery<{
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
  }>({
    queryKey: ["live-market", selectedSymbol, inst?.exchange ?? "NSE", timeframe],
    enabled: liveMarketMode,
    refetchInterval: 45_000,
    queryFn: async () => {
      const r = await fetch(
        `/api/market/live?symbol=${encodeURIComponent(selectedSymbol)}&exchange=${encodeURIComponent(inst?.exchange ?? "NSE")}&timeframe=${timeframe}`
      );
      if (!r.ok) throw new Error("Live feed unavailable");
      return r.json();
    },
  });

  const liveListSymbols = (instrumentsQuery.data?.instruments ?? [])
    .map((i) => i.symbol)
    .join(",");

  const liveListQuery = useQuery<{
    quotes: Record<string, { price: number; changePct: number }>;
  }>({
    queryKey: ["live-market-list", liveListSymbols],
    enabled: Boolean(liveListSymbols),
    refetchInterval: 60_000,
    queryFn: async () => {
      const r = await fetch(`/api/market/live-list?symbols=${encodeURIComponent(liveListSymbols)}`);
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const live = livePrices[selectedSymbol];
  const usingLive = liveMarketMode && Boolean(liveMarketQuery.data);
  const currencySym = inst?.currency === "USD" ? "$" : "₹";
  const displayPrice = usingLive
    ? `${currencySym}${liveMarketQuery.data!.price.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : (live?.priceDisplay ?? inst?.priceDisplay ?? "—");
  const displayPct = usingLive
    ? liveMarketQuery.data!.changePct
    : (live?.changePercent ?? inst?.changePercent ?? 0);
  const currentPriceNum = usingLive
    ? liveMarketQuery.data!.price
    : Number(live?.priceMinor ?? inst?.priceMinor ?? "0") / 100;

  const activeWatchlist = watchlistsQuery.data?.watchlists.find(
    (w) => w.id === selectedWatchlistId
  );
  const isInActiveWatchlist = Boolean(
    activeWatchlist?.items.some((it) => it.symbol === selectedSymbol)
  );

  const estimatedPreview = useMemo(() => {
    const qty = Number(quantity) || 0;
    const unit =
      orderType !== "MARKET" && Number(triggerPrice) > 0 ? Number(triggerPrice) : currentPriceNum;
    const raw = qty * unit;
    const fee = Math.max(1, raw * 0.0005);
    const cashNeeded = leverage === 2 && side === "BUY" ? raw / 2 : raw;
    return { raw, fee, cashNeeded };
  }, [quantity, triggerPrice, orderType, currentPriceNum, leverage, side]);

  async function toggleAfterHours() {
    await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ afterHoursPractice: !afterHoursPractice }),
    });
    queryClient.invalidateQueries({ queryKey: ["me"] });
  }

  async function simulateMarketOpen() {
    if (!portfolioId) return;
    await fetch("/api/orders/tick", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ portfolioId, simulateMarketOpen: true }),
    });
    queryClient.invalidateQueries({ queryKey: ["orders"] });
    queryClient.invalidateQueries({ queryKey: ["portfolio"] });
  }

  async function createWatchlist(e: React.FormEvent) {
    e.preventDefault();
    if (!newWatchlistName.trim()) return;
    const res = await fetch("/api/watchlists", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newWatchlistName }),
    });
    if (res.ok) {
      const data = await res.json();
      setNewWatchlistName("");
      setSelectedWatchlistId(data.watchlist.id);
      queryClient.invalidateQueries({ queryKey: ["watchlists"] });
    }
  }

  async function deleteWatchlist(id: string) {
    const res = await fetch(`/api/watchlists/${id}`, { method: "DELETE" });
    if (res.ok) {
      setSelectedWatchlistId("");
      queryClient.invalidateQueries({ queryKey: ["watchlists"] });
    }
  }

  async function toggleWatchlistStar(symbol: string) {
    if (!activeWatchlist) return;
    if (activeWatchlist.items.some((i) => i.symbol === symbol)) {
      await fetch(
        `/api/watchlists/${activeWatchlist.id}/items?symbol=${encodeURIComponent(symbol)}`,
        {
          method: "DELETE",
        }
      );
    } else {
      await fetch(`/api/watchlists/${activeWatchlist.id}/items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ symbol }),
      });
    }
    queryClient.invalidateQueries({ queryKey: ["watchlists"] });
  }

  async function submitOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!portfolioId || !inst || inst.isLocked) return;
    setSubmitting(true);
    setOrderFeedback(null);

    try {
      const idempotencyKey =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random()}`;

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          portfolioId,
          symbol: inst.symbol,
          side,
          orderType,
          quantity: Number(quantity),
          leverage,
          limitPriceDisplay: orderType === "LIMIT" ? Number(triggerPrice) : undefined,
          stopPriceDisplay: orderType === "STOP_LOSS" ? Number(triggerPrice) : undefined,
          takeProfitPriceDisplay: orderType === "TAKE_PROFIT" ? Number(triggerPrice) : undefined,
          idempotencyKey,
          note: journalNote.trim() || undefined,
          confidenceLevel,
        }),
      });
      const data = await res.json();
      setOrderFeedback({
        ok: res.ok && data.ok !== false,
        message: data.message ?? data.error ?? "Order processed.",
        status: data.order?.status,
      });
      if (res.ok && data.ok !== false) {
        setJournalNote("");
      }
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["portfolio"] });
      queryClient.invalidateQueries({ queryKey: ["journal"] });
    } catch {
      setOrderFeedback({
        ok: false,
        message: "We couldn't send that order right now. Check your connection and try again.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function cancelOrder(id: string) {
    await fetch(`/api/orders/${id}/cancel`, { method: "POST" });
    queryClient.invalidateQueries({ queryKey: ["orders"] });
  }

  const orderTicketBody = (
    <form onSubmit={submitOrder} className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-text-primary">
          {inst ? inst.symbol : selectedSymbol}
        </span>
        <Badge tone={afterHoursPractice || inst?.marketStatus.isOpen ? "gain" : "warning"}>
          {afterHoursPractice
            ? "After-hours practice"
            : (inst?.marketStatus.label ?? "Checking hours")}
        </Badge>
      </div>

      {/* Portfolio selector if user has multiple */}
      {(portfoliosListQuery.data?.portfolios.length ?? 0) > 1 ? (
        <div>
          <label htmlFor="order-portfolio" className="block text-[11px] text-text-muted">
            Trading in portfolio
          </label>
          <select
            id="order-portfolio"
            value={portfolioId ?? ""}
            onChange={(e) => setSelectedPortfolioId(e.target.value)}
            className="mt-1 h-9 w-full rounded-md border border-border-subtle bg-bg-surface px-2.5 text-xs text-text-primary focus:border-accent focus:outline-none"
          >
            {portfoliosListQuery.data?.portfolios.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.currency})
              </option>
            ))}
          </select>
        </div>
      ) : null}

      {/* Buy / Sell / Short / Cover Toggle */}
      <div className="space-y-1.5">
        <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-bg-elevated p-1">
          {(["BUY", "SELL"] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setSide(s);
                setGateHint(null);
              }}
              className={cn(
                "rounded-md py-2 text-xs font-semibold transition-colors",
                side === s
                  ? s === "BUY"
                    ? "bg-accent text-accent-contrast"
                    : "bg-loss text-white"
                  : "text-text-secondary hover:text-text-primary"
              )}
            >
              {s === "BUY" ? "Buy" : "Sell"}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {(
            [
              { id: "SHORT", label: "Short", hint: "Bet on drop" },
              { id: "COVER", label: "Cover", hint: "Close short" },
            ] as const
          ).map((adv) => {
            const locked = !unlocks.SHORTING;
            return (
              <button
                key={adv.id}
                type="button"
                onClick={() => {
                  if (locked) {
                    setGateHint({
                      label: "Betting on a price drop (Shorting)",
                      courseSlug: "strategy-and-risk",
                      requirementText:
                        "Pass the Strategy and Risk final quiz (70%+) to unlock shorting.",
                    });
                    return;
                  }
                  setGateHint(null);
                  setSide(adv.id);
                }}
                className={cn(
                  "flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-left text-[11px] transition-colors",
                  side === adv.id
                    ? "border-accent bg-accent-soft text-text-primary font-medium"
                    : locked
                      ? "border-border-subtle/70 bg-bg-surface/40 text-text-muted hover:border-border-strong"
                      : "border-border-subtle bg-bg-surface text-text-secondary hover:text-text-primary"
                )}
              >
                <span>
                  <span className="block font-medium">{adv.label}</span>
                  <span className="text-[10px] text-text-muted">{adv.hint}</span>
                </span>
                {locked ? (
                  <Lock className="h-3.5 w-3.5 shrink-0 text-text-muted" strokeWidth={1.5} />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {gateHint ? (
        <div
          role="note"
          className="rounded-xl border border-warning/35 bg-warning/10 p-3 text-xs text-text-primary"
        >
          <p className="flex items-center gap-1.5 font-medium">
            <Lock className="h-3.5 w-3.5 shrink-0 text-warning" strokeWidth={1.5} />
            {gateHint.label} is locked
          </p>
          <p className="mt-1 leading-relaxed text-text-secondary">{gateHint.requirementText}</p>
          <Link
            href={`/learn/${gateHint.courseSlug}`}
            className="mt-2 inline-block font-medium text-accent hover:underline"
          >
            Open required course
          </Link>
        </div>
      ) : null}

      {inst?.isLocked && inst.unlockRequirement ? (
        <div
          role="note"
          className="rounded-xl border border-warning/35 bg-warning/10 p-3 text-xs text-text-primary"
        >
          <p className="flex items-center gap-1.5 font-medium">
            <Lock className="h-3.5 w-3.5 shrink-0 text-warning" strokeWidth={1.5} />
            {inst.unlockRequirement.label} locked
          </p>
          <p className="mt-1 leading-relaxed text-text-secondary">
            {inst.unlockRequirement.requirementText}
          </p>
          <Link
            href={`/learn/${inst.unlockRequirement.courseSlug}`}
            className="mt-2 inline-block font-medium text-accent hover:underline"
          >
            Open course &amp; quiz
          </Link>
        </div>
      ) : null}

      {/* Plain-label Order Types (4 types) */}
      <div>
        <div className="mb-1.5 flex items-center justify-between text-xs text-text-secondary">
          <TermTooltip
            plainLabel="Order type"
            formalTerm="Execution rule"
            explanation="Pick whether to fill right away, wait for your price, set a safety exit if price falls, or lock in a profit target."
            compact
          />
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {[
            { id: "MARKET", plain: "Buy/sell now", tech: "Market" },
            { id: "LIMIT", plain: "At my price", tech: "Limit" },
            { id: "STOP_LOSS", plain: "Safety exit", tech: "Stop-loss" },
            { id: "TAKE_PROFIT", plain: "Take profit", tech: "Target exit" },
          ].map((ot) => (
            <button
              key={ot.id}
              type="button"
              onClick={() => {
                setOrderType(ot.id as typeof orderType);
                if (ot.id !== "MARKET" && !triggerPrice && currentPriceNum > 0) {
                  setTriggerPrice(currentPriceNum.toFixed(2));
                }
                if (ot.id === "STOP_LOSS" || ot.id === "TAKE_PROFIT") {
                  setSide("SELL");
                }
              }}
              className={cn(
                "rounded-lg border px-2.5 py-2 text-left text-xs transition-colors",
                orderType === ot.id
                  ? "border-accent bg-accent-soft text-text-primary font-medium"
                  : "border-border-subtle bg-bg-surface text-text-secondary"
              )}
            >
              <span className="block">{ot.plain}</span>
              <span className="text-[10px] text-text-muted">{ot.tech}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Quantity */}
      <div>
        <label htmlFor="order-qty" className="block text-xs text-text-secondary">
          How many shares / units?
        </label>
        <Input
          id="order-qty"
          type="number"
          min="0.01"
          step="any"
          required
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          className="mt-1 tabular-nums"
        />
      </div>

      {orderType !== "MARKET" ? (
        <div>
          <label htmlFor="trigger-price" className="block text-xs text-text-secondary">
            {orderType === "STOP_LOSS"
              ? `Safety exit price (${inst?.currency ?? "INR"})`
              : orderType === "TAKE_PROFIT"
                ? `Take profit price (${inst?.currency ?? "INR"})`
                : `Price you want (${inst?.currency ?? "INR"})`}
          </label>
          <Input
            id="trigger-price"
            type="number"
            min="0.01"
            step="0.01"
            required
            value={triggerPrice}
            onChange={(e) => setTriggerPrice(e.target.value)}
            className="mt-1 tabular-nums"
          />
        </div>
      ) : null}

      {/* Trade Journal note + confidence slider */}
      <div className="space-y-2 rounded-xl border border-border-subtle bg-bg-surface/60 p-3">
        <div className="flex items-center justify-between text-[11px]">
          <label htmlFor="trade-why" className="font-medium text-text-secondary">
            Why are you making this trade? (optional)
          </label>
          <Link
            href="/journal"
            className="inline-flex items-center gap-1 text-accent hover:underline"
          >
            <NotebookPen className="h-3 w-3" strokeWidth={1.5} />
            Journal
          </Link>
        </div>
        <Input
          id="trade-why"
          type="text"
          value={journalNote}
          onChange={(e) => setJournalNote(e.target.value)}
          placeholder="e.g. Adding a broad index bundle for long-term balance"
          className="h-8 text-xs"
        />
        <label className="flex items-center justify-between gap-3 pt-1 text-[11px] text-text-muted">
          <span>Confidence: {confidenceLevel}/5</span>
          <input
            type="range"
            min={1}
            max={5}
            step={1}
            value={confidenceLevel}
            onChange={(e) => setConfidenceLevel(Number(e.target.value))}
            className="w-28 accent-accent"
          />
        </label>
      </div>

      {/* Buying power boost (1x / 2x Leverage gate) */}
      <div>
        <div className="mb-1.5 flex items-center justify-between text-xs text-text-secondary">
          <TermTooltip
            plainLabel="Buying power boost"
            formalTerm="Leverage"
            explanation="1x uses only your cash. 2x doubles your position with borrowed virtual funds, multiplying both gains and losses."
            compact
          />
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => {
              setLeverage(1);
              setGateHint(null);
            }}
            className={cn(
              "rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors",
              leverage === 1
                ? "border-accent bg-accent-soft font-medium text-text-primary"
                : "border-border-subtle bg-bg-surface text-text-secondary"
            )}
          >
            1x · Cash only
          </button>
          <button
            type="button"
            onClick={() => {
              if (!unlocks.LEVERAGE) {
                setGateHint({
                  label: "2x Practice Leverage",
                  courseSlug: "portfolio-management",
                  requirementText:
                    "Pass the Portfolio Management final quiz (70%+) to unlock 2x leverage.",
                });
                return;
              }
              setGateHint(null);
              setLeverage(2);
            }}
            className={cn(
              "flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors",
              leverage === 2
                ? "border-accent bg-accent-soft font-medium text-text-primary"
                : !unlocks.LEVERAGE
                  ? "border-border-subtle/70 bg-bg-surface/40 text-text-muted hover:border-border-strong"
                  : "border-border-subtle bg-bg-surface text-text-secondary"
            )}
          >
            <span>2x · Practice margin</span>
            {!unlocks.LEVERAGE ? (
              <Lock className="h-3.5 w-3.5 shrink-0 text-text-muted" strokeWidth={1.5} />
            ) : null}
          </button>
        </div>
      </div>

      {/* Cost breakdown */}
      <div className="space-y-1.5 rounded-xl border border-border-subtle bg-bg-elevated/60 p-3.5 text-xs">
        {portSummaryQuery.data?.portfolio.cashDisplay ? (
          <div className="flex justify-between border-b border-border-subtle pb-1.5 text-text-secondary">
            <span>Virtual cash ready</span>
            <span className="tabular-nums font-medium text-text-primary">
              {portSummaryQuery.data.portfolio.cashDisplay}
            </span>
          </div>
        ) : null}
        <div className="flex justify-between text-text-secondary">
          <span>
            {leverage === 2 && side === "BUY" ? "Virtual cash used (2x)" : "Estimated value"}
          </span>
          <span className="tabular-nums text-text-primary">
            {inst?.currency === "USD" ? "$" : "₹"}
            {estimatedPreview.cashNeeded.toLocaleString(undefined, { maximumFractionDigits: 2 })}
          </span>
        </div>
        <div className="flex items-center justify-between text-text-secondary">
          <TermTooltip
            plainLabel="Tiny trading cost"
            formalTerm="Brokerage + slight price shift"
            explanation="Simulated 0.05% brokerage fee plus 0.05% price shift on instant orders, just like real markets."
            compact
          />
          <span className="tabular-nums text-text-secondary">
            ~{inst?.currency === "USD" ? "$" : "₹"}
            {estimatedPreview.fee.toFixed(2)}
          </span>
        </div>
        {inst && inst.currency !== portfolioCurrency ? (
          <p className="pt-1 text-[11px] text-text-muted">
            Converted into your {portfolioCurrency} virtual cash at 1 USD = 84 INR.
          </p>
        ) : null}
      </div>

      {orderFeedback ? (
        <div
          role="status"
          className={cn(
            "flex items-start gap-2.5 rounded-xl border p-3 text-xs",
            orderFeedback.ok
              ? "border-gain/30 bg-gain-soft text-text-primary"
              : "border-loss/30 bg-loss-soft text-loss"
          )}
        >
          {orderFeedback.ok && orderFeedback.status === "DONE" ? (
            <SuccessCheck className="h-5 w-5 shrink-0 text-gain" />
          ) : null}
          <span className="leading-relaxed">{orderFeedback.message}</span>
        </div>
      ) : null}

      <Button
        type="submit"
        className="w-full"
        disabled={Boolean(submitting || !portfolioId || inst?.isLocked)}
      >
        {inst?.isLocked
          ? "Complete required quiz to unlock"
          : submitting
            ? "Sending order..."
            : side === "BUY"
              ? "Place virtual buy"
              : side === "SELL"
                ? "Place virtual sell"
                : side === "SHORT"
                  ? "Place virtual short"
                  : "Close short position"}
      </Button>

      <div className="flex items-center justify-between gap-2 border-t border-border-subtle pt-3 text-[11px] text-text-muted">
        <span>
          {afterHoursPractice
            ? "Practice hours: fills anytime"
            : "Market hours: off-hours orders wait"}
        </span>
        <button type="button" onClick={toggleAfterHours} className="text-accent hover:underline">
          {afterHoursPractice ? "Use real hours" : "Practice after-hours"}
        </button>
      </div>

      <Disclaimer />
    </form>
  );

  return (
    <div className="min-w-0 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border-subtle pb-6">
        <div>
          <h1 className="mt-2 text-3xl font-medium tracking-[-0.04em] text-text-primary sm:text-4xl">
            Paper Trading Simulator
          </h1>
          <p className="mt-1.5 text-sm text-text-secondary">
            Search Indian (NSE) companies, Nifty ETFs, gold, and gilt funds with virtual rupees.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="secondary" size="sm" onClick={simulateMarketOpen}>
            Check waiting orders
          </Button>
          <Button
            size="sm"
            variant="chrome"
            className="lg:hidden"
            onClick={() => setMobileTicketOpen(true)}
          >
            <SlidersHorizontal className="h-4 w-4" strokeWidth={1.6} />
            Trade {selectedSymbol}
          </Button>
        </div>
      </div>

      {/* Main 3-Column Trading Workspace */}
      <div className="grid gap-6 lg:grid-cols-[260px_1fr_320px] lg:items-start">
        {/* Left: Markets & Editable Watchlists */}
        <aside className="liquid-glass min-w-0 rounded-2xl p-3.5 shadow-surface">
          <div className="mb-3 grid grid-cols-2 rounded-full bg-bg-elevated/80 p-1 text-xs">
            <button
              type="button"
              onClick={() => setPanelTab("all")}
              className={cn(
                "rounded-full py-1.5 font-medium transition-colors",
                panelTab === "all"
                  ? "bg-bg-surface text-text-primary shadow-surface"
                  : "text-text-secondary"
              )}
            >
              All markets
            </button>
            <button
              type="button"
              onClick={() => setPanelTab("watchlists")}
              className={cn(
                "rounded-full py-1.5 font-medium transition-colors",
                panelTab === "watchlists"
                  ? "bg-bg-surface text-text-primary shadow-surface"
                  : "text-text-secondary"
              )}
            >
              Watchlists
            </button>
          </div>

          {panelTab === "all" ? (
            <>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-muted"
                  strokeWidth={1.5}
                />
                <Input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search ticker or name..."
                  className="h-9 pl-8 text-xs"
                  aria-label="Search stocks and funds"
                />
              </div>

              <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1 lg:block lg:max-h-[470px] lg:space-y-1 lg:overflow-y-auto">
                {instrumentsQuery.isLoading ? (
                  <Skeleton className="h-40 w-full" />
                ) : (
                  (instrumentsQuery.data?.instruments ?? []).map((item) => {
                    const tick = livePrices[item.symbol];
                    const liveItem = liveListQuery.data?.quotes[item.symbol];
                    const symCur = item.currency === "USD" ? "$" : "₹";
                    const priceTxt = liveItem
                      ? `${symCur}${liveItem.price.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                      : (livePrices[item.symbol]?.priceDisplay ?? item.priceDisplay);
                    const pct = liveItem ? liveItem.changePct : (livePrices[item.symbol]?.changePercent ?? item.changePercent);
                    const pos = pct >= 0;
                    const active = item.symbol === selectedSymbol;

                    return (
                      <button
                        key={item.symbol}
                        type="button"
                        onClick={() => setSelectedSymbol(item.symbol)}
                        className={cn(
                          "flex min-w-[148px] shrink-0 items-center justify-between gap-2 rounded-lg px-3 py-2 text-left transition-colors lg:w-full",
                          active
                            ? "bg-bg-elevated text-text-primary"
                            : "hover:bg-bg-elevated/60 text-text-secondary",
                          tick?.dir === "up"
                            ? "animate-tick-gain"
                            : tick?.dir === "down"
                              ? "animate-tick-loss"
                              : ""
                        )}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1 truncate text-xs font-semibold text-text-primary">
                            <span className="truncate">{item.symbol}</span>
                            {item.isLocked ? (
                              <Lock
                                className="h-3 w-3 shrink-0 text-warning"
                                strokeWidth={1.5}
                                aria-label="Locked until course quiz is passed"
                              />
                            ) : null}
                          </div>
                          <div className="truncate text-[11px] text-text-muted">{item.name}</div>
                        </div>
                        <div className="text-right tabular-nums">
                          <div className="text-xs font-medium text-text-primary">{priceTxt}</div>
                          <div className={`text-[11px] ${pos ? "text-gain" : "text-loss"}`}>
                            {pos ? "+" : ""}
                            {pct}%
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-1.5">
                <select
                  aria-label="Select watchlist"
                  value={activeWatchlist?.id ?? ""}
                  onChange={(e) => setSelectedWatchlistId(e.target.value)}
                  className="h-8 flex-1 rounded-md border border-border-subtle bg-bg-elevated px-2 text-xs text-text-primary"
                >
                  {(watchlistsQuery.data?.watchlists ?? []).map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
                {activeWatchlist && !activeWatchlist.isDefault ? (
                  <button
                    type="button"
                    aria-label="Delete watchlist"
                    onClick={() => deleteWatchlist(activeWatchlist.id)}
                    className="rounded-md p-1.5 text-text-muted hover:text-loss"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </button>
                ) : null}
              </div>

              <div className="space-y-1">
                {(activeWatchlist?.items ?? []).length === 0 ? (
                  <p className="py-4 text-center text-xs text-text-muted">
                    Empty list. Star any ticker next to its title to save it here.
                  </p>
                ) : (
                  (activeWatchlist?.items ?? []).map((item) => (
                    <div
                      key={item.id}
                      className={cn(
                        "flex items-center justify-between rounded-lg px-2.5 py-2 text-xs",
                        item.symbol === selectedSymbol
                          ? "bg-bg-elevated"
                          : "hover:bg-bg-elevated/50"
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedSymbol(item.symbol)}
                        className="text-left"
                      >
                        <div className="font-semibold text-text-primary">{item.symbol}</div>
                        <div className="text-[11px] text-text-muted">{item.priceDisplay}</div>
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${item.symbol} from watchlist`}
                        onClick={() => toggleWatchlistStar(item.symbol)}
                        className="text-text-muted hover:text-loss"
                      >
                        <X className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </button>
                    </div>
                  ))
                )}
              </div>

              <form
                onSubmit={createWatchlist}
                className="flex gap-1.5 border-t border-border-subtle pt-3"
              >
                <Input
                  value={newWatchlistName}
                  onChange={(e) => setNewWatchlistName(e.target.value)}
                  placeholder="New list name..."
                  className="h-8 text-xs"
                />
                <Button
                  type="submit"
                  size="icon"
                  variant="secondary"
                  aria-label="Create watchlist"
                  className="h-8 w-8 shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
                </Button>
              </form>
            </div>
          )}
        </aside>

        {/* Center: Quote Header, Chart (with Indicators), Explainer & News */}
        <div className="min-w-0 space-y-6">
          {detailQuery.isLoading || !inst ? (
            <Skeleton className="h-28 w-full" />
          ) : (
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-text-muted">{inst.exchange}</span>
                  <Badge>{inst.sector}</Badge>
                  {inst.isDelayed ? <Badge tone="warning">Delayed data</Badge> : null}
                  {inst.isLocked ? (
                    <Badge tone="warning">
                      <Lock className="mr-1 h-3 w-3" strokeWidth={1.5} />
                      Quiz unlock required
                    </Badge>
                  ) : null}
                  {activeWatchlist ? (
                    <button
                      type="button"
                      onClick={() => toggleWatchlistStar(inst.symbol)}
                      aria-label={
                        isInActiveWatchlist
                          ? `Remove ${inst.symbol} from watchlist`
                          : `Save ${inst.symbol} to watchlist`
                      }
                      className="inline-flex items-center gap-1 rounded-full border border-border-subtle px-2 py-0.5 text-[11px] text-text-secondary hover:border-border-strong"
                    >
                      <Star
                        className={cn(
                          "h-3 w-3",
                          isInActiveWatchlist ? "fill-accent text-accent" : ""
                        )}
                        strokeWidth={1.5}
                      />
                      <span>{isInActiveWatchlist ? "Saved" : "Watch"}</span>
                    </button>
                  ) : null}
                </div>
                <h2 className="mt-1.5 text-2xl font-semibold text-text-primary">
                  {inst.name} <span className="text-text-muted">({inst.symbol})</span>
                </h2>
              </div>

              <div className="text-left sm:text-right tabular-nums">
                <div className="text-2xl font-semibold text-text-primary">{displayPrice}</div>
                <div
                  className={`inline-flex items-center gap-1 text-xs font-medium ${
                    displayPct >= 0 ? "text-gain" : "text-loss"
                  }`}
                >
                  {displayPct >= 0 ? (
                    <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  ) : (
                    <ArrowDownRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  )}
                  {displayPct >= 0 ? "+" : ""}
                  {displayPct}% today
                </div>
              </div>
            </div>
          )}

          <PriceChart
            symbol={selectedSymbol}
            candles={
              usingLive && (liveMarketQuery.data?.candles.length ?? 0) > 0
                ? liveMarketQuery.data!.candles
                : (candlesQuery.data?.candles ?? [])
            }
            loading={liveMarketMode ? liveMarketQuery.isLoading : candlesQuery.isLoading}
            timeframe={timeframe}
            onTimeframeChange={setTimeframe}
            currencySymbol={inst?.currency === "USD" ? "$" : "₹"}
          />

          {inst ? (
            <div className="grid gap-6 md:grid-cols-2">
              <div className="liquid-glass rounded-2xl p-6 shadow-surface">
                <h3 className="text-sm font-medium text-text-primary">What am I looking at?</h3>
                <p className="mt-2 text-sm leading-relaxed text-text-secondary">
                  {inst.plainExplainer}
                </p>

                <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-border-subtle pt-4 text-xs">
                  <div>
                    <dt className="text-text-muted">Previous close</dt>
                    <dd className="mt-0.5 font-mono font-medium tabular-nums text-text-primary">
                      {usingLive
                        ? `${currencySym}${liveMarketQuery.data!.previousClose.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                        : inst.previousCloseDisplay}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-text-muted">Today&apos;s range</dt>
                    <dd className="mt-0.5 font-mono font-medium tabular-nums text-text-primary">
                      {usingLive
                        ? `${currencySym}${liveMarketQuery.data!.dayLow.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} – ${currencySym}${liveMarketQuery.data!.dayHigh.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                        : `${inst.dayLowDisplay} – ${inst.dayHighDisplay}`}
                    </dd>
                  </div>
                  {inst.peRatio ? (
                    <div className="col-span-2">
                      <dt className="text-text-muted">
                        <TermTooltip
                          plainLabel="Price compared to profit"
                          formalTerm="P/E ratio"
                          explanation="Shows how many years of current yearly profit match today's share price."
                        />
                      </dt>
                      <dd className="mt-0.5 font-mono font-medium tabular-nums text-text-primary">
                        {inst.peRatio}x
                      </dd>
                    </div>
                  ) : null}
                </dl>
              </div>

              <div className="liquid-glass rounded-2xl p-6 shadow-surface">
                <div className="flex items-center gap-2 text-sm font-medium text-text-primary">
                  <Newspaper className="h-4 w-4 text-accent" strokeWidth={1.6} />
                  <span>
                    {usingLive && (liveMarketQuery.data?.news.length ?? 0) > 0
                      ? "Related headlines (live)"
                      : "Related headlines (simulated)"}
                  </span>
                </div>
                {usingLive && (liveMarketQuery.data?.news.length ?? 0) > 0 ? (
                  <ul className="mt-3 space-y-3">
                    {liveMarketQuery.data!.news.map((n, idx) => (
                      <li
                        key={`${n.link}-${idx}`}
                        className="border-t border-border-subtle pt-2.5 first:border-t-0 first:pt-0"
                      >
                        <a
                          href={n.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-medium text-text-primary transition-colors hover:text-accent"
                        >
                          {n.title}
                        </a>
                        <p className="mt-1 font-mono text-[10px] text-text-muted">
                          {n.publisher}
                          {n.publishedAt
                            ? ` · ${new Date(n.publishedAt * 1000).toLocaleDateString()}`
                            : ""}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : inst.news.length === 0 ? (
                  <p className="mt-3 text-xs text-text-muted">
                    No recent simulated news notes for this asset.
                  </p>
                ) : (
                  <ul className="mt-3 space-y-3">
                    {inst.news.map((n) => (
                      <li
                        key={n.id}
                        className="border-t border-border-subtle pt-2.5 first:border-t-0 first:pt-0"
                      >
                        <p className="text-xs font-medium text-text-primary">{n.headline}</p>
                        <p className="mt-1 text-xs text-text-secondary">{n.summary}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          ) : null}
        </div>

        {/* Right: Desktop Frosted Order Panel */}
        <aside className="liquid-glass glass-modal sticky top-20 hidden rounded-2xl p-5 shadow-floating lg:block">
          {orderTicketBody}
        </aside>
      </div>

      {/* Mobile Sliding Order Drawer */}
      {mobileTicketOpen ? (
        <div className="fixed inset-0 z-50 flex items-end bg-black/70 backdrop-blur-sm lg:hidden">
          <div className="glass-modal liquid-glass max-h-[88vh] w-full overflow-y-auto rounded-t-2xl p-5">
            <div className="mb-3 flex justify-end">
              <button
                type="button"
                aria-label="Close order ticket"
                onClick={() => setMobileTicketOpen(false)}
                className="rounded-full p-1 text-text-muted hover:text-text-primary"
              >
                <X className="h-5 w-5" strokeWidth={1.6} />
              </button>
            </div>
            {orderTicketBody}
          </div>
        </div>
      ) : null}

      {/* Order History + CSV Export */}
      <section className="liquid-glass min-w-0 rounded-2xl p-6 shadow-surface">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-text-primary">Order history</h2>
            <p className="text-xs text-text-secondary">
              Every virtual order, whether done, waiting, cancelled, or stopped with a reason.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(["ALL", "DONE", "WAITING", "CANCELLED", "REJECTED"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={cn(
                  "rounded-md px-2.5 py-1 text-xs transition-colors",
                  statusFilter === st
                    ? "bg-accent-soft text-accent font-medium"
                    : "text-text-secondary hover:bg-bg-elevated"
                )}
              >
                {st === "ALL" ? "All" : st.charAt(0) + st.slice(1).toLowerCase()}
              </button>
            ))}
            <a href="/api/orders?format=csv">
              <Button variant="secondary" size="sm">
                <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
                Export CSV
              </Button>
            </a>
          </div>
        </div>

        {(ordersQuery.data?.orders ?? []).length === 0 ? (
          <p className="mt-6 text-center text-sm text-text-muted">
            No orders yet. Pick a stock or bundle above and place your first virtual trade.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border-subtle text-text-muted">
                  <th className="py-2.5 pr-4 font-medium">Asset</th>
                  <th className="py-2.5 pr-4 font-medium">Action</th>
                  <th className="py-2.5 pr-4 font-medium">Qty</th>
                  <th className="py-2.5 pr-4 font-medium">Status</th>
                  <th className="py-2.5 pr-4 font-medium">Details</th>
                  <th className="py-2.5 text-right font-medium">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {(ordersQuery.data?.orders ?? []).map((o) => (
                  <tr key={o.id}>
                    <td className="py-3 pr-4 font-medium text-text-primary">{o.symbol}</td>
                    <td className="py-3 pr-4 text-text-secondary">
                      {o.side === "BUY"
                        ? "Buy"
                        : o.side === "SELL"
                          ? "Sell"
                          : o.side === "SHORT"
                            ? "Short"
                            : "Cover"}{" "}
                      · {o.orderTypeLabel ?? o.orderType}
                    </td>
                    <td className="py-3 pr-4 tabular-nums text-text-primary">{o.quantity}</td>
                    <td className="py-3 pr-4">
                      <Badge
                        tone={
                          o.status === "DONE"
                            ? "gain"
                            : o.status === "WAITING"
                              ? "warning"
                              : o.status === "REJECTED"
                                ? "loss"
                                : "neutral"
                        }
                      >
                        {o.status.charAt(0) + o.status.slice(1).toLowerCase()}
                      </Badge>
                    </td>
                    <td className="max-w-sm py-3 pr-4 text-text-secondary">{o.statusReason}</td>
                    <td className="py-3 text-right">
                      {o.status === "WAITING" ? (
                        <Button variant="ghost" size="sm" onClick={() => cancelOrder(o.id)}>
                          Cancel
                        </Button>
                      ) : (
                        <span className="tabular-nums text-text-muted">{o.feeDisplay}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default function TradePage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <TradeContent />
    </Suspense>
  );
}
