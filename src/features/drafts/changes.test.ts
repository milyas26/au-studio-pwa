import { test } from "node:test";
import assert from "node:assert/strict";
import type { Project } from "@/types/story";
import { countChanges } from "./changes.ts";

const block = (id: string, text = "") => ({ id, type: "narration", data: { text } });
const project = (over: object = {}) =>
  ({
    id: "p",
    title: "Cerita",
    updatedAt: "1",
    characters: [{ id: "c1", name: "Raka" }],
    conversations: [],
    chapters: [{ id: "ch1", title: "Bab 1", scenes: [{ id: "s1", title: "Scene 1", blocks: [block("b1"), block("b2")] }] }],
    ...over,
  }) as unknown as Project;
const withBlocks = (...blocks: object[]) => project({ chapters: [{ id: "ch1", title: "Bab 1", scenes: [{ id: "s1", title: "Scene 1", blocks }] }] });
const none = { chapters: 0, scenes: 0, blocks: 0, characters: 0, chats: false, order: false, settings: false };

test("only the time of the last edit differs: nothing to count", () => {
  assert.deepEqual(countChanges(project(), project({ updatedAt: "2" })), none);
});

test("added, changed and deleted blocks count, their scene does not", () => {
  assert.deepEqual(countChanges(project(), withBlocks(block("b1", "baru"), block("b3"))), { ...none, blocks: 3 });
});

test("a move is told apart from an edit", () => {
  assert.deepEqual(countChanges(project(), withBlocks(block("b2"), block("b1"))), { ...none, order: true });
});

test("a scene moved to the next chapter counts, even at the same place in the reading order", () => {
  const chapters = (first: string[], second: string[]) =>
    project({ chapters: [first, second].map((ids, i) => ({ id: `ch${i}`, title: "", scenes: ids.map((id) => ({ id, title: id, blocks: [] })) })) });
  assert.deepEqual(countChanges(chapters(["s1", "s2"], ["s3"]), chapters(["s1"], ["s2", "s3"])), { ...none, order: true });
});

test("a new character, a renamed workspace and a new scene", () => {
  const draft = project({ title: "Lain", characters: [{ id: "c1", name: "Raka" }, { id: "c2", name: "Dara" }] });
  draft.chapters[0].scenes.push({ id: "s2", title: "Scene 2", blocks: [] } as never);
  assert.deepEqual(countChanges(project(), draft), { ...none, characters: 1, scenes: 1, settings: true });
});

test("the phone's owner set along with the first character is not a changed setting", () => {
  const saved = project({ characters: [], settings: { language: "id" } });
  const characters = [{ id: "c1", name: "Raka" }];
  assert.deepEqual(countChanges(saved, project({ characters, settings: { language: "id", povCharacterId: "c1" } })), { ...none, characters: 1 });
  assert.deepEqual(countChanges(saved, project({ characters, settings: { language: "en", povCharacterId: "c1" } })), { ...none, characters: 1, settings: true });
});
