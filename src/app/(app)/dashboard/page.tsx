"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CandlestickChart,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Disclaimer } from "@/components/disclaimer";
import { CountUpNumber, FadeSlide } from "@/components/motion/primitives";

interface MeData {
  user: {
    name: string;
    defaultPortfolioId: string | null;
    profile: {
      skillLevel: "BEGINNER" | "SOME_KNOWLEDGE";
      preferredCurrency: "INR" | "USD";
      xp: number;
      currentStreak: number;
      recommendedCourseIds: string[];
    } | null;
  };
}

interface CoursesData {
  courses: Array<{
    id: string;
    slug: string;
    title: string;
    subtitle: string;
    progressPercent: number;
    completedLessonCount: number;
    lessonCount: number;
    isOutlineOnly: boolean;
  }>;
}

interface PortfolioDetailData {
  portfolio: {
    id: string;
    name: string;
    currency: "INR" | "USD";
    totalValueNumeric: number;
    totalValueDisplay: string;
    cashDisplay: string;
    dayChangeDisplay: string;
    dayChangePercent: number;
    totalPnlMinor: string;
    totalPnlDisplay: string;
    totalPnlPercent: number;
    holdings: Array<{
      symbol: string;
      name: string;
      marketValueDisplay: string;
      pnlPercent: number;
    }>;
  };
}

