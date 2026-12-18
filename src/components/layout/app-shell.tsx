"use client";

import React from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  BookOpen,
  CandlestickChart,
  ChevronDown,
  Compass,
  Flame,
  Grid2x2,
  Layers,
  LayoutDashboard,
  LogOut,
  MessageCircleQuestion,
  MessageSquare,
  Moon,
  NotebookPen,
  PieChart,
  Settings,
  ShieldCheck,
  Sun,
  Trophy,
  User,
  Users,
  X,
} from "lucide-react";
import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/stores/ui-store";
import { Button } from "@/components/ui/button";
import { AccentSwitcher } from "@/components/ui/accent-switcher";
import { GuidedTour } from "@/components/layout/guided-tour";
import { Modal } from "@/components/ui/modal";
import { ScrollProgressBar } from "@/components/motion/primitives";
import { TutorDrawer } from "@/components/tutor/tutor-drawer";
import { useQuery, useQueryClient } from "@tanstack/react-query";

interface MeResponse {
  user: {
    id: string;
    name: string;
    email: string;
    avatarUrl?: string | null;
    role: string;
    canAccessChat?: boolean;
    unreadNotificationsCount?: number;
    defaultPortfolioId: string | null;
    profile: {
      xp: number;
      currentStreak: number;
      preferredCurrency: "INR" | "USD";
      onboardingCompleted: boolean;
      tourCompleted: boolean;
      afterHoursPractice: boolean;
    } | null;
  };
}

const CORE_NAV = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/learn", label: "Learn", icon: BookOpen },
];

const MORE_NAV = [
  { href: "/trade", label: "Trade", desc: "Paper simulator", icon: CandlestickChart },
  { href: "/portfolio", label: "Portfolio", desc: "Holdings & health", icon: PieChart },
  { href: "/studio", label: "Studio", desc: "Ideal blueprint", icon: Layers },
  { href: "/challenges", label: "Challenges", desc: "Weekly & historical", icon: Trophy },
  { href: "/community", label: "Community", desc: "Leaderboard", icon: Users },
  { href: "/journal", label: "Journal", desc: "Trade notes", icon: NotebookPen },
];

