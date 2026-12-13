"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, MessageSquare, Send, X } from "lucide-react";
import { useUiStore } from "@/stores/ui-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Disclaimer } from "@/components/disclaimer";

interface ChatMessage {
  id: string;
  role: "user" | "guide";
  text: string;
  suggestions?: string[];
}

export function TutorDrawer() {
  const open = useUiStore((s) => s.tutorOpen);
  const setOpen = useUiStore((s) => s.setTutorOpen);
  const context = useUiStore((s) => s.tutorContext);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "guide",
      text: "Ask me what any finance word means, ask for a review of your portfolio health, compare your ideal blueprint, or try a quick quiz.",
      suggestions: [
        "Review my portfolio health",
        "Compare my ideal blueprint",
        "What is inflation?",
        "Quiz me on this topic",
      ],
    },
  ]);

  async function sendQuestion(question: string, mode: "qna" | "quiz" = "qna") {
    const trimmed = question.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/tutor/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          context: { ...context, mode },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `g-${Date.now()}`,
            role: "guide",
            text: data.error ?? "Something went wrong on our side. Try again in a moment.",
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `g-${Date.now()}`,
            role: "guide",
            text: data.reply.answer,
            suggestions: data.reply.suggestedQuestions,
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `g-${Date.now()}`,
          role: "guide",
          text: "Couldn't reach the study guide right now. Check your connection and try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AnimatePresence>
      {open ? (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
            aria-hidden="true"
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.42, ease: [0.32, 0.72, 0, 1] }}
            aria-label="Plain-language Study Guide"
            className="glass-modal fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-border-subtle shadow-floating"
          >
            <div className="flex items-center justify-between border-b border-border-subtle px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-accent-soft text-accent">
                  <BookOpen className="h-4 w-4" strokeWidth={1.6} />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-text-primary">Study Guide</h2>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-text-muted">
                    Explains terms · Never tells you to buy or sell
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close study guide"
                className="rounded-full p-1.5 text-text-muted transition-colors hover:bg-bg-subtle hover:text-text-primary"
              >
                <X className="h-4 w-4" strokeWidth={1.6} />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={msg.role === "user" ? "flex justify-end" : "space-y-2.5"}
                >
                  <div
                    className={
                      msg.role === "user"
                        ? "max-w-[82%] rounded-2xl bg-accent px-4 py-2.5 text-sm text-accent-contrast"
                        : "max-w-[92%] rounded-2xl border border-border-subtle bg-bg-surface/90 px-4 py-3 text-sm leading-relaxed text-text-primary"
                    }
                  >
                    <p className="whitespace-pre-line">{msg.text}</p>
                  </div>
                  {msg.role === "guide" && msg.suggestions && msg.suggestions.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {msg.suggestions.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() =>
                            sendQuestion(s, s.toLowerCase().includes("quiz") ? "quiz" : "qna")
                          }
                          className="rounded-full border border-border-subtle bg-bg-elevated/80 px-3 py-1 text-xs text-text-secondary transition-colors hover:border-border-strong hover:text-text-primary"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
              {loading ? (
                <div className="flex items-center gap-2 text-xs text-text-muted">
                  <MessageSquare className="h-3.5 w-3.5 animate-pulse" />
                  <span>Thinking in plain English...</span>
                </div>
              ) : null}
            </div>

            <div className="border-t border-border-subtle px-5 py-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendQuestion(input);
                }}
                className="flex gap-2"
              >
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask e.g. 'What is a market order?'"
                  aria-label="Ask the study guide a question"
                />
                <Button type="submit" size="md" disabled={loading || !input.trim()}>
                  <Send className="h-4 w-4" strokeWidth={1.6} />
                </Button>
              </form>
              <Disclaimer className="mt-3" />
            </div>
          </motion.aside>
        </>
      ) : null}
    </AnimatePresence>
  );
}
