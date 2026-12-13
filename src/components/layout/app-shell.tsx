"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  BookOpen,
  CandlestickChart,
  Compass,
  Flame,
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
  Users,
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

const NAV_ITEMS = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/learn", label: "Learn", icon: BookOpen },
  { href: "/trade", label: "Trade", icon: CandlestickChart },
  { href: "/portfolio", label: "Portfolio", icon: PieChart },
  { href: "/studio", label: "Studio", icon: Layers },
];

const EXTRA_NAV = [
  { href: "/challenges", label: "Challenges", icon: Trophy },
  { href: "/community", label: "Community", icon: Users },
  { href: "/journal", label: "Journal", icon: NotebookPen },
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
              className="liquid-glass hidden items-center gap-0.5 rounded-full p-1 lg:flex"
            >
              {[...NAV_ITEMS, ...EXTRA_NAV].map((item) => {
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    data-tour={`nav-${item.label.toLowerCase()}`}
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-all",
                      active
                        ? "bg-bg-elevated text-text-primary shadow-surface"
                        : "text-text-secondary hover:text-text-primary"
                    )}
                  >
                    <Icon className="hidden h-3.5 w-3.5 xl:block" strokeWidth={1.6} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
              {data?.user.canAccessChat || data?.user.role === "ADMIN" ? (
                <Link
                  href="/chat"
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-all",
                    pathname.startsWith("/chat")
                      ? "bg-bg-elevated text-text-primary shadow-surface"
                      : "text-text-secondary hover:text-text-primary"
                  )}
                >
                  <MessageSquare className="hidden h-3.5 w-3.5 xl:block" strokeWidth={1.6} />
                  <span>Chat (beta)</span>
                </Link>
              ) : null}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {data?.user ? (
              <Link
                href="/profile"
                title="Profile"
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
                  <span className="hidden items-center gap-2 font-mono tabular-nums text-text-secondary 2xl:inline-flex">
                    <span className="inline-flex items-center gap-1">
                      <Flame className="h-3.5 w-3.5 text-accent" strokeWidth={1.6} />
                      {profile.currentStreak}d
                    </span>
                    <span className="h-3 w-px bg-border-subtle" />
                    <span className="font-medium text-text-primary">{profile.xp} XP</span>
                  </span>
                ) : null}
              </Link>
            ) : null}

            {data?.user.role === "ADMIN" ? (
              <Link
                href="/admin"
                aria-label="Admin panel"
                className={cn(
                  "liquid-glass inline-flex h-8 w-8 shrink-0 items-center justify-center gap-1.5 rounded-full text-xs font-medium text-text-secondary transition-colors hover:text-text-primary sm:h-9 sm:w-auto sm:px-3",
                  pathname.startsWith("/admin") && "text-accent"
                )}
              >
                <ShieldCheck className="h-4 w-4" strokeWidth={1.6} />
                <span className="hidden xl:inline">Admin</span>
              </Link>
            ) : null}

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

            <button
              type="button"
              onClick={() => {
                setTourIndex(0);
                setTourOpen(true);
              }}
              aria-label="Replay guided tour"
              title="Guided tour"
              className="liquid-glass hidden h-9 w-9 shrink-0 items-center justify-center rounded-full text-text-secondary transition-colors hover:text-text-primary sm:inline-flex"
            >
              <Compass className="h-4 w-4" strokeWidth={1.6} />
            </button>

            <AccentSwitcher className="hidden rounded-full 2xl:inline-flex" />

            <button
              type="button"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="liquid-glass inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-text-secondary transition-colors hover:text-text-primary sm:h-9 sm:w-9"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" strokeWidth={1.6} />
              ) : (
                <Moon className="h-4 w-4" strokeWidth={1.6} />
              )}
            </button>

            <Link
              href="/settings"
              data-tour="btn-settings"
              aria-label="Settings"
              title="Settings"
              className={cn(
                "liquid-glass inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-text-secondary transition-colors hover:text-text-primary sm:h-9 sm:w-9",
                pathname === "/settings" && "text-text-primary"
              )}
            >
              <Settings className="h-4 w-4" strokeWidth={1.6} />
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sign out"
              title="Sign out"
              className="liquid-glass inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-text-secondary transition-colors hover:text-text-primary sm:h-9 sm:w-9"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.6} />
            </button>
          </div>
        </div>

        {/* Tablet & mobile quick links for secondary areas */}
        <div className="flex items-center gap-1.5 overflow-x-auto border-t border-border-subtle/70 px-4 py-1.5 text-xs lg:hidden">
          {EXTRA_NAV.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 transition-colors",
                  active
                    ? "bg-accent-soft font-medium text-accent"
                    : "text-text-secondary hover:bg-bg-subtle"
                )}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>{item.label}</span>
              </Link>
            );
          })}
          {profile ? (
            <Link
              href="/profile"
              className={cn(
                "liquid-glass ml-auto inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px]",
                pathname === "/profile" && "text-accent"
              )}
            >
              <span>{profile.currentStreak}d</span>
              <span className="font-mono font-medium tabular-nums text-text-primary">
                {profile.xp} XP
              </span>
            </Link>
          ) : null}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pb-10 pt-8 sm:px-6">{children}</main>

      <footer className="mx-auto max-w-7xl border-t border-border-subtle/70 px-4 pb-28 pt-6 text-xs text-text-muted sm:px-6 lg:pb-10">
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

      {/* Floating Frosted Mobile Dock (< 1024px) */}
      <nav
        aria-label="Mobile navigation"
        className="liquid-glass fixed inset-x-3 bottom-3 z-30 flex items-center justify-around rounded-2xl py-2 shadow-floating lg:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex min-h-[44px] flex-col items-center justify-center gap-0.5 px-2.5 py-1 text-[11px] transition-colors",
                active ? "font-medium text-accent" : "text-text-secondary"
              )}
            >
              <Icon className="h-4 w-4" strokeWidth={1.6} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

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