const MOBILE_TABS = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/learn", label: "Learn", icon: BookOpen },
  { href: "/trade", label: "Trade", icon: CandlestickChart },
  { href: "/portfolio", label: "Portfolio", icon: PieChart },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();

  const theme = useUiStore((s) => s.theme);
  const setTheme = useUiStore((s) => s.setTheme);
  const setTutorOpen = useUiStore((s) => s.setTutorOpen);
  const tourOpen = useUiStore((s) => s.tourOpen);
  const setTourOpen = useUiStore((s) => s.setTourOpen);
  const [tourIndex, setTourIndex] = React.useState(0);
  const [notifOpen, setNotifOpen] = React.useState(false);
  const [moreOpen, setMoreOpen] = React.useState(false);
  const [avatarOpen, setAvatarOpen] = React.useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = React.useState(false);
  const moreRef = React.useRef<HTMLDivElement | null>(null);
  const avatarRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    setMoreOpen(false);
    setAvatarOpen(false);
    setMobileMoreOpen(false);
  }, [pathname]);

  React.useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("[data-portal-dropdown]")) return;
      if (moreRef.current && !moreRef.current.contains(target)) {
        setMoreOpen(false);
      }
      if (avatarRef.current && !avatarRef.current.contains(target)) {
        setAvatarOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const notifsQuery = useQuery<{
    notifications: Array<{
      id: string;
      title: string;
      body: string;
      isRead: boolean;
      createdAt: string;
    }>;
  }>({
    queryKey: ["notifications"],
    enabled: notifOpen,
    queryFn: async () => {
      const r = await fetch("/api/notifications");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const { data } = useQuery<MeResponse>({
    queryKey: ["me"],
    queryFn: async () => {
      const res = await fetch("/api/auth/me");
      if (!res.ok) throw new Error("UNAUTH");
      return res.json();
    },
    retry: false,
  });

  React.useEffect(() => {
    if (
      data?.user.profile &&
      !data.user.profile.tourCompleted &&
      data.user.profile.onboardingCompleted
    ) {
      const seenKey = `idkstock_tour_prompted_${data.user.id}`;
      if (!window.sessionStorage.getItem(seenKey)) {
        window.sessionStorage.setItem(seenKey, "1");
        setTourOpen(true);
      }
    }
  }, [data, setTourOpen]);

  async function finishTour() {
    setTourOpen(false);
    setTourIndex(0);
    await fetch("/api/profile/tour", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tourCompleted: true }),
    }).catch(() => undefined);
    queryClient.invalidateQueries({ queryKey: ["me"] });
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    queryClient.clear();
    router.push("/");
  }

  const profile = data?.user.profile;

  return (
    <div className="min-h-screen bg-bg-canvas text-text-primary">
      <ScrollProgressBar ariaLabel="Page scroll progress" />

      {/* Architectural Sticky Header */}
      <header className="glass-surface sticky top-0 z-30 border-b border-border-subtle">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex shrink-0 items-center gap-2 text-sm font-semibold tracking-tight text-text-primary"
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

            <nav
              aria-label="Main navigation"
              className="hidden items-center gap-0.5 rounded-full border border-border-subtle bg-bg-surface/80 p-1 shadow-surface lg:flex"
            >
              {CORE_NAV.map((item) => {
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    data-tour={`nav-${item.label.toLowerCase()}`}
                    className={cn(
                      "relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
                      active
                        ? "text-text-primary"
                        : "text-text-secondary hover:text-text-primary"
                    )}
                  >
                    {active ? (
                      <motion.span
                        layoutId="desktop-nav-pill"
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                        className="absolute inset-0 rounded-full bg-bg-elevated shadow-surface"
                      />
                    ) : null}
                    <Icon className="relative z-10 h-3.5 w-3.5" strokeWidth={1.6} />
                    <span className="relative z-10">{item.label}</span>
                  </Link>
                );
              })}

              {/* More ▾ dropdown for Trade, Portfolio, Studio, Challenges, Community, Journal */}
              <div ref={moreRef} className="relative">
                <button
                  type="button"
                  data-tour="nav-more"
                  onClick={() => setMoreOpen((v) => !v)}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition-all",
                    moreOpen || MORE_NAV.some((m) => pathname.startsWith(m.href))
                      ? "bg-bg-elevated text-text-primary shadow-surface"
                      : "text-text-secondary hover:text-text-primary"
                  )}
                >
                  <span>More</span>
                  <ChevronDown
                    className={cn(
                      "h-3.5 w-3.5 transition-transform duration-150",
                      moreOpen && "rotate-180"
                    )}
                  />
                </button>

                {moreOpen && typeof document !== "undefined" && moreRef.current
                  ? createPortal(
                      <div
                        data-portal-dropdown
                        style={{
                          position: "fixed",
                          top: `${moreRef.current.getBoundingClientRect().bottom + 8}px`,
                          left: `${moreRef.current.getBoundingClientRect().left}px`,
                          backgroundColor:
                            theme === "dark"
                              ? "rgba(20, 23, 29, 0.35)"
                              : "rgba(255, 255, 255, 0.45)",
                          backdropFilter: "blur(24px)",
                          WebkitBackdropFilter: "blur(24px)",
                        }}
                        className="z-50 w-64 overflow-hidden rounded-2xl border border-border-strong p-2 shadow-2xl"
                      >
                        <div className="space-y-0.5">
                          {MORE_NAV.map((item) => {
                            const active =
                              pathname === item.href || pathname.startsWith(`${item.href}/`);
                            const Icon = item.icon;
                            return (
                              <Link
                                key={item.href}
                                href={item.href}
                                className={cn(
                                  "flex items-center gap-3 rounded-xl px-3 py-2 text-xs transition-colors",
                                  active
                                    ? "bg-accent-soft text-accent"
                                    : "text-text-secondary hover:bg-bg-subtle/70 hover:text-text-primary"
                                )}
                              >
                                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.6} />
                                <div className="min-w-0">
                                  <p className="font-medium text-text-primary">{item.label}</p>
                                  <p className="text-[11px] text-text-muted">{item.desc}</p>
                                </div>
                              </Link>
                            );
                          })}
                        </div>
                      </div>,
                      document.body
                    )
                  : null}
              </div>

              {data?.user.canAccessChat || data?.user.role === "ADMIN" ? (
                <Link
                  href="/chat"
                  className={cn(
                    "relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
                    pathname.startsWith("/chat")
                      ? "text-text-primary"
                      : "text-text-secondary hover:text-text-primary"
                  )}
                >
                  {pathname.startsWith("/chat") ? (
                    <motion.span
                      layoutId="desktop-nav-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-full bg-bg-elevated shadow-surface"
                    />
                  ) : null}
                  <MessageSquare className="relative z-10 h-3.5 w-3.5" strokeWidth={1.6} />
                  <span className="relative z-10">Chat (beta)</span>
                </Link>
              ) : null}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              aria-label="Notifications"
              title="Notifications"
              className="liquid-glass relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-text-secondary transition-colors hover:text-text-primary sm:h-9 sm:w-9"
            >
              <Bell className="h-4 w-4" strokeWidth={1.6} />
              {(data?.user.unreadNotificationsCount ?? 0) > 0 ? (
                <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-accent" />
              ) : null}
            </button>

            <Button
              variant="secondary"
              size="sm"
              data-tour="btn-study-guide"
              onClick={() => setTutorOpen(true)}
              aria-label="Open study guide"
              className="h-8 px-2.5 sm:h-9 sm:px-3.5"
            >
              <MessageCircleQuestion className="h-4 w-4 text-accent" strokeWidth={1.6} />
              <span className="hidden whitespace-nowrap sm:inline">Study Guide</span>
            </Button>

            {data?.user ? (
              <div ref={avatarRef} className="relative">
                <button
                  type="button"
                  data-tour="btn-settings"
                  onClick={() => setAvatarOpen((v) => !v)}
                  aria-label="Account menu"
                  className="liquid-glass inline-flex h-8 shrink-0 items-center gap-2 whitespace-nowrap rounded-full pl-1.5 pr-2.5 text-xs transition-colors hover:bg-bg-elevated sm:h-9"
                >
                  <span className="h-6 w-6 shrink-0 overflow-hidden rounded-full border border-border-subtle bg-bg-elevated">
                    {data.user.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={data.user.avatarUrl}
                        alt={data.user.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-[10px] font-semibold text-accent">
                        {data.user.name.slice(0, 1).toUpperCase()}
                      </span>
                    )}
                  </span>
                  {profile ? (
                    <span className="hidden items-center gap-2 font-mono tabular-nums text-text-secondary xl:inline-flex">
                      <span className="inline-flex items-center gap-1">
                        <Flame className="h-3.5 w-3.5 text-accent" strokeWidth={1.6} />
                        {profile.currentStreak}d
                      </span>
                      <span className="h-3 w-px bg-border-subtle" />
                      <span className="font-medium text-text-primary">{profile.xp} XP</span>
                    </span>
                  ) : null}
                  <ChevronDown
                    className={cn(
                      "h-3.5 w-3.5 text-text-muted transition-transform duration-150",
                      avatarOpen && "rotate-180"
                    )}
                  />
                </button>

                {avatarOpen && typeof document !== "undefined" && avatarRef.current
                  ? createPortal(
                      <div
                        data-portal-dropdown
                        style={{
                          position: "fixed",
                          top: `${avatarRef.current.getBoundingClientRect().bottom + 8}px`,
                          right: `${window.innerWidth - avatarRef.current.getBoundingClientRect().right}px`,
                          backgroundColor:
                            theme === "dark"
                              ? "rgba(20, 23, 29, 0.35)"
                              : "rgba(255, 255, 255, 0.45)",
                          backdropFilter: "blur(24px)",
                          WebkitBackdropFilter: "blur(24px)",
                        }}
                        className="z-50 w-56 overflow-hidden rounded-2xl border border-border-strong p-2 shadow-2xl"
                      >
                        <div className="border-b border-border-subtle px-3 py-2">
                          <p className="truncate text-xs font-semibold text-text-primary">
                            {data.user.name}
                          </p>
                          <p className="truncate text-[11px] text-text-muted">{data.user.email}</p>
                        </div>

                        <div className="mt-1.5 space-y-0.5 text-xs">
                          <Link
                            href="/profile"
                            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-text-secondary transition-colors hover:bg-bg-subtle/70 hover:text-text-primary"
                          >
                            <User className="h-3.5 w-3.5" strokeWidth={1.6} />
                            <span>Profile</span>
                          </Link>

                          {data.user.role === "ADMIN" ? (
                            <Link
                              href="/admin"
                              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-text-secondary transition-colors hover:bg-bg-subtle/70 hover:text-text-primary"
                            >
                              <ShieldCheck className="h-3.5 w-3.5 text-accent" strokeWidth={1.6} />
                              <span>Admin panel</span>
                            </Link>
                          ) : null}

                          <button
                            type="button"
                            onClick={() => {
                              setAvatarOpen(false);
                              setTourIndex(0);
                              setTourOpen(true);
                            }}
                            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-text-secondary transition-colors hover:bg-bg-subtle/70 hover:text-text-primary"
                          >
                            <Compass className="h-3.5 w-3.5" strokeWidth={1.6} />
                            <span>Guided tour</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-text-secondary transition-colors hover:bg-bg-subtle/70 hover:text-text-primary"
                          >
                            {theme === "dark" ? (
                              <Sun className="h-3.5 w-3.5" strokeWidth={1.6} />
                            ) : (
                              <Moon className="h-3.5 w-3.5" strokeWidth={1.6} />
                            )}
                            <span>{theme === "dark" ? "Light mode" : "Dark mode"}</span>
                          </button>

                          <Link
                            href="/settings"
                            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-text-secondary transition-colors hover:bg-bg-subtle/70 hover:text-text-primary"
                          >
                            <Settings className="h-3.5 w-3.5" strokeWidth={1.6} />
                            <span>Settings</span>
                          </Link>

                          <div className="my-1 border-t border-border-subtle" />

                          <button
                            type="button"
                            onClick={handleLogout}
                            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-loss transition-colors hover:bg-bg-subtle/70"
                          >
                            <LogOut className="h-3.5 w-3.5" strokeWidth={1.6} />
                            <span>Sign out</span>
                          </button>
                        </div>
                      </div>,
                      document.body
                    )
                  : null}
              </div>
            ) : null}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6 lg:pb-12 lg:pt-8">{children}</main>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile bottom navigation"
        className="liquid-glass fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-border-subtle px-2 py-2 lg:hidden"
      >
        {MOBILE_TABS.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative flex flex-col items-center gap-0.5 rounded-xl px-3.5 py-1 text-[10px] font-medium transition-transform duration-100 active:scale-95",
                active ? "text-accent" : "text-text-secondary"
              )}
            >
              {active ? (
                <motion.span
                  layoutId="mobile-tab-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-accent-soft"
                />
              ) : null}
              <Icon className="relative z-10 h-4 w-4" strokeWidth={1.7} />
              <span className="relative z-10">{item.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMoreOpen(true)}
          className={cn(
            "relative flex flex-col items-center gap-0.5 rounded-xl px-3.5 py-1 text-[10px] font-medium transition-transform duration-100 active:scale-95",
            mobileMoreOpen ? "text-accent" : "text-text-secondary"
          )}
        >
          <Grid2x2 className="h-4 w-4" strokeWidth={1.7} />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile Slide-Up More Sheet (GPU-accelerated, zero-jitter) */}
      <AnimatePresence>
        {mobileMoreOpen ? (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="fixed inset-0 bg-black/55"
              onClick={() => setMobileMoreOpen(false)}
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 34, mass: 0.85 }}
              style={{ willChange: "transform" }}
              className="fixed inset-x-0 bottom-0 z-50 rounded-t-3xl border-t border-border-strong bg-bg-surface px-5 pb-8 pt-3 shadow-2xl"
            >
              <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-border-strong" />
              <div className="mb-4 flex items-center justify-between">
                <span className="text-sm font-semibold text-text-primary">More</span>
                <button
                  type="button"
                  onClick={() => setMobileMoreOpen(false)}
                  aria-label="Close menu"
                  className="rounded-full p-1.5 text-text-muted transition-colors hover:bg-bg-subtle hover:text-text-primary active:scale-95"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {MORE_NAV.slice(2).map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="flex items-center gap-2.5 rounded-2xl border border-border-subtle bg-bg-elevated/70 p-3 text-xs font-medium text-text-primary transition-transform duration-100 active:scale-95"
                    >
                      <Icon className="h-4 w-4 text-accent" strokeWidth={1.6} />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
                {data?.user.canAccessChat || data?.user.role === "ADMIN" ? (
                  <Link
                    href="/chat"
                    className="flex items-center gap-2.5 rounded-2xl border border-border-subtle bg-bg-elevated/70 p-3 text-xs font-medium text-text-primary transition-transform duration-100 active:scale-95"
                  >
                    <MessageSquare className="h-4 w-4 text-accent" strokeWidth={1.6} />
                    <span>Chat (beta)</span>
                  </Link>
                ) : null}
                <Link
                  href="/profile"
                  className="flex items-center gap-2.5 rounded-2xl border border-border-subtle bg-bg-elevated/70 p-3 text-xs font-medium text-text-primary transition-transform duration-100 active:scale-95"
                >
                  <User className="h-4 w-4 text-accent" strokeWidth={1.6} />
                  <span>Profile</span>
                </Link>
                <Link
                  href="/settings"
                  className="flex items-center gap-2.5 rounded-2xl border border-border-subtle bg-bg-elevated/70 p-3 text-xs font-medium text-text-primary transition-transform duration-100 active:scale-95"
                >
                  <Settings className="h-4 w-4 text-accent" strokeWidth={1.6} />
                  <span>Settings</span>
                </Link>
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>

      <footer className="mx-auto hidden max-w-7xl border-t border-border-subtle/70 px-4 pb-10 pt-6 text-xs text-text-muted sm:px-6 lg:block">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span>{BRAND.name}</span>
          <div className="flex flex-wrap items-center gap-5">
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
        </div>
      </footer>

      <TutorDrawer />

      {/* Skippable & Replayable 10-Step Guided Tour */}
      <GuidedTour
        open={tourOpen}
        stepIndex={tourIndex}
        onStepChange={setTourIndex}
        onFinish={finishTour}
      />

      {/* In-app Notifications Modal */}
      <Modal
        open={notifOpen}
        onOpenChange={setNotifOpen}
        title="Notifications"
        description="Updates on your portfolio requests, milestones, and challenges."
      >
        <div className="space-y-3">
          {(notifsQuery.data?.notifications ?? []).length === 0 ? (
            <p className="py-4 text-center text-xs text-text-muted">
              You&apos;re all caught up — no new updates right now.
            </p>
          ) : (
            <div className="max-h-72 space-y-2 overflow-y-auto">
              {(notifsQuery.data?.notifications ?? []).map((n) => (
                <div
                  key={n.id}
                  className="rounded-xl border border-border-subtle bg-bg-elevated/40 p-3 text-xs"
                >
                  <p className="font-semibold text-text-primary">{n.title}</p>
                  <p className="mt-1 text-text-secondary">{n.body}</p>
                </div>
              ))}
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={async () => {
                await fetch("/api/notifications", { method: "PATCH" });
                queryClient.invalidateQueries({ queryKey: ["me"] });
                queryClient.invalidateQueries({ queryKey: ["notifications"] });
              }}
            >
              Mark all read
            </Button>
            <Button size="sm" onClick={() => setNotifOpen(false)}>
              Close
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
