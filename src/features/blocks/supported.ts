import { blockRegistry } from "@/features/content-blocks/registry";
import type { StoryBlockType } from "@/types/story";

/**
 * Block types Lite can create and edit: all of them, like the studio, each in the studio's own
 * editor (features/editor/studio-editor.tsx), so nothing needs the laptop.
 */
export const LITE_BLOCK_TYPES = Object.keys(blockRegistry) as StoryBlockType[];

const supported = new Set<StoryBlockType>(LITE_BLOCK_TYPES);
export const isLiteBlock = (type: StoryBlockType) => supported.has(type);
