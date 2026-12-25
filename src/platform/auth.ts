import { tr } from "../../../app/src/lib/ui-language.ts";
/**
 * Google sign-in for Lite (web). Popup in a normal browser tab; redirect on go.hubbit.city and
 * from the home screen, where popups open outside the app and their result is lost. The
 * popup/redirect resolver is passed per call, so Firebase's sign-in iframe is only loaded when
 * someone actually signs in (platform/firebase.ts).
 */
import {
  browserPopupRedirectResolver,
  getRedirectResult,
  reauthenticateWithPopup,
  reauthenticateWithRedirect,
  signInWithPopup,
  signInWithRedirect,
  signOut as firebaseSignOut,
} from "firebase/auth";
import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import { apiRequest, isApiError } from "@/lib/api";
import { track } from "@/lib/analytics";
import { useAccountStore } from "@/features/account/account-store";
import type { Session } from "@/features/account/types";
import { firebaseAuth, googleProvider, LITE_HOST } from "./firebase";
import { inAppOs } from "./in-app";

export type SignInResult = "signed-in" | "redirecting" | "cancelled";

/** Set before a redirect, read when the page comes back. */
const PENDING_KEY = "au-lite:redirect";
type Pending = "sign-in" | "reauth-delete";

const isStandaloneApp = () =>
  matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
const viaRedirect = () => location.hostname === LITE_HOST || isStandaloneApp();

const inApp = () => inAppOs(navigator.userAgent, isStandaloneApp()) !== null;
/** Where sign-ins are lost: only Firebase's error code (or "other"), and whether it was in an app's own browser. */
const trackFailure = (e: unknown) => track("sign_in_error", { code: (e as { code?: string }).code ?? "other", in_app: inApp() });

const cancelled = (e: unknown) => {
  const code = (e as { code?: string }).code ?? "";
  return code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request" || code === "auth/user-cancelled";
};

function friendly(e: unknown): Error {
  const code = (e as { code?: string }).code ?? "";
  if (code === "auth/popup-blocked") return new Error(tr("Popup diblokir browser. Izinkan popup lalu coba lagi."), { cause: e });
  if (code === "auth/network-request-failed") return new Error(tr("Tidak ada koneksi. Sambungkan internet lalu coba lagi."), { cause: e });
  if (code === "auth/user-mismatch") return new Error(tr("Pilih akun Google yang sama dengan akun ini."), { cause: e });
  if (e instanceof Error && !code) return e;
  return new Error(tr("Gagal masuk dengan Google. Coba lagi."), { cause: e });
}

/** Offers to bring back an account deleted in the last 30 days (same as the studio). */
function offerRestore() {
  toast(tr("Akun ini sudah dihapus"), {
    id: "account-deleted",
    description: tr("Kamu bisa memulihkannya, lengkap dengan workspace-nya."),
    duration: 15_000,
    action: {
      label: tr("Pulihkan"),
      onClick: async () => {
        try {
          const session = await apiRequest<Session>("POST", "/me/restore");
          useAccountStore.getState().setSession(session);
          toast.success(tr("Akun dipulihkan"));
        } catch (e) {
          toast.error(e instanceof Error ? e.message : tr("Gagal memulihkan akun."));
        }
      },
    },
  });
}

/** The account in AU Studio, made on the first sign-in. */
async function finishSignIn() {
  try {
    const { session, created } = await apiRequest<{ session: Session; created: boolean }>("POST", "/auth/login");
    useAccountStore.getState().setSession(session);
    if (created) track("sign_up");
  } catch (e) {
    if (isApiError(e, "ACCOUNT_DELETED")) return offerRestore();
    // Don't stay half signed in.
    await firebaseSignOut(firebaseAuth);
    throw e;
  }
}

export async function signIn(): Promise<SignInResult> {
  track("sign_in_start", { in_app: inApp() });
  try {
    if (viaRedirect()) {
      sessionStorage.setItem(PENDING_KEY, "sign-in" satisfies Pending);
      await signInWithRedirect(firebaseAuth, googleProvider, browserPopupRedirectResolver);
      return "redirecting";
    }
    await signInWithPopup(firebaseAuth, googleProvider, browserPopupRedirectResolver);
  } catch (e) {
    sessionStorage.removeItem(PENDING_KEY);
    trackFailure(e);
    if (cancelled(e)) return "cancelled";
    throw friendly(e);
  }
  await finishSignIn();
  return "signed-in";
}

/**
 * True while a sign-in that came back from Google's redirect is being finished (Google's result,
 * then POST /auth/login): a few seconds in which the page would otherwise look idle.
 */
let finishing = false;
const finishingListeners = new Set<() => void>();
function setFinishing(value: boolean) {
  finishing = value;
  finishingListeners.forEach((l) => l());
}
const subscribeFinishing = (l: () => void) => {
  finishingListeners.add(l);
  return () => void finishingListeners.delete(l);
};
export const useFinishingSignIn = () => useSyncExternalStore(subscribeFinishing, () => finishing);

/** Called once at start: finishes a sign-in (or a re-sign-in for deleting the account) that went through a redirect. */
export async function completeSignIn(): Promise<void> {
  const pending = sessionStorage.getItem(PENDING_KEY) as Pending | null;
  if (!pending) return;
  sessionStorage.removeItem(PENDING_KEY);
  setFinishing(true);
  try {
    const result = await getRedirectResult(firebaseAuth, browserPopupRedirectResolver);
    if (!result?.user) {
      // Came back from Google without an account: closed, refused, or the result was lost.
      if (pending === "sign-in") trackFailure({ code: "no-result" });
      return;
    }
    if (pending === "reauth-delete") {
      toast(tr("Sudah masuk ulang"), { description: tr("Ketuk Hapus akun sekali lagi dalam 5 menit untuk menghapusnya.") });
      return;
    }
    await finishSignIn();
    toast.success(tr("Berhasil masuk"));
  } catch (e) {
    if (pending === "sign-in") trackFailure(e);
    if (!cancelled(e)) toast.error(friendly(e).message);
  } finally {
    setFinishing(false);
  }
}

/** False when refused (offline: unsent edits would be lost), with a toast saying why. */
export const signOut = () => useAccountStore.getState().signOut();

/**
 * Deletes the account (restorable for 30 days, like the studio). The server wants a Google
 * sign-in from the last 5 minutes: when it is older, the person signs in again first.
 * Returns "deleted", "redirecting" (re-sign-in via redirect; they tap again afterwards) or "cancelled".
 */
export async function deleteAccount(): Promise<"deleted" | "redirecting" | "cancelled"> {
  const user = firebaseAuth.currentUser;
  if (!user) throw new Error(tr("Sesi berakhir. Silakan masuk lagi."));
  try {
    await user.getIdToken(true);
    await apiRequest<void>("DELETE", "/me");
  } catch (e) {
    if (!isApiError(e, "REAUTH_REQUIRED")) throw e;
    try {
      if (viaRedirect()) {
        sessionStorage.setItem(PENDING_KEY, "reauth-delete" satisfies Pending);
        await reauthenticateWithRedirect(user, googleProvider, browserPopupRedirectResolver);
        return "redirecting";
      }
      await reauthenticateWithPopup(user, googleProvider, browserPopupRedirectResolver);
    } catch (err) {
      sessionStorage.removeItem(PENDING_KEY);
      if (cancelled(err)) return "cancelled";
      throw friendly(err);
    }
    await user.getIdToken(true);
    await apiRequest<void>("DELETE", "/me");
  }
  // The account's workspaces leave this phone (sync's sign-out); they stay restorable on the server.
  await useAccountStore.getState().signOut();
  return "deleted";
}
