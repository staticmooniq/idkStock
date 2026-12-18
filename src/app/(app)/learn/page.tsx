"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  BookOpen,
  Check,
  Clock,
  Compass,
  Lock,
  RotateCcw,
  Search,
  Unlock,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { FadeSlide } from "@/components/motion/primitives";

interface CourseItem {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  difficulty: string;
  estimatedMinutes: number;
  isOutlineOnly: boolean;
  moduleCount: number;
  lessonCount: number;
  completedLessonCount: number;
  progressPercent: number;
  quizPassed: boolean;
  modules: Array<{ id: string; title: string; description: string }>;
}

interface TrackItem {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  difficulty: string;
  region: string;
  isOptional: boolean;
  moduleCount: number;
  approvedLessonCount: number;
  outlineCount: number;
  hiddenCount: number;
  unlockedHiddenCount: number;
  completedCount: number;
  progressPercent: number;
}

interface GlossaryItem {
  id: string;
  slug: string;
  term: string;
  plainLabel: string;
  shortExplanation: string;
  exampleText: string;
  category: string;
}

interface SearchResult {
  lessons: Array<{
    id: string;
    slug: string;
    title: string;
    summary: string;
    estimatedMinutes: number;
    lessonType: string;
    trackTitle: string | null;
    trackSlug: string | null;
  }>;
  glossary: Array<{
    id: string;
    slug: string;
    term: string;
    plainLabel: string;
    shortExplanation: string;
    category: string;
  }>;
}

interface RecommendationsResponse {
  dailyOneMinuteLesson: {
    slug: string;
    title: string;
    summary: string;
    estimatedMinutes: number;
  } | null;
  recommendedNext: Array<{
    slug: string;
    title: string;
    summary: string;
    estimatedMinutes: number;
    reason: string;
    trackOrCourse: string;
  }>;
  revisitThese: Array<{
    conceptTag: string;
    missCount: number;
    recommendedLesson: { slug: string; title: string } | null;
  }>;
  dueReviews: Array<{
    scheduleId: string;
    conceptTag: string;
    questionId: string;
    prompt: string;
    options: string[];
    correctAnswerIndex: number;
    explanation: string;
  }>;
  tuningNote: string | null;
}

