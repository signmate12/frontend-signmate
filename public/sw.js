/**
 * SignMate Progressive Web App (PWA) Service Worker
 * Provides offline edge caching for MediaPipe vision models, wasm binaries, and UI shell.
 */

const STATIC_CACHE = "signmate-static-v3";
const MODEL_CACHE = "signmate-models-v3";

const PRECACHE_ASSETS = [
  "/",
  "/icon.svg",
  "/icon.png",
  "/apple-touch-icon.png",
  "/favicon.ico",
  "/manifest.json",
  "/mediapipe/wasm/vision_wasm_internal.js",
  "/mediapipe/wasm/vision_wasm_internal.wasm",
  "/mediapipe/wasm/vision_wasm_nosimd_internal.js",
  "/mediapipe/wasm/vision_wasm_nosimd_internal.wasm",
];

// 1. Install Event: Pre-cache core shell & wasm assets
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => {
        return Promise.allSettled(
          PRECACHE_ASSETS.map((url) =>
            fetch(url, { cache: "no-cache" })
              .then((res) => {
                if (res.ok) return cache.put(url, res);
              })
              .catch(() => {
                // Ignore individual asset fetch failures during install
              })
          )
        );
      })
      .then(() => self.skipWaiting())
  );
});

// 2. Activate Event: Clean up outdated caches
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== STATIC_CACHE && k !== MODEL_CACHE)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

// 3. Fetch Event: Intelligent routing & caching strategies
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Only handle HTTP/HTTPS requests
  if (!url.protocol.startsWith("http")) return;

  // Never intercept non-GET requests (POST/PUT/PATCH/DELETE file uploads & API mutations)
  if (request.method !== "GET") return;

  // Strategy A: Cache-First for MediaPipe Models (.task), WASM (.wasm), and vision binaries
  const isMediaPipeModel =
    url.pathname.includes("mediapipe") ||
    url.pathname.endsWith(".wasm") ||
    url.pathname.endsWith(".task") ||
    url.hostname.includes("storage.googleapis.com") ||
    url.hostname.includes("cdn.jsdelivr.net");

  if (isMediaPipeModel) {
    event.respondWith(
      caches.open(MODEL_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;

        try {
          const networkResponse = await fetch(request);
          if (networkResponse && networkResponse.status === 200) {
            cache.put(request, networkResponse.clone());
          }
          return networkResponse;
        } catch {
          // Fallback to any matching URL in cache
          return (
            (await cache.match(request.url)) ||
            new Response("Model asset unavailable offline", { status: 503 })
          );
        }
      })
    );
    return;
  }

  // Strategy B: Navigation requests (HTML Pages) -> Network-first with App Shell fallback
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(STATIC_CACHE);
        return (await cache.match("/")) || Response.error();
      })
    );
    return;
  }

  // Strategy C: Static assets (images, icons, fonts) -> Stale-While-Revalidate
  // Note: Exclude /_next/static/ in development or let browser HTTP cache handle hashed Next.js chunks
  // so Turbopack / HMR JS bundles never hydrate against stale cached chunks.
  const isStaticAsset =
    url.pathname.endsWith(".svg") ||
    url.pathname.endsWith(".png") ||
    url.pathname.endsWith(".ico") ||
    url.pathname.endsWith(".woff2");

  if (isStaticAsset) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const fetchPromise = fetch(request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              cache.put(request, networkResponse.clone());
            }
            return networkResponse;
          })
          .catch(() => cached);

        return cached || fetchPromise;
      })
    );
    return;
  }

  // Strategy D: All other requests (e.g. APIs) -> Network only with graceful offline JSON fallback
  if (url.pathname.startsWith("/api/")) {
    event.respondWith(
      fetch(request).catch((err) => {
        if (typeof self.navigator !== "undefined" && self.navigator.onLine === false) {
          return new Response(
            JSON.stringify({
              offline: true,
              status: "offline",
              message: "SignMate is operating in Offline Edge Mode.",
            }),
            {
              status: 503,
              headers: { "Content-Type": "application/json" },
            }
          );
        }
        throw err;
      })
    );
  }
});
