import { tr } from "@/lib/ui-language";
import { create } from "zustand";
import { toast } from "sonner";
import { isDemoProject, useWorkspaceStore } from "@/stores/workspace-store";
import { unsavedOf } from "@/features/drafts/unsaved";
import { whenSettled } from "~/lib/router";
import { Sheet } from "~/ui/sheet";
import { Button } from "~/ui/button";

/**
 * Simpan, as in the studio (features/drafts): edits are a draft, kept on this phone, until they
 * are saved; only the saved version goes to the account. The phone works screen by screen, so
 * the question comes per screen: Kembali from a block's editor asks about that block, from a
 * scene, a character or the workspace about the workspace. Simpan, Jangan simpan, Tetap di sini.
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

/** Jangan simpan: one block back as last saved (a new one goes away), or the whole workspace. */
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
 * asks, and runs it after Simpan or Jangan simpan (not after Tetap di sini).
 */
export function leaveThen(go: () => void, projectId: string, blockId?: string) {
  if (!hasEdits(projectId, blockId)) return go();
  useLeave.setState({ request: { projectId, blockId, go } });
}

/** The "Simpan perubahan?" sheet; mounted once (main.tsx). */
export function LeaveHost() {
  const request = useLeave((s) => s.request);
  const answer = (choice: "save" | "discard" | "stay") => {
    if (!request) return;
    useLeave.setState({ request: null });
    if (choice === "stay") return;
    if (choice === "save") saveWorkspace(request.projectId);
    else discard(request.projectId, request.blockId);
    // After the sheet's history entry is gone, so the move lands on the right page.
    setTimeout(() => whenSettled(request.go), 0);
  };
  return (
    <Sheet
      open={!!request}
      onClose={() => answer("stay")}
      title={tr("Simpan perubahan?")}
      description={request?.blockId ? tr("Ada perubahan di blok ini yang belum disimpan.") : tr("Ada perubahan di workspace ini yang belum disimpan.")}
    >
      <div className="flex flex-col gap-2 pt-2">
        <Button size="lg" onClick={() => answer("save")}>
          {tr("Simpan")}
        </Button>
        <Button size="lg" variant="danger" onClick={() => answer("discard")}>
          {tr("Jangan simpan")}
        </Button>
        <Button size="lg" variant="secondary" onClick={() => answer("stay")}>
          {tr("Tetap di sini")}
        </Button>
      </div>
    </Sheet>
  );
}
