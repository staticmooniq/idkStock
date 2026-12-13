"use client";

import React, { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Send, Smile, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

interface ChatMessage {
  id: string;
  body: string;
  createdAt: string;
  user: {
    id: string;
    name: string;
    avatarUrl: string | null;
    role: string;
  };
}

const QUICK_EMOJIS = ["👍", "🔥", "🚀", "📈", "📉", "💡", "😂", "👏", "🤝", "💯", "🤔", "🎉"];

export default function GlobalChatPage() {
  const queryClient = useQueryClient();
  const [text, setText] = useState("");
  const [emojiOpen, setEmojiOpen] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const meQuery = useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      const r = await fetch("/api/auth/me");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const me = meQuery.data?.user;
  const hasAccess = Boolean(me?.canAccessChat || me?.role === "ADMIN");

  const chatQuery = useQuery<{ messages: ChatMessage[] }>({
    queryKey: ["global-chat"],
    enabled: hasAccess,
    refetchInterval: 2000,
    queryFn: async () => {
      const r = await fetch("/api/chat");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const messages = chatQuery.data?.messages ?? [];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || !me) return;

    const tempId = `temp-${Date.now()}`;
    const optimistic: ChatMessage = {
      id: tempId,
      body: trimmed,
      createdAt: new Date().toISOString(),
      user: {
        id: me.id,
        name: me.name,
        avatarUrl: me.avatarUrl ?? null,
        role: me.role,
      },
    };

    setText("");
    setEmojiOpen(false);

    // Optimistic update for 0ms perceived delay
    queryClient.setQueryData<{ messages: ChatMessage[] }>(["global-chat"], (old) => ({
      messages: [...(old?.messages ?? []), optimistic],
    }));

    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body: trimmed }),
    });

    if (res.ok) {
      const data = await res.json();
      queryClient.setQueryData<{ messages: ChatMessage[] }>(["global-chat"], (old) => ({
        messages: (old?.messages ?? []).map((m) => (m.id === tempId ? data.message : m)),
      }));
    } else {
      queryClient.invalidateQueries({ queryKey: ["global-chat"] });
    }
  }

  async function handleDelete(id: string) {
    queryClient.setQueryData<{ messages: ChatMessage[] }>(["global-chat"], (old) => ({
      messages: (old?.messages ?? []).filter((m) => m.id !== id),
    }));

    await fetch(`/api/chat?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    queryClient.invalidateQueries({ queryKey: ["global-chat"] });
  }

  if (meQuery.isLoading) {
    return <Skeleton className="mx-auto h-96 max-w-3xl rounded-2xl" />;
  }

  if (!hasAccess) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-border-subtle bg-bg-surface p-8 text-center">
        <h1 className="text-xl font-semibold text-text-primary">Chat (beta)</h1>
        <p className="mt-2 text-sm text-text-secondary">
          Global chat is currently invite-only while we test it. Ask an admin to add you.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto flex h-[calc(100dvh-9rem)] max-w-3xl flex-col overflow-hidden rounded-2xl border border-border-subtle bg-bg-surface shadow-surface">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border-subtle px-5 py-3.5">
        <div className="flex items-center gap-2">
          <h1 className="text-base font-semibold leading-none tracking-tight text-text-primary">
            Chat
          </h1>
          <span className="inline-flex items-center rounded-full bg-accent/10 px-2 py-1 font-mono text-[10px] font-medium uppercase leading-none tracking-wider text-accent">
            Beta
          </span>
        </div>
        <span className="text-xs text-text-muted">Live · {messages.length} messages</span>
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
        {messages.length === 0 ? (
          <p className="py-12 text-center text-xs text-text-muted">
            No messages yet. Say hello!
          </p>
        ) : (
          messages.map((msg) => {
            const isMine = msg.user.id === me?.id;
            const canDelete = isMine || me?.role === "ADMIN";
            return (
              <div
                key={msg.id}
                className="group flex items-start gap-3 rounded-xl px-2 py-1.5 transition-colors hover:bg-bg-elevated/50"
              >
                <div className="h-8 w-8 shrink-0 overflow-hidden rounded-full border border-border-subtle bg-bg-elevated">
                  {msg.user.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={msg.user.avatarUrl}
                      alt={msg.user.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-accent">
                      {msg.user.name.slice(0, 1).toUpperCase()}
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-text-primary">
                      {msg.user.name}
                    </span>
                    <span className="font-mono text-[10px] text-text-muted">
                      {new Date(msg.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <p className="mt-0.5 break-words text-sm text-text-secondary">{msg.body}</p>
                </div>

                {canDelete ? (
                  <button
                    type="button"
                    onClick={() => handleDelete(msg.id)}
                    aria-label="Delete message for everyone"
                    title="Delete for everyone"
                    className="rounded-lg p-1.5 text-text-muted opacity-0 transition-all hover:bg-bg-subtle hover:text-loss group-hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSend}
        className="relative flex items-center gap-2 border-t border-border-subtle bg-bg-canvas/40 px-4 py-3"
      >
        {emojiOpen ? (
          <div className="liquid-glass absolute bottom-16 left-4 z-20 flex flex-wrap gap-1.5 rounded-xl border border-border-strong p-2.5 shadow-xl">
            {QUICK_EMOJIS.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => {
                  setText((t) => t + em);
                  setEmojiOpen(false);
                }}
                className="rounded-lg p-1.5 text-base transition-transform hover:scale-110 hover:bg-bg-subtle"
              >
                {em}
              </button>
            ))}
          </div>
        ) : null}

        <button
          type="button"
          onClick={() => setEmojiOpen((o) => !o)}
          aria-label="Insert emoji"
          className="rounded-full p-2 text-text-secondary transition-colors hover:bg-bg-subtle hover:text-text-primary"
        >
          <Smile className="h-4 w-4" />
        </button>

        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Message Chat (beta)..."
          maxLength={500}
          className="h-10 flex-1 rounded-full border border-border-subtle bg-bg-elevated px-4 text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none"
        />

        <Button type="submit" size="sm" disabled={!text.trim()}>
          <Send className="h-3.5 w-3.5" />
          Send
        </Button>
      </form>
    </div>
  );
}
