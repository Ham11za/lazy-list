/* Lazy List service worker — offline app shell + cached sounds.
 *
 * - Install pre-caches the app shell, icons and the five focus sounds into a
 *   versioned cache. Sounds are best-effort: one failed download never blocks
 *   installing the shell.
 * - Same-origin GET requests are network-first: an online visit always gets the
 *   latest files and refreshes the cached copy; when the network is slow, down
 *   or the browser reports offline, the cached copy answers instead.
 * - Activate removes older `lazy-list-shell-*` caches, then takes control of
 *   open tabs so the app can reload itself once an update is ready.
 * - The admin panel (admin.html + its css/js) is intentionally left out of the
 *   cache and bypasses this worker, so it is fetched from the network and an
 *   offline visit never falls back to the main app shell.
 * - The intro videos (videos/*) are large, language-specific media files. They
 *   bypass the service worker and its cache completely, so they never bloat
 *   the offline shell and always come straight from the browser / network.
 * - Web Push notifications (timer finished + daily focus reminder) are shown
 *   from the `push` handler; clicking one focuses an open tab or opens the app.
 *
 * Bump CACHE_VERSION when changing this file's caching rules or the precache
 * list. (Content updates are also picked up at runtime by the network-first
 * strategy, but a bump makes every device refresh its offline copy cleanly.)
 */
const CACHE_VERSION = "7";
const CACHE_PREFIX = "lazy-list-shell-";
const CACHE_NAME = CACHE_PREFIX + "v" + CACHE_VERSION;

const APP_SHELL = [
  "./index.html",
  "./offline.html",
  "./style.css",
  "./translations.js",
  "./sync-core.js",
  "./app.js",
  "./site.webmanifest",
  "./favicon.svg",
  "./favicon.ico",
  "./favicon-16x16.png",
  "./favicon-32x32.png",
  "./favicon-32x32.webp",
  "./apple-touch-icon.png",
  "./icon-192.png",
  "./icon-192.webp",
  "./icon-512.png",
  "./icon-512.webp",
  "./icon-512.avif",
  "./icon-maskable-512.png",
];

// Keep these URLs in sync with SOUND_TRACKS in app.js.
const AUDIO_FILES = [
  "./sounds/rain.mp3?v=2",
  "./sounds/ocean.mp3",
  "./sounds/fire.mp3?v=2",
  "./sounds/8hz.mp3",
  "./sounds/night.mp3",
];

// Paths relative to the service worker scope that bypass the SW completely.
const ADMIN_ASSETS = new Set([
  "admin.html",
  "admin.css",
  "admin.js",
  "admin-i18n.js",
]);

const INDEX_URL = new URL("./index.html", self.location.href).href;
const OFFLINE_URL = new URL("./offline.html", self.location.href).href;
const MEDIA_CACHE_NAME = "lazy-list-media-v1";
const SCOPE_PATH = new URL(self.registration.scope).pathname;
const REQUEST_TIMEOUT_MS = 6000;

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const reload = { cache: "reload" };
      await cache.addAll(APP_SHELL.map((url) => new Request(url, reload)));
      await Promise.allSettled(AUDIO_FILES.map((url) => cache.add(new Request(url, reload))));
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

function isOffline() {
  return Boolean(self.navigator && self.navigator.onLine === false);
}

