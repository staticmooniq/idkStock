"use client";

import React, { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { useUiStore, type AccentPreset } from "@/stores/ui-store";
import { cn } from "@/lib/utils";

const ACCENTS: Array<{ id: AccentPreset; label: string; swatch: string }> = [
  { id: "emerald", label: "Emerald", swatch: "#2dd4a8" },
  { id: "cobalt", label: "Cobalt", swatch: "#4f8cff" },
  { id: "amber", label: "Amber", swatch: "#f59e0b" },
  { id: "violet", label: "Violet", swatch: "#8b5cf6" },
  { id: "rose", label: "Rose", swatch: "#f43f5e" },
];

export function AccentSwitcher({ className }: { className?: string }) {
  const accent = useUiStore((s) => s.accent);
  const setAccent = useUiStore((s) => s.setAccent);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const active = ACCENTS.find((a) => a.id === accent) ?? ACCENTS[0]!;

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Choose theme accent colour"
        className="liquid-glass inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 text-xs text-text-secondary transition-colors hover:text-text-primary"
      >
        <span
          className="h-3.5 w-3.5 rounded-full ring-1 ring-white/30"
          style={{ backgroundColor: active.swatch }}
        />
        <ChevronDown
          className={cn("h-3 w-3 transition-transform duration-200", open && "rotate-180")}
          strokeWidth={1.75}
        />
      </button>

      {open ? (
        <div
          role="menu"
          aria-label="Theme accent colours"
          className="glass-modal absolute right-0 top-11 z-50 w-36 rounded-2xl border border-border-strong p-1.5 shadow-floating"
        >
          {ACCENTS.map((item) => {
            const isSelected = accent === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="menuitemradio"
                aria-checked={isSelected}
                onClick={() => {
                  setAccent(item.id);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-xs transition-colors",
                  isSelected
                    ? "bg-bg-elevated font-medium text-text-primary"
                    : "text-text-secondary hover:bg-bg-subtle/60 hover:text-text-primary"
                )}
              >
                <span
                  className="h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: item.swatch }}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
