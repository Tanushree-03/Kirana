const CACHE = "kirana-shell-v1";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.startsWith("kirana-shell-") && name !== CACHE)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

function staticAsset(url) {
  return url.origin === self.location.origin && url.pathname.startsWith("/_next/static/")
    && /\.(?:css|js|woff2?|png|svg)$/.test(url.pathname);
}

self.addEventListener("message", (event) => {
  if (event.data?.type !== "CACHE_SHELL") return;
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.allSettled(["/", "/ledger.svg", ...event.data.urls
      .map((url) => new URL(url)).filter(staticAsset).map((url) => url.href)]
      .map((url) => cache.add(url)));
  })());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate" && url.pathname === "/") {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put("/", response.clone());
        else if (response.status >= 500) return await cache.match("/") || response;
        return response;
      } catch {
        return await cache.match("/") || Response.error();
      }
    })());
  } else if (staticAsset(url) || url.pathname === "/ledger.svg") {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    })());
  }
});
