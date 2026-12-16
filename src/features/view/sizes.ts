import { useSyncExternalStore } from "react";

/**
 * The sizes Lite downloads at: the studio's list (output-sizes.ts), in its order and with its
 * default (the phone screen as it is), so a block downloads the same on the phone and the laptop.
 * One choice for the whole app, kept on this phone.
 */
export const LITE_SIZES = [
  { id: "phone", label: "Asli", uses: "Layar iPhone utuh: thread X, Wattpad, arsip" },
  { id: "9-16", label: "9:16", uses: "TikTok, Reels, Story" },
  { id: "4-5", label: "4:5", uses: "Feed Instagram" },
  { id: "3-4", label: "3:4", uses: "Grid profil Instagram, carousel foto TikTok" },
  { id: "1-1", label: "1:1", uses: "Carousel persegi, feed Facebook" },
] as const;
export type LiteSizeId = (typeof LITE_SIZES)[number]["id"];

const KEY = "au-lite:size";
const listeners = new Set<() => void>();
const read = (): LiteSizeId => {
  const saved = localStorage.getItem(KEY);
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
