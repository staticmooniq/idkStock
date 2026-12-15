"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Mail } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { BRAND } from "@/lib/brand";
import { Button } from "@/components/ui/button";
import { HaloInput } from "@/components/ui/halo-input";
import { Disclaimer } from "@/components/disclaimer";
import { HeroMarketWave } from "@/components/motion/primitives";

export default function SignupPage() {
  const router = useRouter();
  const [emailMode, setEmailMode] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [googleNote, setGoogleNote] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "We couldn't create your account right now.");
        setLoading(false);
        return;
      }
      router.push("/onboarding");
    } catch {
      setError("Could not connect right now. Check your internet and try again.");
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-bg-canvas px-4 py-8 sm:px-6">
      <div className="pointer-events-none fixed inset-0 opacity-35" aria-hidden="true">
        <HeroMarketWave />
        <div className="absolute inset-0 bg-gradient-to-b from-bg-canvas via-bg-canvas/70 to-bg-canvas" />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-md pt-4">
        <Link
          href="/"
          className="liquid-glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-[11px] text-text-secondary transition-colors hover:text-text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.6} />
          Back to {BRAND.name}
        </Link>

        <motion.div
          layout
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="liquid-glass mt-8 rounded-3xl p-7 shadow-floating sm:p-9"
        >
          <h1 className="text-2xl font-medium tracking-[-0.03em] text-text-primary">
            Start learning in plain words
          </h1>
          <p className="mt-1.5 text-sm text-text-secondary">
            Zero real money, zero jargon. Takes less than a minute.
          </p>

          <div className="mt-6 space-y-3">
            {/* 1. Continue with Google */}
            <button
              type="button"
              onClick={() =>
                setGoogleNote("Google sign-in is coming soon — continue with email below for now.")
              }
              className="flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-border-strong bg-bg-surface/90 px-4 text-sm font-medium text-text-primary transition-colors hover:bg-bg-elevated"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>

            {googleNote ? (
              <p className="rounded-xl border border-border-subtle bg-bg-surface/70 px-3 py-2 text-center text-xs text-text-secondary">
                {googleNote}
              </p>
            ) : null}

            {/* 2. Continue with email -> smoothly morphs into the HaloInput form */}
            <AnimatePresence mode="wait" initial={false}>
              {!emailMode ? (
                <motion.button
                  key="email-trigger"
                  type="button"
                  layoutId="email-signup-morph"
                  onClick={() => setEmailMode(true)}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-border-subtle bg-bg-canvas/50 px-4 text-sm font-medium text-text-secondary transition-colors hover:border-border-strong hover:text-text-primary"
                >
                  <Mail className="h-4 w-4" strokeWidth={1.6} />
                  <span>Continue with email</span>
                </motion.button>
              ) : (
                <motion.form
                  key="email-form"
                  layoutId="email-signup-morph"
                  onSubmit={onSubmit}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-4 pt-2"
                >
                  <div>
                    <label
                      htmlFor="signup-name"
                      className="mb-1.5 block text-xs font-medium text-text-secondary"
                    >
                      What should we call you?
                    </label>
                    <HaloInput
                      id="signup-name"
                      type="text"
                      placeholder="Your display name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      minLength={2}
                      maxLength={50}
                      autoFocus
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="signup-email"
                      className="mb-1.5 block text-xs font-medium text-text-secondary"
                    >
                      Email
                    </label>
                    <HaloInput
                      id="signup-email"
                      type="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="signup-password"
                      className="mb-1.5 block text-xs font-medium text-text-secondary"
                    >
                      Password
                    </label>
                    <HaloInput
                      id="signup-password"
                      type="password"
                      placeholder="At least 8 characters"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={8}
                    />
                  </div>

                  {error ? (
                    <div className="rounded-xl border border-loss/40 bg-loss/10 px-3.5 py-2.5 text-xs text-loss">
                      {error}
                    </div>
                  ) : null}

                  <Button type="submit" size="lg" className="w-full" disabled={loading}>
                    {loading ? "Creating account..." : "Create account"}
                  </Button>
                </motion.form>
              )}
            </AnimatePresence>
          </div>

          <p className="mt-6 text-center text-xs text-text-muted">
            Already have an account?{" "}
            <Link href="/auth/login" className="text-text-primary underline underline-offset-4">
              Sign in
            </Link>
          </p>
        </motion.div>
      </div>

      <div className="relative z-10 mt-8 text-center">
        <Disclaimer />
      </div>
    </div>
  );
}
