const key = (projectId: string) => `au-lite:last-scene:${projectId}`;

/** The scene opened last in this workspace on this phone ("Lanjutkan" in tab Cerita). */
export function lastSceneId(projectId: string): string | null {
  try {
    return localStorage.getItem(key(projectId));
  } catch {
    return null;
  }
}

export function noteScene(projectId: string, sceneId: string) {
  try {
    localStorage.setItem(key(projectId), sceneId);
  } catch {
    // Storage full or blocked: the card just stays away.
  }
}
