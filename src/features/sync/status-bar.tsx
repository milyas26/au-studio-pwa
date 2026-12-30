import { tr } from "@/lib/ui-language";
import { useState, type ReactNode } from "react";
import { AlertTriangle, CloudOff, Loader2, NotebookPen } from "lucide-react";
import { retry } from "@/features/sync/engine";
import { useSyncStore } from "@/features/sync/sync-store";
import { useUnsaved } from "@/features/drafts/unsaved";
import { isDemoProject } from "@/stores/workspace-store";
import { signInAgain } from "~/features/account/sign-in-again";
import { saveWorkspace } from "~/features/drafts/drafts";
import { Button } from "~/ui/button";
import { cn } from "~/lib/cn";
import { useSyncLabel } from "./sync-status";

interface BarProps {
  icon?: ReactNode;
  text: string;
  detail?: string;
  action?: { label: string; run: () => void };
}

/** At the bottom of the screen: what happened, what it means, and a full button. `last`: nothing under it, so it clears the home indicator. */
function Dock({ icon, text, detail, action, last }: BarProps & { last?: boolean }) {
  return (
    <div className={cn("lite-status-dock border-t bg-surface", last && "pb-[var(--safe-bottom)]")}>
      <div className="flex min-h-16 items-center gap-3 px-4 py-2">
        {icon && (
          <span aria-hidden className="shrink-0 [&>svg]:size-6">
            {icon}
          </span>
        )}
        <p role="status" className="min-w-0 flex-1 text-lead font-semibold">
          {text}
          {detail && <span className="line-clamp-2 text-body font-normal text-muted-foreground">{detail}</span>}
        </p>
        {action && (
          <Button size="fit" onClick={action.run}>
            {action.label}
          </Button>
        )}
      </div>
    </div>
  );
}

function TopRow({ icon, text, detail, action }: BarProps) {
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
 * `dock`: at the bottom instead, over the tab bar or as the page's last row.
 */
export function StatusBar({ projectId, editor, dock }: { projectId: string; editor?: boolean; dock?: "over-tabs" | "last" }) {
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
  const bar = (props: BarProps) => (dock ? Dock({ ...props, last: dock === "last" }) : TopRow(props));
  const warning = <AlertTriangle className="text-warning" />;
  const saving = bar({ icon: <Loader2 className="animate-spin" />, text: tr("Menyimpan…") });

  if (status === "conflict")
    return bar({ icon: warning, text: sync!.label, action: { label: tr("Pilih versi"), run: () => useSyncStore.setState({ conflictProjectId: projectId }) } });
  if (status === "signed-out") return bar({ icon: warning, text: sync!.label, detail: tr("Perubahan baru belum masuk ke akun."), action: { label: tr("Masuk"), run: signInAgain } });
  if (status === "error") return bar({ icon: warning, text: sync!.label, detail: sync!.message, action: { label: tr("Coba lagi"), run: () => retry(projectId) } });
  if (stuck && status === "saving") return saving;
  if (unsaved) return bar({ icon: dock && <NotebookPen />, text: tr("Belum disimpan"), action: { label: tr("Simpan"), run: () => saveWorkspace(projectId) } });
  if (status === "offline") return dock ? bar({ icon: <CloudOff />, text: tr("Offline"), detail: tr("Perubahan disimpan di HP ini dulu.") }) : bar({ icon: <CloudOff />, text: sync!.label });
  // Waiting for its next try after a failure.
  if (stuck && status === "pending") return saving;
  return null;
}
