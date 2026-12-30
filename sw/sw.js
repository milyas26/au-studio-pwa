/*
 * AU Studio Lite service worker (Lite 20, Lite 21). Written to dist/sw.js by the `lite-sw` plugin
 * in vite.config.ts, which fills in the two lists below for each build.
 *
 * - The app shell (index.html, the first screen's scripts, Lite's own screens) is cached on
 *   install, so Lite opens without a connection. Workspaces themselves live in IndexedDB and
 *   reach the account through sync, not through here.
 * - Other hashed files (the simulator's apps, fonts) are cached the first time they are used.
 * - Pages: the network first, the cached shell when offline.
 * - /api and /__/auth always go to the network.
 * - A new version waits until the page asks it to take over ("Muat ulang" in the toast).
 */
const VERSION = "__VERSION__";
/** @type {string[]} */
const PRECACHE = __PRECACHE__;
/** Every hashed file of this build: older ones are removed when it takes over. */
const KNOWN = new Set(__KNOWN__);
const SHELL = `shell-${VERSION}`;
const ASSETS = "assets";
const OTHER = "other";
/** Module scripts are requested with an Origin header and the server answers `Vary: Origin`: match on the URL alone. */
const MATCH = { ignoreVary: true };

/** A page where a script or style belongs: the server didn't have the file (right after a deploy). Never kept. */
const isPage = (res) => (res.headers.get("Content-Type") ?? "").includes("text/html");

/** One file of the shell, from the server when the browser's own copy is wrong. */
async function shellFile(path) {
  const good = (res) => res.ok && (path === "/index.html" || !isPage(res));
  let res = await fetch(path, { cache: path.startsWith("/assets/") ? "default" : "no-cache" });
  if (!good(res)) res = await fetch(path, { cache: "reload" });
  if (!good(res)) throw new Error(`Not there: ${path}`);
  // The page of another version asks for files this shell doesn't have.
  if (path !== "/index.html") return res;
  const html = await res.text();
  for (const [file] of html.matchAll(/\/assets\/[\w.-]+/g)) if (!KNOWN.has(file)) throw new Error(`Another version: ${file}`);
  // The server sends /index.html on to /, and a browser refuses a redirected answer for a page: keep a plain one.
  return new Response(html, { headers: res.headers });
}

// All or nothing: when a file is missing the install fails, and the browser tries again on a later visit.
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const files = await Promise.all(PRECACHE.map(async (path) => [path, await shellFile(path)]));
      const cache = await caches.open(SHELL);
      await Promise.all(files.map(([path, res]) => cache.put(path, res)));
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key.startsWith("shell-") && key !== SHELL) await caches.delete(key);
      const assets = await caches.open(ASSETS);
      for (const req of await assets.keys()) if (!KNOWN.has(new URL(req.url).pathname)) await assets.delete(req);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/__/")) return;

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).catch(async () => (await caches.match("/index.html", { ...MATCH, cacheName: SHELL })) ?? Response.error()),
    );
    return;
  }

  if (url.pathname.startsWith("/assets/")) {
    event.respondWith(
      (async () => {
        const hit = (await caches.match(req, { ...MATCH, cacheName: SHELL })) ?? (await caches.match(req, { ...MATCH, cacheName: ASSETS }));
        if (hit && !isPage(hit)) return hit;
        let res = await fetch(req);
        if (isPage(res)) res = await fetch(req, { cache: "reload" });
        if (isPage(res)) return Response.error();
        if (res.ok) (await caches.open(ASSETS)).put(req, res.clone());
        return res;
      })(),
    );
    return;
  }

  // Icons, the manifest, the demo's photos: the cached copy at once, refreshed in the background.
  event.respondWith(
    (async () => {
      const cache = await caches.open(OTHER);
      const hit = (await caches.match(req, { ...MATCH, cacheName: SHELL })) ?? (await cache.match(req, MATCH));
      const fresh = fetch(req)
        .then((res) => {
          if (res.ok && !isPage(res)) cache.put(req, res.clone());
          return res;
        })
        .catch(() => hit ?? Response.error());
      event.waitUntil(fresh.then(() => undefined));
      return hit ?? fresh;
    })(),
  );
});
