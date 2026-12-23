import { tr } from "@/lib/ui-language";
import { useState, type ReactNode } from "react";
import { AlertTriangle, CloudOff, Loader2 } from "lucide-react";
import { retry } from "@/features/sync/engine";
import { useSyncStore } from "@/features/sync/sync-store";
import { useUnsaved } from "@/features/drafts/unsaved";
import { isDemoProject } from "@/stores/workspace-store";
import { signInAgain } from "~/features/account/sign-in-again";
import { saveWorkspace } from "~/features/drafts/drafts";
import { useSyncLabel } from "./sync-status";

function Bar({ icon, text, detail, action }: { icon?: ReactNode; text: string; detail?: string; action?: { label: string; run: () => void } }) {
  return (
    <div className="flex min-h-11 items-center gap-2 border-y bg-surface pr-1.5 pl-4">
      {icon && (
        <span aria-hidden className="shrink-0 [&>svg]:size-4">
          {icon}
        </span>
      )}
      <p role="status" className="min-w-0 flex-1 py-1 text-note">
        {text}
        {detail && <span className="line-clamp-2 text-caption text-muted-foreground">{detail}</span>}
      </p>
      {action && (
        <button type="button" onClick={action.run} className="min-h-11 shrink-0 rounded-lg px-2.5 text-body font-semibold text-brand active:opacity-60">
          {action.label}
        </button>
      )}
    </div>
  );
}

/**
 * Under the header of a workspace's screens: what stands between the edits and the account, and
 * the one tap that solves it. One at a time, the most pressing first: a conflict, an ended
 * session, a refused save, unsaved edits, offline. Nothing when all is well.
 * In a block's editor unsaved edits are left out: its header has Selesai.
 */
export function StatusBar({ projectId, editor }: { projectId: string; editor?: boolean }) {
  const { any } = useUnsaved(projectId);
  const sync = useSyncLabel(projectId);
  const status = sync?.status;
  const unsaved = any && !editor;

  // A retry keeps the bar in place while it runs, so the screen doesn't jump.
  const [stuck, setStuck] = useState(false);
  const trouble = status === "conflict" || status === "error" || status === "offline" || status === "signed-out";
  const waiting = status === "saving" || status === "pending";
  if (trouble && !stuck) setStuck(true);
  if (!trouble && !waiting && stuck) setStuck(false);

  if (isDemoProject(projectId)) return null;
  const warning = <AlertTriangle className="text-warning" />;
  const saving = <Bar icon={<Loader2 className="animate-spin" />} text={tr("Menyimpan…")} />;

  if (status === "conflict")
    return <Bar icon={warning} text={sync!.label} action={{ label: tr("Pilih versi"), run: () => useSyncStore.setState({ conflictProjectId: projectId }) }} />;
  if (status === "signed-out") return <Bar icon={warning} text={sync!.label} detail={tr("Perubahan baru belum masuk ke akun.")} action={{ label: tr("Masuk"), run: signInAgain }} />;
  if (status === "error") return <Bar icon={warning} text={sync!.label} detail={sync!.message} action={{ label: tr("Coba lagi"), run: () => retry(projectId) }} />;
  if (stuck && status === "saving") return saving;
  if (unsaved) return <Bar text={tr("Belum disimpan")} action={{ label: tr("Simpan"), run: () => saveWorkspace(projectId) }} />;
  if (status === "offline") return <Bar icon={<CloudOff />} text={sync!.label} />;
  // Waiting for its next try after a failure.
  if (stuck && status === "pending") return saving;
  return null;
}
