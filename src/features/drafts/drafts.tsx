import { tr, uiCount } from "@/lib/ui-language";
import { create } from "zustand";
import { toast } from "sonner";
import { isDemoProject, useWorkspaceStore } from "@/stores/workspace-store";
import { unsavedOf, useUnsaved } from "@/features/drafts/unsaved";
import { currentRoute, leaves, navigate, setBackGuard, whenSettled } from "~/lib/router";
import { Sheet } from "~/ui/sheet";
import { Button } from "~/ui/button";
import { countChanges } from "./changes";

/**
 * Simpan, as in the studio (features/drafts): edits are a draft, kept on this phone, until they
 * are saved; only the saved version goes to the account. While there are any, the workspace, its
 * scenes and characters show UnsavedBar with Simpan; a block's editor has Selesai. "Simpan
 * perubahan?" is the safety net: asked when leaving a block's editor (about that block) and when
 * leaving the workspace (about all of it), by Kembali and by the system's back alike.
 */

const unsaved = (projectId: string) => {
  const s = useWorkspaceStore.getState();
  return unsavedOf(s.saved[projectId], s.projects[projectId]);
};

/** Whether there is something to ask about: in one block, or anywhere in the workspace. */
const hasEdits = (projectId: string, blockId?: string) => {
  if (isDemoProject(projectId)) return false;
  const u = unsaved(projectId);
  return blockId ? u.blocks.has(blockId) : u.any;
};

/** Saves the workspace (the studio saves a whole workspace at once, not one block). */
export function saveWorkspace(projectId: string) {
  useWorkspaceStore.getState().saveDraft(projectId);
  // There is now work on this phone worth keeping (Lite 21).
  void import("~/platform/storage").then((m) => m.keepStorage());
  toast.success(tr("Perubahan disimpan"), { id: "lite-saved" });
}

/** Selesai: saves what changed (nothing to ask), then `go`. */
export function saveThen(go: () => void, projectId: string) {
  if (hasEdits(projectId)) saveWorkspace(projectId);
  go();
}

/** What "Simpan perubahan?" is about, named, so Buang perubahan is no surprise. */
function describe({ projectId, blockId }: { projectId: string; blockId?: string }) {
  if (blockId)
    return unsaved(projectId).blocks.get(blockId) === "new"
      ? tr("Blok ini belum pernah disimpan. Kalau dibuang, bloknya hilang.")
      : tr("Ada perubahan di blok ini yang belum disimpan.");
  const { saved, projects } = useWorkspaceStore.getState();
  if (!saved[projectId] || !projects[projectId]) return undefined;
  const n = countChanges(saved[projectId], projects[projectId]);
  const list = [
    n.chapters && uiCount(n.chapters, "bab"),
    n.scenes && uiCount(n.scenes, "scene"),
    n.blocks && uiCount(n.blocks, "blok"),
    n.characters && uiCount(n.characters, "karakter"),
    n.chats && tr("info chat"),
    n.order && tr("urutan"),
    n.settings && tr("setelan workspace"),
  ].filter(Boolean);
  return tr("Belum disimpan: $0. Kalau dibuang, semuanya kembali seperti terakhir disimpan.", list.join(", "));
}

/** Buang perubahan, with Urungkan for 8 seconds: it can hold work from several screens. */
function discardWithUndo(projectId: string, blockId?: string) {
  const current = () => useWorkspaceStore.getState().projects[projectId];
  const draft = current();
  discard(projectId, blockId);
  const after = current();
  toast(tr("Perubahan dibuang"), {
    id: "lite-discarded",
    duration: 8000,
    action: {
      label: tr("Urungkan"),
      onClick: () => {
        // Edited, deleted or synced meanwhile: putting the old draft back would undo that too.
        if (current() !== after) return toast.error(tr("Tidak bisa diurungkan, workspace sudah berubah."));
        useWorkspaceStore.setState((s) => ({ projects: { ...s.projects, [projectId]: draft } }));
        // Back to the workspace, where UnsavedBar shows the draft is there again.
        const route = currentRoute();
        if (!("projectId" in route) || route.projectId !== projectId) navigate({ name: "workspace", projectId, tab: "cerita" });
      },
    },
  });
}

/** Buang perubahan: one block back as last saved (a new one goes away), or the whole workspace. */
function discard(projectId: string, blockId?: string) {
  const store = useWorkspaceStore.getState();
  if (!blockId) return store.discardDraft(projectId);
  if (unsaved(projectId).blocks.get(blockId) === "new") store.deleteBlock(blockId);
  else store.revertBlock(blockId);
}

interface Request {
  projectId: string;
  blockId?: string;
  go: () => void;
}
const useLeave = create<{ request: Request | null }>(() => ({ request: null }));

/**
 * Kembali: runs `go` now when nothing is unsaved (in `blockId`, or in the workspace); otherwise
 * asks, and runs it after Simpan or Buang perubahan (not after Tetap di sini).
 */
export function leaveThen(go: () => void, projectId: string, blockId?: string) {
  if (!hasEdits(projectId, blockId)) return go();
  useLeave.setState({ request: { projectId, blockId, go } });
}

// The system's back and back swipes ask the same question as Kembali.
setBackGuard((from, to) => {
  const left = leaves(from, to);
  if (!left || !hasEdits(left.projectId, left.blockId)) return null;
  return (go) => useLeave.setState({ request: { ...left, go } });
});

/** "Belum disimpan · Simpan" under a screen's header, only while the workspace has unsaved edits. */
export function UnsavedBar({ projectId }: { projectId: string }) {
  const { any } = useUnsaved(projectId);
  if (!any || isDemoProject(projectId)) return null;
  return (
    <div className="flex items-center justify-between border-y bg-surface pr-1.5 pl-4">
      <p role="status" className="text-[13px]">
        {tr("Belum disimpan")}
      </p>
      <button type="button" onClick={() => saveWorkspace(projectId)} className="min-h-11 rounded-lg px-2.5 text-[14px] font-semibold text-brand active:opacity-60">
        {tr("Simpan")}
      </button>
    </div>
  );
}

/** The "Simpan perubahan?" sheet; mounted once (main.tsx). */
export function LeaveHost() {
  const request = useLeave((s) => s.request);
  const answer = (choice: "save" | "discard" | "stay") => {
    if (!request) return;
    useLeave.setState({ request: null });
    if (choice === "stay") return;
    if (choice === "save") saveWorkspace(request.projectId);
    else discardWithUndo(request.projectId, request.blockId);
    // After the sheet's history entry is gone, so the move lands on the right page.
    setTimeout(() => whenSettled(request.go), 0);
  };
  return (
    <Sheet
      open={!!request}
      onClose={() => answer("stay")}
      title={tr("Simpan perubahan?")}
      description={request ? describe(request) : undefined}
    >
      <div className="flex flex-col gap-2 pt-2">
        <Button size="lg" onClick={() => answer("save")}>
          {tr("Simpan")}
        </Button>
        <Button size="lg" variant="danger" onClick={() => answer("discard")}>
          {tr("Buang perubahan")}
        </Button>
        <Button size="lg" variant="secondary" onClick={() => answer("stay")}>
          {tr("Tetap di sini")}
        </Button>
      </div>
    </Sheet>
  );
}
