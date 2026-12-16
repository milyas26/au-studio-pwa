import type { StoryBlockType } from "@/types/story";

/**
 * Block types Lite can create and edit (Lite 12). One list: the picker, the "Edit di desktop"
 * label and the editor screen all read it.
 */
export const LITE_BLOCK_TYPES: readonly StoryBlockType[] = [
  "narration",
  "whatsapp",
  "imessage",
  "direct-message",
  // Fase 2 (Lite 30, Lite 31): Simple fields in the form editor.
  "instagram-post",
  "tweet",
  "threads-post",
  "tiktok-video",
  "notification",
  "lock-screen",
];

const supported = new Set<StoryBlockType>(LITE_BLOCK_TYPES);
export const isLiteBlock = (type: StoryBlockType) => supported.has(type);

/** The chat apps among them: they share the chat editor (Lite 15). */
export const LITE_CHAT_TYPES = new Set<StoryBlockType>(["whatsapp", "imessage", "direct-message"]);
