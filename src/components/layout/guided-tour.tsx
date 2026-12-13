"use client";

import React, { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface TourStep {
  title: string;
  body: string;
  target?: string;
}

export const TOUR_STEPS: TourStep[] = [
  {
    title: "Welcome to idkStock",
    body: "You're starting with ₹10,00,000 in virtual money and zero real-world risk. Take your time — everything here is written in plain English for complete beginners.",
  },
  {
    title: "Home — Your daily base",
    body: "Your Home dashboard shows your overall learning progress, your next recommended lesson, your virtual portfolio balance, and a 1-minute quick lesson.",
    target: '[data-tour="nav-home"]',
  },
  {
    title: "Learn — Short, clear lessons",
    body: "Start with Basic, then move to Intermediate and Advanced. Each lesson takes 3–5 minutes, and you can tap any highlighted finance word for a simple explanation.",
    target: '[data-tour="nav-learn"]',
  },
  {
    title: "Trade — Practise without risk",
    body: "Search Indian (NSE) companies, Nifty ETFs, and gold. Place virtual market or limit orders, set safety exits, and see how real-world fees work.",
    target: '[data-tour="nav-trade"]',
  },
  {
    title: "Portfolio — See the big picture",
    body: "Check how your virtual cash and holdings are spread out, track your profit or loss, and read simple health checks that explain your risk.",
    target: '[data-tour="nav-portfolio"]',
  },
  {
    title: "Studio — Design your ideal mix",
    body: "Answer a few quick questions about your goals and comfort with ups and downs to build a personal portfolio blueprint, then compare it with your actual trades.",
    target: '[data-tour="nav-studio"]',
  },
  {
    title: "Challenges — Test your skills",
    body: "Join weekly risk-adjusted challenges or replay famous market moments like the 2008 crash and 2020 recovery in a safe sandbox.",
    target: '[data-tour="nav-challenges"]',
  },
  {
    title: "Journal — Track your thinking",
    body: "Write down why you entered a trade and how confident you felt. Reviewing your own notes is one of the fastest ways to improve.",
    target: '[data-tour="nav-journal"]',
  },
  {
    title: "Study Guide — Instant help",
    body: "Whenever a finance term feels confusing or you want feedback on a trade, click Study Guide here. It explains concepts in plain words and never gives financial advice.",
    target: '[data-tour="btn-study-guide"]',
  },
  {
    title: "Settings — Make it yours",
    body: "Switch between dark and light mode, toggle smooth motion for older devices, or replay this tour anytime. Ready to begin?",
    target: '[data-tour="btn-settings"]',
  },
];

interface GuidedTourProps {
  open: boolean;
  stepIndex: number;
  onStepChange: (index: number) => void;
  onFinish: () => void;
}

export function GuidedTour({ open, stepIndex, onStepChange, onFinish }: GuidedTourProps) {
  const [rect, setRect] = useState<DOMRect | null>(null);
  const step = TOUR_STEPS[stepIndex] ?? TOUR_STEPS[0]!;

  useEffect(() => {
    if (!open) return;

    const updateRect = () => {
      if (!step?.target) {
        setRect(null);
        return;
      }
      const el = document.querySelector(step.target);
      if (!el) {
        setRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) {
        setRect(null);
        return;
      }
      setRect(r);
    };

    updateRect();
    window.addEventListener("resize", updateRect);
    window.addEventListener("scroll", updateRect, true);
    return () => {
      window.removeEventListener("resize", updateRect);
      window.removeEventListener("scroll", updateRect, true);
    };
  }, [open, step]);

  if (!open) return null;

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  // Compute card position when anchored to a target element
  const cardWidth = 380;
  let cardStyle: React.CSSProperties | undefined;
  let arrowLeft: number | undefined;

  if (rect && typeof window !== "undefined") {
    const targetCenterX = rect.left + rect.width / 2;
    const clampedLeft = Math.max(
      16,
      Math.min(window.innerWidth - cardWidth - 16, targetCenterX - cardWidth / 2)
    );
    const top = rect.bottom + 16;
    arrowLeft = Math.max(24, Math.min(cardWidth - 24, targetCenterX - clampedLeft));
    cardStyle = {
      position: "fixed",
      top: `${top}px`,
      left: `${clampedLeft}px`,
      width: `${cardWidth}px`,
    };
  }

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={step.title}>
      {/* Backdrop (no blur so the page stays crisp and readable) */}
      <div
        className="fixed inset-0 bg-black/30 transition-opacity"
        onClick={onFinish}
      />

      {/* Spotlight ring around target */}
      {rect ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-50 rounded-full ring-2 ring-accent shadow-[0_0_0_4px_rgba(34,197,94,0.22),0_0_24px_rgba(34,197,94,0.35)] transition-all duration-200"
          style={{
            top: `${rect.top - 4}px`,
            left: `${rect.left - 4}px`,
            width: `${rect.width + 8}px`,
            height: `${rect.height + 8}px`,
          }}
        />
      ) : null}

      {/* Tour Card */}
      <div
        style={cardStyle}
        className={
          rect
            ? "z-50 rounded-2xl border border-border-strong bg-bg-surface p-5 shadow-2xl transition-all duration-200"
            : "fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border-strong bg-bg-surface p-6 shadow-2xl"
        }
      >
        {/* Upward arrow pointing to the highlighted button/tab */}
        {rect && arrowLeft !== undefined ? (
          <div
            aria-hidden="true"
            style={{ left: `${arrowLeft}px` }}
            className="absolute -top-2 h-3.5 w-3.5 -translate-x-1/2 rotate-45 border-l border-t border-border-strong bg-bg-surface"
          />
        ) : null}

        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-accent">
              Step {stepIndex + 1} of {TOUR_STEPS.length}
            </p>
            <h3 className="mt-1 text-base font-semibold tracking-tight text-text-primary">
              {step.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onFinish}
            aria-label="Close tour"
            className="rounded-full p-1 text-text-muted transition-colors hover:bg-bg-subtle hover:text-text-primary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-2.5 text-sm leading-relaxed text-text-secondary">{step.body}</p>

        {/* Progress bar */}
        <div className="mt-4 h-1 w-full overflow-hidden rounded-full bg-bg-subtle">
          <div
            className="h-full rounded-full bg-accent transition-all duration-300"
            style={{ width: `${((stepIndex + 1) / TOUR_STEPS.length) * 100}%` }}
          />
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onFinish}
            className="text-xs font-medium text-text-muted transition-colors hover:text-text-primary"
          >
            Skip tour
          </button>

          <div className="flex items-center gap-2">
            {!isFirst ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onStepChange(stepIndex - 1)}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </Button>
            ) : null}

            {!isLast ? (
              <Button size="sm" onClick={() => onStepChange(stepIndex + 1)}>
                Next
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            ) : (
              <Button size="sm" onClick={onFinish}>
                Got it, let&apos;s begin
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
