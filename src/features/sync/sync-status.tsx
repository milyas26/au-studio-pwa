import { tr } from "@/lib/ui-language";
import { AlertTriangle, CloudOff, Loader2, Smartphone } from "lucide-react";
import { useSyncStore, type SyncStatus } from "@/features/sync/sync-store";
import { isDemoProject } from "@/stores/workspace-store";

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
export function useSyncLabel(projectId: string): { status: SyncStatus | "demo"; label: string; message?: string } | null {
  const sync = useSyncStore((s) => s.projects[projectId]);
  if (isDemoProject(projectId)) return { status: "demo", label: tr("Demo, hanya dilihat") };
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
  const warn = sync.status === "conflict" || sync.status === "error" || sync.status === "detached";
  return (
    <span className={warn ? "inline-flex items-center gap-1 text-warning" : "inline-flex items-center gap-1"}>
      <Icon aria-hidden className={sync.status === "saving" || sync.status === "pending" ? "size-3.5 animate-spin" : "size-3.5"} />
      {sync.label}
    </span>
  );
}
