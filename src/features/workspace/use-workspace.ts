import { useLayoutEffect } from "react";
import { getPovCharacterId } from "@/stores/selectors";
import { isReadOnlyProject, useWorkspaceStore } from "@/stores/workspace-store";
import type { Project, Scene, Chapter } from "@/types/story";

/**
 * The workspace a screen shows. The studio's store edits "the active project", so opening a
 * workspace in Lite makes it the active one first (before any tap can edit it).
 */
export function useWorkspace(projectId: string): { project: Project | undefined; readOnly: boolean } {
  const project = useWorkspaceStore((s) => s.projects[projectId]);
  const active = useWorkspaceStore((s) => s.activeProjectId);
  useLayoutEffect(() => {
    if (project && active !== projectId) useWorkspaceStore.getState().setActiveProject(projectId);
  }, [project, active, projectId]);
  return { project, readOnly: isReadOnlyProject(projectId) };
}

export function findScene(project: Project | undefined, sceneId: string): { chapter: Chapter; scene: Scene; index: number } | undefined {
  if (!project) return undefined;
  for (const chapter of project.chapters) {
    const index = chapter.scenes.findIndex((s) => s.id === sceneId);
    if (index >= 0) return { chapter, scene: chapter.scenes[index], index };
  }
  return undefined;
}

/** In how many scenes the phone shown is this character's (the owner is set per scene, or carried on from an earlier one). */
export function scenesOwned(project: Project, characterId: string): number {
  return project.chapters.flatMap((c) => c.scenes).filter((s) => getPovCharacterId(project, s.id) === characterId).length;
}
