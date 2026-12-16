import { lazy, Suspense, useState } from "react";
import { Copy, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useWorkspaceStore } from "@/stores/workspace-store";
import type { StoryBlock, StoryBlockType } from "@/types/story";
import { blockRegistry } from "@/features/content-blocks/registry";
import { navigate } from "~/lib/router";
import { cn } from "~/lib/cn";
import { haptic } from "~/platform";
import { TopBar } from "~/ui/top-bar";
import { Button } from "~/ui/button";
import { EmptyState } from "~/ui/empty-state";
import { NotFound } from "~/ui/not-found";
import { ActionSheet } from "~/ui/action-sheet";
import { findScene, useWorkspace } from "~/features/workspace/use-workspace";
import { ReadOnlyBadge } from "~/features/workspace/read-only-note";
import { BlockRow } from "~/features/blocks/block-row";
import { BlockPicker } from "~/features/blocks/block-picker";
import { noteBlockType } from "~/features/blocks/recent";
import { isLiteBlock } from "~/features/blocks/supported";
import { SceneSwitcher } from "~/features/scene/scene-switcher";
import { ReorderList } from "~/features/blocks/reorder-list";
import { Splash } from "~/ui/splash";

// The phone screens (simulator apps) load only when Lihat is opened.
const SceneView = lazy(() => import("~/features/view/scene-view"));

type Mode = "tulis" | "lihat";
const modeKey = (sceneId: string) => `au-lite:mode:${sceneId}`;

/** Tulis / Lihat, remembered per scene (PD-15: this toggle is Lite only). The demo has both too: Tulis opens its editors locked. */
function useMode(sceneId: string): [Mode, (m: Mode) => void] {
  const [mode, setMode] = useState<Mode>(() => (localStorage.getItem(modeKey(sceneId)) === "lihat" ? "lihat" : "tulis"));
  return [
    mode,
    (m) => {
      setMode(m);
      localStorage.setItem(modeKey(sceneId), m);
    },
  ];
}

function ModeToggle({ mode, onChange }: { mode: Mode; onChange: (m: Mode) => void }) {
  return (
    <div role="radiogroup" aria-label="Mode" className="mr-1.5 flex rounded-full bg-secondary p-0.5">
      {(["tulis", "lihat"] as const).map((m) => (
        <button
          key={m}
          type="button"
          role="radio"
          aria-checked={mode === m}
          onClick={() => onChange(m)}
          className={cn("min-h-9 rounded-full px-3 text-[12px] font-semibold", mode === m ? "bg-surface text-foreground shadow-soft" : "text-muted-foreground")}
        >
          {m === "tulis" ? "Tulis" : "Lihat"}
        </button>
      ))}
    </div>
  );
}

