// Weekly Schedule service worker — offline app shell + push notifications
const CACHE = "wat-shell-v40";
const SHELL = ["/", "/index.html", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png"];

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE).then((c) =>
      Promise.all(SHELL.map((u) => c.add(new Request(u, { cache: "reload" })).catch(() => {})))
    )
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.startsWith("/api/")) return; // never cache or intercept the API

  // Page loads: network first so updates arrive, cache as the offline fallback.
  if (req.mode === "navigate") {
    // v40: serve the saved copy at once, refresh behind it - and keep the worker alive
    // until the new copy is actually written. The old version returned before the write,
    // so Android killed the worker mid-update and the page stayed stuck on the old build.
    e.respondWith(
      (async () => {
        const cache = await caches.open(CACHE);
        const hit = await cache.match("/index.html");
        const refresh = (async () => {
          try {
            const r = await fetch(req, { cache: "no-cache" });
            if (!r || !r.ok) return null;
            const copy = r.clone();
            const newText = await r.clone().text();
            const oldText = hit ? await hit.clone().text() : "";
            const build = (t) => {
              const m = /APP_BUILD="([^"]+)"/.exec(t || "");
              return m ? m[1] : "";
            };
            if (build(newText) !== build(oldText)) {
              await cache.put("/index.html", copy);
              self.clients
                .matchAll({ type: "window" })
                .then((cs) => cs.forEach((c) => c.postMessage({ type: "shell-refreshed" })))
                .catch(() => {});
            }
            return r;
          } catch (x) {
            return null;
          }
        })();
        if (hit) {
          e.waitUntil(refresh);
          return hit;
        }
        const fresh = await refresh;
        return fresh || (await cache.match("/")) || Response.error();
      })()
    );
    return;
  }

  // Static files: cache first, fill the cache as you go.
  e.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req)
          .then((r) => {
            if (r && r.ok) {
              const copy = r.clone();
              caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
            }
            return r;
          })
          .catch(() => hit || Response.error())
    )
  );
});

// ---- push notifications (unchanged behaviour) ----
self.addEventListener("push", (e) => {
  let d = {};
  try {
    d = e.data.json();
  } catch (_) {}
  e.waitUntil(
    self.registration.showNotification(d.title || "Schedule", {
      body: d.body || "",
      tag: d.tag || "wat",
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      // a short buzz and a timestamp so a late one is visible as late
      vibrate: [90, 60, 90],
      timestamp: Date.now(),
      renotify: true,
      requireInteraction: false,
      data: { url: d.url || "/", id: d.id || null },
    })
  );
});

// Tap a notification: focus the app if it is already open, otherwise open that block.
self.addEventListener("notificationclick", (e) => {
  const n = e.notification;
  const data = n.data || {};
  n.close();
  e.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((l) => {
      const open = l.find((c) => (c.url || "").indexOf(self.registration.scope) === 0);
      if (open) {
        return open.focus().then((c) => {
          if (c && data.id) c.postMessage({ openBlock: data.id });
        });
      }
      return clients.openWindow(data.url || "/");
    })
  );
});
