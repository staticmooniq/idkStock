"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { useUiStore } from "@/stores/ui-store";

/**
 * SSR-safe reduced-motion check that prevents server/client hydration text mismatches (#418).
 */
export function useSafeReducedMotion(): boolean {
  const raw = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted ? Boolean(raw) : false;
}

export function FadeSlide({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduced = useSafeReducedMotion();
  return (
    <motion.div
      initial={reduced ? { opacity: 1 } : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.48, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function CountUpNumber({
  value,
  formatter,
  className,
}: {
  value: number;
  formatter: (n: number) => string;
  className?: string;
}) {
  const reduced = useSafeReducedMotion();
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    if (reduced) {
      setDisplay(value);
      prevRef.current = value;
      return;
    }

    const start = prevRef.current;
    const diff = value - start;
    if (Math.abs(diff) < 0.01) {
      setDisplay(value);
      return;
    }

    const duration = 520;
    const startTime = performance.now();
    let raf = 0;

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(start + diff * eased);
      if (t < 1) {
        raf = requestAnimationFrame(step);
      } else {
        prevRef.current = value;
      }
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, reduced]);

  return <span className={className}>{formatter(display)}</span>;
}

export function SuccessCheck({ className }: { className?: string }) {
  const reduced = useSafeReducedMotion();
  return (
    <svg
      viewBox="0 0 36 36"
      className={className ?? "h-9 w-9 text-gain"}
      fill="none"
      aria-hidden="true"
    >
      <circle cx="18" cy="18" r="16" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" />
      <motion.path
        d="M11 18.5L15.8 23L25 13.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={reduced ? { pathLength: 1 } : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
      />
    </svg>
  );
}

/**
 * Signature 2.0 Market Wave:
 * Deterministic 60fps canvas dot/contour field inspired by Agent Wave architecture.
 * Zero network cost, instant frame-0 paint, theme-aware, pointer-reactive on desktop.
 */
export function HeroMarketWave() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reduced = useSafeReducedMotion();
  const theme = useUiStore((s) => s.theme);
  const accent = useUiStore((s) => s.accent);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let visible = true;
    let pointerX = 0.5;
    let pointerY = 0.5;
    let smoothX = 0.5;
    let smoothY = 0.5;

    const styles = getComputedStyle(document.documentElement);
    const waveRgb = styles.getPropertyValue("--wave-rgb").trim() || "215, 224, 240";
    const accentHex = styles.getPropertyValue("--accent-primary").trim() || "#4f8cff";

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = (t: number) => {
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      if (!w || !h) return;

      smoothX += (pointerX - smoothX) * 0.08;
      smoothY += (pointerY - smoothY) * 0.08;

      ctx.clearRect(0, 0, w, h);

      const cols = w < 640 ? 44 : 76;
      const rows = w < 640 ? 16 : 22;
      const baseY = h * 0.44;
      const spanY = h * 0.46;

      for (let r = 0; r < rows; r++) {
        const depth = r / (rows - 1);
        const rowY = baseY + Math.pow(depth, 1.32) * spanY;
        const rowAlpha = (0.04 + Math.sin(depth * Math.PI) * 0.19) * (0.55 + depth * 0.45);

        ctx.beginPath();
        for (let c = 0; c < cols; c++) {
          const u = c / (cols - 1);
          const x = u * (w + 40) - 20;

          const wave1 = Math.sin(u * 5.6 + t * 0.55 + r * 0.24) * (16 + depth * 22);
          const wave2 = Math.cos(u * 9.2 - t * 0.34 + r * 0.4) * (7 + depth * 11);
          const mouseDist = Math.hypot(u - smoothX, depth - smoothY);
          const mouseLift = Math.exp(-mouseDist * mouseDist * 14) * -18;
          const y = rowY + wave1 + wave2 + mouseLift;

          if (c === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);

          if (r % 2 === 0 && c % 2 === 0) {
            const edgeFade = Math.sin(u * Math.PI);
            const dotAlpha = rowAlpha * edgeFade * 1.45;
            if (dotAlpha > 0.02) {
              ctx.fillStyle =
                r === Math.floor(rows * 0.45) && c % 8 === 0
                  ? accentHex
                  : `rgba(${waveRgb}, ${dotAlpha.toFixed(3)})`;
              ctx.fillRect(x - 0.9, y - 0.9, 1.8, 1.8);
            }
          }
        }
        ctx.strokeStyle = `rgba(${waveRgb}, ${(rowAlpha * 0.42).toFixed(3)})`;
        ctx.lineWidth = r % 5 === 0 ? 1.15 : 0.65;
        ctx.stroke();
      }
    };

    resize();
    drawFrame(0.6);

    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      pointerY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    };

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.02 }
    );
    io.observe(canvas);
    window.addEventListener("resize", resize);
    if (finePointer && !reduced) {
      window.addEventListener("pointermove", onMove, { passive: true });
    }

    const start = performance.now();
    const tick = (now: number) => {
      if (!reduced && visible) {
        drawFrame((now - start) * 0.001 + 0.6);
      }
      if (!reduced) {
        raf = requestAnimationFrame(tick);
      }
    };
    if (!reduced) {
      raf = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
    };
  }, [reduced, theme, accent]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}

