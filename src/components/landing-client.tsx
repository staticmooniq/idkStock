"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  Check,
  Menu,
  Moon,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import { BRAND } from "@/lib/brand";
import { useUiStore } from "@/stores/ui-store";
import { Button, RollLabel } from "@/components/ui/button";
import { MagneticLiquidButton, MagneticWrap } from "@/components/ui/magnetic-liquid-button";
import { AccentSwitcher } from "@/components/ui/accent-switcher";
import { LampToggle } from "@/components/ui/lamp-toggle";
import { Disclaimer } from "@/components/disclaimer";
import {
  FadeSlide,
  ManifestoScrollReveal,
  ScrollProgressBar,
} from "@/components/motion/primitives";
import { ScrollCompoundingSection, ScrollLoopTimeline } from "@/components/motion/scroll-visuals";
import { HeroCandlesBackground } from "@/components/motion/hero-backgrounds";
import { FireButton } from "@/components/motion/fire-button";

const PLAIN_TRANSLATIONS = [
  {
    code: "01",
    plain: "Buy/sell at my price",
    technical: "Limit order",
    note: "Wait for the exact price you choose before filling.",
  },
  {
    code: "02",
    plain: "Safety exit",
    technical: "Stop-loss",
    note: "Cap a downside automatically if price drops below your comfort floor.",
  },
  {
    code: "03",
    plain: "Biggest drop from your peak",
    technical: "Max drawdown",
    note: "How deep the worst dip was before the portfolio recovered.",
  },
  {
    code: "04",
    plain: "Spread across different things",
    technical: "Diversification",
    note: "Avoid putting every rupee in a single company or sector.",
  },
];

const CURRICULUM_PREVIEW = [
  {
    num: "01",
    title: "Foundations",
    detail: "Inflation, compounding, savings, and everyday risk vs return",
    meta: "Beginner · INR examples",
  },
  {
    num: "02",
    title: "Markets 101",
    detail: "Stocks, bonds, Nifty ETFs, order books, and IST market hours",
    meta: "NSE & BSE mechanics",
  },
  {
    num: "03",
    title: "Analysis",
    detail: "Reading company numbers and chart indicators in plain English",
    meta: "Fundamentals + charts",
  },
  {
    num: "04",
    title: "Strategy & Risk",
    detail: "Trade sizing, safety exits, and keeping a calm head in dips",
    meta: "Downside habits",
  },
  {
    num: "05",
    title: "Portfolio Management",
    detail: "Rebalancing, Nifty 50 benchmarks, and steady monthly SIP plans",
    meta: "Long-term balance",
  },
  {
    num: "06",
    title: "FinTech Today",
    detail: "UPI infrastructure, digital rails, AI tools, and Indian market rules",
    meta: "Modern India rails",
  },
];

const MANIFESTO_TOKENS = [
  { text: "Finance" },
  { text: "shouldn't" },
  { text: "sound" },
  { text: "like" },
  { text: "a" },
  { text: "closed" },
  { text: "club.", serif: true },
  { text: "Every" },
  { text: "idea" },
  { text: "begins" },
  { text: "with" },
  { text: "an" },
  { text: "everyday" },
  { text: "story" },
  { text: "—" },
  { text: "then" },
  { text: "you" },
  { text: "test" },
  { text: "it" },
  { text: "safely" },
  { text: "with" },
  { text: "zero real rupees", serif: true },
  { text: "at" },
  { text: "risk." },
];