export default function LearnPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"courses" | "glossary">("courses");
  const [levelFilter, setLevelFilter] = useState<"all" | "basic" | "intermediate" | "advanced">(
    "basic"
  );
  const [librarySearch, setLibrarySearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [glossarySearch, setGlossarySearch] = useState("");
  const [selectedReviewOption, setSelectedReviewOption] = useState<number | null>(null);
  const [reviewOutcome, setReviewOutcome] = useState<{
    isCorrect: boolean;
    message: string;
    explanation: string;
  } | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(librarySearch.trim()), 250);
    return () => clearTimeout(timer);
  }, [librarySearch]);

  const tracksQuery = useQuery<{
    tracks: TrackItem[];
    newlyUnlocked: Array<{ slug: string; title: string } | string>;
  }>({
    queryKey: ["tracks"],
    queryFn: async () => {
      const r = await fetch("/api/tracks");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const coursesQuery = useQuery<{ courses: CourseItem[] }>({
    queryKey: ["courses"],
    queryFn: async () => {
      const r = await fetch("/api/courses");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const recsQuery = useQuery<RecommendationsResponse>({
    queryKey: ["learn-recommendations"],
    retry: false,
    queryFn: async () => {
      const r = await fetch("/api/learn/recommendations");
      if (!r.ok) throw new Error("Skipped");
      return r.json();
    },
  });

  const searchQuery = useQuery<SearchResult>({
    queryKey: ["library-search", debouncedSearch],
    enabled: debouncedSearch.length >= 2,
    queryFn: async () => {
      const r = await fetch(`/api/search?q=${encodeURIComponent(debouncedSearch)}`);
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const glossaryQuery = useQuery<{ terms: GlossaryItem[] }>({
    queryKey: ["glossary", glossarySearch],
    enabled: tab === "glossary",
    queryFn: async () => {
      const r = await fetch(`/api/glossary?q=${encodeURIComponent(glossarySearch)}`);
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const spacedAnswerMutation = useMutation({
    mutationFn: async (input: { scheduleId: string; selectedIndex: number }) => {
      const r = await fetch("/api/learn/recommendations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!r.ok) throw new Error("Failed");
      return r.json() as Promise<{
        isCorrect: boolean;
        message: string;
        explanation: string;
      }>;
    },
    onSuccess: (res) => {
      setReviewOutcome(res);
      queryClient.invalidateQueries({ queryKey: ["learn-recommendations"] });
    },
  });

  const dueReview = recsQuery.data?.dueReviews?.[0] ?? null;

  return (
    <div className="space-y-10">
      <FadeSlide className="flex flex-wrap items-end justify-between gap-4 border-b border-border-subtle pb-7">
        <div>
          <h1 className="mt-2 text-3xl font-medium tracking-[-0.04em] text-text-primary sm:text-4xl">
            Learn at your <em className="editorial-serif text-text-secondary">own pace</em>
          </h1>
          <p className="mt-1.5 text-sm text-text-secondary sm:text-base">
            Every concept starts with an everyday Indian story before introducing formal finance
            words.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link href="/learn/certificates">
            <Button variant="secondary" size="sm">
              Certificates &amp; badges
            </Button>
          </Link>
          <div className="liquid-glass flex rounded-full p-1">
            <button
              type="button"
              onClick={() => setTab("courses")}
              className={`relative rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                tab === "courses"
                  ? "text-text-primary"
                  : "text-text-secondary hover:text-text-primary"
              }`}
            >
              {tab === "courses" ? (
                <motion.span
                  layoutId="learn-tab-pill"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  className="absolute inset-0 rounded-full bg-bg-elevated shadow-surface"
                />
              ) : null}
              <span className="relative z-10">Courses</span>
            </button>
            <button
              type="button"
              onClick={() => setTab("glossary")}
              className={`relative rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                tab === "glossary"
                  ? "text-text-primary"
                  : "text-text-secondary hover:text-text-primary"
              }`}
            >
              {tab === "glossary" ? (
                <motion.span
                  layoutId="learn-tab-pill"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  className="absolute inset-0 rounded-full bg-bg-elevated shadow-surface"
                />
              ) : null}
              <span className="relative z-10">Plain-word glossary</span>
            </button>
          </div>
        </div>
      </FadeSlide>

      {tab === "courses" ? (
        <div className="space-y-10">
          {/* Full-text search across lessons and glossary */}
          <div className="space-y-3">
            <div className="relative max-w-xl">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
                strokeWidth={1.6}
              />
              <Input
                value={librarySearch}
                onChange={(e) => setLibrarySearch(e.target.value)}
                placeholder="Search any topic or word (e.g. emergency fund, UPI, inflation)..."
                className="pl-10"
                aria-label="Search lessons and glossary"
              />
            </div>

            {debouncedSearch.length >= 2 ? (
              <div className="liquid-glass rounded-2xl p-5 shadow-floating">
                {searchQuery.isLoading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                  </div>
                ) : (searchQuery.data?.lessons.length ?? 0) === 0 &&
                  (searchQuery.data?.glossary.length ?? 0) === 0 ? (
                  <p className="text-sm text-text-secondary">
                    No published matches for &ldquo;{debouncedSearch}&rdquo;. Try another everyday
                    word like budget, bank, or risk.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {(searchQuery.data?.lessons.length ?? 0) > 0 ? (
                      <div className="space-y-2">
                        <p className="mono-eyebrow text-text-muted">Approved lessons</p>
                        <div className="divide-y divide-border-subtle rounded-xl border border-border-subtle bg-bg-surface/65">
                          {searchQuery.data?.lessons.map((l) => (
                            <Link
                              key={l.id}
                              href={`/learn/lessons/${l.slug}`}
                              className="flex items-center justify-between gap-4 px-4 py-3.5 transition-colors hover:bg-bg-elevated"
                            >
                              <div>
                                <p className="text-sm font-medium text-text-primary">{l.title}</p>
                                <p className="mt-0.5 text-xs text-text-secondary">{l.summary}</p>
                              </div>
                              <div className="flex shrink-0 items-center gap-2 font-mono text-xs text-text-muted">
                                {l.trackTitle ? <span>{l.trackTitle}</span> : null}
                                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
                              </div>
                            </Link>
                          ))}
                        </div>
                      </div>
                    ) : null}

                    {(searchQuery.data?.glossary.length ?? 0) > 0 ? (
                      <div className="space-y-2">
                        <p className="mono-eyebrow text-text-muted">Glossary definitions</p>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {searchQuery.data?.glossary.map((g) => (
                            <div
                              key={g.id}
                              className="rounded-xl border border-border-subtle bg-bg-surface/65 p-3.5"
                            >
                              <p className="text-xs font-medium text-text-primary">
                                {g.plainLabel}{" "}
                                <span className="font-mono text-text-muted">({g.term})</span>
                              </p>
                              <p className="mt-1 text-xs text-text-secondary">
                                {g.shortExplanation}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                )}
              </div>
            ) : null}
          </div>

          {/* Newly unlocked notification bar */}
          {(tracksQuery.data?.newlyUnlocked.length ?? 0) > 0 ? (
            <div className="flex items-center gap-3 rounded-2xl border border-accent/35 bg-accent/10 px-4 py-3.5 text-sm text-text-primary">
              <Unlock className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.6} />
              <span>
                Unlocked new hidden module(s):{" "}
                {(tracksQuery.data?.newlyUnlocked ?? [])
                  .map((u) => (typeof u === "string" ? u : u.title))
                  .join(", ")}
                .
              </span>
            </div>
          ) : null}

          {/* Full 12-Track Library grouped by 3 Levels */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-medium tracking-tight text-text-primary">
                  Learning tracks
                </h2>
                <p className="text-xs text-text-secondary">
                  Organized into Basic, Intermediate, and Advanced so you always know where to
                  start.
                </p>
              </div>
              <div className="flex flex-wrap gap-1 rounded-xl border border-border-subtle bg-bg-elevated p-1 text-xs">
                {(
                  [
                    { id: "basic", label: "1. Basic (Start here)" },
                    { id: "intermediate", label: "2. Intermediate" },
                    { id: "advanced", label: "3. Advanced" },
                    { id: "all", label: "All (12)" },
                  ] as const
                ).map((lvl) => (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => setLevelFilter(lvl.id)}
                    className={`relative rounded-lg px-3 py-1.5 font-medium transition-colors ${
                      levelFilter === lvl.id
                        ? "text-accent-contrast"
                        : "text-text-secondary hover:text-text-primary"
                    }`}
                  >
                    {levelFilter === lvl.id ? (
                      <motion.span
                        layoutId="learn-level-pill"
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                        className="absolute inset-0 rounded-lg bg-accent"
                      />
                    ) : null}
                    <span className="relative z-10">{lvl.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {tracksQuery.isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-28 w-full" />
                <Skeleton className="h-28 w-full" />
              </div>
            ) : tracksQuery.isError ? (
              <div className="liquid-glass rounded-2xl p-6 text-center">
                <p className="text-sm text-text-secondary">
                  We couldn&apos;t load the learning tracks right now.
                </p>
                <Button size="sm" className="mt-3" onClick={() => tracksQuery.refetch()}>
                  Try again
                </Button>
              </div>
            ) : (
              <div className="liquid-glass divide-y divide-border-subtle rounded-2xl">
                {(tracksQuery.data?.tracks ?? [])
                  .filter((track) => {
                    if (levelFilter === "all") return true;
                    const basicSlugs = new Set([
                      "money-basics",
                      "banking-and-insurance",
                      "markets-101",
                    ]);
                    const interSlugs = new Set([
                      "reading-companies",
                      "reading-charts",
                      "building-portfolios",
                      "trading-practice",
                    ]);
                    if (levelFilter === "basic") return basicSlugs.has(track.slug);
                    if (levelFilter === "intermediate") return interSlugs.has(track.slug);
                    return !basicSlugs.has(track.slug) && !interSlugs.has(track.slug);
                  })
                  .map((track, idx) => (
                  <div
                    key={track.id}
                    className="p-5 transition-colors hover:bg-bg-elevated/35 sm:p-6"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="max-w-2xl">
                        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-text-muted">
                          <span>{idx + 1 < 10 ? `0${idx + 1}` : idx + 1}</span>
                          <span>·</span>
                          <span>{track.moduleCount} modules</span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1">
                            <Compass className="h-3 w-3" strokeWidth={1.6} />
                            {track.region === "INDIA" ? "India focus" : "Global"}
                          </span>
                          {track.hiddenCount > 0 ? (
                            <>
                              <span>·</span>
                              <span className="inline-flex items-center gap-1">
                                <Lock className="h-3 w-3" strokeWidth={1.6} />
                                {track.unlockedHiddenCount} of {track.hiddenCount} hidden unlocked
                              </span>
                            </>
                          ) : null}
                          {track.approvedLessonCount === 0 && track.outlineCount > 0 ? (
                            <Badge>In review / Coming soon</Badge>
                          ) : null}
                        </div>
                        <h3 className="mt-1.5 text-base font-medium text-text-primary">
                          {track.title}
                        </h3>
                        <p className="mt-1 text-sm text-text-secondary">{track.subtitle}</p>
                      </div>

                      <Link href={`/learn/tracks/${track.slug}`}>
                        <Button
                          size="sm"
                          variant={track.approvedLessonCount > 0 ? "chrome" : "secondary"}
                        >
                          {track.approvedLessonCount > 0 ? "Explore track" : "Preview outline"}
                          <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
                        </Button>
                      </Link>
                    </div>

                    {track.approvedLessonCount > 0 ? (
                      <div className="mt-4">
                        <div className="flex justify-between font-mono text-[11px] tabular-nums text-text-muted">
                          <span>
                            {track.completedCount} of {track.approvedLessonCount} approved lessons
                            done
                          </span>
                          <span>{track.progressPercent}%</span>
                        </div>
                        <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-bg-subtle">
                          <div
                            className="h-full rounded-full bg-accent transition-all duration-slow"
                            style={{ width: `${track.progressPercent}%` }}
                          />
                        </div>
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Starter Core Courses */}
          <section className="space-y-4">
            <div>
              <h2 className="text-lg font-medium tracking-tight text-text-primary">
                Core starter courses
              </h2>
              <p className="text-xs text-text-secondary">
                Fast guided courses tied directly to simulator unlocks and course quizzes.
              </p>
            </div>

            {coursesQuery.isLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-36 w-full" />
                <Skeleton className="h-36 w-full" />
              </div>
            ) : coursesQuery.isError ? (
              <div className="liquid-glass rounded-2xl p-8 text-center">
                <p className="text-sm text-text-secondary">
                  We couldn&apos;t load the courses right now.
                </p>
                <Button size="sm" className="mt-4" onClick={() => coursesQuery.refetch()}>
                  Try again
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {(coursesQuery.data?.courses ?? []).map((course, idx) => (
                  <div key={course.id} className="liquid-glass rounded-2xl p-6 shadow-surface">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="max-w-2xl">
                        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-text-muted">
                          <span>0{idx + 1}</span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" strokeWidth={1.6} />
                            {course.estimatedMinutes} min
                          </span>
                          <span>·</span>
                          <span>
                            {course.difficulty === "BEGINNER" ? "Beginner friendly" : "Next level"}
                          </span>
                          {course.quizPassed ? (
                            <Badge tone="gain">
                              <Check className="h-3 w-3" strokeWidth={2} />
                              Quiz passed
                            </Badge>
                          ) : null}
                          {course.isOutlineOnly ? <Badge>Coming soon</Badge> : null}
                        </div>

                        <h3 className="mt-2 text-lg font-medium text-text-primary">
                          {course.title}
                        </h3>
                        <p className="mt-1 text-sm text-text-secondary">{course.subtitle}</p>
                      </div>

                      {!course.isOutlineOnly ? (
                        <Link href={`/learn/${course.slug}`}>
                          <Button size="sm" variant="chrome">
                            {course.progressPercent >= 100
                              ? "Revisit"
                              : course.completedLessonCount > 0
                                ? "Continue"
                                : "Start course"}
                            <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
                          </Button>
                        </Link>
                      ) : (
                        <Link href={`/learn/${course.slug}`}>
                          <Button variant="secondary" size="sm">
                            View syllabus
                          </Button>
                        </Link>
                      )}
                    </div>

                    {!course.isOutlineOnly ? (
                      <div className="mt-5">
                        <div className="flex justify-between font-mono text-[11px] tabular-nums text-text-muted">
                          <span>
                            {course.completedLessonCount} of {course.lessonCount} lessons completed
                          </span>
                          <span>{course.progressPercent}%</span>
                        </div>
                        <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-bg-subtle">
                          <div
                            className="h-full rounded-full bg-accent transition-all duration-slow"
                            style={{ width: `${course.progressPercent}%` }}
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {course.modules.map((m) => (
                          <span
                            key={m.id}
                            className="rounded-full border border-border-subtle bg-bg-elevated px-3 py-1 text-xs text-text-secondary"
                          >
                            {m.title}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="relative max-w-md">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
              strokeWidth={1.6}
            />
            <Input
              value={glossarySearch}
              onChange={(e) => setGlossarySearch(e.target.value)}
              placeholder="Search any finance word (e.g. limit order, inflation)..."
              className="pl-10"
              aria-label="Search glossary terms"
            />
          </div>

          {glossaryQuery.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          ) : (glossaryQuery.data?.terms ?? []).length === 0 ? (
            <div className="liquid-glass rounded-2xl p-8 text-center text-sm text-text-secondary">
              No matching word found yet. Try asking the Study Guide in the top bar!
            </div>
          ) : (
            <div className="liquid-glass divide-y divide-border-subtle rounded-2xl">
              {(glossaryQuery.data?.terms ?? []).map((t) => (
                <div key={t.id} className="p-6">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex flex-wrap items-baseline gap-2.5">
                      <BookOpen className="h-3.5 w-3.5 text-accent" strokeWidth={1.6} />
                      <h3 className="text-sm font-medium text-text-primary">{t.plainLabel}</h3>
                      <span className="font-mono text-xs text-text-muted">({t.term})</span>
                    </div>
                    <Badge>{t.category}</Badge>
                  </div>
                  <p className="mt-2 text-sm text-text-secondary">{t.shortExplanation}</p>
                  <p className="mt-1.5 font-mono text-[11px] text-text-muted">
                    Example: {t.exampleText}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
