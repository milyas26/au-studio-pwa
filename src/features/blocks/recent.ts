import type { StoryBlockType } from "@/types/story";

const KEY = "au-lite:recent-blocks";
const MAX = 6;

/** The block types this phone added last, newest first (the picker's top row). */
export function recentBlockTypes(): StoryBlockType[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(list) ? (list as StoryBlockType[]).slice(0, MAX) : [];
  } catch {
    return [];
  }
}

export function noteBlockType(type: StoryBlockType) {
  localStorage.setItem(KEY, JSON.stringify([type, ...recentBlockTypes().filter((t) => t !== type)].slice(0, MAX)));
}
