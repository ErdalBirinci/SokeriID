/* SokeriID service worker — the whole point is that it works with no signal. */
const CACHE = "sokeriid-v4";

// Everything is resolved against the worker's own scope, so the same file works
// at the root of a domain and under /SokeriID/ on GitHub Pages.
const SCOPE = self.registration.scope;
const INDEX = new URL("index.html", SCOPE).href;

const SHELL = [
  "",
  "index.html",
  "manifest.webmanifest",
  "favicon.svg",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "fonts/inter-latin.woff2",
  "fonts/instrument-serif-latin.woff2",
  "fonts/instrument-serif-italic-latin.woff2",
  "wallpapers/dawn.jpg",
  "wallpapers/dusk.jpg",
].map((path) => new URL(path, SCOPE).href);

/**
 * The build hashes asset names, so they cannot be listed by hand. They are read
 * out of the same index.html that is being cached — otherwise the first visit
 * would install a worker with nothing to serve from.
 */
async function precache() {
  const cache = await caches.open(CACHE);
  await Promise.allSettled(SHELL.map((url) => cache.add(url)));
  try {
    const response = await fetch(INDEX, { cache: "reload" });
    const html = await response.text();
    const assets = [...html.matchAll(/(?:src|href)="([^"]*\/assets\/[^"]+)"/g)].map(
      (match) => new URL(match[1], SCOPE).href,
    );
    await Promise.allSettled([...new Set(assets)].map((url) => cache.add(url)));
  } catch {
    /* offline install: the shell is still better than nothing */
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Navigations: fresh when the network is there, the cached shell when it is not.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            void caches.open(CACHE).then((cache) => cache.put(INDEX, copy));
          }
          return response;
        })
        .catch(() =>
          caches.match(INDEX, { ignoreVary: true }).then((cached) => cached ?? Response.error()),
        ),
    );
    return;
  }

  // Everything else: cache first, refresh in the background.
  // ignoreVary: module scripts and fonts are fetched with an Origin header, and
  // the server answers with `Vary: Origin` — a plain match would miss every time.
  event.respondWith(
    caches.match(request, { ignoreVary: true }).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            void caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached ?? Response.error());
      return cached ?? network;
    }),
  );
});
