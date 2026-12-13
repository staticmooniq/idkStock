"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

const CONSENT_KEY = "idkstock_cookie_consent";

export function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const hasCookie = document.cookie.includes(`${CONSENT_KEY}=1`);
      const hasStorage = window.localStorage.getItem(CONSENT_KEY) === "1";
      if (!hasCookie && !hasStorage) {
        setVisible(true);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const accept = () => {
    try {
      document.cookie = `${CONSENT_KEY}=1; path=/; max-age=31536000; SameSite=Lax`;
      window.localStorage.setItem(CONSENT_KEY, "1");
    } catch {
      // Ignore storage access errors
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label="Cookie consent"
      className="liquid-glass fixed bottom-4 left-4 right-4 z-50 mx-auto flex max-w-md flex-col gap-3 rounded-2xl border border-border-strong p-4 shadow-2xl sm:left-5 sm:right-auto"
    >
      <div className="space-y-1">
        <p className="text-xs font-semibold text-text-primary">Cookies for faster loading</p>
        <p className="text-xs leading-relaxed text-text-secondary">
          We use essential cookies to keep you signed in, remember your theme and motion
          preferences, and load your dashboard instantly.
        </p>
      </div>
      <div className="flex items-center justify-end gap-2">
        <Button size="sm" variant="ghost" onClick={accept}>
          Essential only
        </Button>
        <Button size="sm" onClick={accept}>
          Accept cookies
        </Button>
      </div>
    </div>
  );
}
