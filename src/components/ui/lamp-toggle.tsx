"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { useUiStore } from "@/stores/ui-store";

/**
 * Pull-cord Lamp Mode toggle (inspired by rpbharadwaj99/lamp-mode).
 * Clicking or pulling the cord toggles between Dark (lamp off) and Light (lamp on).
 */
export function LampToggle() {
  const theme = useUiStore((s) => s.theme);
  const setTheme = useUiStore((s) => s.setTheme);
  const [pulling, setPulling] = useState(false);
  const isLight = theme === "light";

  const handleToggle = () => {
    setPulling(true);
    setTheme(isLight ? "dark" : "light");
    window.setTimeout(() => setPulling(false), 260);
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={isLight ? "Turn off lamp (Dark mode)" : "Turn on lamp (Light mode)"}
      title={isLight ? "Switch to dark mode" : "Switch to light mode"}
      className="group relative flex flex-col items-center focus:outline-none"
    >
      {/* Hanging cord + pull bead */}
      <motion.div
        animate={{ y: pulling ? 5 : 0 }}
        transition={{ type: "spring", stiffness: 420, damping: 18 }}
        className="flex flex-col items-center"
      >
        {/* Cord */}
        <span className="block h-3.5 w-[1.5px] bg-border-strong transition-colors group-hover:bg-text-secondary" />
        {/* Lamp shade + glowing bulb */}
        <span
          className={`relative flex h-7 w-7 items-center justify-center rounded-full border transition-all duration-300 ${
            isLight
              ? "border-amber-400/70 bg-amber-300/20 text-amber-500 shadow-[0_0_16px_rgba(251,191,36,0.55)]"
              : "border-border-strong bg-bg-surface/80 text-text-secondary group-hover:text-text-primary"
          }`}
        >
          <svg
            viewBox="0 0 24 24"
            className="h-3.5 w-3.5"
            fill={isLight ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M9 18h6" />
            <path d="M10 22h4" />
            <path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5A4.61 4.61 0 0 1 8.91 14" />
          </svg>
        </span>
      </motion.div>
    </button>
  );
}
