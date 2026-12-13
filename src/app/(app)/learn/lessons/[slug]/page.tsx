"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CandlestickChart,
  CheckCircle2,
  ExternalLink,
  Flag,
  HelpCircle,
  MessageCircleQuestion,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { LessonInteractiveWidget } from "@/components/lesson/interactive-widgets";
import { CreativeLessonPanel } from "@/components/lesson/creative-lesson-views";
import { LessonScrollMeter, SuccessCheck } from "@/components/motion/primitives";
import { useUiStore } from "@/stores/ui-store";

interface LessonSourceItem {
  title: string;
  publisher: string;
  url: string;
  licence: string;
  shareAlikeRequired: boolean;
  adaptationNote?: string | null;
  retrievedOn: string;
}

interface LessonData {
  lesson: {
    id: string;
    slug: string;
    title: string;
    summary: string;
    contentJson: {
      sections: Array<{ heading: string; body: string }>;
    };
    structuredJson?: Record<string, unknown> | null;
    lessonType?: string;
    reviewStatus?: string;
    reviewedByName?: string | null;
    lastReviewedAt?: string | null;
    interactiveWidgetType: string | null;
    keyTakeaways: string[];
    practiceInstrumentSymbol: string | null;
    practiceScenarioJson: { prompt?: string } | null;
    estimatedMinutes: number;
    xpReward: number;
    completed: boolean;
    parentType?: "TRACK" | "COURSE";
    course: {
      slug: string;
      title: string;
      quizzes: Array<{ id: string; title: string }>;
    };
    quickCheckQuiz?: {
      id: string;
      title: string;
      questions: Array<{
        id: string;
        prompt: string;
        type: string;
        options: string[];
      }>;
    } | null;
    sources?: LessonSourceItem[];
    moduleTitle: string;
    position: number;
    totalInCourse: number;
    prevLesson: { slug: string; title: string } | null;
    nextLesson: { slug: string; title: string } | null;
  };
}

interface QuizSubmitResponse {
  scorePercent: number;
  passed: boolean;
  message: string;
  feedback: Array<{
    questionId: string;
    isCorrect: boolean;
    correctIndex: number;
    explanation: string;
  }>;
}

