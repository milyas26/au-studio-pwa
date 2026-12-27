import { tr } from "@/lib/ui-language";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Eye } from "lucide-react";
import type { Project, Scene } from "@/types/story";
import { blockRegistry } from "@/features/content-blocks/registry";
import { haptic } from "~/platform";
import { cn } from "~/lib/cn";
import { EmptyState } from "~/ui/empty-state";
import { PreviewPhone } from "./preview-phone";

/**
 * Mode Lihat (Lite 18): the scene's blocks one at a time on the studio's live iPhone, the same
 * view as Pratinjau (scroll it, crop box of the chosen size, Bagikan and Unduh). Sebelumnya and
 * Berikutnya (or the arrow keys) move to the next block; one phone serves the whole scene.
 */
export default function SceneView({ project, scene, startBlockId }: { project: Project; scene: Scene; startBlockId?: string }) {
  const blocks = useMemo(() => scene.blocks.filter((b) => !b.hidden), [scene.blocks]);
  const [index, setIndex] = useState(() => Math.max(0, blocks.findIndex((b) => b.id === startBlockId)));
  const at = Math.min(index, Math.max(0, blocks.length - 1));
  const block = blocks[at];

  if (!block) {
    return (
      <main>
        <EmptyState icon={<Eye className="size-7" />} title={tr("Belum ada yang bisa dilihat")} text={scene.blocks.length > 0 ? tr("Semua blok di scene ini disembunyikan. Tampilkan lagi lewat menu ⋯ di mode Tulis.") : tr("Tambah chat atau narasi di mode Tulis. Setiap blok tampil di sini seperti gambar yang akan diunduh.")} />
      </main>
    );
  }

  const go = (to: number) => {
    if (to < 0 || to >= blocks.length || to === at) return;
    setIndex(to);
    haptic("light");
  };
  const label = block.label || blockRegistry[block.type].label;
  const arrow = "flex size-11 shrink-0 items-center justify-center rounded-full text-brand active:bg-accent disabled:text-muted-foreground disabled:opacity-40";

  const nav = (
    <div className="flex shrink-0 items-center gap-1 px-2 pt-1" role="group" aria-label={tr("$0, blok $1 dari $2", label, at + 1, blocks.length)}>
      <button type="button" onClick={() => go(at - 1)} disabled={at === 0} aria-label={tr("Blok sebelumnya")} className={arrow}>
        <ChevronLeft aria-hidden className="size-6" />
      </button>
      <div className="min-w-0 flex-1 text-center">
        <p className="truncate text-note font-medium">{label}</p>
        {blocks.length > 1 && blocks.length <= 20 ? (
          <div aria-hidden className="mt-1 flex items-center justify-center gap-1.5">
            {blocks.map((b, i) => (
              <span key={b.id} className={cn("h-1.5 rounded-full transition-all", i === at ? "w-4 bg-foreground" : "w-1.5 bg-foreground/25")} />
            ))}
          </div>
        ) : (
          <p className="text-caption text-muted-foreground tabular-nums">
            {at + 1} / {blocks.length}
          </p>
        )}
      </div>
      <button type="button" onClick={() => go(at + 1)} disabled={at === blocks.length - 1} aria-label={tr("Blok berikutnya")} className={arrow}>
        <ChevronRight aria-hidden className="size-6" />
      </button>
    </div>
  );

  return (
    <main
      className="min-h-0 flex-1 pb-[var(--safe-bottom)]"
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(at + 1);
        if (e.key === "ArrowLeft") go(at - 1);
      }}
    >
      <PreviewPhone project={project} sceneId={scene.id} block={block} nav={nav} />
    </main>
  );
}
