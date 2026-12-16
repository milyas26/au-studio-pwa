/*
 * AU Studio Lite at go.hubbit.city. Static files come from dist/ (wrangler.jsonc); every
 * request passes here first:
 *
 * - http:// is sent to https:// (301). On http the page isn't a secure context, and Google
 *   sign-in (Firebase) refuses to run there. HTTPS answers carry HSTS, so the browser goes
 *   straight to https:// from then on.
 * - /__/auth/* goes to Firebase's own sign-in pages. Lite's Firebase config uses go.hubbit.city
 *   as authDomain (src/platform/firebase.ts), so the Google redirect comes back to this origin
 *   and Safari's storage partitioning can't lose the result.
 * - /.well-known/* is served as JSON (App Links and Universal Links, Lite 26).
 */
const FIREBASE_AUTH_HOST = "au-studio-adeb9.firebaseapp.com";

/** One year; this host only (not includeSubDomains), so nothing else under hubbit.city is affected. */
const HSTS = "max-age=31536000";

const worker = {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.protocol === "http:") {
      url.protocol = "https:";
      return Response.redirect(url.toString(), 301);
    }
    return withHsts(await serve(request, env, url));
  },
};

function withHsts(response) {
  const headers = new Headers(response.headers);
  headers.set("Strict-Transport-Security", HSTS);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

async function serve(request, env, url) {
  if (url.pathname.startsWith("/__/auth/")) {
    const target = new URL(url.pathname + url.search, `https://${FIREBASE_AUTH_HOST}`);
    return fetch(new Request(target, request));
  }
  const asset = await env.ASSETS.fetch(request);
  if (url.pathname.startsWith("/.well-known/") && asset.ok) {
    const headers = new Headers(asset.headers);
    headers.set("Content-Type", "application/json");
    return new Response(asset.body, { status: asset.status, headers });
  }
  return asset;
}

export default worker;
