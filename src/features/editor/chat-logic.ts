/* Pure rules of the chat editor: type-only imports, so `node --test` runs them (chat-logic.test.ts). */
import type { ChatBlockType, Conversation, ConversationApp, Message, Project } from "@/types/story";

/** The apps a chat block can be in (the studio's appsFor, for Lite's three chat types). */
export const CHAT_APPS: Partial<Record<ChatBlockType, ConversationApp[]>> = {
  whatsapp: ["whatsapp"],
  imessage: ["imessage"],
  "direct-message": ["instagram", "x", "tiktok", "threads", "messenger"],
};

export const APP_LABELS: Partial<Record<ConversationApp, string>> = {
  whatsapp: "WhatsApp",
  imessage: "iMessage",
  instagram: "Instagram",
  x: "X",
  tiktok: "TikTok",
  threads: "Threads",
  messenger: "Messenger",
};

/** Apps whose phone screen draws a quoted reply (the studio's REPLY_APPS, Lite's apps only). */
const REPLY_APPS = new Set<ConversationApp>(["whatsapp", "imessage", "instagram", "x", "tiktok", "messenger"]);
export const canReply = (app: ConversationApp) => REPLY_APPS.has(app);

export const KIND_LABELS: Record<Message["kind"], string> = {
  text: "Teks",
  image: "Foto",
  video: "Video",
  voice: "Pesan suara",
  sticker: "Stiker",
  system: "Info sistem",
  location: "Lokasi",
  song: "Lagu",
  document: "Dokumen",
  contact: "Kontak",
  poll: "Polling",
  post: "Postingan",
};

export const QUICK_EMOJIS = ["❤️", "👍", "😂", "😮", "😢", "🔥", "👏", "😭"];

/** "Jeda waktu": how far the next message jumps ahead. */
export const GAPS: { label: string; minutes: number }[] = [
  { label: "5 menit", minutes: 5 },
  { label: "30 menit", minutes: 30 },
  { label: "1 jam", minutes: 60 },
  { label: "3 jam", minutes: 180 },
  { label: "Besok", minutes: 24 * 60 },
  { label: "Seminggu", minutes: 7 * 24 * 60 },
];

export function conversationName(project: Project, c: Conversation | undefined, povId?: string): string {
  if (!c) return "Chat baru";
  if (c.title) return c.title;
  const others = c.participantIds.filter((id) => id !== povId);
  return (
    (others.length ? others : c.participantIds)
      .map((id) => project.characters.find((x) => x.id === id)?.displayName)
      .filter(Boolean)
      .join(", ") || "Tanpa nama"
  );
}

/** A new message, with the same defaults as the studio's "Tambah pesan". */
export function newMessage(input: { id: string; senderId: string; time: string } & Partial<Message>): Message {
  return {
    kind: "text",
    text: "",
    status: "read",
    reactions: [],
    edited: false,
    unsent: false,
    ...input,
  };
}

/** Who sends next by default: in a chat of two, the other person; else the one who sent last. */
export function defaultSender(participants: string[], messages: Message[], pov: string | undefined): string {
  const last = messages.filter((m) => m.kind !== "system").at(-1);
  if (!last) return participants.find((p) => p !== pov) ?? participants[0] ?? "";
  if (participants.length === 2) return participants.find((p) => p !== last.senderId) ?? last.senderId;
  return participants.includes(last.senderId) ? last.senderId : (participants[0] ?? "");
}

/** Taps the same emoji again: takes the reaction away. One reaction per person (as the apps do). */
export function toggleReaction(m: Message, characterId: string, emoji: string) {
  const mine = m.reactions.findIndex((r) => r.characterId === characterId);
  if (mine >= 0 && m.reactions[mine].emoji === emoji) m.reactions.splice(mine, 1);
  else if (mine >= 0) m.reactions[mine].emoji = emoji;
  else m.reactions.push({ characterId, emoji });
}

/** Deletes a message; replies to it lose their quote instead of pointing at nothing. */
export function removeMessage(messages: Message[], id: string): Message | undefined {
  const i = messages.findIndex((m) => m.id === id);
  if (i < 0) return undefined;
  const [gone] = messages.splice(i, 1);
  for (const m of messages) if (m.replyToId === id) m.replyToId = undefined;
  return gone;
}

export type ConversationPlan =
  | { kind: "use"; id: string; deleteId?: string }
  | { kind: "update"; id: string; patch: Pick<Conversation, "app" | "participantIds" | "isGroup"> }
  | { kind: "create"; input: Omit<Conversation, "id"> }
  | { kind: "none" };

/**
 * The studio's ChatParticipantsField rule, without the UI: the same people in the same app land
 * in the same thread; a thread only this block uses is edited in place (its name and settings
 * stay); otherwise a new thread starts. Pure, so it is tested.
 */
export function planConversation(project: Project, blockId: string, currentId: string, next: { app: ConversationApp; participantIds: string[] }): ConversationPlan {
  const ids = next.participantIds;
  const current = project.conversations.find((c) => c.id === currentId);
  const usedElsewhere = (id: string) =>
    project.chapters.some((ch) =>
      ch.scenes.some((sc) => sc.blocks.some((b) => b.id !== blockId && "conversationId" in b.data && b.data.conversationId === id)),
    );
  const same = (c: Conversation) => c.app === next.app && !c.isChannel && c.participantIds.length === ids.length && ids.every((id) => c.participantIds.includes(id));
  const soleUse = !!current && !usedElsewhere(current.id);
  const match = current && same(current) ? current : project.conversations.find(same);
  const isGroup = ids.length > 2;
  if (match) {
    if (match.id === currentId) return { kind: "none" };
    return { kind: "use", id: match.id, deleteId: soleUse ? current?.id : undefined };
  }
  if (soleUse && current) return { kind: "update", id: current.id, patch: { app: next.app, participantIds: ids, isGroup } };
  if (ids.length < 2) return { kind: "none" };
  return {
    kind: "create",
    input: { app: next.app, title: "", isGroup, participantIds: ids, muted: false, pinned: false, isChannel: false, description: "", subscribers: 0 },
  };
}
