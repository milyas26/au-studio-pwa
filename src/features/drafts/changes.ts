import type { Project } from "@/types/story";
import { same } from "../../../../app/src/features/sync/diff.ts";

/** What differs between a workspace's saved version and its draft, counted for "Simpan perubahan?". */
export interface ChangeCount {
  chapters: number;
  scenes: number;
  blocks: number;
  characters: number;
  /** Chats' own fields: who is in them, their name. */
  chats: boolean;
  /** Something moved without being added or deleted. */
  order: boolean;
  /** The workspace's own fields and its assets. */
  settings: boolean;
}

type Item = { id: string };

/** Added, deleted or changed. */
function differing(before: Item[], after: Item[]): number {
  const old = new Map(before.map((x) => [x.id, x]));
  let n = 0;
  for (const x of after) {
    if (!same(old.get(x.id), x)) n++;
    old.delete(x.id);
  }
  return n + old.size;
}

function moved(before: Item[], after: Item[]): boolean {
  const order = (list: Item[], other: Item[]) => {
    const ids = new Set(other.map((x) => x.id));
    return list.flatMap((x) => (ids.has(x.id) ? x.id : [])).join();
  };
  return order(before, after) !== order(after, before);
}

/** A scene that is in another chapter now, even when the reading order stayed the same. */
function changedChapter(before: Project, after: Project): boolean {
  const home = new Map(before.chapters.flatMap((c) => c.scenes.map((s) => [s.id, c.id] as const)));
  return after.chapters.some((c) => c.scenes.some((s) => home.has(s.id) && home.get(s.id) !== c.id));
}

const parts = (p: Project) => {
  const { chapters, characters, conversations, ...settings } = p;
  const scenes = chapters.flatMap((c) => c.scenes);
  return {
    chapters: chapters.map((c) => ({ ...c, scenes: 0 })),
    scenes: scenes.map((s) => ({ ...s, blocks: 0 })),
    blocks: scenes.flatMap((s) => s.blocks),
    characters,
    conversations,
    // The time of the last edit is not a setting.
    settings: { ...settings, updatedAt: 0 },
  };
};

export function countChanges(saved: Project, draft: Project): ChangeCount {
  const a = parts(saved);
  const b = parts(draft);
  const characters = differing(a.characters, b.characters);
  // The first character becomes the phone's owner by itself: part of that change, not a setting changed.
  if (characters) b.settings.settings = { ...b.settings.settings, povCharacterId: a.settings.settings?.povCharacterId };
  return {
    chapters: differing(a.chapters, b.chapters),
    scenes: differing(a.scenes, b.scenes),
    blocks: differing(a.blocks, b.blocks),
    characters,
    chats: !same(a.conversations, b.conversations),
    order: moved(a.chapters, b.chapters) || moved(a.scenes, b.scenes) || moved(a.blocks, b.blocks) || changedChapter(saved, draft),
    settings: !same(a.settings, b.settings),
  };
}
