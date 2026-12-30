import { tr } from "@/lib/ui-language";
import { useMemo, useRef, useState } from "react";
import { CloudUpload, ImagePlus, Images, Loader2, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { filterAssets, labelName, labelOf, labelsIn, type AssetFilter } from "@/features/assets/asset-labels";
import { useImageUpload } from "@/features/assets/use-image-upload";
import { usedAssetIds } from "@/features/assets/used-assets";
import { retry } from "@/features/sync/engine";
import { useSyncStore } from "@/features/sync/sync-store";
import { useWorkspaceStore } from "@/stores/workspace-store";
import type { MediaAsset, Project } from "@/types/story";
import { Button } from "~/ui/button";
import { EmptyState } from "~/ui/empty-state";
import { Sheet } from "~/ui/sheet";

/** One label at a time; the row scrolls sideways when the labels don't fit. Hidden while there is nothing to choose between. */
function LabelFilter({ assets, value, onChange }: { assets: MediaAsset[]; value: AssetFilter; onChange: (f: AssetFilter) => void }) {
  const labels = labelsIn(assets);
  if (labels.length < 2 && value === "all") return null;
  return (
    <div role="group" aria-label={tr("Saring menurut label")} className="flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none]">
      {[{ id: "all" as const, name: tr("Semua") }, ...labels].map((l) => (
        // As tall as a finger needs, drawn smaller.
        <button key={l.id} type="button" aria-pressed={value === l.id} onClick={() => onChange(l.id)} className="group flex min-h-11 min-w-11 shrink-0 items-center justify-center">
          <span className="flex h-9 items-center rounded-full border bg-surface px-3.5 text-body font-medium text-muted-foreground group-active:bg-accent group-aria-pressed:border-foreground group-aria-pressed:bg-foreground group-aria-pressed:text-background">
            {l.name}
          </span>
        </button>
      ))}
    </div>
  );
}

/** Tab Aset, as in the studio: every picture of the workspace, by label, with whether it is used. A picture opens larger, and there it can be deleted. */
export function AssetsTab({ project, readOnly }: { project: Project; readOnly: boolean }) {
  const [filter, setFilter] = useState<AssetFilter>("all");
  const [busy, setBusy] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const upload = useImageUpload();
  const syncing = useSyncStore((s) => s.active);
  const failed = useSyncStore((s) => s.failedAssets);
  const saved = useWorkspaceStore((s) => s.saved[project.id]?.assets);
  const savedIds = useMemo(() => new Set(saved?.map((a) => a.id)), [saved]);
  const used = useMemo(() => usedAssetIds(project), [project]);
  // The newest first: a picture just added is in view.
  const shown = useMemo(() => [...filterAssets(project.assets, filter)].reverse(), [project.assets, filter]);
  const open = project.assets.find((a) => a.id === openId);

  const add = async (files: File[]) => {
    // Uploading while a label is open puts the picture under that label.
    const tags = filter === "all" || filter === "other" ? [] : [filter];
    setBusy(true);
    let n = 0;
    for (const f of files) if (await upload(f, tags)) n++;
    setBusy(false);
    if (n) toast.success(tr("$0 gambar ditambahkan", n));
  };

  const remove = ({ name, kind, src, tags, gradient }: MediaAsset, id: string) => {
    setOpenId(null);
    const store = useWorkspaceStore.getState();
    store.deleteAsset(id);
    toast(tr("Gambar dihapus"), {
      // Nothing used it, so it may come back under a new id.
      action: { label: tr("Urungkan"), onClick: () => void useWorkspaceStore.getState().addAsset({ name, kind, src, tags, gradient }) },
    });
  };

  const usage = (a: MediaAsset) => (used.has(a.id) ? tr("Dipakai") : tr("Tidak dipakai"));
  const status = (a: MediaAsset) => {
    if (!readOnly && saved && !savedIds.has(a.id)) return tr("Belum disimpan");
    if (syncing && failed[a.id]) return <span className="text-destructive">{tr("Gagal diunggah")}</span>;
    // The demo's drawn pictures are data: too, but have no file to upload.
    if (syncing && a.src.startsWith("data:") && !a.gradient)
      return (
        <span className="flex items-center gap-1">
          <CloudUpload aria-hidden className="size-3.5 shrink-0" /> {tr("Mengunggah…")}
        </span>
      );
    return usage(a);
  };

  if (readOnly && project.assets.length === 0) return <EmptyState icon={<Images className="size-7" />} title={tr("Belum ada aset")} />;
  return (
    <div className="space-y-3 pt-2 pb-4">
      <LabelFilter assets={project.assets} value={filter} onChange={setFilter} />
      {project.assets.length === 0 && <p className="px-4 text-body text-muted-foreground">{tr("Unggah gambar untuk dipakai di post, chat, dan wallpaper.")}</p>}
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(100px,1fr))] gap-x-2.5 gap-y-4 px-4">
        {!readOnly && (
          <li>
            <button
              type="button"
              disabled={busy}
              onClick={() => input.current?.click()}
              className="flex aspect-square w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-control text-body font-medium text-muted-foreground active:bg-accent"
            >
              {busy ? <Loader2 aria-hidden className="size-6 animate-spin" /> : <ImagePlus aria-hidden className="size-6" />}
              {tr("Unggah")}
            </button>
          </li>
        )}
        {shown.map((a) => (
          <li key={a.id} className="min-w-0">
            <button type="button" onClick={() => setOpenId(a.id)} className="flex w-full flex-col rounded-xl text-left active:opacity-70">
              <img src={a.src} alt="" loading="lazy" decoding="async" className="aspect-square w-full rounded-xl border bg-surface-sunken object-cover" />
              <span className="mt-1.5 w-full truncate text-note font-medium">{a.name || tr("Tanpa nama")}</span>
              <span className="w-full truncate text-caption text-muted-foreground">{status(a)}</span>
            </button>
          </li>
        ))}
      </ul>
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => void add(Array.from(e.target.files ?? [])).then(() => input.current && (input.current.value = ""))} />

      <Sheet open={!!open} onClose={() => setOpenId(null)} title={open?.name || tr("Tanpa nama")} description={open && `${labelName(labelOf(open))} · ${usage(open)}`}>
        {open && (
          <div className="flex flex-col gap-3">
            <img src={open.src} alt={open.name} className="max-h-[50dvh] w-full rounded-xl bg-surface-sunken object-contain" />
            {syncing && failed[open.id] && (
              <>
                <p className="text-note text-destructive">{failed[open.id]}</p>
                <Button size="lg" variant="secondary" onClick={() => retry(project.id)}>
                  <RefreshCw aria-hidden className="size-5" /> {tr("Coba lagi")}
                </Button>
              </>
            )}
            {!readOnly && (
              <>
                <Button size="lg" variant="danger" disabled={used.has(open.id)} onClick={() => remove(open, open.id)}>
                  <Trash2 aria-hidden className="size-5" /> {tr("Hapus gambar")}
                </Button>
                {used.has(open.id) && <p className="text-center text-note text-muted-foreground">{tr("Masih dipakai di workspace")}</p>}
              </>
            )}
          </div>
        )}
      </Sheet>
    </div>
  );
}
