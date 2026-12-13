"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { ContentReviewCmsTab } from "@/components/admin/content-review-cms-tab";
import { AboutFeedbackAdminTab } from "@/components/admin/about-feedback-tab";

interface AdminAnalytics {
  analytics: {
    totalUsers: number;
    lessonsCompletedCount: number;
    activeTradersCount: number;
    weeklyRetainedLearners: number;
    requestsTotal: number;
    requestsWaiting: number;
    notifyInterestCount: number;
    openReportsCount: number;
  };
}

interface AdminRequest {
  id: string;
  userName: string;
  userEmail: string;
  blueprintName: string | null;
  goal: string;
  timeHorizonYears: number;
  riskComfort: string;
  startingAmountDisplay: string;
  preferencesText: string;
  exclusionsText: string;
  notesText: string;
  preferredContactMethod: string;
  status: "DRAFT" | "WAITING_FOR_PAYMENT" | "IN_PROGRESS" | "DELIVERED";
  adminNotes: string;
  createdAt: string;
}

interface AdminCourse {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  status: "DRAFT" | "PUBLISHED";
  modules: Array<{
    id: string;
    title: string;
    lessons: Array<{ id: string; slug: string; title: string; status: "DRAFT" | "PUBLISHED" }>;
  }>;
  quizzes: Array<{ id: string; title: string }>;
}

interface AdminGlossary {
  id: string;
  slug: string;
  term: string;
  plainLabel: string;
  shortExplanation: string;
  exampleText: string;
  category: string;
}

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: "LEARNER" | "ADMIN";
  canAccessChat?: boolean;
  profile: { xp: number; currentStreak: number; collegeOrGroup: string | null } | null;
  _count: { portfolios: number; lessonProgress: number };
}

interface AdminReport {
  id: string;
  targetType: string;
  targetText: string;
  reason: string;
  status: string;
  reporterName: string;
  createdAt: string;
}

