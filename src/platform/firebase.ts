import { initializeApp } from "firebase/app";
import { browserLocalPersistence, GoogleAuthProvider, indexedDBLocalPersistence, initializeAuth } from "firebase/auth";

/**
 * The studio's Firebase project, as in app/src/lib/firebase.ts (this module takes its place in
 * Lite through the `@/lib/firebase` alias). Two differences:
 *
 * - On go.hubbit.city sign-in runs on that domain itself, with the worker passing `/__/auth/*`
 *   to Firebase. A redirect sign-in on another domain loses its result to the browser's storage
 *   partitioning (Safari, the home screen app), so the redirect has to come back to the same origin.
 * - No popup/redirect resolver at start: `getAuth()` loads Firebase's sign-in iframe and Google's
 *   gapi (about 130 KB) on every visit. Lite passes the resolver only when signing in
 *   (platform/auth.ts), so a signed-in phone opening the app downloads none of it.
 */
export const LITE_HOST = "go.hubbit.city";

const firebaseConfig = {
  apiKey: "AIzaSyBBDGnFMKpNeaP61f5dEvN1H3NjxS6tklw",
  authDomain: typeof location !== "undefined" && location.hostname === LITE_HOST ? LITE_HOST : "au-studio-adeb9.firebaseapp.com",
  projectId: "au-studio-adeb9",
  storageBucket: "au-studio-adeb9.firebasestorage.app",
  messagingSenderId: "732338118234",
  appId: "1:732338118234:web:2a13585d53daf199df8263",
};

export const firebaseAuth = initializeAuth(initializeApp(firebaseConfig), {
  persistence: [indexedDBLocalPersistence, browserLocalPersistence],
});

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });
