import { tr } from "../../../../app/src/lib/ui-language.ts";
import { toast } from "sonner";
import { useAccountStore } from "@/features/account/account-store";
import { useSyncStore } from "@/features/sync/sync-store";
import { currentRoute, navigate } from "~/lib/router";
import { signInAgain } from "./sign-in-again";

/**
 * Once signed in: ask the browser to keep this site's storage (Safari otherwise clears it after
 * about a week without a visit), and when the session ends, go back to Beranda with a word on why.
 */
export function watchSession() {
  let wasSignedIn = !!useAccountStore.getState().session;
  if (wasSignedIn) void navigator.storage?.persist?.();
  useAccountStore.subscribe((s) => {
    const signedIn = !!s.session;
    if (signedIn && !wasSignedIn) void navigator.storage?.persist?.();
    if (!signedIn && wasSignedIn && s.status === "ready") {
      if (currentRoute().name !== "home") navigate({ name: "home" }, { replace: true });
      toast(tr("Kamu keluar dari akun"), { id: "signed-out", description: tr("Masuk lagi untuk membuka workspace di akunmu.") });
    }
    wasSignedIn = signedIn;
  });
  // The API refused the session: a workspace's screens say so in their StatusBar; elsewhere a toast does.
  useSyncStore.subscribe((s, prev) => {
    if (s.needsSignIn === prev.needsSignIn) return;
    // Also replaces the sync engine's own message, which has no button.
    if (!s.needsSignIn || "projectId" in currentRoute()) return void toast.dismiss("sync-failed");
    toast.error(tr("Sesi berakhir"), {
      id: "sync-failed",
      description: tr("Perubahan baru belum masuk ke akun."),
      duration: 10_000,
      action: { label: tr("Masuk"), onClick: signInAgain },
    });
  });
}
