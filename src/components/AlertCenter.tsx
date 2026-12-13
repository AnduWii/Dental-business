"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import { playAlert, unlockAlertSound, vibrateAlert } from "@/lib/alert-sounds";
import { alertLevel } from "@/lib/alert-level";

// Live alerts for the dashboard: rings when a missed call, lead, emergency or
// reply lands (sound set by src/lib/alert-level.ts; a new lead's first text
// gets the loud ring), buzzes the device where the browser allows it, shows
// a banner and flashes the tab title until someone looks. Also lets staff
// turn on pop-up alerts on this phone or computer. Mounted once in the
// dashboard layout.

const SOUND_KEY = "catchline:alert-sound";


function urlBase64ToUint8Array(base64: string): Uint8Array {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

type PushState = "unsupported" | "needs-home-screen" | "off" | "on" | "blocked" | "unavailable";

export function AlertCenter({ clinicId, vapidKey }: { clinicId: string; vapidKey: string | null }) {
  const [sound, setSound] = useState(false);
  const [push, setPush] = useState<PushState>("off");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [flash, setFlash] = useState<{ title: string; body: string; href: string; urgent: boolean } | null>(null);
  const soundRef = useRef(false);
  soundRef.current = sound;

  // Sound is on unless staff turned it off. Browsers still need one click per
  // visit before audio can play, so the first click anywhere unlocks it.
  useEffect(() => {
    let wanted = true;
    try {
      wanted = localStorage.getItem(SOUND_KEY) !== "off";
    } catch {}
    if (!wanted) return;
    const unlock = async () => {
      if (await unlockAlertSound()) setSound(true);
    };
    unlock();
    window.addEventListener("pointerdown", unlock, { once: true });
    return () => window.removeEventListener("pointerdown", unlock);
  }, []);

  // Work out what this device can do for pop-up alerts.
  useEffect(() => {
    if (!vapidKey) return setPush("unavailable");
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as unknown as { standalone?: boolean }).standalone === true;
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
      return setPush(ios && !standalone ? "needs-home-screen" : "unsupported");
    }
    if (Notification.permission === "denied") return setPush("blocked");
    navigator.serviceWorker
      .getRegistration("/")
      .then((reg) => reg?.pushManager.getSubscription())
      .then((sub) => setPush(sub ? "on" : "off"))
      .catch(() => setPush("off"));
  }, [vapidKey]);

  // Ring on every new dashboard alert for this clinic.
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`alerts:${clinicId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications", filter: `clinic_id=eq.${clinicId}` },
        (payload) => {
          const row = payload.new as {
            type?: string;
            channel?: string;
            title?: string | null;
            body?: string | null;
            conversation_id?: string | null;
          };
          if (row.channel !== "dashboard") return;
          const level = alertLevel(row.type || "", row.title);
          if (soundRef.current) playAlert(level);
          if (level !== "message") {
            vibrateAlert(level);
            setFlash({
              title: row.title || "New alert",
              body: row.body || "",
              href: row.conversation_id ? `/conversations/${row.conversation_id}` : "/notifications",
              urgent: level === "emergency",
            });
          }
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [clinicId]);

  // Flash the tab title while a loud alert is waiting, so it shows from
  // another tab too. Stops when the banner is dismissed.
  useEffect(() => {
    if (!flash) return;
    const original = document.title;
    let on = false;
    const id = window.setInterval(() => {
      on = !on;
      document.title = on ? `(!) ${flash.title}` : original;
    }, 1000);
    return () => {
      window.clearInterval(id);
      document.title = original;
    };
  }, [flash]);

  const toggleSound = useCallback(async () => {
    const next = !sound;
    if (next) {
      const ok = await unlockAlertSound();
      if (!ok) return setNote("This browser can't play alert sounds.");
      playAlert("lead");
    }
    setSound(next);
    try {
      localStorage.setItem(SOUND_KEY, next ? "on" : "off");
    } catch {}
  }, [sound]);

  const enablePush = useCallback(async () => {
    if (!vapidKey) return;
    setBusy(true);
    setNote("");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setPush(permission === "denied" ? "blocked" : "off");
        return;
      }
      const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ||
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidKey) as BufferSource,
        }));
      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sub.toJSON()),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "Could not save");
      setPush("on");
      setNote("Alerts are on for this device.");
    } catch (err) {
      setNote(err instanceof Error ? err.message : "Could not turn on alerts.");
    } finally {
      setBusy(false);
    }
  }, [vapidKey]);

  const disablePush = useCallback(async () => {
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.getRegistration("/");
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await fetch("/api/push/subscribe", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: sub.endpoint }),
        });
        await sub.unsubscribe();
      }
      setPush("off");
      setNote("");
    } finally {
      setBusy(false);
    }
  }, []);

  const btn =
    "rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors duration-150 hover:bg-slate-50 disabled:opacity-50";

  return (
    <>
    {flash && (
      <div
        role="alert"
        className={`flex flex-wrap items-center gap-3 border-b px-6 py-3 text-sm ${
          flash.urgent ? "border-red-300 bg-red-50 text-red-900" : "border-signal-500/40 bg-amber-50 text-brand-900"
        }`}
      >
        <span className="font-semibold">{flash.title}</span>
        {flash.body && <span className="min-w-0 flex-1 truncate">{flash.body}</span>}
        <Link
          href={flash.href}
          onClick={() => setFlash(null)}
          className="rounded-md bg-brand-900 px-3 py-1.5 text-xs font-medium text-white transition-colors duration-150 hover:bg-brand-700"
        >
          Open
        </Link>
        <button
          type="button"
          onClick={() => setFlash(null)}
          className="text-xs text-slate-600 underline-offset-2 transition-colors duration-150 hover:underline"
        >
          Dismiss
        </button>
      </div>
    )}
    <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-6 py-2 text-xs text-slate-600">
      <span className="mr-1 font-medium text-slate-700">Alerts</span>
      <button type="button" onClick={toggleSound} className={btn} aria-pressed={sound}>
        {sound ? "Sound on" : "Turn on sound"}
      </button>
      {push === "off" && (
        <button type="button" onClick={enablePush} disabled={busy} className={btn}>
          {busy ? "Turning on…" : "Get alerts on this device"}
        </button>
      )}
      {push === "on" && (
        <button type="button" onClick={disablePush} disabled={busy} className={btn}>
          Device alerts on (turn off)
        </button>
      )}
      {push === "needs-home-screen" && (
        <span>On iPhone: tap Share, then Add to Home Screen, then open Catchline from that icon.</span>
      )}
      {push === "blocked" && <span>Alerts are blocked for this site in your browser settings.</span>}
      {push === "unsupported" && <span>This browser can&apos;t show pop-up alerts.</span>}
      {note && <span className="text-slate-500">{note}</span>}
    </div>
    </>
  );
}
