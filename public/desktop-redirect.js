// Not on a phone (laptop, tablet): the full studio at app.hubbit.city, keeping a /w/… path (the
// studio opens that scene). An installed Lite (home screen) is left alone.
// A file of its own, not inline in index.html, so the CSP (public/_headers) can refuse every inline script.
(function () {
  if (location.hostname !== "go.hubbit.city") return;
  if (matchMedia("(display-mode: standalone)").matches || navigator.standalone) return;
  var d = navigator.userAgentData;
  var phone = d ? d.mobile : /iPhone|iPod|Android.+Mobile|Mobi/i.test(navigator.userAgent);
  if (phone) return;
  var path = location.pathname.indexOf("/w/") === 0 ? location.pathname : "/";
  location.replace("https://app.hubbit.city" + path);
})();
