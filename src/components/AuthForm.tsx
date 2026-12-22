"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { env } from "@/lib/env";

type Mode = "signin" | "signup";

const NOT_CONFIGURED =
  "Sign-in isn't connected yet. Add your Supabase keys in Vercel (Settings → Environment Variables) and redeploy.";

const CONFIRM_REQUIRED =
  "Please confirm you are 18 or older and allowed to sign up for this business.";

/** What the person confirmed at signup, saved in the account's metadata. */
function confirmationRecord() {
  return {
    confirmed_adult_and_authorised: true,
    confirmed_at: new Date().toISOString(),
    terms_version: "2026-12-06",
  };
}

const inputClass =
  "w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm outline-none transition-colors duration-150 focus:border-brand-500 focus:ring-1 focus:ring-brand-500";
const labelClass = "mb-1.5 block text-[13px] font-semibold text-slate-700";

export function AuthForm({
  initialMode = "signin",
  initialError = "",
}: {
  initialMode?: Mode;
  initialError?: string;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  // Signup only: the person confirms they are an adult and allowed to sign
  // up for the business (2026-12-06). Stored with the account.
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initialError);
  const [notice, setNotice] = useState("");

  const redirectTo =
    typeof window !== "undefined" ? `${window.location.origin}/auth/callback` : undefined;

  async function handlePassword(e: React.FormEvent) {
    e.preventDefault();
    if (!env.isSupabaseConfigured()) return setError(NOT_CONFIGURED);
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const supabase = createClient();
      if (mode === "signup") {
        if (!confirmed) {
          setError(CONFIRM_REQUIRED);
          return;
        }
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: redirectTo,
            data: { full_name: fullName, ...confirmationRecord() },
          },
        });
        if (error) setError(error.message);
        else if (data.session) {
          router.push("/dashboard");
          router.refresh();
          return;
        } else {
          setNotice(`We sent a confirmation link to ${email}. Click it to finish creating your account.`);
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) setError(error.message);
        else {
          router.push("/dashboard");
          router.refresh();
          return;
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleMagicLink() {
    if (!email) return setError("Enter your email first, then tap the magic-link button.");
    if (mode === "signup" && !confirmed) return setError(CONFIRM_REQUIRED);
    if (!env.isSupabaseConfigured()) return setError(NOT_CONFIGURED);
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOtp({
        email,
        // New accounts only come from the signup tab, where the age and
        // authority box has been ticked. Signing in never creates one.
        options:
          mode === "signup"
            ? { emailRedirectTo: redirectTo, shouldCreateUser: true, data: { full_name: fullName, ...confirmationRecord() } }
            : { emailRedirectTo: redirectTo, shouldCreateUser: false },
      });
      if (error) setError(error.message);
      else setNotice(`Check ${email} for a one-time sign-in link.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="w-full max-w-[400px]">
      <div>
        <h1 className="font-display text-[32px] leading-[1.1] tracking-[-0.01em] text-brand-900">
          {mode === "signin" ? "Sign in to your clinic" : "Create your clinic account"}
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-slate-600">
          {mode === "signin"
            ? "Your missed-call log, shared inbox and settings."
            : "Start with the free 14-day pilot. We set up your number and test it on your real line with you."}
        </p>
      </div>

      <div className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        {/* tabs */}
        <div className="grid grid-cols-2 gap-1 rounded-md border border-slate-200 bg-slate-100 p-1 text-sm">
          {(["signin", "signup"] as Mode[]).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => {
                setMode(m);
                setError("");
                setNotice("");
              }}
              className={`rounded-md py-2 font-medium transition-colors duration-150 ${
                mode === m ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {m === "signin" ? "Sign in" : "Sign up"}
            </button>
          ))}
        </div>

        {notice ? (
          <div
            role="status"
            className="mt-[18px] rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
          >
            {notice}
          </div>
        ) : (
          <form onSubmit={handlePassword} className="mt-[18px] flex flex-col gap-3.5">
            {mode === "signup" && (
              <div>
                <label htmlFor="fullName" className={labelClass}>
                  Your name
                </label>
                <input
                  id="fullName"
                  type="text"
                  autoComplete="name"
                  placeholder="Dr. Jane Doe"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className={inputClass}
                />
              </div>
            )}
            <div>
              <label htmlFor="email" className={labelClass}>
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@clinic.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="password" className={labelClass}>
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                minLength={mode === "signup" ? 12 : undefined}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClass}
              />
            </div>

            {mode === "signup" && (
              <label className="flex items-start gap-2.5 text-[13px] leading-snug text-slate-600">
                <input
                  type="checkbox"
                  required
                  checked={confirmed}
                  onChange={(e) => setConfirmed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-brand-600"
                />
                <span>
                  I am 18 or older and I am allowed to sign up for this business.
                </span>
              </label>
            )}

            <button
              type="submit"
              disabled={busy}
              className="mt-0.5 w-full rounded-md bg-brand-600 px-4 py-2.5 font-semibold text-white transition-colors duration-150 hover:bg-brand-700 disabled:opacity-60"
            >
              {busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}
            </button>

            {error && (
              <p role="alert" className="text-sm text-red-600">
                {error}
              </p>
            )}

            <div className="flex items-center gap-3 py-0.5 text-xs text-slate-400">
              <span className="h-px flex-1 bg-slate-200" />
              or
              <span className="h-px flex-1 bg-slate-200" />
            </div>

            <button
              type="button"
              onClick={handleMagicLink}
              disabled={busy}
              className="w-full rounded-md border border-slate-300 bg-white px-4 py-2.5 font-semibold text-slate-700 transition-colors duration-150 hover:bg-slate-50 disabled:opacity-60"
            >
              Email me a magic link instead
            </button>
          </form>
        )}
      </div>

      <p className="mt-5 text-center text-xs leading-relaxed text-slate-400">
        {mode === "signup" ? "By creating an account you agree to our " : "See our "}
        <Link href="/terms" className="font-medium text-slate-500 underline hover:text-slate-700">
          Terms
        </Link>
        {", "}
        <Link href="/privacy" className="font-medium text-slate-500 underline hover:text-slate-700">
          Privacy Policy
        </Link>
        {", and "}
        <Link href="/dpa" className="font-medium text-slate-500 underline hover:text-slate-700">
          Data Processing Agreement
        </Link>
        .
      </p>
    </div>
  );
}
