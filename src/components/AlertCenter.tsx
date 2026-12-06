"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { playAlert, unlockAlertSound, type AlertLevel } from "@/lib/alert-sounds";

// Live alerts for the dashboard: rings when a missed call, lead, emergency or
// reply lands (sound set by urgency), and lets staff turn on pop-up alerts
// on this phone or computer. Mounted once in the dashboard layout.

const SOUND_KEY = "catchline:alert-sound";

function levelFor(type: string): AlertLevel {
  if (type === "emergency") return "emergency";
  if (type === "new_message") return "message";
  return "call";
}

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
  const soundRef = useRef(false);
  soundRef.current = sound;

  // Restore the sound preference. Browsers still need one click per visit
  // before audio can play, so the first click anywhere unlocks it.
  useEffect(() => {
    let wanted = false;
    try {
      wanted = localStorage.getItem(SOUND_KEY) === "on";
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
          const row = payload.new as { type?: string; channel?: string };
          if (row.channel !== "dashboard" || !soundRef.current) return;
          playAlert(levelFor(row.type || ""));
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [clinicId]);

  const toggleSound = useCallback(async () => {
    const next = !sound;
    if (next) {
      const ok = await unlockAlertSound();
      if (!ok) return setNote("This browser can't play alert sounds.");
      playAlert("call");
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
    <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-4 py-2 text-xs sm:px-6 text-slate-600">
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
  );
}
