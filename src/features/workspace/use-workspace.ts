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

/**
 * The phone owner of the workspace as a whole: whose phone the last scene shows (a scene's own
 * owner, else an earlier scene's, else the workspace setting), the studio's getScenePov rule.
 */
export function phoneOwnerId(project: Project): string | undefined {
  const last = project.chapters.flatMap((c) => c.scenes).at(-1);
  return getPovCharacterId(project, last?.id);
}
