/**
 * The browser inside another app (a link tapped in Instagram, X, TikTok…). It doesn't share
 * Chrome's or Safari's Google account, so signing in there means typing the password, and few
 * people do: in Dec 2026, 1 of 44 signed up, against 58 of 137 in Chrome.
 */
export type InAppOs = "android" | "ios";

/** Names apps put in their browser's user agent. */
const APPS = /\b(Instagram|FBAN|FBAV|FB_IAB|Barcelona|Twitter for iPhone|TwitterAndroid|BytedanceWebview|musical_ly|trill_|Line\/)/;

/** Which system's in-app browser this is, or null in a real browser and from the home screen. */
export function inAppOs(userAgent: string, standalone: boolean): InAppOs | null {
  // An iPhone app on the home screen has no "Safari/" in its user agent either.
  if (standalone) return null;
  if (/Android/.test(userAgent)) return /;\s*wv\)/.test(userAgent) || APPS.test(userAgent) ? "android" : null;
  if (/iPhone|iPod|iPad/.test(userAgent)) return !/Safari\//.test(userAgent) || APPS.test(userAgent) ? "ios" : null;
  return null;
}

/** The same page as a link that leaves the app: the default browser on Android, Safari on iPhone (iOS 17 and later). */
export function browserLink(os: InAppOs, href: string): string {
  const url = new URL(href);
  if (os === "ios") return `x-safari-${url.href}`;
  return `intent://${url.host}${url.pathname}${url.search}#Intent;scheme=${url.protocol.slice(0, -1)};action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end`;
}