async function fetchWithTimeout(request) {
  if (typeof AbortController !== "function") return fetch(request);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(request, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function putInCache(cache, key, response) {
  if (
    !response ||
    response.status !== 200 ||
    response.type !== "basic" ||
    response.redirected
  ) {
    return;
  }
  try {
    await cache.put(key, response.clone());
  } catch {
    // Cache quota / opaque response issues must never break the request.
  }
}

async function handleNavigate(request, cache) {
  const cachedIndex = await cache.match(INDEX_URL);
  if (isOffline() && cachedIndex) return cachedIndex;
  try {
    const response = await fetchWithTimeout(request);
    if (response.ok) await putInCache(cache, INDEX_URL, response);
    return response;
  } catch {
    if (cachedIndex) return cachedIndex;
    const offline = await cache.match(OFFLINE_URL);
    if (offline) return offline;
    return new Response("Offline", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}

async function handleMedia(request) {
  // Videos are cached only when the user turns on "Keep the intro video
  // available offline" in the menu. Otherwise they go straight to the network.
  const media = await caches.open(MEDIA_CACHE_NAME);
  const cached = await media.match(request, { ignoreSearch: true });
  if (isOffline()) return cached || fetch(request);
  try {
    return await fetchWithTimeout(request);
  } catch (err) {
    if (cached) return cached;
    throw err;
  }
}

async function handleAsset(request, cache) {
  // ignoreSearch lets a sound saved as rain.mp3?v=2 answer a later ?v=3 URL,
  // and lets app.js?v=... style cache-busting queries hit the precached file.
  const matchOptions = { ignoreSearch: true };
  if (isOffline()) {
    const cached = await cache.match(request, matchOptions);
    if (cached) return cached;
  }
  try {
    const response = await fetchWithTimeout(request);
    if (response && response.status === 200) await putInCache(cache, request, response);
    return response;
  } catch (err) {
    const cached = await cache.match(request, matchOptions);
    if (cached) return cached;
    throw err;
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }
  // Leave the API, GoatCounter and every other cross-origin request alone.
  if (url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith(SCOPE_PATH)) return;

  // Never cache or intercept the admin panel: it must always be fresh, and an
  // offline navigation to admin.html must not be answered with index.html.
  const scopeRelative = url.pathname.slice(SCOPE_PATH.length);
  if (ADMIN_ASSETS.has(scopeRelative)) return;
  // Intro videos use the optional media cache (filled by the app only when
  // offline caching is enabled), never the app shell cache.
  if (scopeRelative.startsWith("videos/")) {
    event.respondWith(handleMedia(request));
    return;
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      if (request.mode === "navigate") return handleNavigate(request, cache);
      return handleAsset(request, cache);
    })()
  );
});

// Background Sync: when the browser wakes the worker after connectivity comes
// back, ask any open tab to flush queued focus sessions through the API.
self.addEventListener("sync", (event) => {
  if (event.tag !== "sync-pending") return;
  event.waitUntil(
    (async () => {
      const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      clients.forEach((client) => client.postMessage({ type: "sync-pending" }));
    })()
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

// ---- Web Push: scheduled reminders and closed-tab timer alerts ----
self.addEventListener("push", (event) => {
  let payload = {};
  try {
    if (event.data) payload = event.data.json();
  } catch {
    try {
      payload = { body: event.data ? event.data.text() : "" };
    } catch {
      payload = {};
    }
  }
  if (!payload || typeof payload !== "object") payload = {};
  const title = typeof payload.title === "string" && payload.title ? payload.title : "Lazy List";
  const body = typeof payload.body === "string" ? payload.body : "";
  const options = {
    body,
    tag: typeof payload.tag === "string" && payload.tag ? payload.tag : "lazy-list",
    renotify: true,
    lang: typeof payload.lang === "string" ? payload.lang : undefined,
    icon: new URL("./icon-192.png", self.location.href).href,
    badge: new URL("./favicon-32x32.png", self.location.href).href,
    data: {
      url: new URL("./index.html", self.location.href).href,
      kind: typeof payload.kind === "string" ? payload.kind : "reminder",
    },
  };
  event.waitUntil(
    self.registration
      .showNotification(title, options)
      .catch(() => self.registration.showNotification(title, { body, tag: options.tag }))
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL("./index.html", self.location.href).href;
  const data = event.notification.data || {};
  const url = typeof data.url === "string" && data.url ? data.url : target;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of windows) {
        try {
          const clientUrl = new URL(client.url);
          const targetUrl = new URL(url);
          if (clientUrl.origin === targetUrl.origin && clientUrl.pathname === targetUrl.pathname) {
            await client.focus();
            return;
          }
        } catch {
          // ignore malformed client URLs
        }
      }
      if (self.clients.openWindow) await self.clients.openWindow(url);
    })()
  );
});

// The push service rotated the subscription: ask an open tab to re-subscribe
// and update the Worker. If no tab is open the old endpoint fails with 410 and
// the Worker removes it automatically.
self.addEventListener("pushsubscriptionchange", (event) => {
  event.waitUntil(
    (async () => {
      const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      clients.forEach((client) => client.postMessage({ type: "push-subscription-change" }));
    })()
  );
});
