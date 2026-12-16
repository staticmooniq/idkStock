"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createChart, ColorType, IChartApi, Time } from "lightweight-charts";
import { useUiStore } from "@/stores/ui-store";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { TermTooltip } from "@/components/glossary/term-tooltip";
import {
  calcATR,
  calcBollingerBands,
  calcEMA,
  calcMACD,
  calcRSI,
  calcSMA,
  calcSupertrend,
  calcVWAP,
  computeSignalSummary,
  INDICATOR_EXPLAINERS,
} from "@/lib/market/indicators";

export interface CandlePoint {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

const TIMEFRAMES = ["1D", "1W", "1M", "3M", "1Y", "5Y"] as const;
export type ChartTimeframe = (typeof TIMEFRAMES)[number];

type IndicatorKey = "SMA" | "EMA" | "BB" | "VWAP" | "SUPERTREND" | "ATR" | "VOLUME" | "RSI" | "MACD";

export function PriceChart({
  symbol,
  candles,
  loading,
  timeframe,
  onTimeframeChange,
  currencySymbol,
}: {
  symbol: string;
  candles: CandlePoint[];
  loading: boolean;
  timeframe: ChartTimeframe;
  onTimeframeChange: (tf: ChartTimeframe) => void;
  currencySymbol: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const theme = useUiStore((s) => s.theme);
  const [chartType, setChartType] = useState<"candle" | "line">("candle");
  const [activeIndicators, setActiveIndicators] = useState<IndicatorKey[]>([]);
  const [showSignalSummary, setShowSignalSummary] = useState(true);
  const [indicatorsOpen, setIndicatorsOpen] = useState(false);
  const indicatorsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (indicatorsRef.current && !indicatorsRef.current.contains(e.target as Node)) {
        setIndicatorsOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);
  const [hoverInfo, setHoverInfo] = useState<{ price: number; time: string } | null>(null);

  function toggleIndicator(key: IndicatorKey) {
    setActiveIndicators((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  }

  const smaData = useMemo(
    () => (activeIndicators.includes("SMA") ? calcSMA(candles, 20) : []),
    [candles, activeIndicators]
  );
  const emaData = useMemo(
    () => (activeIndicators.includes("EMA") ? calcEMA(candles, 12) : []),
    [candles, activeIndicators]
  );
  const rsiSeries = useMemo(
    () => (activeIndicators.includes("RSI") ? calcRSI(candles, 14) : []),
    [candles, activeIndicators]
  );
  const macdSeries = useMemo(
    () => (activeIndicators.includes("MACD") ? calcMACD(candles, 12, 26, 9) : []),
    [candles, activeIndicators]
  );

  const bbData = useMemo(
    () => (activeIndicators.includes("BB") ? calcBollingerBands(candles, 20, 2) : []),
    [candles, activeIndicators]
  );

  const vwapData = useMemo(
    () => (activeIndicators.includes("VWAP") ? calcVWAP(candles) : []),
    [candles, activeIndicators]
  );

  const stData = useMemo(
    () => (activeIndicators.includes("SUPERTREND") ? calcSupertrend(candles, 10, 3) : []),
    [candles, activeIndicators]
  );

  const atrSeries = useMemo(
    () => (activeIndicators.includes("ATR") ? calcATR(candles, 14) : []),
    [candles, activeIndicators]
  );

  const signalSummary = useMemo(() => computeSignalSummary(candles), [candles]);

  const latestRsi = rsiSeries.length > 0 ? rsiSeries[rsiSeries.length - 1]!.value : null;
  const latestMacd = macdSeries.length > 0 ? macdSeries[macdSeries.length - 1]! : null;
  const latestAtr = atrSeries.length > 0 ? atrSeries[atrSeries.length - 1]!.value : null;

  useEffect(() => {
    const el = containerRef.current;
    if (!el || candles.length === 0) return;

    const isDark = theme === "dark";
    const chart = createChart(el, {
      width: el.clientWidth,
      height: 330,
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: isDark ? "#a1a7b3" : "#4e5664",
        fontFamily: "var(--font-sans), sans-serif",
      },
      grid: {
        vertLines: { color: isDark ? "rgba(255,255,255,0.04)" : "rgba(17,19,24,0.05)" },
        horzLines: { color: isDark ? "rgba(255,255,255,0.04)" : "rgba(17,19,24,0.05)" },
      },
      rightPriceScale: {
        borderColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(17,19,24,0.08)",
      },
      timeScale: {
        borderColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(17,19,24,0.08)",
        timeVisible: timeframe === "1D" || timeframe === "1W",
      },
      crosshair: {
        vertLine: {
          color: isDark ? "rgba(255,255,255,0.2)" : "rgba(17,19,24,0.2)",
          labelBackgroundColor: isDark ? "#1f2329" : "#e9ecf2",
        },
        horzLine: {
          color: isDark ? "rgba(255,255,255,0.2)" : "rgba(17,19,24,0.2)",
          labelBackgroundColor: isDark ? "#1f2329" : "#e9ecf2",
        },
      },
    });

    chartRef.current = chart;

    if (chartType === "candle") {
      const series = chart.addCandlestickSeries({
        upColor: isDark ? "#34d399" : "#059669",
        downColor: isDark ? "#f87171" : "#dc2626",
        borderVisible: false,
        wickUpColor: isDark ? "#34d399" : "#059669",
        wickDownColor: isDark ? "#f87171" : "#dc2626",
      });
      series.setData(
        candles.map((c) => ({
          time: c.time as Time,
          open: c.open,
          high: c.high,
          low: c.low,
          close: c.close,
        }))
      );
      chart.subscribeCrosshairMove((param) => {
        const d = param.seriesData.get(series) as { close?: number } | undefined;
        if (d?.close !== undefined && param.time) {
          setHoverInfo({
            price: d.close,
            time: new Date(Number(param.time) * 1000).toLocaleDateString(),
          });
        } else {
          setHoverInfo(null);
        }
      });
    } else {
      const series = chart.addAreaSeries({
        lineColor: isDark ? "#3b82f6" : "#2563eb",
        topColor: isDark ? "rgba(59, 130, 246, 0.25)" : "rgba(37, 99, 235, 0.18)",
        bottomColor: "rgba(59, 130, 246, 0.0)",
        lineWidth: 2,
      });
      series.setData(candles.map((c) => ({ time: c.time as Time, value: c.close })));
      chart.subscribeCrosshairMove((param) => {
        const d = param.seriesData.get(series) as { value?: number } | undefined;
        if (d?.value !== undefined && param.time) {
          setHoverInfo({
            price: d.value,
            time: new Date(Number(param.time) * 1000).toLocaleDateString(),
          });
        } else {
          setHoverInfo(null);
        }
      });
    }

    if (activeIndicators.includes("SMA") && smaData.length > 0) {
      const smaLine = chart.addLineSeries({
        color: "#60a5fa",
        lineWidth: 2,
        priceLineVisible: false,
      });
      smaLine.setData(smaData.map((p) => ({ time: p.time as Time, value: p.value })));
    }

    if (activeIndicators.includes("EMA") && emaData.length > 0) {
      const emaLine = chart.addLineSeries({
        color: "#fbbf24",
        lineWidth: 2,
        priceLineVisible: false,
      });
      emaLine.setData(emaData.map((p) => ({ time: p.time as Time, value: p.value })));
    }

    if (activeIndicators.includes("BB") && bbData.length > 0) {
      const upperLine = chart.addLineSeries({
        color: "rgba(56, 189, 248, 0.75)",
        lineWidth: 1,
        lineStyle: 2,
        priceLineVisible: false,
      });
      upperLine.setData(bbData.map((p) => ({ time: p.time as Time, value: p.upper })));
      const lowerLine = chart.addLineSeries({
        color: "rgba(56, 189, 248, 0.75)",
        lineWidth: 1,
        lineStyle: 2,
        priceLineVisible: false,
      });
      lowerLine.setData(bbData.map((p) => ({ time: p.time as Time, value: p.lower })));
    }

    if (activeIndicators.includes("VWAP") && vwapData.length > 0) {
      const vwapLine = chart.addLineSeries({
        color: "#F59E0B",
        lineWidth: 1,
        priceLineVisible: false,
      });
      vwapLine.setData(vwapData.map((p) => ({ time: p.time as Time, value: p.value })));
    }

    if (activeIndicators.includes("SUPERTREND") && stData.length > 0) {
      const stLine = chart.addLineSeries({
        color: stData[stData.length - 1]?.direction === 1 ? "#22C55E" : "#EF4444",
        lineWidth: 2,
        priceLineVisible: false,
      });
      stLine.setData(stData.map((p) => ({ time: p.time as Time, value: p.value })));
    }

    if (activeIndicators.includes("VOLUME")) {
      const volSeries = chart.addHistogramSeries({
        priceFormat: { type: "volume" },
        priceScaleId: "",
      });
      volSeries.priceScale().applyOptions({
        scaleMargins: { top: 0.8, bottom: 0 },
      });
      volSeries.setData(
        candles.map((c) => ({
          time: c.time as Time,
          value: c.volume,
          color:
            c.close >= c.open
              ? isDark
                ? "rgba(52, 211, 153, 0.28)"
                : "rgba(5, 150, 105, 0.28)"
              : isDark
                ? "rgba(248, 113, 113, 0.28)"
                : "rgba(220, 38, 38, 0.28)",
        }))
      );
    }

    chart.timeScale().fitContent();

    const resizeObserver = new ResizeObserver(() => {
      if (containerRef.current && chartRef.current) {
        chartRef.current.applyOptions({ width: containerRef.current.clientWidth });
      }
    });
    resizeObserver.observe(el);

    return () => {
      resizeObserver.disconnect();
      chart.remove();
      chartRef.current = null;
    };
  }, [candles, theme, chartType, timeframe, activeIndicators, smaData, emaData, bbData, vwapData, stData]);

  return (
    <div className="liquid-glass rounded-2xl p-5 shadow-surface sm:p-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="liquid-glass flex items-center gap-1 rounded-full p-1">
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf}
              type="button"
              onClick={() => onTimeframeChange(tf)}
              className={cn(
                "rounded-full px-3 py-1 font-mono text-[11px] font-medium transition-colors",
                timeframe === tf
                  ? "bg-bg-elevated text-text-primary shadow-surface"
                  : "text-text-secondary hover:text-text-primary"
              )}
            >
              {tf}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          {hoverInfo ? (
            <span className="font-mono text-xs tabular-nums text-text-secondary">
              {hoverInfo.time} · {currencySymbol}
              {hoverInfo.price.toLocaleString()}
            </span>
          ) : null}
          <div
            role="group"
            aria-label="Chart view style"
            className="liquid-glass flex items-center gap-1 rounded-full p-1"
          >
            <button
              type="button"
              onClick={() => setChartType("candle")}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                chartType === "candle"
                  ? "bg-bg-elevated text-text-primary shadow-surface"
                  : "text-text-secondary hover:text-text-primary"
              )}
            >
              Candles
            </button>
            <button
              type="button"
              onClick={() => setChartType("line")}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                chartType === "line"
                  ? "bg-bg-elevated text-text-primary shadow-surface"
                  : "text-text-secondary hover:text-text-primary"
              )}
            >
              Line
            </button>
          </div>
        </div>
      </div>

      {/* Indicators Dropdown with Checkboxes */}
      <div className="mb-3 flex items-center justify-between border-b border-border-subtle pb-3">
        <div ref={indicatorsRef} className="relative">
          <button
            type="button"
            onClick={() => setIndicatorsOpen((v) => !v)}
            className="inline-flex items-center gap-2 rounded-full border border-border-subtle bg-bg-elevated/60 px-3 py-1 text-xs font-medium text-text-primary transition-colors hover:border-border-strong"
          >
            <span>
              Indicators &amp; AI ({activeIndicators.length + (showSignalSummary ? 1 : 0)})
            </span>
            <span className="text-[10px] text-text-muted">{indicatorsOpen ? "▲" : "▼"}</span>
          </button>

          {indicatorsOpen ? (
            <div className="absolute left-0 top-9 z-30 w-72 rounded-2xl border border-border-strong bg-bg-surface p-2.5 shadow-2xl">
              <p className="px-2 pb-1.5 text-[10px] font-medium uppercase tracking-wider text-text-muted">
                Chart overlays &amp; helpers
              </p>
              <div className="max-h-64 space-y-1 overflow-y-auto">
                {(
                  ["SMA", "EMA", "BB", "VWAP", "SUPERTREND", "ATR", "VOLUME", "RSI", "MACD"] as const
                ).map((key) => {
                  const meta = INDICATOR_EXPLAINERS[key];
                  const active = activeIndicators.includes(key);
                  return (
                    <label
                      key={key}
                      className="flex cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-xs transition-colors hover:bg-bg-elevated/70"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={active}
                          onChange={() => toggleIndicator(key)}
                          className="h-3.5 w-3.5 accent-accent"
                        />
                        <span className={active ? "font-medium text-text-primary" : "text-text-secondary"}>
                          {meta.plainLabel}
                        </span>
                      </div>
                      <span className="font-mono text-[10px] text-text-muted">{key}</span>
                    </label>
                  );
                })}
                <div className="my-1 border-t border-border-subtle" />
                <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-xs transition-colors hover:bg-bg-elevated/70">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={showSignalSummary}
                      onChange={(e) => setShowSignalSummary(e.target.checked)}
                      className="h-3.5 w-3.5 accent-accent"
                    />
                    <span className={showSignalSummary ? "font-medium text-text-primary" : "text-text-secondary"}>
                      Signal Summary
                    </span>
                  </div>
                  <span className="font-mono text-[10px] text-accent">AI</span>
                </label>
              </div>
            </div>
          ) : null}
        </div>
        <span className="text-[11px] text-text-muted">Scroll chart to zoom</span>
      </div>

      {loading ? (
        <Skeleton className="h-[330px] w-full" />
      ) : (
        <div
          ref={containerRef}
          data-lenis-prevent
          onWheel={(e) => e.stopPropagation()}
          aria-label={`Price history chart for ${symbol}`}
          className="h-[330px] w-full overscroll-contain"
        />
      )}

      {/* Optional RSI / MACD / ATR Readouts */}
      {(activeIndicators.includes("RSI") ||
        activeIndicators.includes("MACD") ||
        activeIndicators.includes("ATR")) && (
        <div className="mt-3 grid gap-3 border-t border-border-subtle pt-3 text-xs sm:grid-cols-2">
          {activeIndicators.includes("RSI") ? (
            <div className="rounded-lg bg-bg-elevated/60 px-3 py-2">
              <span className="text-text-muted">Hot or cold meter (RSI 14): </span>
              <strong className="tabular-nums text-text-primary">
                {latestRsi !== null ? latestRsi : "Need more bars"}
              </strong>
              {latestRsi !== null ? (
                <span className="ml-2 text-text-secondary">
                  (
                  {latestRsi > 70
                    ? "Ran up fast"
                    : latestRsi < 30
                      ? "Heavy recent drop"
                      : "Steady middle zone"}
                  )
                </span>
              ) : null}
            </div>
          ) : null}
          {activeIndicators.includes("MACD") ? (
            <div className="rounded-lg bg-bg-elevated/60 px-3 py-2">
              <span className="text-text-muted">Trend speed shift (MACD): </span>
              <strong className="tabular-nums text-text-primary">
                {latestMacd ? `${latestMacd.macd} vs ${latestMacd.signal}` : "Need more bars"}
              </strong>
              {latestMacd ? (
                <span className="ml-2 text-text-secondary">
                  ({latestMacd.histogram >= 0 ? "Upward momentum" : "Cooling momentum"})
                </span>
              ) : null}
            </div>
          ) : null}
          {activeIndicators.includes("ATR") ? (
            <div>
              <span className="text-text-muted">Daily swing size (ATR 14): </span>
              <span className="font-mono font-medium text-text-primary">
                {latestAtr !== null ? latestAtr : "Need more bars"}
              </span>
            </div>
          ) : null}
        </div>
      )}

      {/* Free Rule-Based Signal Summary */}
      {showSignalSummary && signalSummary ? (
        <div className="rounded-xl border border-border-subtle bg-bg-surface/80 p-3.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-text-primary">Indicator Signal Summary</span>
              <span
                className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-medium ${
                  signalSummary.bias === "Bullish"
                    ? "bg-gain/15 text-gain"
                    : signalSummary.bias === "Bearish"
                      ? "bg-loss/15 text-loss"
                      : "bg-bg-elevated text-text-secondary"
                }`}
              >
                {signalSummary.bias} · {signalSummary.bullishCount}/{signalSummary.totalChecks}
              </span>
            </div>
            <span className="text-[11px] text-text-muted">Educational observation only</span>
          </div>
          <ul className="mt-2 space-y-1 text-[11px] text-text-secondary">
            {signalSummary.bullets.map((b) => (
              <li key={b}>• {b}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
