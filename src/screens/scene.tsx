import { tr } from "@/lib/ui-language";
import { lazy, Suspense, useState } from "react";
import { Copy, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useWorkspaceStore } from "@/stores/workspace-store";
import type { StoryBlock, StoryBlockType } from "@/types/story";
import { blockRegistry } from "@/features/content-blocks/registry";
import { goBack, navigate } from "~/lib/router";
import { cn } from "~/lib/cn";
import { haptic } from "~/platform";
import { TopBar } from "~/ui/top-bar";
import { Button } from "~/ui/button";
import { EmptyState } from "~/ui/empty-state";
import { Segmented } from "~/ui/segmented";
import { BottomToolbar, TOOLBAR_SPACE, AddButton } from "~/ui/toolbar";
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
import { openWithPreview } from "~/features/editor/editor-actions";
import { leaveThen } from "~/features/drafts/drafts";
import { Loading } from "~/ui/loading";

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
    <Segmented
      label="Mode"
      className="mr-1.5 w-[124px]"
      options={[
        { id: "tulis", label: tr("Tulis") },
        { id: "lihat", label: tr("Lihat") },
      ]}
      value={mode}
      onChange={onChange}
    />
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
    openWithPreview(block.id);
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
    toast.success(tr("Blok diduplikat"));
  };

  /** Deleted at once, with Urungkan for 5 seconds (puts it back in the same place). */
  const remove = (block: StoryBlock) => {
    const index = scene.blocks.findIndex((b) => b.id === block.id);
    store().deleteBlock(block.id);
    haptic("warning");
    toast(tr("$0 dihapus", block.label || blockRegistry[block.type].label), {
      duration: 5000,
      action: {
        label: tr("Urungkan"),
        onClick: () => store().updateScene(sceneId, (s) => void s.blocks.splice(Math.min(index, s.blocks.length), 0, block)),
      },
    });
  };

  return (
    // Lihat fills the screen under the header, whatever its height (it grows while Simpan and Batal show).
    <div className={mode === "lihat" ? "flex h-dvh flex-col" : undefined}>
      <TopBar
        title={scene.title || tr("Scene tanpa judul")}
        back={project.title}
        onBack={() => leaveThen(goBack, projectId)}
        compactBack
        titleButton={{ onClick: () => setSheet("switch"), label: tr("Scene $0. Ketuk untuk pindah scene", scene.title) }}
        action={
          <>
            {readOnly && <ReadOnlyBadge />}
            <ModeToggle mode={mode} onChange={setMode} />
          </>
        }
      />
      {mode === "lihat" ? (
        <Suspense fallback={<Loading />}>
          <SceneView project={project} scene={scene} startBlockId={viewFrom} />
        </Suspense>
      ) : (
        <main className={cn("pt-1", TOOLBAR_SPACE)}>
          {scene.blocks.length === 0 ? (
            <EmptyState
              icon={<Plus className="size-7" />}
              title={tr("Scene ini masih kosong")}
              text={tr("Tambah chat atau narasi. Setiap blok jadi satu gambar saat diunduh.")}
              action={
                !readOnly && (
                  <Button onClick={() => setSheet("picker")}>
                    {tr("Tambah blok pertama")}
                  </Button>
                )
              }
            />
          ) : (
            <>
            {!readOnly && scene.blocks.length > 1 && (
              <div className="flex items-center justify-between pr-2 pl-4">
                <p className="text-[12px] text-muted-foreground">{ordering ? tr("Tarik pegangan di kanan untuk memindah") : tr("$0 blok", scene.blocks.length)}</p>
                <button
                  type="button"
                  aria-pressed={ordering}
                  onClick={() => setOrdering(!ordering)}
                  className="min-h-11 rounded-lg px-2 text-[13px] font-semibold text-brand active:opacity-60"
                >
                  {ordering ? tr("Selesai") : tr("Atur urutan")}
                </button>
              </div>
            )}
            {ordering && !readOnly ? (
              <ReorderList project={project} blocks={scene.blocks} onMove={(from, to) => store().moveBlock(sceneId, from, to)} />
            ) : (
            <ul aria-label={tr("Blok di $0", scene.title)} className="divide-y border-y">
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
            <BottomToolbar>
              <AddButton onClick={() => setSheet("picker")}>{tr("Tambah blok")}</AddButton>
            </BottomToolbar>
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
                { label: tr("Duplikat"), icon: <Copy />, onSelect: () => duplicate(actionsFor) },
                { label: tr("Hapus blok"), icon: <Trash2 />, destructive: true, onSelect: () => remove(actionsFor), hint: tr("Bisa diurungkan selama 5 detik") },
              ]
            : []
        }
      />
    </div>
  );
}
