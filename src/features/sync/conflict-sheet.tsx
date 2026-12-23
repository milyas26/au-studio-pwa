import { tr } from "@/lib/ui-language";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { apiRequest } from "@/lib/api";
import { resolveConflict } from "@/features/sync/engine";
import { same } from "@/features/sync/diff";
import { useSyncStore } from "@/features/sync/sync-store";
import { useWorkspaceStore } from "@/stores/workspace-store";
import type { Project, Scene } from "@/types/story";
import { timeAgo } from "~/lib/format";
import { Sheet } from "~/ui/sheet";
import { Button } from "~/ui/button";

interface Version {
  updatedAt: string;
  /** Titles of the scenes that differ between the two versions. */
  scenes: string[];
}

const scenesOf = (p: Project) => new Map(p.chapters.flatMap((c) => c.scenes).map((s) => [s.id, s] as const));

/** What differs, scene by scene, so the choice isn't blind. */
function compare(here: Project, server: Project): { here: Version; server: Version } {
  const a = scenesOf(here);
  const b = scenesOf(server);
  const differ = (from: Map<string, Scene>, to: Map<string, Scene>) =>
    [...from.values()].filter((s) => !to.has(s.id) || !same(s, to.get(s.id))).map((s) => s.title || tr("Scene tanpa judul"));
  return {
    here: { updatedAt: here.updatedAt, scenes: differ(a, b) },
    server: { updatedAt: server.updatedAt, scenes: differ(b, a) },
  };
}

function VersionCard({ title, version, onPick, busy, primary }: { title: string; version?: Version; onPick: () => void; busy: boolean; primary?: boolean }) {
  return (
    <div className="rounded-2xl border bg-surface p-3.5">
      <p className="text-body font-semibold">{title}</p>
      <p className="text-caption text-muted-foreground">{!version ? tr("Memuat…") : version.updatedAt ? tr("Diubah $0", timeAgo(version.updatedAt)) : tr("Detail tidak bisa dimuat (offline?)")}</p>
      {version && version.scenes.length > 0 && (
        <p className="mt-1 text-caption">
          {tr("Berbeda di:")} <span className="font-medium">{version.scenes.slice(0, 4).join(", ")}</span>
          {version.scenes.length > 4 && " " + tr("dan $0 lainnya", version.scenes.length - 4)}
        </p>
      )}
      <Button className="mt-3 w-full" variant={primary ? "primary" : "secondary"} onClick={onPick} disabled={busy}>
        {tr("Pakai versi ini")}
      </Button>
    </div>
  );
}

/**
 * Lite 07: a workspace was saved from another device since this phone last had it. The person
 * picks a version; the other one stays in the account as the scene's older version (engine's
 * snapshot), so nothing is lost.
 */
export function ConflictSheet() {
  const id = useSyncStore((s) => s.conflictProjectId);
  const here = useWorkspaceStore((s) => (id ? s.saved[id] : undefined));
  const [versions, setVersions] = useState<{ here: Version; server: Version } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id || !here) return;
    let live = true;
    apiRequest<{ project: Project }>("GET", `/projects/${id}`)
      .then(({ project }) => live && setVersions(compare(here, project)))
      .catch(() => live && setVersions({ here: { updatedAt: here.updatedAt, scenes: [] }, server: { updatedAt: "", scenes: [] } }));
    return () => {
      live = false;
      setVersions(null);
    };
  }, [id, here]);

  const pick = async (keep: "server" | "local") => {
    if (!id) return;
    setBusy(true);
    try {
      await resolveConflict(id, keep);
      toast.success(keep === "server" ? tr("Memakai versi dari perangkat lain") : tr("Versi HP ini disimpan"));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : tr("Gagal. Coba lagi."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet
      open={!!id}
      onClose={() => !busy && useSyncStore.setState({ conflictProjectId: null })}
      title={tr("Diubah di perangkat lain")}
      description={tr("$0 disimpan dari perangkat lain sejak terakhir dibuka di HP ini. Pilih versi yang dipakai. Versi lainnya tetap tersimpan di akun, jadi tidak ada yang hilang.", here?.title ?? tr("Workspace ini"))}
    >
      <div className="space-y-3 pt-2">
        <VersionCard title={tr("Versi HP ini")} version={versions?.here} onPick={() => void pick("local")} busy={busy} primary />
        <VersionCard title={tr("Versi perangkat lain")} version={versions?.server} onPick={() => void pick("server")} busy={busy} />
      </div>
    </Sheet>
  );
}
