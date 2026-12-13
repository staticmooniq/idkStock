"use client";

import { useEffect, useRef, type ReactNode } from "react";

interface Particle {
  x: number;
  y: number;
  type: "fire" | "smoke";
  life: number;
  decay: number;
  size: number;
  vx: number;
  vy: number;
}

function createParticle(x: number, y: number, type: "fire" | "smoke" = "fire"): Particle {
  return {
    x,
    y,
    type,
    life: 1.0,
    vx: (Math.random() - 0.5) * 0.8,
    vy: type === "fire" ? -(Math.random() * 1.0 + 0.55) : -(Math.random() * 0.8 + 0.4),
    decay: type === "fire" ? Math.random() * 0.024 + 0.026 : Math.random() * 0.02 + 0.015,
    size: Math.random() * 7 + 3.5,
  };
}

export function FireButton({ children }: { children: ReactNode }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const triggerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const trigger = triggerRef.current;
    if (!canvas || !trigger) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = 360;
    canvas.height = 180;

    let particles: Particle[] = [];
    let isHovered = false;
    let isBlowing = false;
    let blowTimer: number | undefined;
    let rafId = 0;

    const onMouseEnter = () => {
      isHovered = true;
      isBlowing = false;
    };
    const onMouseMove = () => {
      if (!isHovered) {
        isHovered = true;
        isBlowing = false;
      }
    };
    const onMouseLeave = () => {
      isHovered = false;
      isBlowing = false;
    };
    const onMouseDown = () => {
      isBlowing = true;
      const spread = Math.max(200, trigger.offsetWidth - 16);
      for (let i = 0; i < 40; i++) {
        particles.push(createParticle(180 + (Math.random() - 0.5) * spread, 150, "smoke"));
      }
      if (blowTimer !== undefined) window.clearTimeout(blowTimer);
      blowTimer = window.setTimeout(() => {
        isBlowing = false;
      }, 1000);
    };

    trigger.addEventListener("mouseenter", onMouseEnter);
    trigger.addEventListener("mousemove", onMouseMove);
    trigger.addEventListener("mouseleave", onMouseLeave);
    trigger.addEventListener("mousedown", onMouseDown);

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const activeHover = isHovered || trigger.matches(":hover");
      if (activeHover && !isBlowing) {
        const spread = Math.max(200, trigger.offsetWidth - 12);
        for (let i = 0; i < 3; i++) {
          particles.push(createParticle(180 + (Math.random() - 0.5) * spread, 156, "fire"));
        }
      }

      particles = particles.filter((p) => p.life > 0);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.life -= p.decay;
        if (p.type === "smoke") {
          p.vx += (Math.random() - 0.5) * 0.1;
          p.vy *= 0.99;
        }

        const safeLife = Math.max(0, p.life);
        ctx.beginPath();
        if (p.type === "fire") {
          const r = 255;
          const g = Math.floor(200 * safeLife);
          const b = 0;
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${safeLife})`;
          ctx.shadowBlur = 10 * safeLife;
          ctx.shadowColor = `rgba(255, 100, 0, ${safeLife})`;
        } else {
          const c = Math.floor(100 + 50 * safeLife);
          ctx.fillStyle = `rgba(${c}, ${c}, ${c}, ${safeLife * 0.3})`;
          ctx.shadowBlur = 0;
        }
        ctx.arc(p.x, p.y, Math.max(0, p.size * safeLife), 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(animate);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      if (blowTimer !== undefined) window.clearTimeout(blowTimer);
      trigger.removeEventListener("mouseenter", onMouseEnter);
      trigger.removeEventListener("mousemove", onMouseMove);
      trigger.removeEventListener("mouseleave", onMouseLeave);
      trigger.removeEventListener("mousedown", onMouseDown);
    };
  }, []);

  return (
    <div ref={triggerRef} className="group relative inline-flex w-full justify-center sm:w-auto">
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-1/2 z-0 -translate-x-1/2"
      />
      <div className="relative z-10 w-full rounded-full transition-all duration-300 group-hover:-translate-y-0.5 group-hover:shadow-[0_0_24px_rgba(255,94,0,0.4)] sm:w-auto">
        {children}
      </div>
    </div>
  );
}
