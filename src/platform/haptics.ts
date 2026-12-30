/**
 * Short vibrations, where a native app would have them. Android (Chrome and its relatives) through
 * navigator.vibrate. Safari has no such API; on iPhone a hidden switch that is clicked gives the
 * system's own tick (iOS 17.4 to 26.4; from 26.5 Apple allows it only for a finger on a real
 * switch, and nothing happens here). Everything is silent where it isn't supported.
 */
export type Haptic = "select" | "light" | "success" | "warning" | "error";

/** Vibrate, pause, vibrate… in milliseconds. Under about 10 ms many Android motors don't move at all. */
export const PATTERNS: Record<Haptic, number[]> = {
  /** Any tap: a card, a row, a tab, a switch; a row dragged past another. */
  select: [10],
  /** A main button, something grabbed or put down. */
  light: [15],
  success: [15, 70, 25],
  /** Something deleted. */
  warning: [30, 80, 20],
  error: [30, 60, 30, 60, 40],
};
const STRENGTH: Haptic[] = ["select", "light", "success", "warning", "error"];

/** One tap often leads to two (the button, then what it did): within this time only a stronger one still plays. */
const TOGETHER = 120;
export const playsAfter = (kind: Haptic, last: { kind: Haptic; at: number } | null, at: number) =>
  !last || at - last.at > TOGETHER || STRENGTH.indexOf(kind) > STRENGTH.indexOf(last.kind);

/** When each vibration of a pattern starts, for iPhone's single ticks. */
export const starts = (pattern: number[]) => pattern.flatMap((_, i) => (i % 2 ? [] : [pattern.slice(0, i).reduce((a, b) => a + b, 0)]));

/** Whether this iPhone's Safari is known to give the tick; an installed app doesn't tell its version. */
export function safariTicks(ua: string): boolean {
  const v = /iPhone.*Version\/(\d+)\.(\d+)/.exec(ua);
  const n = v ? Number(v[1]) * 100 + Number(v[2]) : 0;
  return n >= 1704 && n < 2605;
}

const KEY = "lite-haptics";
export const hapticsOn = () => localStorage.getItem(KEY) !== "off";
export function setHaptics(on: boolean) {
  if (on) localStorage.removeItem(KEY);
  else localStorage.setItem(KEY, "off");
}

const canVibrate = () => typeof navigator.vibrate === "function";
/** Worth a setting: this phone is known to vibrate for a web app. */
export const hasHaptics = () => (canVibrate() && matchMedia("(pointer: coarse)").matches) || safariTicks(navigator.userAgent);

function tick() {
  const label = document.createElement("label");
  const input = document.createElement("input");
  input.type = "checkbox";
  input.setAttribute("switch", "");
  label.style.display = "none";
  label.append(input);
  document.head.append(label);
  label.click();
  label.remove();
}

let last: { kind: Haptic; at: number } | null = null;

export function haptic(kind: Haptic = "light") {
  // Browsers refuse it before the first tap.
  if (!hapticsOn() || navigator.userActivation?.hasBeenActive === false) return;
  const at = performance.now();
  if (!playsAfter(kind, last, at)) return;
  last = { kind, at };
  if (canVibrate()) navigator.vibrate(PATTERNS[kind]);
  else if ("switch" in HTMLInputElement.prototype) for (const ms of starts(PATTERNS[kind])) if (ms) setTimeout(tick, ms); else tick();
}

/**
 * What gives a tick when tapped, in Lite and in the studio's editors alike: everything that does
 * something, rows and cards that open a page included (the user's choice, 30 Dec 2026).
 * `data-haptic` names another strength. A drag handle has its own (reorder-list).
 */
const TAPS = 'button:not([data-reorder-handle]),a[href],summary,[role="button"],[role="option"],[role^="menuitem"],input[type="radio"],input[type="checkbox"],[data-haptic]';

export function startHaptics() {
  document.addEventListener(
    "click",
    (e) => {
      const el = e.target instanceof Element && e.target.closest<HTMLElement>(TAPS);
      // The hidden switch clicks too.
      if (!el || document.head.contains(el) || el.matches(':disabled,[aria-disabled="true"],[data-disabled]')) return;
      haptic((el.dataset.haptic as Haptic | undefined) || "select");
    },
    true,
  );
}
