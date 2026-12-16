import type { Character, Project } from "@/types/story";

/** A character's main picture (the studio may also set one per app; Lite shows the main one). */
export const avatarSrc = (project: Project, c: Pick<Character, "avatarAssetId">) =>
  c.avatarAssetId ? project.assets.find((a) => a.id === c.avatarAssetId)?.src : undefined;

/** The studio's character colours (stores/workspace-store palette), offered as swatches. */
export const CHARACTER_COLORS = ["#E86A5C", "#5B8DEF", "#9B6BDF", "#3FAE8C", "#E8A33C", "#D9578F", "#4AA8C7", "#5F6673"];
