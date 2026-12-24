// The theme picked last time, set before the page is drawn so it doesn't flash in the default one.
// A file of its own because the CSP (public/_headers) refuses inline scripts. The rest: app/src/lib/theme.ts.
(function () {
  try {
    var root = document.documentElement;
    var theme = localStorage.getItem("au-studio:theme");
    if (!theme || theme === "klasik" || !/^[a-z0-9-]+$/.test(theme)) return;
    if (theme.indexOf("kustom-") !== 0) {
      // The end may say how thick the phone's frame is: "stroberi-b18".
      root.dataset.theme = theme.replace(/-b\d\d$/, "");
      return;
    }
    // The person's own theme: its colours were kept with it.
    var style = JSON.parse(localStorage.getItem("au-studio:theme-style"));
    if (!style || style.key !== theme) return;
    root.dataset.theme = "kustom";
    root.classList.toggle("dark", !!style.dark);
    for (var name in style.vars) if (name.indexOf("--") === 0) root.style.setProperty(name, style.vars[name]);
  } catch (e) {
    // Storage is blocked: the default theme.
  }
})();