/**
 * Editorial scroll-linked manifesto reveal (Orvante rhythm):
 * Words transition calmly from muted to crisp ink as the reader scrolls across the statement.
 */
export function ManifestoScrollReveal({
  tokens,
  className,
}: {
  tokens: Array<{ text: string; serif?: boolean }>;
  className?: string;
}) {
  const reduced = useSafeReducedMotion();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 84%", "end 42%"],
  });
  const [progress, setProgress] = useState(reduced ? 1 : 0.12);

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    if (!reduced) setProgress(v);
  });

  const total = tokens.length;

  return (
    <div ref={containerRef} className={className}>
      {tokens.map((tok, i) => {
        const start = i / Math.max(total, 1);
        const lit = reduced ? 1 : Math.max(0.24, Math.min(1, (progress - start * 0.85) * 4.5));
        return (
          <React.Fragment key={`${tok.text}-${i}`}>
            <span
              style={{ opacity: lit, transition: "opacity 120ms linear" }}
              className={
                tok.serif
                  ? "editorial-serif inline-block font-normal text-accent"
                  : "inline-block text-text-primary"
              }
            >
              {tok.text}
            </span>
            {i < total - 1 ? " " : null}
          </React.Fragment>
        );
      })}
    </div>
  );
}

/**
 * Legacy chart hook retained for secondary views; crisp single-line SVG curve.
 */
export function SignatureHeroChart() {
  const reduced = useSafeReducedMotion();
  const path =
    "M 0 260 C 90 250, 140 210, 210 220 C 280 230, 320 175, 400 185 C 470 194, 530 140, 620 148 C 700 154, 760 112, 850 118 C 930 124, 1020 68, 1200 48";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 top-12 overflow-hidden opacity-35"
    >
      <svg viewBox="0 0 1200 320" preserveAspectRatio="none" className="h-full w-full">
        <defs>
          <linearGradient id="heroLineGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent-primary)" stopOpacity="0.16" />
            <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <motion.path
          d={`${path} L 1200 320 L 0 320 Z`}
          fill="url(#heroLineGrad)"
          initial={reduced ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.1, delay: 0.25 }}
        />
        <motion.path
          d={path}
          fill="none"
          stroke="var(--accent-primary)"
          strokeOpacity="0.55"
          strokeWidth="2"
          strokeLinecap="round"
          initial={reduced ? { pathLength: 1 } : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
        />
      </svg>
    </div>
  );
}

/**
 * Hairline scroll-progress bar fixed subtly at the top of the viewport.
 */
export function ScrollProgressBar({
  className,
  ariaLabel = "Reading and page scroll progress",
}: {
  className?: string;
  ariaLabel?: string;
}) {
  const reduced = useSafeReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <motion.div
      role="progressbar"
      aria-label={ariaLabel}
      aria-valuemin={0}
      aria-valuemax={100}
      className={
        className ??
        "pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] origin-left bg-accent/90"
      }
      style={reduced ? { scaleX: 1 } : { scaleX }}
    />
  );
}

/**
 * Gentle GPU-only vertical parallax depth layer driven by scroll position.
 */
export function ScrollParallaxLayer({
  children,
  offset = 44,
  className,
}: {
  children: React.ReactNode;
  offset?: number;
  className?: string;
}) {
  const reduced = useSafeReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], [0, reduced ? 0 : offset]);
  const opacity = useTransform(scrollYProgress, [0, 0.85, 1], [1, 0.78, 0.35]);

  return (
    <motion.div ref={ref} style={reduced ? undefined : { y, opacity }} className={className}>
      {children}
    </motion.div>
  );
}

/**
 * Displays live percentage read + thin GPU progress strip synced to document scroll.
 */
export function LessonScrollMeter() {
  const reduced = useSafeReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 260, damping: 32, restDelta: 0.001 });
  const [percent, setPercent] = useState(0);

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    const next = Math.min(100, Math.max(0, Math.round(latest * 100)));
    setPercent((prev) => (prev === next ? prev : next));
  });

  return (
    <div className="hidden space-y-1.5 lg:block">
      <div className="flex items-center justify-between text-[11px] text-text-muted">
        <span>In this lesson</span>
        <span className="tabular-nums font-mono font-medium text-text-secondary">
          {reduced ? "Reading view" : `${percent}% read`}
        </span>
      </div>
      <div className="h-1 w-full overflow-hidden rounded-full bg-bg-subtle">
        {reduced ? (
          <div className="h-full w-full bg-accent/50" />
        ) : (
          <motion.div className="h-full origin-left bg-accent" style={{ scaleX }} />
        )}
      </div>
    </div>
  );
}
