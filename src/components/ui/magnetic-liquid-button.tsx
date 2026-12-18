"use client";

import React, { useRef, useState, type ReactNode } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";
import { cn } from "@/lib/utils";

type Variant = "cosmic" | "aurora" | "sunset" | "electric" | "cyberpunk" | "glass";
type Size = "sm" | "md" | "lg";

const VARIANT_STYLES: Record<Variant, { border: string; spotlight: string; text: string }> = {
  cosmic: {
    border: "border-violet-500/40 hover:border-violet-400/70",
    spotlight: "rgba(139, 92, 246, 0.32)",
    text: "text-white",
  },
  aurora: {
    border: "border-emerald-500/40 hover:border-emerald-400/70",
    spotlight: "rgba(16, 185, 129, 0.32)",
    text: "text-white",
  },
  sunset: {
    border: "border-orange-500/40 hover:border-orange-400/70",
    spotlight: "rgba(249, 115, 22, 0.32)",
    text: "text-white",
  },
  electric: {
    border: "border-cyan-500/40 hover:border-cyan-400/70",
    spotlight: "rgba(6, 182, 212, 0.32)",
    text: "text-white",
  },
  cyberpunk: {
    border: "border-pink-500/40 hover:border-pink-400/70",
    spotlight: "rgba(236, 72, 153, 0.32)",
    text: "text-white",
  },
  glass: {
    border: "border-border-strong",
    spotlight: "rgba(255, 255, 255, 0.14)",
    text: "text-text-primary",
  },
};

const SIZE_STYLES: Record<Size, string> = {
  sm: "h-9 px-4 text-xs",
  md: "h-10 px-5 text-sm",
  lg: "h-11 px-6 text-sm",
};

interface Ripple {
  id: number;
  x: number;
  y: number;
}

export interface MagneticLiquidButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  isLoading?: boolean;
}

export function MagneticLiquidButton({
  children,
  variant = "cosmic",
  size = "md",
  leftIcon,
  rightIcon,
  isLoading = false,
  className,
  onClick,
  ...props
}: MagneticLiquidButtonProps) {
  const ref = useRef<HTMLButtonElement | null>(null);
  const [spot, setSpot] = useState({ x: 50, y: 50, active: false });
  const [ripples, setRipples] = useState<Ripple[]>([]);

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 260, damping: 20, mass: 0.5 });
  const sy = useSpring(my, { stiffness: 260, damping: 20, mass: 0.5 });

  const v = VARIANT_STYLES[variant];

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const relX = e.clientX - rect.left;
    const relY = e.clientY - rect.top;
    mx.set((relX - rect.width / 2) * 0.18);
    my.set((relY - rect.height / 2) * 0.18);
    setSpot({ x: relX, y: relY, active: true });
  };

  const handleMouseLeave = () => {
    mx.set(0);
    my.set(0);
    setSpot((s) => ({ ...s, active: false }));
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const el = ref.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      const id = Date.now();
      setRipples((prev) => [
        ...prev.slice(-3),
        { id, x: e.clientX - rect.left, y: e.clientY - rect.top },
      ]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 550);
    }
    onClick?.(e);
  };

  return (
    <motion.button
      ref={ref}
      style={{ x: sx, y: sy }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
      whileTap={{ scale: 0.97 }}
      className={cn(
        "relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-full border bg-neutral-950/90 font-medium shadow-surface backdrop-blur-md transition-colors",
        v.border,
        v.text,
        SIZE_STYLES[size],
        className
      )}
      {...(props as Record<string, unknown>)}
    >
      {/* Dynamic spotlight */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-200"
        style={{
          opacity: spot.active ? 1 : 0,
          background: `radial-gradient(120px circle at ${spot.x}px ${spot.y}px, ${v.spotlight}, transparent 70%)`,
        }}
      />

      {/* Click ripples */}
      {ripples.map((r) => (
        <motion.span
          key={r.id}
          aria-hidden="true"
          initial={{ scale: 0, opacity: 0.55 }}
          animate={{ scale: 4, opacity: 0 }}
          transition={{ duration: 0.55, ease: "easeOut" }}
          className="pointer-events-none absolute h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/25"
          style={{ left: r.x, top: r.y }}
        />
      ))}

      <span className="relative z-10 inline-flex items-center gap-2">
        {leftIcon}
        <span>{isLoading ? "Processing..." : children}</span>
        {rightIcon}
      </span>
    </motion.button>
  );
}


export function MagneticWrap({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 260, damping: 20, mass: 0.5 });
  const sy = useSpring(my, { stiffness: 260, damping: 20, mass: 0.5 });

  return (
    <motion.div
      ref={ref}
      style={{ x: sx, y: sy }}
      onMouseMove={(e) => {
        const el = ref.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        mx.set((e.clientX - rect.left - rect.width / 2) * 0.18);
        my.set((e.clientY - rect.top - rect.height / 2) * 0.18);
      }}
      onMouseLeave={() => {
        mx.set(0);
        my.set(0);
      }}
      className={cn("inline-flex", className)}
    >
      {children}
    </motion.div>
  );
}
