import { useSyncExternalStore } from "react";

/**
 * The two sizes Lite downloads at (Lite 19): 9:16 (TikTok, Reels, Story) and 4:5 (Instagram
 * feed), ids from the studio's output-sizes.ts. One choice for the whole app, kept on this phone.
 */
export const LITE_SIZES = [
  { id: "9-16", label: "9:16", uses: "TikTok, Reels, Story" },
  { id: "4-5", label: "4:5", uses: "Feed Instagram" },
] as const;
export type LiteSizeId = (typeof LITE_SIZES)[number]["id"];

const KEY = "au-lite:size";
const listeners = new Set<() => void>();
const read = (): LiteSizeId => (localStorage.getItem(KEY) === "4-5" ? "4-5" : "9-16");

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
