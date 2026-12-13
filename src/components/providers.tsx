"use client";

import React, { useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "framer-motion";
import Lenis from "lenis";
import { useUiStore } from "@/stores/ui-store";

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 120_000,
            gcTime: 10 * 60_000,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  const theme = useUiStore((s) => s.theme);
  const setTheme = useUiStore((s) => s.setTheme);
  const accent = useUiStore((s) => s.accent);
  const setAccent = useUiStore((s) => s.setAccent);
  const smoothMotion = useUiStore((s) => s.smoothMotion);
  const setSmoothMotion = useUiStore((s) => s.setSmoothMotion);

  // Persist & hydrate key read-only queries in localStorage for instant reloads
  useEffect(() => {
    const CACHE_KEY = "idkstock_query_cache";
    const MAX_AGE_MS = 5 * 60_000;
    const PERSIST_KEYS = new Set(["me", "tracks", "dashboard"]);

    try {
      const isLoggedIn = document.cookie.includes("idkstock_logged_in=1");
      if (!isLoggedIn) {
        window.localStorage.removeItem(CACHE_KEY);
        return;
      }

      const raw = window.localStorage.getItem(CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          ts: number;
          entries: Array<{ key: unknown[]; data: unknown; dataUpdatedAt: number }>;
        };
        if (Date.now() - parsed.ts < MAX_AGE_MS && Array.isArray(parsed.entries)) {
          for (const entry of parsed.entries) {
            queryClient.setQueryData(entry.key, entry.data, {
              updatedAt: entry.dataUpdatedAt,
            });
          }
        }
      }
    } catch {
      // Ignore storage/parse errors
    }

    let saveTimer: number | undefined;
    const unsubscribe = queryClient.getQueryCache().subscribe(() => {
      if (saveTimer !== undefined) window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(() => {
        try {
          if (!document.cookie.includes("idkstock_logged_in=1")) {
            window.localStorage.removeItem(CACHE_KEY);
            return;
          }
          const entries = queryClient
            .getQueryCache()
            .getAll()
            .filter(
              (q) =>
                q.state.status === "success" &&
                q.state.data !== undefined &&
                Array.isArray(q.queryKey) &&
                typeof q.queryKey[0] === "string" &&
                PERSIST_KEYS.has(q.queryKey[0])
            )
            .map((q) => ({
              key: q.queryKey,
              data: q.state.data,
              dataUpdatedAt: q.state.dataUpdatedAt,
            }));
          window.localStorage.setItem(
            CACHE_KEY,
            JSON.stringify({ ts: Date.now(), entries })
          );
        } catch {
          // Ignore quota errors
        }
      }, 400);
    });

    return () => {
      if (saveTimer !== undefined) window.clearTimeout(saveTimer);
      unsubscribe();
    };
  }, [queryClient]);

  // Sync theme & accent attributes on <html> and restore saved preferences
  useEffect(() => {
    const saved = window.localStorage.getItem("idkstock_theme");
    if (saved === "light" || saved === "dark") {
      setTheme(saved);
    }
    const savedAccent = window.localStorage.getItem("idkstock_accent");
    if (
      savedAccent === "cobalt" ||
      savedAccent === "emerald" ||
      savedAccent === "amber" ||
      savedAccent === "violet" ||
      savedAccent === "rose"
    ) {
      setAccent(savedAccent);
    }
    const savedMotion = window.localStorage.getItem("idkstock_smooth_motion");
    const cookieOff = document.cookie.includes("idkstock_smooth_motion=0");
    if (savedMotion === "0" || cookieOff) {
      setSmoothMotion(false);
    }
  }, [setTheme, setAccent, setSmoothMotion]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    window.localStorage.setItem("idkstock_theme", theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute("data-accent", accent);
    window.localStorage.setItem("idkstock_accent", accent);
  }, [accent]);

  useEffect(() => {
    const val = smoothMotion ? "1" : "0";
    window.localStorage.setItem("idkstock_smooth_motion", val);
    document.cookie = `idkstock_smooth_motion=${val}; path=/; max-age=31536000; SameSite=Lax`;
    document.documentElement.setAttribute("data-low-power", smoothMotion ? "false" : "true");
  }, [smoothMotion]);

  // Low-end device blur graceful fallback + lightweight PWA offline shell
  useEffect(() => {
    const conn = (navigator as { connection?: { saveData?: boolean } }).connection;
    const lowCores =
      typeof navigator.hardwareConcurrency === "number" && navigator.hardwareConcurrency <= 2;
    if (lowCores || conn?.saveData) {
      document.documentElement.setAttribute("data-low-power", "true");
    }
    if ("serviceWorker" in navigator) {
      if (process.env.NODE_ENV === "production") {
        navigator.serviceWorker.register("/sw.js").catch(() => undefined);
      } else {
        navigator.serviceWorker
          .getRegistrations()
          .then((regs) => regs.forEach((r) => r.unregister()))
          .catch(() => undefined);
      }
    }
  }, []);

  // Buttery, balanced smooth scrolling (respects Smooth Motion toggle + prefers-reduced-motion)
  useEffect(() => {
    if (!smoothMotion || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const lenis = new Lenis({
      lerp: 0.09,
      smoothWheel: true,
      wheelMultiplier: 0.95,
    });
    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);
    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, [smoothMotion]);

  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </QueryClientProvider>
  );
}
