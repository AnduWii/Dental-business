"use client";

import { useState } from "react";
import { CONTACT_TOPICS } from "@/lib/contact";

const input =
  "mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-[15px] text-brand-900 transition-colors duration-150 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500";
const label = "block text-sm font-medium text-slate-700";

export function ContactForm() {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setState("sending");
    const data = Object.fromEntries(new FormData(e.currentTarget).entries());
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) {
        setError(json.error || "Something went wrong. Please try again.");
        setState("idle");
        return;
      }
      setState("sent");
    } catch {
      setError("Couldn't send. Check your connection and try again.");
      setState("idle");
    }
  }

  if (state === "sent") {
    return (
      <div className="rounded-lg border border-slate-200 bg-slate-50 p-6">
        <p className="font-display text-2xl text-brand-900">Thanks, we got your message</p>
        <p className="mt-2 text-[15px] leading-relaxed text-slate-600">
          A member of our team will reply to the email you gave us, usually within one business day.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className={label}>
            Your name
          </label>
          <input id="name" name="name" required maxLength={120} autoComplete="name" className={input} />
        </div>
        <div>
          <label htmlFor="email" className={label}>
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            maxLength={254}
            autoComplete="email"
            className={input}
          />
        </div>
        <div>
          <label htmlFor="clinic" className={label}>
            Business name <span className="font-normal text-slate-500">(optional)</span>
          </label>
          <input id="clinic" name="clinic" maxLength={120} autoComplete="organization" className={input} />
        </div>
        <div>
          <label htmlFor="phone" className={label}>
            Phone <span className="font-normal text-slate-500">(optional)</span>
          </label>
          <input id="phone" name="phone" type="tel" maxLength={40} autoComplete="tel" className={input} />
        </div>
      </div>

      <div>
        <label htmlFor="topic" className={label}>
          What is it about?
        </label>
        <select id="topic" name="topic" defaultValue={CONTACT_TOPICS[0]} className={input}>
          {CONTACT_TOPICS.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="message" className={label}>
          Your question
        </label>
        <textarea id="message" name="message" required rows={6} maxLength={3000} className={input} />
      </div>

      {/* Honeypot for bots. Hidden from people and screen readers. */}
      <div aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={state === "sending"}
        className="rounded-md bg-brand-600 px-6 py-3 font-semibold text-white transition-colors duration-150 hover:bg-brand-700 disabled:opacity-60"
      >
        {state === "sending" ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