export default function DashboardPage() {
  const meQuery = useQuery<MeData>({
    queryKey: ["me"],
    queryFn: async () => {
      const r = await fetch("/api/auth/me");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const coursesQuery = useQuery<CoursesData>({
    queryKey: ["courses"],
    queryFn: async () => {
      const r = await fetch("/api/courses");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const portId = meQuery.data?.user.defaultPortfolioId;
  const portfolioQuery = useQuery<PortfolioDetailData>({
    queryKey: ["portfolio", portId],
    enabled: Boolean(portId),
    queryFn: async () => {
      const r = await fetch(`/api/portfolios/${portId}`);
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const recsQuery = useQuery<{
    dailyOneMinuteLesson: {
      slug: string;
      title: string;
      summary: string;
      estimatedMinutes: number;
    } | null;
    revisitThese: Array<{
      conceptTag: string;
      recommendedLesson: { slug: string; title: string } | null;
    }>;
    dueReviews: Array<{ scheduleId: string }>;
  }>({
    queryKey: ["learn-recommendations"],
    retry: false,
    queryFn: async () => {
      const r = await fetch("/api/learn/recommendations");
      if (!r.ok) throw new Error("Skipped");
      return r.json();
    },
  });

  if (meQuery.isLoading || coursesQuery.isLoading) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-24 w-full max-w-xl" />
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-52 w-full" />
          <Skeleton className="h-52 w-full" />
        </div>
      </div>
    );
  }

  if (meQuery.isError || !meQuery.data) {
    return (
      <div className="liquid-glass rounded-2xl p-8 text-center">
        <p className="text-sm text-text-secondary">
          We couldn&apos;t load your home summary right now.
        </p>
        <Button className="mt-4" size="sm" onClick={() => meQuery.refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  const { user } = meQuery.data;
  const skillLabel =
    user.profile?.skillLevel === "SOME_KNOWLEDGE" ? "Some knowledge" : "Beginner path";
  const liveCourses = (coursesQuery.data?.courses ?? []).filter((c) => !c.isOutlineOnly);
  const unfinishedCourses = liveCourses.filter((c) => c.completedLessonCount < c.lessonCount);
  const preferredSlugs = user.profile?.recommendedCourseIds ?? ["foundations"];
  const recommendedCourse =
    preferredSlugs
      .map((slug) => unfinishedCourses.find((c) => c.slug === slug))
      .find(Boolean) ??
    unfinishedCourses[0] ??
    liveCourses[0];

  const port = portfolioQuery.data?.portfolio;
  const currency = port?.currency ?? user.profile?.preferredCurrency ?? "INR";
  const formatVal = (val: number) =>
    new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(val);

  const isPositiveTotal = port ? Number(port.totalPnlMinor) >= 0 : true;
  const totalLessons = liveCourses.reduce((acc, c) => acc + c.lessonCount, 0);
  const totalDone = liveCourses.reduce((acc, c) => acc + c.completedLessonCount, 0);
  const overallPct = totalLessons > 0 ? Math.round((totalDone / totalLessons) * 100) : 0;
  const currentLevelLabel =
    overallPct >= 75 ? "Advanced" : overallPct >= 35 ? "Intermediate" : "Basic";

  return (
    <div className="space-y-10">
      {/* Studio Greeting Band */}
      <FadeSlide className="flex flex-wrap items-end justify-between gap-4 border-b border-border-subtle pb-7">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <Badge tone="accent">{skillLabel}</Badge>
            <span className="font-mono text-xs tabular-nums text-text-muted">
              {user.profile?.xp ?? 0} learning points · {user.profile?.currentStreak ?? 0}-day
              streak
            </span>
          </div>
          <h1 className="mt-3 text-3xl font-medium tracking-[-0.04em] text-text-primary sm:text-4xl">
            Welcome back,{" "}
            <em className="editorial-serif text-text-secondary">{user.name.split(" ")[0]}</em>
          </h1>
          <p className="mt-1.5 text-sm text-text-secondary sm:text-base">
            Learn one clear idea, try it in the market, and check how your virtual portfolio
            responds.
          </p>
        </div>

        <Disclaimer />
      </FadeSlide>

      {/* Overall Curriculum Progress Bar */}
      {totalLessons > 0 ? (
        <FadeSlide
          delay={0.02}
          className="liquid-glass rounded-2xl p-5 shadow-surface sm:px-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2.5">
              <Badge tone="accent">{currentLevelLabel} level</Badge>
              <span className="font-medium text-text-primary">Overall learning progress</span>
            </div>
            <span className="font-mono text-[11px] tabular-nums text-text-muted">
              {totalDone} / {totalLessons} lessons ({overallPct}%)
            </span>
          </div>
          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-bg-subtle">
            <div
              className="h-full rounded-full bg-accent transition-all duration-slow"
              style={{ width: `${overallPct}%` }}
            />
          </div>
        </FadeSlide>
      ) : null}

      {/* Primary Split Studio Focus */}
      <div className="grid gap-8 lg:grid-cols-[1.15fr_1fr]">
        {/* Next Step in Learning */}
        <FadeSlide
          delay={0.04}
          className="liquid-glass flex flex-col justify-between rounded-2xl p-6 shadow-surface sm:p-7"
        >
          <div>
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-accent">
                Pick up where you left off
              </span>
              <Link
                href="/learn"
                className="font-mono text-[11px] text-text-secondary transition-colors hover:text-text-primary"
              >
                All courses →
              </Link>
            </div>

            {recommendedCourse ? (
              <div className="mt-5">
                <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-border-subtle bg-bg-elevated px-3 py-1 font-mono text-[11px] text-accent">
                  <span>
                    Next: Lesson{" "}
                    {Math.min(
                      recommendedCourse.lessonCount,
                      recommendedCourse.completedLessonCount + 1
                    )}{" "}
                    of {recommendedCourse.lessonCount}
                  </span>
                </div>
                <h2 className="text-2xl font-medium tracking-tight text-text-primary">
                  {recommendedCourse.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-text-secondary">
                  {recommendedCourse.subtitle}
                </p>

                <div className="mt-6">
                  <div className="flex items-center justify-between font-mono text-[11px] tabular-nums text-text-muted">
                    <span>
                      {recommendedCourse.completedLessonCount} of {recommendedCourse.lessonCount}{" "}
                      lessons finished
                    </span>
                    <span>{recommendedCourse.progressPercent}%</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-bg-subtle">
                    <div
                      className="h-full rounded-full bg-accent transition-all duration-slow"
                      style={{ width: `${recommendedCourse.progressPercent}%` }}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <p className="mt-5 text-sm text-text-secondary">
                Explore the course library to begin your first lesson.
              </p>
            )}
          </div>

          {recommendedCourse ? (
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href={`/learn/${recommendedCourse.slug}`}>
                <Button size="md" variant="chrome">
                  {recommendedCourse.completedLessonCount > 0
                    ? "Continue course"
                    : "Start first lesson"}
                  <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
                </Button>
              </Link>
              <Link href="/trade">
                <Button variant="secondary" size="md">
                  <CandlestickChart className="h-4 w-4" strokeWidth={1.6} />
                  Open simulator
                </Button>
              </Link>
            </div>
          ) : null}
        </FadeSlide>

        {/* Virtual Portfolio Summary */}
        <FadeSlide
          delay={0.08}
          className="liquid-glass flex flex-col justify-between rounded-2xl p-6 shadow-surface sm:p-7"
        >
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-text-secondary">
                Virtual portfolio
              </span>
              <Link
                href="/portfolio"
                className="font-mono text-[11px] text-accent transition-colors hover:underline"
              >
                Full breakdown →
              </Link>
            </div>

            {portfolioQuery.isLoading ? (
              <div className="mt-6 space-y-3">
                <Skeleton className="h-9 w-48" />
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : port ? (
              <div className="mt-5">
                <div className="tabular-nums text-4xl font-medium tracking-[-0.04em] text-text-primary">
                  <CountUpNumber value={port.totalValueNumeric} formatter={formatVal} />
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-3 font-mono text-xs tabular-nums">
                  <span
                    className={`inline-flex items-center gap-1 font-medium ${
                      isPositiveTotal ? "text-gain" : "text-loss"
                    }`}
                  >
                    {isPositiveTotal ? (
                      <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.8} />
                    ) : (
                      <ArrowDownRight className="h-3.5 w-3.5" strokeWidth={1.8} />
                    )}
                    {port.totalPnlDisplay} ({port.totalPnlPercent >= 0 ? "+" : ""}
                    {port.totalPnlPercent}%) overall
                  </span>
                  <span className="text-text-muted">·</span>
                  <span className="text-text-secondary">Virtual cash: {port.cashDisplay}</span>
                </div>

                <div className="mt-6 border-t border-border-subtle pt-4">
                  {port.holdings.length === 0 ? (
                    <p className="text-xs leading-relaxed text-text-secondary">
                      You haven&apos;t bought any simulated companies or funds yet. Try picking one
                      in Trade to see how your money spreads out.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-text-muted">
                        Top holdings
                      </p>
                      {port.holdings.slice(0, 3).map((h) => (
                        <div
                          key={h.symbol}
                          className="flex items-center justify-between text-xs tabular-nums"
                        >
                          <Link
                            href={`/trade?symbol=${encodeURIComponent(h.symbol)}`}
                            className="font-mono font-medium text-text-primary hover:text-accent"
                          >
                            {h.symbol}
                          </Link>
                          <span className="font-mono text-text-secondary">
                            {h.marketValueDisplay}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <p className="mt-5 text-sm text-text-secondary">
                Your virtual cash is ready inside Portfolio.
              </p>
            )}
          </div>
        </FadeSlide>
      </div>

      {/* Daily One-Minute Lesson & Revisit Strip */}
      {recsQuery.data?.dailyOneMinuteLesson || (recsQuery.data?.revisitThese.length ?? 0) > 0 ? (
        <FadeSlide
          delay={0.12}
          className="liquid-glass flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6 shadow-surface"
        >
          {recsQuery.data?.dailyOneMinuteLesson ? (
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-accent">
                Quick lesson
              </span>
              <h2 className="mt-1.5 text-lg font-medium tracking-tight text-text-primary">
                {recsQuery.data.dailyOneMinuteLesson.title}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-text-secondary">
                {recsQuery.data.dailyOneMinuteLesson.summary}
              </p>
            </div>
          ) : (
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-accent">
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
                Refresher waiting
              </span>
              <p className="mt-1 text-xs text-text-secondary">
                Revisit concepts from your recent quizzes to strengthen what you&apos;ve learned.
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            {(recsQuery.data?.revisitThese.length ?? 0) > 0 ? (
              <Link href="/learn">
                <Button variant="secondary" size="sm">
                  Revisit ({recsQuery.data?.revisitThese.length})
                </Button>
              </Link>
            ) : null}
            {recsQuery.data?.dailyOneMinuteLesson ? (
              <Link href={`/learn/lessons/${recsQuery.data.dailyOneMinuteLesson.slug}`}>
                <Button size="sm" variant="chrome">
                  Read quick lesson
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
                </Button>
              </Link>
            ) : null}
          </div>
        </FadeSlide>
      ) : null}
    </div>
  );
}
