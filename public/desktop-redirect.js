// Not on a phone (laptop, tablet): the full studio at app.hubbit.city, keeping a path both have
// (a scene, /harga, /checkout/…, /bayar/…). An installed Lite (home screen) is left alone.
// A file of its own, not inline in index.html, so the CSP (public/_headers) can refuse every inline script.
(function () {
  if (location.hostname !== "go.hubbit.city") return;
  if (matchMedia("(display-mode: standalone)").matches || navigator.standalone) return;
  var d = navigator.userAgentData;
  var phone = d ? d.mobile : /iPhone|iPod|Android.+Mobile|Mobi/i.test(navigator.userAgent);
  if (phone) return;
  // Pages the studio has too keep their path: a scene, the plans, checkout, a payment's status.
  var p = location.pathname;
  var kept = /^\/(w|checkout|bayar)\//.test(p) || p === "/harga";
  var path = kept ? p : "/";
  var lang = new URLSearchParams(location.search).get("lang");
  if (lang === "en" || lang === "id") path += "?lang=" + lang;
  location.replace("https://app.hubbit.city" + path);
})();
