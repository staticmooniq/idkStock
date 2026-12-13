"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Award, Camera, Flame, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

export default function ProfilePage() {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [isPublic, setIsPublic] = useState(false);
  const [bio, setBio] = useState("");
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const meQuery = useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      const r = await fetch("/api/auth/me");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const certsQuery = useQuery({
    queryKey: ["certificates"],
    queryFn: async () => {
      const r = await fetch("/api/certificates");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  useEffect(() => {
    if (meQuery.data?.user) {
      setName(meQuery.data.user.name ?? "");
      setAvatarUrl(meQuery.data.user.avatarUrl ?? null);
    }
    if (meQuery.data?.user?.profile) {
      setIsPublic(Boolean(meQuery.data.user.profile.isPublicProfile));
      setBio(meQuery.data.user.profile.bio ?? "");
    }
  }, [meQuery.data]);

  function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const size = 160;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        setAvatarUrl(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavedMsg(null);
    setSaving(true);
    try {
      const [profileRes, settingsRes] = await Promise.all([
        fetch("/api/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: name.trim(), avatarUrl }),
        }),
        fetch("/api/settings", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isPublicProfile: isPublic, bio }),
        }),
      ]);
      if (profileRes.ok && settingsRes.ok) {
        setSavedMsg("Profile updated.");
        queryClient.invalidateQueries({ queryKey: ["me"] });
      } else {
        setSavedMsg("Could not save changes. Check your name and try again.");
      }
    } finally {
      setSaving(false);
    }
  }

  if (meQuery.isLoading) {
    return <Skeleton className="h-64 w-full" />;
  }

  if (meQuery.isError) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-border-subtle bg-bg-surface p-8 text-center text-xs">
        <p className="text-text-secondary">Couldn&apos;t load your profile right now.</p>
        <Button size="sm" className="mt-3" onClick={() => meQuery.refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  const user = meQuery.data?.user;

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div className="flex flex-col gap-4 border-b border-border-subtle pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full border border-border-strong bg-bg-elevated">
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatarUrl} alt={user?.name ?? "Profile"} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-lg font-semibold text-accent">
                {(user?.name ?? "U").slice(0, 1).toUpperCase()}
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-2xl font-medium tracking-[-0.04em] text-text-primary sm:text-3xl">
              {user?.name}
            </h1>
            <p className="mt-0.5 truncate font-mono text-xs text-text-muted">
              {user?.email} ·{" "}
              {user?.profile?.skillLevel === "SOME_KNOWLEDGE" ? "Some knowledge" : "Beginner path"}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-bg-surface px-3 py-1 text-xs font-medium text-text-secondary transition-colors hover:border-border-strong hover:text-text-primary"
              >
                <Camera className="h-3.5 w-3.5" />
                Upload photo
              </button>
              {avatarUrl ? (
                <button
                  type="button"
                  onClick={() => setAvatarUrl(null)}
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs text-text-muted transition-colors hover:text-loss"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </button>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Badge tone="accent">
            <Flame className="h-3.5 w-3.5" strokeWidth={1.6} />
            {user?.profile?.currentStreak ?? 0}-day streak
          </Badge>
          <Badge>{user?.profile?.xp ?? 0} XP</Badge>
        </div>
      </div>

      {/* Earned Badges & Certificates */}
      <section className="liquid-glass rounded-2xl p-6 shadow-surface">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-text-primary">
            <Award className="h-4 w-4 text-accent" strokeWidth={1.5} />
            <span>Achievements &amp; Certificates</span>
          </div>
          <Link href="/learn/certificates" className="text-xs text-accent hover:underline">
            Download PDF certificates
          </Link>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {(certsQuery.data?.badges ?? []).length === 0 ? (
            <p className="text-xs text-text-muted">
              Complete lessons, quizzes, and virtual trades to collect achievements.
            </p>
          ) : (
            (certsQuery.data?.badges ?? []).map(
              (b: { id: string; title: string; description: string }) => (
                <div key={b.id} className="rounded-xl border border-border-subtle p-3.5 text-xs">
                  <p className="font-semibold text-text-primary">{b.title}</p>
                  <p className="mt-1 text-text-secondary">{b.description}</p>
                </div>
              )
            )
          )}
        </div>
      </section>

      {/* Public Profile Opt-In */}
      <form
        onSubmit={saveProfile}
        className="liquid-glass space-y-4 rounded-2xl p-6 text-xs shadow-surface"
      >
        <h2 className="text-sm font-semibold text-text-primary">Profile &amp; visibility</h2>

        <label className="block text-text-secondary">
          Display name
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            className="mt-1"
            minLength={2}
            maxLength={50}
            required
          />
        </label>
        <label className="flex cursor-pointer items-center justify-between gap-4">
          <span className="text-text-secondary">
            Make my profile visible in Community (shows name, XP, streak, and badges — never your
            private portfolio requests or email)
          </span>
          <input
            type="checkbox"
            checked={isPublic}
            onChange={(e) => setIsPublic(e.target.checked)}
            className="h-4 w-4 accent-accent"
          />
        </label>

        <label className="block text-text-secondary">
          Short bio
          <Input
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="e.g. Learning index funds and calm investing"
            className="mt-1"
          />
        </label>

        {savedMsg ? <p className="text-gain">{savedMsg}</p> : null}

        <Button type="submit" size="sm" disabled={saving}>
          {saving ? "Saving..." : "Save profile"}
        </Button>
      </form>
    </div>
  );
}