export default function AdminPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<
    "inbox" | "curriculum" | "review" | "about" | "glossary" | "users" | "moderation"
  >("inbox");
  const [reqFilter, setReqFilter] = useState("ALL");
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});

  // Glossary form
  const [gSlug, setGSlug] = useState("");
  const [gTerm, setGTerm] = useState("");
  const [gPlain, setGPlain] = useState("");
  const [gExp, setGExp] = useState("");
  const [gEx, setGEx] = useState("");

  // Course form
  const [cSlug, setCSlug] = useState("");
  const [cTitle, setCTitle] = useState("");
  const [cSub, setCSub] = useState("");

  const analyticsQuery = useQuery<AdminAnalytics>({
    queryKey: ["admin-analytics"],
    queryFn: async () => {
      const r = await fetch("/api/admin/analytics");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const requestsQuery = useQuery<{ requests: AdminRequest[] }>({
    queryKey: ["admin-requests", reqFilter],
    enabled: tab === "inbox",
    queryFn: async () => {
      const r = await fetch(`/api/admin/requests?status=${reqFilter}`);
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const coursesQuery = useQuery<{ courses: AdminCourse[] }>({
    queryKey: ["admin-courses"],
    enabled: tab === "curriculum",
    queryFn: async () => {
      const r = await fetch("/api/admin/courses");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const glossaryQuery = useQuery<{ terms: AdminGlossary[] }>({
    queryKey: ["admin-glossary"],
    enabled: tab === "glossary",
    queryFn: async () => {
      const r = await fetch("/api/admin/glossary");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const usersQuery = useQuery<{ users: AdminUser[] }>({
    queryKey: ["admin-users"],
    enabled: tab === "users",
    queryFn: async () => {
      const r = await fetch("/api/admin/users");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const reportsQuery = useQuery<{ reports: AdminReport[] }>({
    queryKey: ["admin-reports"],
    enabled: tab === "moderation",
    queryFn: async () => {
      const r = await fetch("/api/admin/reports");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  async function updateRequestStatus(
    id: string,
    status: AdminRequest["status"],
    currentNotes: string
  ) {
    await fetch("/api/admin/requests", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id,
        status,
        adminNotes: notesDraft[id] ?? currentNotes,
      }),
    });
    queryClient.invalidateQueries({ queryKey: ["admin-requests"] });
    queryClient.invalidateQueries({ queryKey: ["admin-analytics"] });
  }

  async function toggleCoursePublish(course: AdminCourse) {
    await fetch("/api/admin/courses", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: course.id,
        status: course.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED",
      }),
    });
    queryClient.invalidateQueries({ queryKey: ["admin-courses"] });
    queryClient.invalidateQueries({ queryKey: ["courses"] });
  }

  async function toggleLessonPublish(lessonId: string, current: "DRAFT" | "PUBLISHED") {
    await fetch("/api/admin/lessons", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: lessonId,
        status: current === "PUBLISHED" ? "DRAFT" : "PUBLISHED",
      }),
    });
    queryClient.invalidateQueries({ queryKey: ["admin-courses"] });
  }

  async function createCourse(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/courses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug: cSlug,
        title: cTitle,
        subtitle: cSub,
        description: cSub,
        status: "DRAFT",
      }),
    });
    if (res.ok) {
      setCSlug("");
      setCTitle("");
      setCSub("");
      queryClient.invalidateQueries({ queryKey: ["admin-courses"] });
    }
  }

  async function saveGlossaryTerm(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/glossary", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug: gSlug,
        term: gTerm,
        plainLabel: gPlain,
        shortExplanation: gExp,
        exampleText: gEx,
        category: "General",
      }),
    });
    if (res.ok) {
      setGSlug("");
      setGTerm("");
      setGPlain("");
      setGExp("");
      setGEx("");
      queryClient.invalidateQueries({ queryKey: ["admin-glossary"] });
    }
  }

  async function deleteGlossaryTerm(id: string) {
    await fetch(`/api/admin/glossary?id=${id}`, { method: "DELETE" });
    queryClient.invalidateQueries({ queryKey: ["admin-glossary"] });
  }

  async function toggleUserRole(u: AdminUser) {
    await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: u.id,
        role: u.role === "ADMIN" ? "LEARNER" : "ADMIN",
      }),
    });
    queryClient.invalidateQueries({ queryKey: ["admin-users"] });
  }

  async function toggleChatAccess(u: AdminUser) {
    await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: u.id,
        canAccessChat: !u.canAccessChat,
      }),
    });
    queryClient.invalidateQueries({ queryKey: ["admin-users"] });
  }

  async function resolveReport(reportId: string, status: "REMOVED" | "DISMISSED") {
    await fetch("/api/admin/reports", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reportId, status }),
    });
    queryClient.invalidateQueries({ queryKey: ["admin-reports"] });
    queryClient.invalidateQueries({ queryKey: ["admin-analytics"] });
  }

  const a = analyticsQuery.data?.analytics;

  return (
    <div className="min-w-0 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border-subtle pb-6">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-accent">
            <ShieldCheck className="h-4 w-4" strokeWidth={1.6} />
            Admin Panel
          </div>
          <h1 className="mt-2 text-3xl font-medium tracking-[-0.04em] text-text-primary">
            Operations &amp; Curriculum
          </h1>
        </div>

        <div className="liquid-glass flex max-w-full flex-wrap gap-1 rounded-full p-1 text-xs">
          {[
            { id: "inbox", label: "Request inbox" },
            { id: "curriculum", label: "Courses & lessons" },
            { id: "review", label: "Review & CMS" },
            { id: "about", label: "About & reports" },
            { id: "glossary", label: "Glossary" },
            { id: "users", label: "Users" },
            { id: "moderation", label: "Moderation" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={cn(
                "rounded-full px-3.5 py-1.5 font-medium transition-colors",
                tab === t.id
                  ? "bg-bg-elevated text-text-primary shadow-surface"
                  : "text-text-secondary hover:text-text-primary"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Analytics Summary */}
      {analyticsQuery.isLoading ? (
        <Skeleton className="h-24 w-full" />
      ) : analyticsQuery.isError ? (
        <div className="rounded-xl border border-border-subtle bg-bg-surface p-4 text-xs text-text-secondary">
          Couldn&apos;t load summary metrics right now.{" "}
          <button
            type="button"
            onClick={() => analyticsQuery.refetch()}
            className="font-medium text-accent hover:underline"
          >
            Try again
          </button>
        </div>
      ) : a ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7 text-xs">
          {[
            { label: "Signups", val: a.totalUsers },
            { label: "Lessons done", val: a.lessonsCompletedCount },
            { label: "Active traders", val: a.activeTradersCount },
            { label: "7d active", val: a.weeklyRetainedLearners },
            { label: "Requests", val: a.requestsTotal },
            { label: "Notify me", val: a.notifyInterestCount },
            { label: "Open reports", val: a.openReportsCount },
          ].map((m) => (
            <div
              key={m.label}
              className="liquid-glass rounded-2xl p-4"
            >
              <span className="font-mono text-[11px] text-text-muted">{m.label}</span>
              <p className="mt-1 tabular-nums text-2xl font-medium text-text-primary">{m.val}</p>
            </div>
          ))}
        </div>
      ) : null}

      {/* TAB: Request Inbox */}
      {tab === "inbox" ? (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-text-primary">Portfolio Request Inbox</h2>
            <div className="flex flex-wrap gap-1.5 text-xs">
              {(["ALL", "DRAFT", "WAITING_FOR_PAYMENT", "IN_PROGRESS", "DELIVERED"] as const).map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setReqFilter(st)}
                    className={cn(
                      "rounded-md px-2.5 py-1",
                      reqFilter === st
                        ? "bg-accent-soft text-accent font-medium"
                        : "bg-bg-surface text-text-secondary"
                    )}
                  >
                    {st.replace(/_/g, " ")}
                  </button>
                )
              )}
            </div>
          </div>

          {requestsQuery.isLoading ? (
            <Skeleton className="h-40 w-full" />
          ) : requestsQuery.isError ? (
            <div className="rounded-xl border border-border-subtle bg-bg-surface p-8 text-center text-xs">
              <p className="text-text-secondary">Couldn&apos;t load incoming requests.</p>
              <Button size="sm" className="mt-3" onClick={() => requestsQuery.refetch()}>
                Try again
              </Button>
            </div>
          ) : (requestsQuery.data?.requests ?? []).length === 0 ? (
            <div className="rounded-xl border border-border-subtle bg-bg-surface p-8 text-center text-xs text-text-muted">
              No requests matching this filter yet.
            </div>
          ) : (
            <div className="space-y-3">
              {(requestsQuery.data?.requests ?? []).map((r) => (
                <div
                  key={r.id}
                  className="min-w-0 rounded-2xl border border-border-subtle bg-bg-surface p-5 text-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 max-w-full">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="break-all text-sm font-semibold text-text-primary">
                          {r.userName} ({r.userEmail})
                        </span>
                        <Badge tone={r.status === "WAITING_FOR_PAYMENT" ? "warning" : "accent"}>
                          {r.status.replace(/_/g, " ")}
                        </Badge>
                      </div>
                      <p className="mt-1 text-text-secondary">
                        Goal: <strong>{r.goal}</strong> · {r.timeHorizonYears} yrs ·{" "}
                        {r.startingAmountDisplay} · {r.riskComfort}
                      </p>
                      <p className="mt-1 text-text-muted">
                        Likes: {r.preferencesText || "—"} | Avoids: {r.exclusionsText || "—"} |
                        Contact: {r.preferredContactMethod}
                      </p>
                      {r.notesText ? (
                        <p className="mt-1 text-text-secondary">Notes: {r.notesText}</p>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {(["DRAFT", "WAITING_FOR_PAYMENT", "IN_PROGRESS", "DELIVERED"] as const).map(
                        (st) => (
                          <Button
                            key={st}
                            size="sm"
                            variant={r.status === st ? "primary" : "secondary"}
                            onClick={() => updateRequestStatus(r.id, st, r.adminNotes)}
                          >
                            {st.replace(/_/g, " ")}
                          </Button>
                        )
                      )}
                    </div>
                  </div>

                  <div className="mt-3 flex gap-2 border-t border-border-subtle pt-3">
                    <Input
                      value={notesDraft[r.id] ?? r.adminNotes}
                      onChange={(e) =>
                        setNotesDraft((prev) => ({ ...prev, [r.id]: e.target.value }))
                      }
                      placeholder="Internal team notes..."
                      className="h-8 text-xs"
                    />
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => updateRequestStatus(r.id, r.status, r.adminNotes)}
                    >
                      Save note
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : null}

      {/* TAB: Curriculum */}
      {tab === "curriculum" ? (
        <div className="space-y-6">
          <form
            onSubmit={createCourse}
            className="grid gap-3 rounded-2xl border border-border-subtle bg-bg-surface p-5 sm:grid-cols-4"
          >
            <Input
              required
              value={cSlug}
              onChange={(e) => setCSlug(e.target.value)}
              placeholder="Course slug (e.g. tax-basics)"
              className="h-9 text-xs"
            />
            <Input
              required
              value={cTitle}
              onChange={(e) => setCTitle(e.target.value)}
              placeholder="Course title"
              className="h-9 text-xs"
            />
            <Input
              required
              value={cSub}
              onChange={(e) => setCSub(e.target.value)}
              placeholder="Plain subtitle"
              className="h-9 text-xs"
            />
            <Button type="submit" size="sm">
              <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
              Add draft course
            </Button>
          </form>

          <div className="space-y-3">
            {(coursesQuery.data?.courses ?? []).map((c) => (
              <div
                key={c.id}
                className="rounded-2xl border border-border-subtle bg-bg-surface p-5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-text-muted">{c.slug}</span>
                    <h3 className="text-sm font-semibold text-text-primary">{c.title}</h3>
                  </div>
                  <Button
                    size="sm"
                    variant={c.status === "PUBLISHED" ? "secondary" : "primary"}
                    onClick={() => toggleCoursePublish(c)}
                  >
                    {c.status === "PUBLISHED" ? "Published (set Draft)" : "Draft (Publish)"}
                  </Button>
                </div>

                <div className="mt-3 space-y-2 border-t border-border-subtle pt-3">
                  {c.modules.map((m) => (
                    <div key={m.id}>
                      <p className="font-medium text-text-secondary">{m.title}</p>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {m.lessons.map((l) => (
                          <button
                            key={l.id}
                            type="button"
                            onClick={() => toggleLessonPublish(l.id, l.status)}
                            className={cn(
                              "rounded-md border px-2 py-1 text-[11px]",
                              l.status === "PUBLISHED"
                                ? "border-gain/30 bg-gain-soft text-text-primary"
                                : "border-border-subtle text-text-muted"
                            )}
                          >
                            {l.title} ({l.status.toLowerCase()})
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* TAB: Glossary */}
      {tab === "glossary" ? (
        <div className="space-y-6">
          <form
            onSubmit={saveGlossaryTerm}
            className="grid gap-3 rounded-2xl border border-border-subtle bg-bg-surface p-5 sm:grid-cols-2"
          >
            <Input
              required
              value={gSlug}
              onChange={(e) => setGSlug(e.target.value)}
              placeholder="Slug (e.g. nav)"
              className="h-9 text-xs"
            />
            <Input
              required
              value={gTerm}
              onChange={(e) => setGTerm(e.target.value)}
              placeholder="Formal term (e.g. Net Asset Value)"
              className="h-9 text-xs"
            />
            <Input
              required
              value={gPlain}
              onChange={(e) => setGPlain(e.target.value)}
              placeholder="Plain label (e.g. Price per fund unit)"
              className="h-9 text-xs"
            />
            <Input
              required
              value={gExp}
              onChange={(e) => setGExp(e.target.value)}
              placeholder="Short plain explanation"
              className="h-9 text-xs"
            />
            <Input
              required
              value={gEx}
              onChange={(e) => setGEx(e.target.value)}
              placeholder="Real-life example"
              className="h-9 text-xs sm:col-span-2"
            />
            <Button type="submit" size="sm" className="sm:w-fit">
              Save glossary term
            </Button>
          </form>

          <div className="divide-y divide-border-subtle rounded-2xl border border-border-subtle bg-bg-surface">
            {(glossaryQuery.data?.terms ?? []).map((t) => (
              <div key={t.id} className="flex items-center justify-between gap-4 p-4 text-xs">
                <div>
                  <span className="font-semibold text-text-primary">{t.plainLabel}</span>{" "}
                  <span className="font-mono text-text-muted">({t.term})</span>
                  <p className="mt-1 text-text-secondary">{t.shortExplanation}</p>
                </div>
                <button
                  type="button"
                  aria-label={`Delete ${t.term}`}
                  onClick={() => deleteGlossaryTerm(t.id)}
                  className="text-text-muted hover:text-loss"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* TAB: Users */}
      {tab === "users" ? (
        <div className="overflow-x-auto rounded-2xl border border-border-subtle bg-bg-surface p-5">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border-subtle text-text-muted">
                <th className="py-2 pr-4">Name</th>
                <th className="py-2 pr-4">Email</th>
                <th className="py-2 pr-4">XP / Streak</th>
                <th className="py-2 pr-4">Role</th>
                <th className="py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {(usersQuery.data?.users ?? []).map((u) => (
                <tr key={u.id}>
                  <td className="py-3 pr-4 font-medium text-text-primary">{u.name}</td>
                  <td className="py-3 pr-4 text-text-secondary">{u.email}</td>
                  <td className="py-3 pr-4 tabular-nums text-text-muted">
                    {u.profile?.xp ?? 0} XP · {u.profile?.currentStreak ?? 0}d
                  </td>
                  <td className="py-3 pr-4">
                    <Badge tone={u.role === "ADMIN" ? "accent" : "neutral"}>{u.role}</Badge>
                  </td>
                  <td className="py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        size="sm"
                        variant={u.canAccessChat || u.role === "ADMIN" ? "secondary" : "ghost"}
                        onClick={() => toggleChatAccess(u)}
                        disabled={u.role === "ADMIN"}
                      >
                        {u.role === "ADMIN"
                          ? "Chat: Admin"
                          : u.canAccessChat
                            ? "Remove Chat"
                            : "Add to Chat"}
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => toggleUserRole(u)}>
                        Toggle role
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {/* TAB: Moderation */}
      {tab === "moderation" ? (
        <div className="space-y-3">
          {(reportsQuery.data?.reports ?? []).length === 0 ? (
            <div className="rounded-xl border border-border-subtle bg-bg-surface p-8 text-center text-xs text-text-muted">
              Moderation queue is clear.
            </div>
          ) : (
            (reportsQuery.data?.reports ?? []).map((rep) => (
              <div
                key={rep.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border-subtle bg-bg-surface p-4 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Badge tone={rep.status === "OPEN" ? "warning" : "neutral"}>{rep.status}</Badge>
                    <span className="text-text-muted">Reported by {rep.reporterName}</span>
                  </div>
                  <p className="mt-1 font-medium text-text-primary">Reason: {rep.reason}</p>
                  <p className="mt-1 text-text-secondary">&ldquo;{rep.targetText}&rdquo;</p>
                </div>

                {rep.status === "OPEN" ? (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => resolveReport(rep.id, "REMOVED")}
                    >
                      Hide post
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => resolveReport(rep.id, "DISMISSED")}
                    >
                      <Check className="h-3.5 w-3.5" strokeWidth={1.5} />
                      Dismiss
                    </Button>
                  </div>
                ) : null}
              </div>
            ))
          )}
        </div>
      ) : null}

      {/* TAB: Review Queue & Versioned Content CMS */}
      {tab === "review" ? <ContentReviewCmsTab /> : null}

      {/* TAB: About Editor, Site Feedback & Lesson Mistake Reports */}
      {tab === "about" ? <AboutFeedbackAdminTab /> : null}
    </div>
  );
}
