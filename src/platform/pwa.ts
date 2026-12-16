/**
 * Install and update (Lite 20, Lite 21), part of src/platform. Loaded right after start, not in
 * the first screen's script (Lite 02 budget); Android's install event comes after the page has
 * loaded, by which time this module is listening.
 */
import { isIOS, isStandalone } from "./index";

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}
let installEvent: InstallPromptEvent | null = null;

/**
 * Service worker and install (Lite 20, Lite 21). Android's own install banner is held back
 * (`beforeinstallprompt`), so Lite can offer it after the first download instead of on arrival.
 * `onUpdate` is called when a new version is ready; `apply` switches to it and reloads.
 */
export function startPwa(onUpdate: (apply: () => void) => void) {
  addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    installEvent = e as InstallPromptEvent;
  });
  addEventListener("appinstalled", () => (installEvent = null));
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  const sw = navigator.serviceWorker;
  let applying = false;
  // Only after "Muat ulang": the first install also changes the controller, and must not reload.
  sw.addEventListener("controllerchange", () => applying && location.reload());
  addEventListener("load", async () => {
    const reg = await sw.register("/sw.js").catch(() => undefined);
    if (!reg) return;
    const offer = (worker: ServiceWorker) =>
      onUpdate(() => {
        applying = true;
        worker.postMessage("SKIP_WAITING");
      });
    if (reg.waiting && sw.controller) offer(reg.waiting);
    reg.addEventListener("updatefound", () => {
      const worker = reg.installing;
      worker?.addEventListener("statechange", () => worker.state === "installed" && sw.controller && offer(worker));
    });
    // An installed app stays open for days: look for a new version each time it comes back.
    document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && void reg.update().catch(() => {}));
  });
}

/** How Lite can be put on the home screen here: Android's prompt, iOS's Share menu, or not at all. */
export function installKind(): "prompt" | "ios" | null {
  if (isStandalone()) return null;
  if (installEvent) return "prompt";
  return isIOS() ? "ios" : null;
}

/** Android's install dialog; true when the person installed. */
export async function promptInstall(): Promise<boolean> {
  const e = installEvent;
  if (!e) return false;
  installEvent = null;
  await e.prompt();
  return (await e.userChoice).outcome === "accepted";
}
