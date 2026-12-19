import { tr, uiLanguage, uiLocale } from "../../../app/src/lib/ui-language.ts";
/** "baru saja", "5 menit lalu", "kemarin", "12 Des": when a workspace was last changed. */
export function timeAgo(iso: string | undefined, now = Date.now()): string {
  if (!iso) return "";
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return "";
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 60) return tr("baru saja");
  const m = Math.round(s / 60);
  if (m < 60) return tr("$0 menit lalu", m);
  const h = Math.round(m / 60);
  if (h < 24) return tr("$0 jam lalu", h);
  const d = Math.round(h / 24);
  if (d === 1) return tr("kemarin");
  if (d < 7) return tr("$0 hari lalu", d);
  return new Date(t).toLocaleDateString(uiLocale(), { day: "numeric", month: "short", ...(new Date(t).getFullYear() !== new Date(now).getFullYear() ? { year: "numeric" } : {}) });
}

/** "1 scene", "3 scene" (Indonesian has no plural -s, but the count reads better with the noun). */
export const count = (n: number, noun: string) => `${n} ${noun}`;

/** A scene's story time ("YYYY-MM-DDTHH:mm") as "Sen, 12 Mei · 23.00". */
export function storyTimeLabel(value: string | undefined): string {
  const m = value?.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);
  if (!m) return "";
  const date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const day = date.toLocaleDateString(uiLocale(), { weekday: "short", day: "numeric", month: "short" });
  return `${day} · ${m[4]}${uiLanguage() === "en" ? ":" : "."}${m[5]}`;
}
