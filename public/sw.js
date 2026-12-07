// Catchline service worker: shows pop-up alerts on phones and desktops when
// the server sends a Web Push (src/lib/push.ts), and opens the right
// conversation when the alert is tapped. No caching, no offline mode.

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

// Same patterns as VIBRATION in src/lib/alert-sounds.ts.
const VIBRATE = {
  emergency: [400, 150, 400, 150, 400, 150, 400],
  lead: [500, 200, 500, 200, 500, 200, 500],
  call: [250, 120, 250],
  message: [120],
};

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: "Catchline", body: event.data ? event.data.text() : "" };
  }
  const level = data.level || "call";
  event.waitUntil(
    self.registration.showNotification(data.title || "Catchline", {
      body: data.body || "",
      icon: "/icon.png",
      badge: "/icon.png",
      tag: data.tag,
      renotify: Boolean(data.tag),
      // Emergencies and new leads stay on screen until someone taps them.
      requireInteraction: level === "emergency" || level === "lead",
      silent: false,
      vibrate: VIBRATE[level] || VIBRATE.call,
      data: { url: data.url || "/notifications" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/notifications", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((wins) => {
      for (const w of wins) {
        if ("focus" in w) {
          w.navigate(url);
          return w.focus();
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});