export function LandingClient({ initialLoggedIn = false }: { initialLoggedIn?: boolean }) {
  const queryClient = useQueryClient();
  const theme = useUiStore((s) => s.theme);
  const setTheme = useUiStore((s) => s.setTheme);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(initialLoggedIn);

  useEffect(() => {
    let active = true;
    if (typeof document !== "undefined" && document.cookie.includes("idkstock_logged_in=1")) {
      setIsLoggedIn(true);
    }
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active) return;
        setIsLoggedIn(Boolean(d?.user));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isLoggedIn) return;
    void queryClient.prefetchQuery({
      queryKey: ["me"],
      queryFn: async () => {
        const r = await fetch("/api/auth/me");
        if (!r.ok) throw new Error("Failed");
        return r.json();
      },
    });
    void queryClient.prefetchQuery({
      queryKey: ["dashboard"],
      queryFn: async () => {
        const r = await fetch("/api/dashboard");
        if (!r.ok) throw new Error("Failed");
        return r.json();
      },
    });
    void queryClient.prefetchQuery({
      queryKey: ["tracks"],
      queryFn: async () => {
        const r = await fetch("/api/tracks");
        if (!r.ok) throw new Error("Failed");
        return r.json();
      },
    });
  }, [isLoggedIn, queryClient]);

  return (
    <div className="min-h-screen bg-bg-canvas text-text-primary">
      <ScrollProgressBar ariaLabel="Landing page scroll progress" />

      {/* Floating 3-Column Pill Navigation Header */}
      <header className="sticky top-0 z-40 px-4 pt-4 sm:px-6">
        <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-3">
          {/* Left: Geometric mark + idkStock brand */}
          <Link
            href="/"
            className="liquid-glass inline-flex h-11 items-center gap-2.5 rounded-full px-4 text-sm font-semibold tracking-tight text-text-primary shadow-surface transition-transform duration-fast hover:scale-[1.02]"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="8" cy="15" r="2.2" fill="var(--accent-primary)" />
              <path
                d="M4 17L9.5 11.5L13.5 15.5L20 7"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>{BRAND.name}</span>
          </Link>

          {/* Center: Floating glass pill nav (desktop) */}
          <nav
            aria-label="Primary sections"
            className="liquid-glass hidden h-11 items-center gap-1 rounded-full px-2 text-xs font-medium text-text-secondary shadow-surface md:absolute md:left-1/2 md:inline-flex md:-translate-x-1/2"
          >
            <a
              href="#loop"
              className="rounded-full px-3.5 py-1.5 transition-colors hover:bg-bg-subtle/70 hover:text-text-primary"
            >
              How it works
            </a>
            <a
              href="#curve"
              className="rounded-full px-3.5 py-1.5 transition-colors hover:bg-bg-subtle/70 hover:text-text-primary"
            >
              Compounding
            </a>
            <a
              href="#curriculum"
              className="rounded-full px-3.5 py-1.5 transition-colors hover:bg-bg-subtle/70 hover:text-text-primary"
            >
              Curriculum
            </a>
            <Link
              href="/about"
              className="rounded-full px-3.5 py-1.5 transition-colors hover:bg-bg-subtle/70 hover:text-text-primary"
            >
              About
            </Link>
          </nav>

          {/* Right: Auth CTAs */}
          <div className="flex items-center justify-end gap-2">
            {!isLoggedIn ? (
              <>
                <Link
                  href="/auth/login"
                  className="hidden rounded-full px-3.5 py-2 text-xs font-medium text-text-secondary transition-colors hover:text-text-primary sm:inline-flex"
                >
                  Sign in
                </Link>
                <Link href="/auth/signup" className="hidden sm:inline-flex">
                  <MagneticLiquidButton
                    variant="cosmic"
                    size="sm"
                    leftIcon={<Sparkles className="h-3.5 w-3.5 text-violet-400" />}
                    rightIcon={<ArrowRight className="h-3.5 w-3.5 text-fuchsia-400" />}
                  >
                    Get started
                  </MagneticLiquidButton>
                </Link>
              </>
            ) : null}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              className="liquid-glass inline-flex h-10 w-10 items-center justify-center rounded-full text-text-primary md:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" strokeWidth={1.6} />
              ) : (
                <Menu className="h-4 w-4" strokeWidth={1.6} />
              )}
            </button>
          </div>
        </div>

        {/* Responsive Mobile Drawer Sheet */}
        {mobileMenuOpen ? (
          <div className="liquid-glass mx-auto mt-3 max-w-6xl rounded-2xl p-4 shadow-floating md:hidden">
            <nav className="flex flex-col gap-1 text-sm">
              <a
                href="#loop"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 text-text-secondary hover:bg-bg-subtle hover:text-text-primary"
              >
                How it works
              </a>
              <a
                href="#curve"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 text-text-secondary hover:bg-bg-subtle hover:text-text-primary"
              >
                Compounding
              </a>
              <a
                href="#curriculum"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 text-text-secondary hover:bg-bg-subtle hover:text-text-primary"
              >
                Curriculum
              </a>
              <Link
                href="/about"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 text-text-secondary hover:bg-bg-subtle hover:text-text-primary"
              >
                About
              </Link>
              <div className="mt-2 flex items-center justify-between gap-2 border-t border-border-subtle pt-3">
                <Link
                  href="/auth/login"
                  className="rounded-full border border-border-strong px-4 py-2 text-xs font-medium text-text-primary"
                >
                  Sign in
                </Link>
                <Link href="/auth/signup" className="flex-1">
                  <Button size="sm" variant="chrome" className="w-full">
                    Get started
                  </Button>
                </Link>
              </div>
            </nav>
          </div>
        ) : null}
      </header>

      {/* Top-right extreme corner: Lamp Mode toggle + Theme Colour dropdown */}
      <div className="fixed right-4 top-0 z-50 hidden items-start gap-2.5 sm:flex">
        <LampToggle />
        <div className="pt-2.5">
          <AccentSwitcher />
        </div>
      </div>

      {/* Signature First-Screen Hero — Live Sub-Pixel Smooth Candles v2 */}
      <section className="relative -mt-[60px] flex min-h-[100dvh] flex-col justify-center overflow-hidden border-b border-border-subtle pt-16 sm:pt-20">
        <div className="pointer-events-none absolute inset-0">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-0 h-[28rem] w-[54rem] -translate-x-1/2 rounded-full bg-accent/10 blur-3xl"
          />
          <HeroCandlesBackground />
          {/* Soft center radial clearance so candles frame the hero without touching text legibility */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_62%_56%_at_50%_46%,var(--bg-canvas)_0%,transparent_100%)] opacity-80"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-bg-canvas via-bg-canvas/70 to-transparent"
          />
        </div>

        {/* Centered-upper editorial stack */}
        <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-col items-center px-4 pb-24 text-center sm:px-6 sm:pb-32">

          <h1 className="text-[2.6rem] font-medium leading-[1.02] tracking-[-0.045em] text-text-primary sm:text-6xl lg:text-[4.65rem]">
            <span className="hero-mask-line">
              <span
                className="hero-mask-inner"
                style={{ "--d": "0.24s" } as React.CSSProperties}
              >
                Master{" "}
                <span className="bg-gradient-to-r from-[var(--accent-primary)] to-[var(--accent-hover)] bg-clip-text text-transparent">
                  investing
                </span>{" "}
                in <em className="editorial-serif em-sharpen text-text-secondary">plain words</em>
              </span>
            </span>
            <span className="hero-mask-line">
              <span
                className="hero-mask-inner"
                style={{ "--d": "0.38s" } as React.CSSProperties}
              >
                before risking a rupee.
              </span>
            </span>
          </h1>

          <p
            className="hero-appear mt-6 max-w-xl text-base leading-relaxed text-text-secondary sm:text-lg"
            style={{ "--d": "0.52s" } as React.CSSProperties}
          >
            Structured lessons written for complete beginners in India, paired with a ₹10,00,000
            NSE &amp; ETF paper simulator and an ideal portfolio studio.
          </p>

          <div
            className="hero-appear mt-8 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row sm:gap-4"
            style={{ "--d": "0.66s" } as React.CSSProperties}
          >
            {isLoggedIn ? (
              <MagneticWrap className="w-full justify-center sm:w-auto">
                <FireButton>
                  <Link href="/dashboard" className="w-full sm:w-auto">
                    <RollLabel hoverText="W Choice" className="w-full justify-between px-6 py-2 text-base sm:w-auto">
                      Take me to my Dashboard
                    </RollLabel>
                  </Link>
                </FireButton>
              </MagneticWrap>
            ) : (
              <>
                <MagneticWrap className="w-full justify-center sm:w-auto">
                  <Link href="/auth/signup" className="w-full sm:w-auto">
                    <RollLabel hoverText="W Choice" className="w-full justify-between sm:w-auto">
                      Start learning free
                    </RollLabel>
                  </Link>
                </MagneticWrap>
                <Link
                  href="/auth/login"
                  className="liquid-glass inline-flex h-11 w-full items-center justify-center rounded-full px-6 text-sm font-medium text-text-primary transition-colors hover:bg-bg-elevated/80 sm:w-auto"
                >
                  I already have an account
                </Link>
              </>
            )}
          </div>

          <div className="hero-appear mt-7" style={{ "--d": "0.78s" } as React.CSSProperties}>
            <Disclaimer />
          </div>
        </div>
      </section>

      {/* Editorial Manifesto — Scroll-linked word fill (Orvante rhythm) */}
      <section className="mx-auto max-w-5xl px-4 py-24 sm:px-6 sm:py-32">
        <ManifestoScrollReveal
          tokens={MANIFESTO_TOKENS}
          className="text-3xl font-medium leading-[1.22] tracking-[-0.03em] sm:text-5xl sm:leading-[1.16]"
        />
      </section>

      {/* Core Loop — Architectural Split Layout */}
      <section id="loop" className="border-t border-border-subtle">
        <div className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
          <div className="grid gap-12 lg:grid-cols-[0.95fr_1.15fr] lg:items-start">
            <FadeSlide className="lg:sticky lg:top-24">
              <h2 className="text-3xl font-medium tracking-[-0.04em] sm:text-4xl sm:leading-[1.08]">
                From zero clue to{" "}
                <span className="bg-gradient-to-r from-[var(--accent-primary)] to-[var(--accent-hover)] bg-clip-text text-transparent">
                  real confidence
                </span>{" "}
                in three calm steps.
              </h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-text-secondary sm:text-base">
                Most finance apps throw tickers and acronyms at you on day one. Here, every idea
                begins in plain speech — then you practise it with zero real-money stakes.
              </p>
            </FadeSlide>

            <ScrollLoopTimeline />
          </div>
        </div>
      </section>

      {/* Scroll-driven educational curve: compounding vs idle cash */}
      <div id="curve">
        <ScrollCompoundingSection />
      </div>

      {/* Plain Language Studio Ledger */}
      <section className="border-y border-border-subtle bg-bg-surface/40">
        <div className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
          <FadeSlide>
            <h2 className="text-3xl font-medium tracking-[-0.04em] sm:text-4xl">
              Human words first.{" "}
              <em className="editorial-serif text-text-secondary">Formal terms</em> only when you
              ask.
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-text-secondary sm:text-base">
              Every screen puts plain English upfront and tucks the formal term into a quick
              &ldquo;What does this mean?&rdquo; explainer.
            </p>
          </FadeSlide>

          <div className="liquid-glass mt-10 divide-y divide-border-subtle rounded-2xl shadow-surface">
            {PLAIN_TRANSLATIONS.map((row, idx) => (
              <FadeSlide
                key={row.technical}
                delay={idx * 0.04}
                className="grid gap-2 px-5 py-5 transition-colors hover:bg-bg-elevated/45 sm:grid-cols-[56px_1.15fr_0.85fr_1.5fr] sm:items-center sm:gap-4 sm:px-6"
              >
                <span className="font-mono text-xs text-text-muted">{row.code}</span>
                <span className="text-sm font-medium text-text-primary sm:text-base">
                  {row.plain}
                </span>
                <span className="font-mono text-xs text-accent">({row.technical})</span>
                <span className="text-sm text-text-secondary">{row.note}</span>
              </FadeSlide>
            ))}
          </div>
        </div>
      </section>

      {/* Curriculum Index */}
      <section id="curriculum" className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
        <FadeSlide>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <h2 className="text-3xl font-medium tracking-[-0.04em] sm:text-4xl">
                Six tracks from{" "}
                <em className="editorial-serif text-text-secondary">day one</em> to portfolio
                fluency.
              </h2>
              <p className="mt-2 max-w-xl text-sm text-text-secondary sm:text-base">
                Plus a growing 12-track library of 3–5 minute India-first lessons ready inside the
                learning hall.
              </p>
            </div>
            <Link href="/auth/signup">
              <Button variant="secondary" size="sm">
                Pick your starting path
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
              </Button>
            </Link>
          </div>
        </FadeSlide>

        <div className="mt-10 divide-y divide-border-subtle border-y border-border-subtle">
          {CURRICULUM_PREVIEW.map((c, idx) => (
            <FadeSlide
              key={c.num}
              delay={idx * 0.03}
              className="flex flex-wrap items-center justify-between gap-4 py-5 transition-colors hover:bg-bg-surface/40 sm:px-3"
            >
              <div className="flex items-baseline gap-5">
                <span className="tabular-nums font-mono text-xs text-text-muted">{c.num}</span>
                <div>
                  <h3 className="text-base font-medium tracking-tight text-text-primary">
                    {c.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-text-secondary sm:text-sm">{c.detail}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="hidden font-mono text-[11px] text-text-muted sm:inline">
                  {c.meta}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-3 py-1 font-mono text-[11px] font-medium text-accent">
                  <Check className="h-3 w-3" strokeWidth={1.8} />
                  Available now
                </span>
              </div>
            </FadeSlide>
          ))}
        </div>
      </section>

      {/* Architectural Footer */}
      <footer className="border-t border-border-subtle py-12">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-text-muted sm:px-6">
          <div className="flex flex-wrap items-center gap-5">
            <span className="font-medium text-text-secondary">{BRAND.name}</span>
            <Link href="/about" className="transition-colors hover:text-text-primary">
              About
            </Link>
            <Link href="/credits" className="transition-colors hover:text-text-primary">
              Credits
            </Link>
            <Link href="/corrections" className="transition-colors hover:text-text-primary">
              Corrections
            </Link>
          </div>
          <Disclaimer />
        </div>
      </footer>
    </div>
  );
}
