/** "baru saja", "5 menit lalu", "kemarin", "12 Des": when a workspace was last changed. */
export function timeAgo(iso: string | undefined, now = Date.now()): string {
  if (!iso) return "";
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return "";
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 60) return "baru saja";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} menit lalu`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} jam lalu`;
  const d = Math.round(h / 24);
  if (d === 1) return "kemarin";
  if (d < 7) return `${d} hari lalu`;
  return new Date(t).toLocaleDateString("id-ID", { day: "numeric", month: "short", ...(new Date(t).getFullYear() !== new Date(now).getFullYear() ? { year: "numeric" } : {}) });
}

/** "1 scene", "3 scene" (Indonesian has no plural -s, but the count reads better with the noun). */
export const count = (n: number, noun: string) => `${n} ${noun}`;
