/*
 * AU Studio Lite at go.hubbit.city. Static files come from dist/ (wrangler.jsonc); only the
 * paths in `run_worker_first` reach this code:
 *
 * - /__/auth/* goes to Firebase's own sign-in pages. Lite's Firebase config uses go.hubbit.city
 *   as authDomain (src/platform/firebase.ts), so the Google redirect comes back to this origin
 *   and Safari's storage partitioning can't lose the result.
 * - /.well-known/* is served as JSON (App Links and Universal Links, Lite 26).
 */
const FIREBASE_AUTH_HOST = "au-studio-adeb9.firebaseapp.com";

const worker = {
  async fetch(request, env) {
    const url = new URL(request.url);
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
  },
};

export default worker;
