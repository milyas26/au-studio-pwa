import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { toast, Toaster } from "sonner";
import { startSync } from "@/features/sync/engine";
import { App } from "~/app";
import { saveAll, startAutosave } from "~/lib/autosave";
import { completeSignIn, isStandalone, lockFieldZoom, watchKeyboard } from "~/platform";
import { watchSession } from "~/features/account/session-watch";
import { ConflictGate } from "~/features/sync/conflict-gate";
import "./styles.css";

startSync();
startAutosave();
void completeSignIn();
watchSession();
watchKeyboard();
lockFieldZoom();
// Installed on the home screen: browsers keep its data without asking.
if (isStandalone()) void import("~/platform/storage").then((m) => m.keepStorage());
// A new version waits until the person reloads (Lite 21): nothing typed is lost, and an
// installed app doesn't stay on an old version.
void import("~/platform/pwa").then(({ startPwa }) =>
  startPwa((apply) =>
    toast("Versi baru tersedia", {
      id: "lite-update",
      duration: Infinity,
      action: {
        label: "Muat ulang",
        onClick: () => {
          saveAll();
          apply();
        },
      },
    }),
  ),
);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
    <ConflictGate />
    <Toaster
      position="top-center"
      offset={{ top: "calc(var(--safe-top) + 8px)" }}
      mobileOffset={{ top: "calc(var(--safe-top) + 8px)" }}
      toastOptions={{ style: { fontSize: 13, borderRadius: 12 } }}
    />
  </StrictMode>,
);
