import { tr, restoreUiLanguage, subscribeLanguage, uiLanguage } from "@/lib/ui-language";
import { BEZEL, restoreTheme } from "@/lib/theme";
import { startThemeSync } from "@/features/account/theme-sync";
import { useEffect, useRef, useSyncExternalStore, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { toast, Toaster, useSonner } from "sonner";
import { startSync } from "@/features/sync/engine";
import { App } from "~/app";
import { completeSignIn, followTextSize, haptic, isStandalone, lockFieldZoom, startHaptics, watchKeyboard } from "~/platform";
import { watchSession } from "~/features/account/session-watch";
import { LimitGateHost } from "~/features/account/limit-gate";
import { SignInAgainHost } from "~/features/account/sign-in-again";
import { ConflictGate } from "~/features/sync/conflict-gate";
import { InstallGuideHost } from "~/features/install/install-guide";
import { LeaveHost } from "~/features/drafts/drafts";
import "./styles.css";

// On a phone's screen the simulated iPhone comes with the thinnest frame, so its screen is larger; Akun > Tema still sets another.
BEZEL.usual = BEZEL.min;
restoreTheme();
await restoreUiLanguage();

startSync();
startThemeSync();
void completeSignIn();
watchSession();
watchKeyboard();
lockFieldZoom();
startHaptics();
followTextSize();
// Installed on the home screen: browsers keep its data without asking.
if (isStandalone()) void import("~/platform/storage").then((m) => m.keepStorage());
// A new version waits until the person reloads (Lite 21): nothing typed is lost, and an
// installed app doesn't stay on an old version.
void import("~/platform/pwa").then(({ startPwa }) =>
  startPwa((apply) =>
    toast(tr("Versi baru tersedia"), {
      id: "lite-update",
      duration: Infinity,
      action: {
        label: tr("Muat ulang"),
        // Unsaved edits are a draft kept on this phone: they are still there after the reload.
        onClick: apply,
      },
    }),
  ),
);

/** Success and failure are felt too, wherever their message comes from. */
function ToastHaptics() {
  const { toasts } = useSonner();
  const seen = useRef(new Set<string | number>());
  useEffect(() => {
    for (const t of toasts) {
      if (!seen.current.has(t.id) && (t.type === "success" || t.type === "error")) haptic(t.type);
      seen.current.add(t.id);
    }
  }, [toasts]);
  return null;
}

function StudioLite() {
  useSyncExternalStore(subscribeLanguage, uiLanguage);
  return (
    <>
      <App />
      <ConflictGate />
      <LeaveHost />
      <SignInAgainHost />
      <LimitGateHost />
      <InstallGuideHost />
      <ToastHaptics />
      <Toaster
        // Near the thumb, above whatever bar is at the bottom (styles.css); an open sheet shows its own (ui/sheet-notice).
        position="bottom-center"
        offset={{ bottom: "var(--toast-bottom)" }}
        mobileOffset={{ bottom: "var(--toast-bottom)" }}
        toastOptions={{ style: { fontSize: "0.8125rem", borderRadius: 12 } }}
      />
    </>
  );
}

createRoot(document.getElementById("root")!).render(<StrictMode><StudioLite /></StrictMode>);
