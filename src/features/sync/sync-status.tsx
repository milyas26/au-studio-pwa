import { tr } from "@/lib/ui-language";
import { AlertTriangle, CloudOff, Loader2, Smartphone } from "lucide-react";
import { useSyncStore, type SyncStatus } from "@/features/sync/sync-store";
import { isDemoProject } from "@/stores/workspace-store";
import { cn } from "~/lib/cn";

const LABEL: Partial<Record<SyncStatus, string>> = {
  get pending() { return tr("Menyimpan…"); },
  get saving() { return tr("Menyimpan…"); },
  get offline() { return tr("Offline, disimpan di HP"); },
  get conflict() { return tr("Diubah di perangkat lain"); },
  get local() { return tr("Hanya di HP ini"); },
  get detached() { return tr("Tidak tersimpan ke akun"); },
  get error() { return tr("Gagal menyimpan"); },
};

/** Where a workspace's latest edits are, in a few words. Nothing when everything is in the account. */
export function useSyncLabel(projectId: string): { status: SyncStatus | "demo" | "signed-out"; label: string; message?: string } | null {
  const sync = useSyncStore((s) => s.projects[projectId]);
  const needsSignIn = useSyncStore((s) => s.needsSignIn);
  if (isDemoProject(projectId)) return { status: "demo", label: tr("Demo, hanya dilihat") };
  // Kept on this phone by choice, or its two versions wait for a pick: signing in is not what it needs first.
  if (needsSignIn && sync?.status !== "local" && sync?.status !== "conflict") return { status: "signed-out", label: tr("Sesi berakhir") };
  if (!sync || sync.status === "saved") return null;
  return { status: sync.status, label: LABEL[sync.status] ?? "", message: sync.message };
}

export function SyncStatusText({ projectId }: { projectId: string }) {
  const sync = useSyncLabel(projectId);
  if (!sync) return null;
  const Icon =
    sync.status === "pending" || sync.status === "saving"
      ? Loader2
      : sync.status === "offline"
        ? CloudOff
        : sync.status === "demo" || sync.status === "local"
          ? Smartphone
          : AlertTriangle;
  const warn = sync.status === "conflict" || sync.status === "error" || sync.status === "detached" || sync.status === "signed-out";
  return (
    <span className={warn ? "inline-flex items-center gap-1 font-medium text-foreground" : "inline-flex items-center gap-1"}>
      <Icon aria-hidden className={cn("size-3.5", (sync.status === "saving" || sync.status === "pending") && "animate-spin", warn && "text-warning")} />
      {sync.label}
    </span>
  );
}
