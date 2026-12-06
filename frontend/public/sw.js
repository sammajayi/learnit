// Minimal service worker: cache the app shell so the PWA installs and opens offline.
const CACHE = "learnit-v5";
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["/", "/home", "/manifest.webmanifest", "/icon.svg"]))); self.skipWaiting(); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.pathname.startsWith("/api/")) return;
  e.respondWith(fetch(e.request)
    .then((r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return r; })
    // No connection: the saved copy, or for a page we never saved, the Learn screen (which lists the lessons kept on the phone).
    .catch(() => caches.match(e.request).then((hit) => hit || (e.request.mode === "navigate" ? caches.match("/learn") : undefined))));
});

// The app asks us to keep pages (and the scripts they need) so lessons open with no connection.
async function warm(url) {
  const cache = await caches.open(CACHE);
  const res = await fetch(url, { credentials: "include" });
  if (!res.ok) return;
  await cache.put(url, res.clone());
  if (!(res.headers.get("content-type") || "").includes("text/html")) return;
  const html = await res.text();
  const assets = [...new Set(html.match(/\/_next\/static\/[^"'\\ )<>]+/g) || [])];
  await Promise.all(assets.map(async (a) => { if (!(await cache.match(a))) { try { const r = await fetch(a); if (r.ok) await cache.put(a, r); } catch {} } }));
}
self.addEventListener("message", (e) => {
  if (!e.data || e.data.type !== "warm" || !Array.isArray(e.data.urls)) return;
  e.waitUntil(Promise.all(e.data.urls.filter((u) => typeof u === "string" && u.startsWith("/")).map((u) => warm(u).catch(() => {}))));
});

// Daily reminder pushed by the server (see /api/cron/reminders).
self.addEventListener("push", (e) => {
  let data = {};
  try { data = e.data ? e.data.json() : {}; } catch { data = { title: "LearnIt", body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(data.title || "Time for today's lesson", {
    body: data.body || "",
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    tag: data.tag || "daily-reminder",
    renotify: false,
    data: { url: data.url || "/home" },
  }));
});

// Tapping the notification opens (or focuses) the app on the right screen.
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "/home";
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) { if ("focus" in c) { await c.focus(); if ("navigate" in c) { try { await c.navigate(url); } catch {} } return; } }
    await self.clients.openWindow(url);
  })());
});
