import { test } from "node:test";
import assert from "node:assert/strict";
import type { Conversation, Message, Project } from "@/types/story";
import { defaultSender, newMessage, planConversation, removeMessage, toggleReaction } from "./chat-logic.ts";

const msg = (id: string, senderId: string, extra: Partial<Message> = {}): Message => newMessage({ id, senderId, time: "2026-12-16T10:00", ...extra });

const conv = (id: string, participantIds: string[], app: Conversation["app"] = "whatsapp"): Conversation => ({
  id,
  app,
  title: "",
  isGroup: participantIds.length > 2,
  participantIds,
  muted: false,
  pinned: false,
  isChannel: false,
  description: "",
  subscribers: 0,
});

const project = (conversations: Conversation[], blocks: { id: string; conversationId: string }[]): Project =>
  ({
    conversations,
    characters: [],
    chapters: [{ scenes: [{ blocks: blocks.map((b) => ({ id: b.id, type: "whatsapp", data: { conversationId: b.conversationId, messages: [] } })) }] }],
  }) as unknown as Project;

test("defaultSender: the other person first, then alternates in a chat of two", () => {
  assert.equal(defaultSender(["pov", "b"], [], "pov"), "b");
  assert.equal(defaultSender(["pov", "b"], [msg("1", "b")], "pov"), "pov");
  assert.equal(defaultSender(["pov", "b"], [msg("1", "b"), msg("2", "pov")], "pov"), "b");
  // A system message is no one's turn.
  assert.equal(defaultSender(["pov", "b"], [msg("1", "b"), msg("2", "pov", { kind: "system" })], "pov"), "pov");
  // Groups keep the last sender.
  assert.equal(defaultSender(["pov", "b", "c"], [msg("1", "c")], "pov"), "c");
});

test("toggleReaction: one per person, same emoji again removes it", () => {
  const m = msg("1", "a");
  toggleReaction(m, "b", "❤️");
  assert.deepEqual(m.reactions, [{ characterId: "b", emoji: "❤️" }]);
  toggleReaction(m, "b", "😂");
  assert.deepEqual(m.reactions, [{ characterId: "b", emoji: "😂" }]);
  toggleReaction(m, "c", "😂");
  toggleReaction(m, "b", "😂");
  assert.deepEqual(m.reactions, [{ characterId: "c", emoji: "😂" }]);
});

test("removeMessage clears replies that quoted it", () => {
  const list = [msg("1", "a"), msg("2", "b", { replyToId: "1" })];
  assert.equal(removeMessage(list, "1")?.id, "1");
  assert.equal(list.length, 1);
  assert.equal(list[0].replyToId, undefined);
  assert.equal(removeMessage(list, "nope"), undefined);
});

test("planConversation: no thread yet starts one with two people", () => {
  const p = project([], [{ id: "blk", conversationId: "" }]);
  assert.deepEqual(planConversation(p, "blk", "", { app: "whatsapp", participantIds: ["pov"] }), { kind: "none" });
  const plan = planConversation(p, "blk", "", { app: "whatsapp", participantIds: ["pov", "b"] });
  assert.equal(plan.kind, "create");
  if (plan.kind === "create") assert.deepEqual(plan.input.participantIds, ["pov", "b"]);
});

test("planConversation: same people join the existing thread; a thread only this block used goes", () => {
  const p = project([conv("c1", ["pov", "b"]), conv("c2", ["pov", "c"])], [{ id: "blk", conversationId: "c2" }, { id: "other", conversationId: "c1" }]);
  assert.deepEqual(planConversation(p, "blk", "c2", { app: "whatsapp", participantIds: ["b", "pov"] }), { kind: "use", id: "c1", deleteId: "c2" });
});

test("planConversation: a thread used only here is edited in place; a shared one is left alone", () => {
  const solo = project([conv("c1", ["pov", "b"])], [{ id: "blk", conversationId: "c1" }]);
  assert.deepEqual(planConversation(solo, "blk", "c1", { app: "whatsapp", participantIds: ["pov", "b", "c"] }), {
    kind: "update",
    id: "c1",
    patch: { app: "whatsapp", participantIds: ["pov", "b", "c"], isGroup: true },
  });
  const shared = project([conv("c1", ["pov", "b"])], [{ id: "blk", conversationId: "c1" }, { id: "other", conversationId: "c1" }]);
  assert.equal(planConversation(shared, "blk", "c1", { app: "whatsapp", participantIds: ["pov", "b", "c"] }).kind, "create");
  assert.deepEqual(planConversation(shared, "blk", "c1", { app: "whatsapp", participantIds: ["pov", "b"] }), { kind: "none" });
});
