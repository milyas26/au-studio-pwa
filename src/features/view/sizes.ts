import { tr } from "../../../../app/src/lib/ui-language.ts";
import { useSyncExternalStore } from "react";
import { getOutputSize, isCustomSize, lastCustomSize } from "@/features/simulator/preview/output-sizes";

/**
 * The sizes Lite downloads at: the studio's list (output-sizes.ts), in its order and with its
 * default (the phone screen as it is), so a block downloads the same on the phone and the laptop.
 * One choice for the whole app, kept on this phone.
 */
export const LITE_SIZES = [
  { id: "phone", get label() { return tr("Asli"); }, get uses() { return tr("Layar iPhone utuh: thread X, Wattpad, arsip"); } },
  { id: "9-16", label: "9:16", uses: "TikTok, Reels, Story" },
  { id: "4-5", label: "4:5", get uses() { return tr("Feed Instagram"); } },
  { id: "3-4", label: "3:4", get uses() { return tr("Grid profil Instagram, carousel foto TikTok"); } },
  { id: "1-1", label: "1:1", get uses() { return tr("Carousel persegi, feed Facebook"); } },
  { id: "16-9", label: "16:9", get uses() { return tr("Post gambar X, LinkedIn, Facebook"); } },
] as const;
/** One of LITE_SIZES, or a custom size: `custom-<height>` (see output-sizes). */
export type LiteSizeId = string;

/**
 * The size list's options: the fixed sizes, then Custom. Custom carries the size in use
 * when it is chosen, else the last custom height, so tapping it brings that height back.
 */
export function liteSizeOptions(current: LiteSizeId) {
  const custom = getOutputSize(current);
  return [
    ...LITE_SIZES,
    { id: isCustomSize(custom) ? custom.id : lastCustomSize().id, label: tr("Atur sendiri"), uses: tr("Tinggi diatur dengan menarik tepi atas kotak") },
  ];
}

const KEY = "au-lite:size";
const listeners = new Set<() => void>();
const read = (): LiteSizeId => {
  const saved = localStorage.getItem(KEY);
  if (saved && isCustomSize(getOutputSize(saved))) return getOutputSize(saved).id;
  return LITE_SIZES.find((s) => s.id === saved)?.id ?? "phone";
};

export function useLiteSize(): [LiteSizeId, (id: LiteSizeId) => void] {
  const value = useSyncExternalStore((l) => {
    listeners.add(l);
    return () => listeners.delete(l);
  }, read);
  return [
    value,
    (id) => {
      localStorage.setItem(KEY, id);
      listeners.forEach((l) => l());
    },
  ];
}
