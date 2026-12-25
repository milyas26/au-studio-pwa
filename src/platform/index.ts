/**
 * Everything that differs between the PWA, the Android app and the iOS app goes through here
 * (Lite 03). Screens call these and never the browser or a native plugin directly (ESLint
 * enforces it). Lite is a PWA only (PD-18), so this web version is the only one.
 */
import { track } from "@/lib/analytics";
import { closeTopLayer, goBack } from "~/lib/router";
import { browserLink, inAppOs } from "./in-app";

export type { SignInResult } from "./auth";
export { signIn, signOut, completeSignIn, deleteAccount, useFinishingSignIn } from "./auth";

/** Running from the home screen (installed), not in a browser tab. */
export function isStandalone(): boolean {
  return matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

/**
 * Safari on iPhone zooms the page in when a field under 16px gets focus, and Lite uses the
 * studio's 14px fields. `maximum-scale=1` stops that on iOS, where pinching to zoom still works.
 * Android would lose pinch zoom with it and doesn't zoom on focus, so it is left alone there.
 */
export function lockFieldZoom() {
  if (!isIOS()) return;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
  if (meta && !meta.content.includes("maximum-scale")) meta.content += ", maximum-scale=1";
}

/**
 * Text as large as the person set it on their iPhone (Settings, Display, Text Size), up to twice
 * the normal size. Safari only tells through its own font names: the body text is 17px normally.
 * Android does this by itself (<meta name="text-scale"> in index.html).
 */
export function followTextSize() {
  if (!isIOS() || !CSS.supports("font", "-apple-system-body")) return;
  const measure = () => {
    const probe = document.createElement("span");
    probe.style.cssText = "font:-apple-system-body;position:absolute";
    document.body.append(probe);
    const scale = parseFloat(getComputedStyle(probe).fontSize) / 17;
    probe.remove();
    document.documentElement.style.fontSize = scale > 1 ? `${16 * Math.min(2, scale)}px` : "";
  };
  measure();
  // Changed in Settings while the app was open.
  document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && measure());
}

/* -------------------------------------------------------------------- files */

export type SaveResult = "shared" | "saved" | "cancelled";

/** Saves a file to the device (Unduh): a normal download, never the share sheet. */
export function downloadFile(file: File): SaveResult {
  const href = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = href;
  a.download = file.name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 30_000);
  return "saved";
}

/**
 * Hands a picture to the phone's share sheet (Bagikan: Simpan ke Foto, Instagram, TikTok…).
 * Where the browser can't share files, or refuses without a fresh tap, it downloads instead.
 */
export async function shareFile(file: File): Promise<SaveResult> {
  const data = { files: [file] };
  if (typeof navigator.canShare === "function" && navigator.canShare(data)) {
    try {
      await navigator.share(data);
      return "shared";
    } catch (e) {
      // Closing the share sheet is not an error.
      if ((e as DOMException).name === "AbortError") return "cancelled";
      // Some browsers refuse share() without a fresh tap (NotAllowedError): fall back to a download.
    }
  }
  return downloadFile(file);
}

/** True when shareFile will open the share sheet (Bagikan is offered next to Unduh). */
export function canShareFiles(): boolean {
  if (typeof navigator.canShare !== "function") return false;
  try {
    return navigator.canShare({ files: [new File([""], "x.png", { type: "image/png" })] });
  } catch {
    return false;
  }
}

/* --------------------------------------------------------------- navigation */

/** The system back (Android button, back swipe): close the open sheet, else go back a page. */
export function back() {
  if (!closeTopLayer()) goBack();
}

/** Opens a page outside Lite (tutorial, privacy policy) in the browser. */
export function openExternal(url: string) {
  window.open(url, "_blank", "noopener,noreferrer");
}

/** Inside another app's browser (Instagram, X, TikTok…): which system's, else null. */
export const inAppBrowser = () => inAppOs(navigator.userAgent, isStandalone());

/** Leaves the app's own browser for the phone's, on the same page. Some apps ignore it: keep another way in sight. */
export function openInBrowser() {
  const os = inAppBrowser();
  if (!os) return;
  track("open_in_browser", { os });
  location.href = browserLink(os, location.href);
}

/** Copies this page's address; false where the browser refuses. */
export async function copyPageLink(): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(location.href);
    return true;
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------------ haptics */

/** A short tick when something succeeds. Android only on the web; iOS Safari has no vibration API. */
export function haptic(kind: "light" | "success" | "warning" = "light") {
  const pattern = kind === "light" ? 8 : kind === "success" ? [10, 40, 10] : [20, 60, 20];
  if (typeof navigator.vibrate === "function") navigator.vibrate(pattern);
}

/* ----------------------------------------------------------------- keyboard */

let watchingKeyboard = false;

/**
 * Keeps `--keyboard` (styles.css) at the height of the on-screen keyboard, so the chat composer
 * sits right above it. iOS Safari lays the page out under the keyboard (only the visual viewport
 * shrinks); Chrome on Android resizes the page itself (interactive-widget in index.html), where
 * the gap is 0. Under 80px it is the browser's toolbar, not a keyboard.
 */
export function watchKeyboard() {
  const vv = window.visualViewport;
  if (watchingKeyboard || !vv) return;
  watchingKeyboard = true;
  const root = document.documentElement;
  const update = () => {
    const gap = window.innerHeight - vv.height - vv.offsetTop;
    root.style.setProperty("--keyboard", `${gap > 80 ? Math.round(gap) : 0}px`);
  };
  vv.addEventListener("resize", update);
  vv.addEventListener("scroll", update);
  update();
}
