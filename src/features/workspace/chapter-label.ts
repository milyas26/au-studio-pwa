import { tr } from "@/lib/ui-language";

/** "Bab 2 · Hujan". A title that already starts with "Bab 2" is shown as it is (no "Bab 2 · Bab 2 · Hujan"). */
export function chapterLabel(title: string, n: number): string {
  const t = title.trim();
  if (!t) return tr("Bab $0", n);
  return /^(bab|chapter)\s*\d+\b/i.test(t) ? t : tr("Bab $0 · $1", n, t);
}