export default function LessonPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;
  const queryClient = useQueryClient();
  const setTutorOpen = useUiStore((s) => s.setTutorOpen);
  const setTutorContext = useUiStore((s) => s.setTutorContext);

  const [previewMode, setPreviewMode] = useState(false);
  const [marking, setMarking] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Quick check state
  const [quickAnswers, setQuickAnswers] = useState<Record<string, number>>({});
  const [quickSubmitting, setQuickSubmitting] = useState(false);
  const [quickResult, setQuickResult] = useState<QuizSubmitResponse | null>(null);
  const [quickError, setQuickError] = useState<string | null>(null);

  // Adaptive pace & mistake reporting
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);
  const [mistakeOpen, setMistakeOpen] = useState(false);
  const [mistakeText, setMistakeText] = useState("");
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  useEffect(() => {
    setTutorContext({ lessonSlug: slug });
    if (typeof window !== "undefined") {
      setPreviewMode(new URLSearchParams(window.location.search).get("preview") === "1");
    }
    setQuickAnswers({});
    setQuickResult(null);
    setQuickError(null);
    setFeedbackNotice(null);
    setMistakeOpen(false);
    setMistakeText("");
    return () => setTutorContext({});
  }, [slug, setTutorContext]);

  const { data, isLoading, isError, refetch } = useQuery<LessonData>({
    queryKey: ["lesson", slug, previewMode],
    queryFn: async () => {
      const qs = previewMode ? "?preview=1" : "";
      const r = await fetch(`/api/lessons/${slug}${qs}`);
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  async function markComplete() {
    setMarking(true);
    setStatusMessage(null);
    try {
      const r = await fetch(`/api/lessons/${slug}/complete`, { method: "POST" });
      const res = await r.json();
      if (r.ok) {
        setStatusMessage(res.message);
        queryClient.invalidateQueries({ queryKey: ["lesson", slug] });
        queryClient.invalidateQueries({ queryKey: ["courses"] });
        queryClient.invalidateQueries({ queryKey: ["tracks"] });
        queryClient.invalidateQueries({ queryKey: ["learn-recommendations"] });
        queryClient.invalidateQueries({ queryKey: ["me"] });
      }
    } finally {
      setMarking(false);
    }
  }

  async function submitQuickCheck() {
    const quiz = data?.lesson.quickCheckQuiz;
    if (!quiz) return;
    if (Object.keys(quickAnswers).length < quiz.questions.length) {
      setQuickError("Pick one answer for each question before checking.");
      return;
    }
    setQuickSubmitting(true);
    setQuickError(null);
    try {
      const r = await fetch(`/api/quizzes/${quiz.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: quickAnswers }),
      });
      const res = await r.json();
      if (!r.ok) {
        setQuickError(res.error ?? "Could not save your quick check right now.");
      } else {
        setQuickResult(res);
        queryClient.invalidateQueries({ queryKey: ["learn-recommendations"] });
        queryClient.invalidateQueries({ queryKey: ["tracks"] });
        queryClient.invalidateQueries({ queryKey: ["me"] });
      }
    } finally {
      setQuickSubmitting(false);
    }
  }

  async function sendLessonFeedback(type: "TOO_EASY" | "TOO_HARD" | "REPORT_MISTAKE") {
    setSubmittingFeedback(true);
    setFeedbackNotice(null);
    try {
      const r = await fetch(`/api/lessons/${slug}/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          message: type === "REPORT_MISTAKE" ? mistakeText : "",
        }),
      });
      const res = await r.json();
      if (!r.ok) {
        setFeedbackNotice(res.error ?? "We couldn't save your feedback just yet.");
      } else {
        setFeedbackNotice(res.message);
        if (type === "REPORT_MISTAKE") {
          setMistakeOpen(false);
          setMistakeText("");
        }
        queryClient.invalidateQueries({ queryKey: ["learn-recommendations"] });
      }
    } finally {
      setSubmittingFeedback(false);
    }
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-44 w-full" />
        <Skeleton className="h-44 w-full" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="mx-auto max-w-2xl rounded-xl border border-border-subtle bg-bg-surface p-8 text-center">
        <p className="text-sm text-text-secondary">We couldn&apos;t open this lesson right now.</p>
        <Button size="sm" className="mt-4" onClick={() => refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  const { lesson } = data;
  const progressRatio = (lesson.position / Math.max(1, lesson.totalInCourse)) * 100;
  const parentHref =
    lesson.parentType === "TRACK"
      ? `/learn/tracks/${lesson.course.slug}`
      : `/learn/${lesson.course.slug}`;

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      {/* Sticky thin animated track/course + reading scroll progress */}
      <div className="liquid-glass glass-modal sticky top-[6.25rem] z-20 -mx-4 space-y-2.5 border-y border-border-strong px-4 py-3.5 shadow-surface lg:top-[4.5rem] lg:mx-0 lg:rounded-2xl lg:border-none">
        <div className="flex items-center justify-between text-xs text-text-muted">
          <Link
            href={parentHref}
            className="inline-flex items-center gap-1.5 font-mono text-[11px] hover:text-text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.6} />
            {lesson.course.title}
          </Link>
          <span className="font-mono text-[11px] tabular-nums">
            Lesson {lesson.position} of {lesson.totalInCourse}
          </span>
        </div>
        <div className="h-1 w-full overflow-hidden rounded-full bg-bg-subtle">
          <motion.div
            className="h-full bg-accent/70"
            initial={{ width: 0 }}
            animate={{ width: `${progressRatio}%` }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>
        <LessonScrollMeter />
      </div>

      {lesson.reviewStatus && lesson.reviewStatus !== "APPROVED" ? (
        <div className="liquid-glass rounded-2xl px-4 py-3 text-xs text-text-secondary">
          Editorial preview mode ({lesson.reviewStatus.toLowerCase()}): this lesson is hidden from
          learners until approved.
        </div>
      ) : null}

      {/* Calm Reading Article */}
      <article className="space-y-9">
        <header className="space-y-3 border-b border-border-subtle pb-7">
          <span className="mono-eyebrow text-accent">[ {lesson.moduleTitle} ]</span>
          <h1 className="text-3xl font-medium leading-[1.06] tracking-[-0.04em] text-text-primary sm:text-4xl">
            {lesson.title}
          </h1>
          <p className="text-base leading-relaxed text-text-secondary sm:text-lg">
            {lesson.summary}
          </p>
        </header>

        <div className="space-y-7">
          {(lesson.contentJson.sections ?? []).map((sec) => (
            <section key={sec.heading} className="space-y-2.5">
              <h2 className="text-xl font-medium tracking-tight text-text-primary">
                {sec.heading}
              </h2>
              <p className="whitespace-pre-line text-[15.5px] leading-7 text-text-secondary">
                {sec.body}
              </p>
            </section>
          ))}
        </div>

        {/* Creative Lesson Interactive Format (Story / Scam Spotting / Myth vs Fact / Scenario) */}
        <CreativeLessonPanel
          lessonType={lesson.lessonType}
          structuredJson={lesson.structuredJson}
        />

        {/* Interactive Learning Widget */}
        <LessonInteractiveWidget type={lesson.interactiveWidgetType} />

        {/* Key Takeaways Box */}
        {lesson.keyTakeaways.length > 0 ? (
          <div className="liquid-glass rounded-2xl p-6 shadow-surface">
            <h2 className="text-sm font-semibold text-text-primary">Key takeaways</h2>
            <ul className="mt-3 space-y-2.5">
              {lesson.keyTakeaways.map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-2.5 text-sm leading-relaxed text-text-secondary"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" strokeWidth={1.6} />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {/* Inline Quick Check Quiz */}
        {lesson.quickCheckQuiz && lesson.quickCheckQuiz.questions.length > 0 ? (
          <section className="liquid-glass space-y-5 rounded-2xl p-6 shadow-surface">
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-accent">
              <HelpCircle className="h-4 w-4" strokeWidth={1.6} />
              <span>Quick check</span>
            </div>
            <h2 className="text-base font-semibold text-text-primary">
              {lesson.quickCheckQuiz.title}
            </h2>

            <div className="space-y-5">
              {lesson.quickCheckQuiz.questions.map((q, qIdx) => {
                const fb = quickResult?.feedback.find((f) => f.questionId === q.id);
                return (
                  <div key={q.id} className="space-y-2">
                    <p className="text-sm font-medium text-text-primary">
                      {qIdx + 1}. {q.prompt}
                    </p>
                    <div className="space-y-1.5">
                      {q.options.map((opt, oIdx) => {
                        const chosen = quickAnswers[q.id] === oIdx;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() =>
                              setQuickAnswers((prev) => ({
                                ...prev,
                                [q.id]: oIdx,
                              }))
                            }
                            className={`w-full rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors ${
                              chosen
                                ? "border-accent bg-accent/10 text-text-primary"
                                : "border-border-subtle bg-bg-surface/65 text-text-secondary hover:border-border-strong"
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {fb ? (
                      <p
                        className={`text-xs leading-relaxed ${
                          fb.isCorrect ? "text-gain" : "text-loss"
                        }`}
                      >
                        {fb.isCorrect ? "Correct: " : "Not quite: "}
                        {fb.explanation}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>

            {quickError ? <p className="text-xs text-loss">{quickError}</p> : null}

            <div className="flex flex-wrap items-center gap-3">
              <Button size="sm" variant="chrome" onClick={submitQuickCheck} disabled={quickSubmitting}>
                {quickSubmitting ? "Checking..." : "Check answers"}
              </Button>
              {quickResult ? (
                <span className="text-xs text-text-secondary">{quickResult.message}</span>
              ) : null}
            </div>
          </section>
        ) : null}

        {/* Try it yourself link to Trade Simulator */}
        {lesson.practiceInstrumentSymbol ? (
          <div className="liquid-glass flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-accent-soft/35 p-6">
            <div className="max-w-md">
              <p className="text-sm font-medium text-text-primary">Try it yourself</p>
              <p className="mt-0.5 text-xs text-text-secondary">
                {lesson.practiceScenarioJson?.prompt ??
                  `Open ${lesson.practiceInstrumentSymbol} in the virtual trading simulator.`}
              </p>
            </div>
            <Link
              href={`/trade?symbol=${encodeURIComponent(lesson.practiceInstrumentSymbol)}&lesson=${encodeURIComponent(lesson.slug)}`}
            >
              <Button size="sm" variant="chrome">
                <CandlestickChart className="h-4 w-4" strokeWidth={1.6} />
                Practise on {lesson.practiceInstrumentSymbol}
              </Button>
            </Link>
          </div>
        ) : null}

        {/* Completion Action + Study Guide Trigger */}
        <div className="liquid-glass flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6 shadow-surface">
          <div className="flex items-center gap-3">
            {lesson.completed ? <SuccessCheck className="h-7 w-7 text-gain" /> : null}
            <div>
              <p className="text-sm font-medium text-text-primary">
                {lesson.completed ? "Lesson completed" : "Finished reading?"}
              </p>
              <p className="text-xs text-text-secondary">
                {statusMessage ??
                  (lesson.completed
                    ? "You've earned the learning points for this step."
                    : `Mark done to earn +${lesson.xpReward} XP and build your streak.`)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setTutorContext({ lessonSlug: lesson.slug });
                setTutorOpen(true);
              }}
            >
              <MessageCircleQuestion className="h-4 w-4" strokeWidth={1.6} />
              Ask Study Guide
            </Button>
            <Button
              size="sm"
              variant="chrome"
              onClick={markComplete}
              disabled={marking || lesson.completed}
            >
              {lesson.completed ? "Completed" : marking ? "Saving..." : "Mark complete"}
            </Button>
          </div>
        </div>

        {/* Pace Feedback & Report a Mistake */}
        <div className="liquid-glass space-y-3 rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-text-secondary">How did this lesson feel?</span>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={submittingFeedback}
                onClick={() => sendLessonFeedback("TOO_EASY")}
              >
                Too easy
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={submittingFeedback}
                onClick={() => sendLessonFeedback("TOO_HARD")}
              >
                Too hard
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setMistakeOpen((prev) => !prev)}>
                <Flag className="h-3.5 w-3.5" strokeWidth={1.6} />
                Report a mistake
              </Button>
            </div>
          </div>

          {mistakeOpen ? (
            <div className="space-y-3 border-t border-border-subtle pt-3">
              <Textarea
                rows={3}
                value={mistakeText}
                onChange={(e) => setMistakeText(e.target.value)}
                placeholder="Tell us what looks wrong or unclear so we can verify and fix it..."
              />
              <div className="flex items-center justify-between gap-2">
                <Link
                  href="/corrections"
                  className="text-xs text-text-muted hover:text-text-primary"
                >
                  View public corrections log
                </Link>
                <Button
                  size="sm"
                  disabled={submittingFeedback || mistakeText.trim().length < 5}
                  onClick={() => sendLessonFeedback("REPORT_MISTAKE")}
                >
                  {submittingFeedback ? "Sending..." : "Submit report"}
                </Button>
              </div>
            </div>
          ) : null}

          {feedbackNotice ? <p className="text-xs text-accent">{feedbackNotice}</p> : null}
        </div>

        {/* Sources, Licences & Editorial Review Attribution */}
        <footer className="liquid-glass space-y-3 rounded-2xl p-6 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-medium text-text-primary">
              <ShieldCheck className="h-4 w-4 text-accent" strokeWidth={1.5} />
              Sources and editorial review
            </span>
            <div className="flex flex-wrap items-center gap-2 text-text-muted">
              <Badge>{lesson.reviewStatus === "APPROVED" ? "Reviewed" : "In review"}</Badge>
              <span>
                By {lesson.reviewedByName ?? "idkStock editorial team"}
                {lesson.lastReviewedAt
                  ? ` · Reviewed ${new Date(lesson.lastReviewedAt).toLocaleDateString("en-IN", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}`
                  : ""}
              </span>
            </div>
          </div>

          {lesson.sources && lesson.sources.length > 0 ? (
            <ul className="space-y-2 border-t border-border-subtle pt-3">
              {lesson.sources.map((src) => (
                <li
                  key={`${src.url}-${src.title}`}
                  className="flex flex-wrap items-baseline justify-between gap-2 text-text-secondary"
                >
                  <div>
                    <span className="font-medium text-text-primary">{src.title}</span>
                    <span> — {src.publisher}</span>
                    <span className="ml-2 font-mono text-[11px] text-text-muted">
                      ({src.licence})
                    </span>
                    {src.shareAlikeRequired ? (
                      <span className="ml-2 text-[11px] text-accent">Share-alike applies</span>
                    ) : null}
                  </div>
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-accent hover:underline"
                  >
                    Source
                    <ExternalLink className="h-3 w-3" strokeWidth={1.5} />
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-text-muted">
              Written from original beginner examples and open educational references.
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-2.5 text-text-muted">
            <Link
              href="/credits"
              className="inline-flex items-center gap-1 hover:text-text-primary"
            >
              <BookOpen className="h-3.5 w-3.5" strokeWidth={1.5} />
              Full sources &amp; licences
            </Link>
            <Link href="/corrections" className="hover:text-text-primary">
              Corrections log
            </Link>
          </div>
        </footer>

        {/* Navigation Footer */}
        <div className="flex items-center justify-between border-t border-border-subtle pt-6">
          {lesson.prevLesson ? (
            <Link href={`/learn/lessons/${lesson.prevLesson.slug}`}>
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
                Previous
              </Button>
            </Link>
          ) : (
            <span />
          )}

          {lesson.nextLesson ? (
            <Link href={`/learn/lessons/${lesson.nextLesson.slug}`}>
              <Button size="sm">
                Next lesson
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </Button>
            </Link>
          ) : lesson.course.quizzes[0] ? (
            <Link href={`/learn/quiz/${lesson.course.quizzes[0].id}`}>
              <Button size="sm">
                Take course quiz
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </Button>
            </Link>
          ) : null}
        </div>
      </article>
    </div>
  );
}
