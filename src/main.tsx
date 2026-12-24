import { tr, restoreUiLanguage, subscribeLanguage, uiLanguage } from "@/lib/ui-language";
import { restoreTheme } from "@/lib/theme";
import { startThemeSync } from "@/features/account/theme-sync";
import { useSyncExternalStore, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { toast, Toaster } from "sonner";
import { startSync } from "@/features/sync/engine";
import { App } from "~/app";
import { completeSignIn, followTextSize, isStandalone, lockFieldZoom, watchKeyboard } from "~/platform";
import { watchSession } from "~/features/account/session-watch";
import { LimitGateHost } from "~/features/account/limit-gate";
import { SignInAgainHost } from "~/features/account/sign-in-again";
import { ConflictGate } from "~/features/sync/conflict-gate";
import { InstallGuideHost } from "~/features/install/install-guide";
import { LeaveHost } from "~/features/drafts/drafts";
import "./styles.css";

restoreTheme();
await restoreUiLanguage();

startSync();
startThemeSync();
void completeSignIn();
watchSession();
watchKeyboard();
lockFieldZoom();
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