export function SceneScreen({ projectId, sceneId }: { projectId: string; sceneId: string }) {
  const { project, readOnly } = useWorkspace(projectId);
  const found = findScene(project, sceneId);
  const [mode, setMode] = useMode(sceneId);
  const [sheet, setSheet] = useState<"switch" | "picker" | null>(null);
  const [actionsFor, setActionsFor] = useState<StoryBlock | null>(null);
  const [viewFrom, setViewFrom] = useState<string | undefined>();
  const [ordering, setOrdering] = useState(false);

  if (!project || !found) return <NotFound what="Scene" />;
  const { scene } = found;
  const store = useWorkspaceStore.getState;

  const open = (block: StoryBlock, supported: boolean) => {
    if (!supported) {
      setViewFrom(block.id);
      return setMode("lihat");
    }
    navigate({ name: "block", projectId, sceneId, blockId: block.id });
  };

  const add = (type: StoryBlockType) => {
    const id = store().addBlock(sceneId, type);
    setSheet(null);
    if (!id) return;
    noteBlockType(type);
    haptic("light");
    navigate({ name: "block", projectId, sceneId, blockId: id });
  };

  const duplicate = (block: StoryBlock) => {
    store().duplicateBlock(block.id);
    toast.success("Blok diduplikat");
  };

  /** Deleted at once, with Urungkan for 5 seconds (puts it back in the same place). */
  const remove = (block: StoryBlock) => {
    const index = scene.blocks.findIndex((b) => b.id === block.id);
    store().deleteBlock(block.id);
    haptic("warning");
    toast(`${block.label || blockRegistry[block.type].label} dihapus`, {
      duration: 5000,
      action: {
        label: "Urungkan",
        onClick: () => store().updateScene(sceneId, (s) => void s.blocks.splice(Math.min(index, s.blocks.length), 0, block)),
      },
    });
  };

  return (
    <>
      <TopBar
        title={scene.title || "Scene tanpa judul"}
        back={project.title}
        compactBack
        titleButton={{ onClick: () => setSheet("switch"), label: `Scene ${scene.title}. Ketuk untuk pindah scene` }}
        action={
          <>
            {readOnly && <ReadOnlyBadge />}
            <ModeToggle mode={mode} onChange={setMode} />
          </>
        }
      />
      {mode === "lihat" ? (
        <Suspense fallback={<Splash />}>
          <SceneView project={project} scene={scene} startBlockId={viewFrom} />
        </Suspense>
      ) : (
        <main className="pt-2 pb-[calc(104px+var(--safe-bottom))]">
          {scene.blocks.length === 0 ? (
            <EmptyState
              icon={<Plus className="size-7" />}
              title="Scene ini masih kosong"
              text="Tambah chat atau narasi. Setiap blok jadi satu gambar saat diunduh."
              action={
                !readOnly && (
                  <Button size="lg" onClick={() => setSheet("picker")}>
                    Tambah blok pertama
                  </Button>
                )
              }
            />
          ) : (
            <>
            {!readOnly && scene.blocks.length > 1 && (
              <div className="mx-4 mb-1.5 flex items-center justify-between">
                <p className="text-[12px] text-muted-foreground">{ordering ? "Tarik pegangan di kanan untuk memindah" : `${scene.blocks.length} blok`}</p>
                <button
                  type="button"
                  aria-pressed={ordering}
                  onClick={() => setOrdering(!ordering)}
                  className="min-h-11 rounded-lg px-2 text-[13px] font-semibold text-brand active:opacity-60"
                >
                  {ordering ? "Selesai" : "Atur urutan"}
                </button>
              </div>
            )}
            {ordering && !readOnly ? (
              <ReorderList project={project} blocks={scene.blocks} onMove={(from, to) => store().moveBlock(sceneId, from, to)} />
            ) : (
            <ul aria-label={`Blok di ${scene.title}`} className="mx-4 divide-y overflow-hidden rounded-2xl shadow-soft">
              {scene.blocks.map((block) => (
                <BlockRow
                  key={block.id}
                  block={block}
                  project={project}
                  readOnly={readOnly}
                  onOpen={() => open(block, isLiteBlock(block.type))}
                  onMore={() => setActionsFor(block)}
                  onDuplicate={() => duplicate(block)}
                  onDelete={() => remove(block)}
                />
              ))}
            </ul>
            )}
            </>
          )}
          {!readOnly && scene.blocks.length > 0 && !ordering && (
            <button
              type="button"
              onClick={() => setSheet("picker")}
              className="fixed lite-fixed-right bottom-[calc(20px+var(--safe-bottom))] z-10 flex h-12 items-center gap-2 rounded-full bg-brand pr-5 pl-4 text-[14px] font-semibold text-brand-foreground shadow-float active:brightness-95"
            >
              <Plus aria-hidden className="size-6" strokeWidth={2.4} />
              Tambah blok
            </button>
          )}
        </main>
      )}
      <SceneSwitcher open={sheet === "switch"} onClose={() => setSheet(null)} project={project} sceneId={sceneId} readOnly={readOnly} />
      <BlockPicker open={sheet === "picker"} onClose={() => setSheet(null)} onPick={add} />
      <ActionSheet
        open={!!actionsFor}
        onClose={() => setActionsFor(null)}
        title={actionsFor ? actionsFor.label || blockRegistry[actionsFor.type].label : ""}
        actions={
          actionsFor
            ? [
                { label: "Duplikat", icon: <Copy />, onSelect: () => duplicate(actionsFor) },
                { label: "Hapus blok", icon: <Trash2 />, destructive: true, onSelect: () => remove(actionsFor), hint: "Bisa diurungkan selama 5 detik" },
              ]
            : []
        }
      />
    </>
  );
}
