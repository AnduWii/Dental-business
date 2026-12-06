"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { formatPhone, formatDateTime } from "@/lib/format";
import type { Message, ConversationMode } from "@/lib/types";

interface Props {
  conversationId: string;
  patientName: string;
  patientPhone: string;
  optedOut: boolean;
  initialMode: ConversationMode;
  initialMessages: Message[];
  /** Captured-lead fields, shown as a fold-out row below `lg`. */
  leadDetails?: React.ReactNode;
}

export function ConversationView({
  conversationId,
  patientName,
  patientPhone,
  optedOut,
  initialMode,
  initialMessages,
  leadDetails,
}: Props) {
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [mode, setMode] = useState<ConversationMode>(initialMode);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  // Live-append new messages.
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`convo:${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const m = payload.new as Message;
          setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversationId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  async function setTakeover(next: ConversationMode) {
    setMode(next);
    await fetch(`/api/conversations/${conversationId}/takeover`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: next, status: next === "human" ? "handled" : "active" }),
    });
    router.refresh();
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = draft.trim();
    if (!body) return;
    setSending(true);
    setError("");
    const res = await fetch(`/api/conversations/${conversationId}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body }),
    });
    if (res.ok) {
      setDraft("");
      setMode("human");
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Failed to send");
    }
    setSending(false);
  }

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-slate-200 bg-white px-4 py-3 sm:px-6 sm:py-4">
        <div className="min-w-0">
          <h2 className="truncate font-semibold">{patientName || formatPhone(patientPhone)}</h2>
          <p className="text-sm text-slate-500">{formatPhone(patientPhone)}</p>
        </div>
        <div className="flex shrink-0 items-center gap-3 text-sm">
          <span className={`hidden sm:inline ${mode === "ai" ? "text-brand-700" : "text-slate-900"}`}>
            {mode === "ai" ? "Autopilot is replying" : "You're replying"}
          </span>
          {mode === "ai" ? (
            <button
              onClick={() => setTakeover("human")}
              className="whitespace-nowrap rounded-md bg-slate-900 px-3 py-2 font-medium sm:py-1.5 text-white transition-colors duration-150 hover:bg-slate-700"
            >
              Take over
            </button>
          ) : (
            <button
              onClick={() => setTakeover("ai")}
              className="whitespace-nowrap rounded-md border border-slate-300 px-3 py-2 font-medium sm:py-1.5 text-slate-700 transition-colors duration-150 hover:bg-slate-50"
            >
              <span className="sm:hidden">Hand back</span>
              <span className="hidden sm:inline">Hand back to autopilot</span>
            </button>
          )}
        </div>
      </div>

      {leadDetails ? (
        <details className="group border-b border-slate-200 bg-white lg:hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-2.5 text-sm font-medium text-slate-600 sm:px-6 [&::-webkit-details-marker]:hidden">
            <span>
              Lead details
              <span className="ml-2 font-normal text-slate-400">
                {mode === "ai" ? "Autopilot is replying" : "You're replying"}
              </span>
            </span>
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className="text-slate-400 transition-transform duration-150 group-open:rotate-180"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </summary>
          <div className="max-h-[45vh] overflow-y-auto px-4 pb-4 sm:px-6">{leadDetails}</div>
        </details>
      ) : null}

      {/* Messages */}
      <div className="scroll-area flex-1 space-y-3 overflow-y-auto bg-slate-50 px-4 py-4 sm:px-6 sm:py-5">
        {messages.map((m) => {
          const inbound = m.direction === "inbound";
          return (
            <div key={m.id} className={`flex ${inbound ? "justify-start" : "justify-end"}`}>
              <div
                className={`max-w-[85%] rounded-2xl sm:max-w-[75%] px-4 py-2 text-sm ${
                  inbound
                    ? "rounded-bl-sm bg-white text-slate-900 shadow-sm"
                    : m.sender === "staff"
                      ? "rounded-br-sm bg-slate-900 text-white"
                      : "rounded-br-sm bg-brand-600 text-white"
                }`}
              >
                <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{m.body}</p>
                <p className={`mt-1 text-xs ${inbound ? "text-slate-400" : "text-white/70"}`}>
                  {m.sender === "ai" ? "Autopilot: " : m.sender === "staff" ? "You: " : ""}
                  {formatDateTime(m.created_at)}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      <form onSubmit={send} className="border-t border-slate-200 bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-4">
        {optedOut ? (
          <p className="text-sm text-red-600">
            This caller texted STOP and has opted out. You can&apos;t message them here.
          </p>
        ) : (
          <>
            <div className="flex items-end gap-3">
              <textarea
                rows={2}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type a reply… (sending switches this thread to you)"
                aria-label="Reply"
                className="min-w-0 flex-1 resize-none rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
              <button
                type="submit"
                disabled={sending || !draft.trim()}
                className="shrink-0 rounded-md bg-brand-600 px-4 py-2.5 font-medium sm:px-5 text-white transition-colors duration-150 hover:bg-brand-700 disabled:opacity-50"
              >
                {sending ? "Sending…" : "Send"}
              </button>
            </div>
            {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
          </>
        )}
      </form>
    </div>
  );
}
