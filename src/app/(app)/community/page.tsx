"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Users, Trophy, UserPlus, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { TermTooltip } from "@/components/glossary/term-tooltip";
import { cn } from "@/lib/utils";

interface LeaderboardEntry {
  rank: number;
  userId: string;
  name: string;
  collegeOrGroup: string | null;
  xp: number;
  streak?: number;
  cash?: number;
  riskAdjustedScore: number;
  totalReturnPercent: number;
  maxDrawdownPercent: number;
}

interface PublicProfileItem {
  id: string;
  name: string;
  isMe: boolean;
  isFollowing: boolean;
  followersCount: number;
  skillLevel: string;
  xp: number;
  currentStreak: number;
  bio: string;
  collegeOrGroup: string | null;
  badges: string[];
}

export default function CommunityPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"boards" | "learners">("boards");
  const [scope, setScope] = useState<"GLOBAL" | "FRIENDS" | "GROUP">("GLOBAL");
  const [sortBy, setSortBy] = useState<"RETURN" | "XP" | "SCORE">("RETURN");
  const [groupFilter, setGroupFilter] = useState("");

  const boardsQuery = useQuery<{ entries: LeaderboardEntry[] }>({
    queryKey: ["leaderboards", scope, groupFilter],
    enabled: tab === "boards",
    queryFn: async () => {
      const r = await fetch(
        `/api/leaderboards?scope=${scope}&group=${encodeURIComponent(groupFilter)}`
      );
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const profilesQuery = useQuery<{ profiles: PublicProfileItem[] }>({
    queryKey: ["public-profiles"],
    enabled: tab === "learners",
    queryFn: async () => {
      const r = await fetch("/api/community/profiles");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  async function toggleFollow(targetUserId: string) {
    await fetch("/api/community/profiles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetUserId }),
    });
    queryClient.invalidateQueries({ queryKey: ["public-profiles"] });
    queryClient.invalidateQueries({ queryKey: ["leaderboards"] });
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border-subtle pb-7">
        <div>
          <h1 className="mt-2 text-3xl font-medium tracking-[-0.04em] text-text-primary sm:text-4xl">
            Community &amp; Leaderboards
          </h1>
          <p className="mt-1.5 text-sm text-text-secondary">
            Learn alongside classmates and friends — ranked by smart balance, never reckless bets.
          </p>
        </div>

        <div className="liquid-glass flex rounded-full p-1 text-xs">
          <button
            type="button"
            onClick={() => setTab("boards")}
            className={cn(
              "relative rounded-full px-3.5 py-1.5 font-medium transition-colors",
              tab === "boards" ? "text-text-primary" : "text-text-secondary"
            )}
          >
            {tab === "boards" ? (
              <motion.span
                layoutId="community-tab-pill"
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
                className="absolute inset-0 rounded-full bg-bg-elevated shadow-surface"
              />
            ) : null}
            <span className="relative z-10">Leaderboards</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("learners")}
            className={cn(
              "relative rounded-full px-3.5 py-1.5 font-medium transition-colors",
              tab === "learners" ? "text-text-primary" : "text-text-secondary"
            )}
          >
            {tab === "learners" ? (
              <motion.span
                layoutId="community-tab-pill"
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
                className="absolute inset-0 rounded-full bg-bg-elevated shadow-surface"
              />
            ) : null}
            <span className="relative z-10">Public learners</span>
          </button>
        </div>
      </div>

      {tab === "boards" ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-1 rounded-lg bg-bg-surface p-1 text-xs border border-border-subtle">
              {(["GLOBAL", "FRIENDS", "GROUP"] as const).map((sc) => (
                <button
                  key={sc}
                  type="button"
                  onClick={() => setScope(sc)}
                  className={cn(
                    "relative rounded-md px-3 py-1 font-medium transition-colors",
                    scope === sc ? "text-accent" : "text-text-secondary hover:text-text-primary"
                  )}
                >
                  {scope === sc ? (
                    <motion.span
                      layoutId="community-scope-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-md bg-accent-soft"
                    />
                  ) : null}
                  <span className="relative z-10">
                    {sc === "GLOBAL" ? "Global" : sc === "FRIENDS" ? "Friends" : "College / Group"}
                  </span>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1 rounded-lg border border-border-subtle bg-bg-surface p-1 text-xs">
              {(
                [
                  { id: "RETURN", label: "Money" },
                  { id: "XP", label: "XP" },
                  { id: "SCORE", label: "Risk-Adjusted" },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSortBy(s.id)}
                  className={cn(
                    "relative rounded-md px-3 py-1 font-medium transition-colors",
                    sortBy === s.id ? "text-accent" : "text-text-secondary hover:text-text-primary"
                  )}
                >
                  {sortBy === s.id ? (
                    <motion.span
                      layoutId="leaderboard-sort-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-md bg-accent-soft"
                    />
                  ) : null}
                  <span className="relative z-10">{s.label}</span>
                </button>
              ))}
            </div>

            {scope === "GROUP" ? (
              <Input
                value={groupFilter}
                onChange={(e) => setGroupFilter(e.target.value)}
                placeholder="Filter college or group..."
                className="h-9 w-56 text-xs"
              />
            ) : null}
          </div>

          <div className="liquid-glass rounded-2xl p-6 shadow-surface">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-text-primary">
                <Trophy className="h-4 w-4 text-accent" strokeWidth={1.5} />
                <span>Standings</span>
              </div>
              <TermTooltip
                plainLabel="Ranked by return for risk taken"
                formalTerm="Risk-adjusted score"
                explanation="Rewards steady gains with smaller drops from peak rather than lucky high-risk swings."
                className="text-xs text-text-secondary"
              />
            </div>

            {boardsQuery.isLoading ? (
              <Skeleton className="h-40 w-full" />
            ) : boardsQuery.isError ? (
              <div className="py-8 text-center text-xs">
                <p className="text-text-secondary">Couldn&apos;t load leaderboard standings.</p>
                <Button size="sm" className="mt-3" onClick={() => boardsQuery.refetch()}>
                  Try again
                </Button>
              </div>
            ) : (boardsQuery.data?.entries ?? []).length === 0 ? (
              <p className="py-8 text-center text-xs text-text-muted">
                {scope === "FRIENDS"
                  ? "Follow learners in Public learners to compare calmly with friends."
                  : "No entries found for this filter yet."}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border-subtle text-text-muted">
                      <th className="py-2 pr-4">Rank</th>
                      <th className="py-2 pr-4">Learner</th>
                      <th className="py-2 pr-4">Group</th>
                      {sortBy === "SCORE" ? (
                        <>
                          <th className="py-2 pr-4">Return</th>
                          <th className="py-2 pr-4">Biggest drop</th>
                          <th className="py-2 text-right">Risk-adjusted score</th>
                        </>
                      ) : sortBy === "RETURN" ? (
                        <th className="py-2 text-right">Virtual cash</th>
                      ) : (
                        <>
                          <th className="py-2 pr-4">Streak</th>
                          <th className="py-2 text-right">XP</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {[...(boardsQuery.data?.entries ?? [])]
                      .sort((a, b) =>
                        sortBy === "RETURN"
                          ? (b.cash ?? 0) - (a.cash ?? 0)
                          : sortBy === "XP"
                            ? b.xp - a.xp
                            : b.riskAdjustedScore - a.riskAdjustedScore
                      )
                      .map((row, idx) => (
                      <tr key={row.userId}>
                        <td className="py-3 pr-4 font-mono text-text-muted">#{idx + 1}</td>
                        <td className="py-3 pr-4 font-medium text-text-primary">{row.name}</td>
                        <td className="py-3 pr-4 text-text-secondary">
                          {row.collegeOrGroup ?? "—"}
                        </td>
                        {sortBy === "SCORE" ? (
                          <>
                            <td className="py-3 pr-4 tabular-nums text-gain">
                              +{row.totalReturnPercent}%
                            </td>
                            <td className="py-3 pr-4 tabular-nums text-text-secondary">
                              -{row.maxDrawdownPercent}%
                            </td>
                            <td className="py-3 text-right tabular-nums font-semibold text-accent">
                              {row.riskAdjustedScore}
                            </td>
                          </>
                        ) : sortBy === "RETURN" ? (
                          <td className="py-3 text-right font-mono tabular-nums font-semibold text-accent">
                            ₹{(row.cash ?? 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                        ) : (
                          <>
                            <td className="py-3 pr-4 font-mono tabular-nums text-text-secondary">
                              {row.streak ?? 0}d
                            </td>
                            <td className="py-3 text-right font-mono tabular-nums font-semibold text-accent">
                              {row.xp} XP
                            </td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : profilesQuery.isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : profilesQuery.isError ? (
        <div className="rounded-2xl border border-border-subtle bg-bg-surface p-8 text-center text-xs">
          <p className="text-text-secondary">Couldn&apos;t load public learner profiles.</p>
          <Button size="sm" className="mt-3" onClick={() => profilesQuery.refetch()}>
            Try again
          </Button>
        </div>
      ) : (profilesQuery.data?.profiles ?? []).length === 0 ? (
        <div className="rounded-2xl border border-border-subtle bg-bg-surface p-8 text-center text-xs text-text-muted">
          No learners have shared a public profile yet. Turn on yours in Profile.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {(profilesQuery.data?.profiles ?? []).map((p) => (
            <div
              key={p.id}
              className="liquid-glass rounded-2xl p-6 shadow-surface"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-accent" strokeWidth={1.5} />
                    <h2 className="text-sm font-semibold text-text-primary">{p.name}</h2>
                  </div>
                  <p className="mt-1 text-xs text-text-muted">
                    {p.collegeOrGroup ?? "Independent learner"} · {p.xp} XP · {p.currentStreak}d
                    streak
                  </p>
                </div>

                {!p.isMe ? (
                  <Button
                    size="sm"
                    variant={p.isFollowing ? "secondary" : "primary"}
                    onClick={() => toggleFollow(p.id)}
                  >
                    {p.isFollowing ? (
                      <>
                        <Check className="h-3.5 w-3.5" strokeWidth={1.5} />
                        Following
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-3.5 w-3.5" strokeWidth={1.5} />
                        Follow
                      </>
                    )}
                  </Button>
                ) : (
                  <Badge>You</Badge>
                )}
              </div>

              {p.bio ? <p className="mt-3 text-xs text-text-secondary">{p.bio}</p> : null}

              {p.badges.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {p.badges.map((b) => (
                    <Badge key={b} tone="accent">
                      {b}
                    </Badge>
                  ))}
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
