import { useWorkspaceStore } from "@/stores/workspace-store";

/**
 * The studio keeps edits as a draft until Simpan; only the saved copy goes to the account
 * (features/sync). Lite has no Simpan button: every edit is saved after a short pause, and
 * at once when the app goes to the background (phone locked, app switched).
 */
const PAUSE_MS = 600;
const timers = new Map<string, ReturnType<typeof setTimeout>>();

function saveNow(id: string) {
  clearTimeout(timers.get(id));
  timers.delete(id);
  const { projects, saved, saveDraft } = useWorkspaceStore.getState();
  if (projects[id] && projects[id] !== saved[id]) {
    saveDraft(id);
    // There is now work on this phone worth keeping (Lite 21).
    void import("~/platform/storage").then((m) => m.keepStorage());
  }
}

export function saveAll() {
  for (const id of [...timers.keys()]) saveNow(id);
}

let started = false;

export function startAutosave() {
  if (started) return;
  started = true;
  useWorkspaceStore.subscribe((state, prev) => {
    if (state.projects === prev.projects) return;
    for (const [id, project] of Object.entries(state.projects)) {
      if (project === prev.projects[id] || project === state.saved[id]) continue;
      clearTimeout(timers.get(id));
      timers.set(
        id,
        setTimeout(() => saveNow(id), PAUSE_MS),
      );
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") saveAll();
  });
  window.addEventListener("pagehide", saveAll);
}
