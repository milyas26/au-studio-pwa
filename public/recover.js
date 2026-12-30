// Lite couldn't load one of its own files: gets it again and reloads the page, instead of a blank
// screen. Mostly in the moments after a deploy, when the page and its files can come from two
// versions, or when an open Lite asks for a file of the version before. A file of its own, before
// the app's, because the app may be what is missing (and the CSP refuses inline scripts).
// Edits not saved yet are a draft kept on this phone, so a reload loses nothing.
(function () {
  var KEY = "au-lite:recover";
  var WAITS = [500, 2000, 4000, 8000];
  // Chrome, Safari and Firefox each say it their own way; the last one is Vite's, for a stylesheet.
  var FAILED = /dynamically imported module|Importing a module script failed|not a valid JavaScript MIME type|Unable to preload CSS/i;
  var busy = false;

  function tries(n) {
    try {
      if (n === undefined) return Number(sessionStorage.getItem(KEY)) || 0;
      if (n) sessionStorage.setItem(KEY, String(n));
      else sessionStorage.removeItem(KEY);
      return n;
    } catch (e) {
      return WAITS.length; // Can't count, so no reload by itself: it might never stop.
    }
  }

  function say(button) {
    var root = document.getElementById("root");
    if (!root || root.childElementCount) return;
    var en = false;
    try {
      // The same guess as the app's (app/src/lib/ui-language.ts) for someone who hasn't chosen.
      var chosen = localStorage.getItem("au-studio:ui-language");
      var zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      en = chosen ? chosen === "en" : !/^(id|in|jv|su)\b/im.test(navigator.languages.join("\n")) && !/^Asia\/(Jakarta|Pontianak|Makassar|Jayapura)$/.test(zone);
    } catch (e) {
      // Storage is blocked: Indonesian.
    }
    var box = document.createElement("div");
    box.setAttribute("role", "status");
    box.style.cssText = "display:grid;gap:16px;justify-items:center;padding:35vh 24px 0;text-align:center;font:16px/1.5 system-ui,sans-serif";
    box.textContent = button ? (en ? "AU Studio couldn't be loaded." : "AU Studio belum bisa dimuat.") : en ? "One moment, loading again…" : "Sebentar, memuat ulang…";
    if (button) {
      var b = document.createElement("button");
      b.textContent = en ? "Try again" : "Coba lagi";
      b.style.cssText = "min-height:48px;padding:0 24px;border:0;border-radius:12px;background:#4059d9;color:#fff;font:600 16px system-ui,sans-serif";
      b.onclick = function () {
        tries(0);
        location.reload();
      };
      box.appendChild(b);
    }
    root.replaceChildren(box);
  }

  /** A wrong answer kept by the browser would come back after every reload: ask the server for those again. */
  function refresh() {
    var urls = {};
    performance.getEntriesByType("resource").forEach(function (e) {
      if (e.name.indexOf(location.origin + "/assets/") === 0) urls[e.name] = 1;
    });
    document.querySelectorAll('script[src^="/assets/"],link[href^="/assets/"]').forEach(function (e) {
      urls[e.src || e.href] = 1;
    });
    return Promise.all(
      Object.keys(urls).map(function (url) {
        return fetch(url)
          .then(function (r) {
            if (!r.ok || /text\/html/.test(r.headers.get("content-type") || "")) return fetch(url, { cache: "reload" });
          })
          .catch(function () {});
      }),
    );
  }

  function recover() {
    // Offline, a reload doesn't help; the app says so itself where it can.
    if (busy || !navigator.onLine) return;
    busy = true;
    var n = tries();
    // After React has taken the broken screen away.
    setTimeout(function () {
      say(n >= WAITS.length);
    }, 50);
    if (n >= WAITS.length) return;
    tries(n + 1);
    setTimeout(function () {
      var reload = function () {
        location.reload();
      };
      setTimeout(reload, 5000); // The server doesn't answer: don't wait for it.
      refresh().then(reload);
    }, WAITS[n]);
  }

  addEventListener(
    "error",
    function (e) {
      var t = e.target;
      var file = t && t !== window && (t.tagName === "SCRIPT" ? t.src : t.tagName === "LINK" ? t.href : "");
      if (file ? file.indexOf(location.origin + "/assets/") === 0 : FAILED.test(e.message || "")) recover();
    },
    true,
  );
  addEventListener("unhandledrejection", function (e) {
    if (FAILED.test((e.reason && e.reason.message) || "")) recover();
  });
  // Running for a while: the next failure is a new one.
  setTimeout(function () {
    if (!busy) tries(0);
  }, 20000);
})();
