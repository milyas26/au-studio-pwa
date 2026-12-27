import { doneLabel, tr } from "@/lib/ui-language";
import { lazy, Suspense, useState } from "react";
import { ArrowDown, ArrowUp, Copy, Eye, EyeOff, ListOrdered, Pencil, Tag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useWorkspaceStore } from "@/stores/workspace-store";
import type { StoryBlock, StoryBlockType } from "@/types/story";
import { blockRegistry } from "@/features/content-blocks/registry";
import { navigate } from "~/lib/router";
import { cn } from "~/lib/cn";
import { haptic } from "~/platform";
import { TopBar } from "~/ui/top-bar";
import { Segmented } from "~/ui/segmented";
import { BottomToolbar, TOOLBAR_SPACE, AddButton } from "~/ui/toolbar";
import { PartNotFound, WorkspaceNotFound } from "~/ui/not-found";
import { ActionSheet } from "~/ui/action-sheet";
import { PromptSheet } from "~/ui/prompt-sheet";
import { useGuestGate } from "@/features/account/guest-gate";
import { findScene, useWorkspace } from "~/features/workspace/use-workspace";
import { ReadOnlyBadge } from "~/features/workspace/read-only-note";
import { BlockRow } from "~/features/blocks/block-row";
import { BlockPicker } from "~/features/blocks/block-picker";
import { noteBlockType } from "~/features/blocks/recent";
import { isLiteBlock } from "~/features/blocks/supported";
import { EmptyScene } from "~/features/scene/empty-scene";
import { PovAvatar } from "~/features/scene/pov-avatar";
import { SceneInfoSheet } from "~/features/scene/scene-info-sheet";
import { SceneSwitcher } from "~/features/scene/scene-switcher";
import { ReorderList } from "~/features/blocks/reorder-list";
import { StatusBar } from "~/features/sync/status-bar";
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
  const [sheet, setSheet] = useState<"switch" | "picker" | "owner" | null>(null);
  const [actionsFor, setActionsFor] = useState<StoryBlock | null>(null);
  /** From that menu: another sheet about the same block. */
  const [follow, setFollow] = useState<{ sheet: "label" | "position"; block: StoryBlock } | null>(null);
  const [viewFrom, setViewFrom] = useState<string | undefined>();
  const [ordering, setOrdering] = useState(false);

  if (!project) return <WorkspaceNotFound />;
  if (!found) return <PartNotFound what="Scene" project={project} to={{ name: "workspace", projectId, tab: "cerita" }} action={tr("Buka workspace")} />;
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
    // Past the limit of a workspace without an account: LimitGate asks instead.
    if (useGuestGate.getState().open) return;
    toast.success(tr("Blok diduplikat"));
  };

  const nameOf = (block: StoryBlock) => block.label || blockRegistry[block.type].label;
  const indexOf = (block: StoryBlock) => scene.blocks.findIndex((b) => b.id === block.id);
  const moveTo = (block: StoryBlock, to: number) => {
    store().moveBlock(sceneId, indexOf(block), to);
    haptic("light");
    toast(tr("$0 pindah ke posisi $1", nameOf(block), to + 1), { id: "lite-moved" });
  };

  const setHidden = (block: StoryBlock, hidden: boolean) => {
    store().updateBlock(block.id, (b) => void (b.hidden = hidden));
    haptic("light");
    toast(hidden ? tr("$0 disembunyikan dari Lihat", nameOf(block)) : tr("$0 tampil lagi di Lihat", nameOf(block)), { id: "lite-hidden" });
  };

  /** The "…" menu: everything about a block without opening it or dragging it. */
  const blockActions = (block: StoryBlock) => {
    const at = indexOf(block);
    const count = scene.blocks.length;
    return [
      { label: tr("Edit"), icon: <Pencil />, onSelect: () => navigate({ name: "block", projectId, sceneId, blockId: block.id }) },
      { label: tr("Ganti label"), icon: <Tag />, onSelect: () => setFollow({ sheet: "label", block }) },
      ...(at > 0 ? [{ label: tr("Pindah ke atas"), icon: <ArrowUp />, onSelect: () => moveTo(block, at - 1) }] : []),
      ...(at < count - 1 ? [{ label: tr("Pindah ke bawah"), icon: <ArrowDown />, onSelect: () => moveTo(block, at + 1) }] : []),
      ...(count > 2 ? [{ label: tr("Pindah ke posisi…"), icon: <ListOrdered />, onSelect: () => setFollow({ sheet: "position", block }) }] : []),
      { label: tr("Duplikat"), icon: <Copy />, onSelect: () => duplicate(block) },
      block.hidden
        ? { label: tr("Tampilkan di Lihat"), icon: <Eye />, onSelect: () => setHidden(block, false) }
        : { label: tr("Sembunyikan dari Lihat"), icon: <EyeOff />, onSelect: () => setHidden(block, true), hint: tr("Bloknya tetap ada di Tulis") },
      { label: tr("Hapus blok"), icon: <Trash2 />, destructive: true, onSelect: () => remove(block), hint: tr("Bisa diurungkan selama 5 detik") },
    ];
  };

  /** Deleted at once, with Urungkan for 5 seconds (puts it back in the same place). */
  const remove = (block: StoryBlock) => {
    const index = scene.blocks.findIndex((b) => b.id === block.id);
    store().deleteBlock(block.id);
    haptic("warning");
    toast(tr("$0 dihapus", nameOf(block)), {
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
        compactBack
        titleButton={{ onClick: () => setSheet("switch"), label: tr("Scene $0. Ketuk untuk pindah scene", scene.title) }}
        action={
          <>
            {readOnly && <ReadOnlyBadge />}
            {!readOnly && project.characters.length > 0 && (
              <button type="button" onClick={() => setSheet("owner")} aria-haspopup="dialog" className="flex size-11 shrink-0 items-center justify-center rounded-full active:opacity-60">
                <PovAvatar project={project} sceneId={sceneId} size={30} />
                <span className="sr-only">{tr("Ganti pemilik HP")}</span>
              </button>
            )}
            <ModeToggle mode={mode} onChange={setMode} />
          </>
        }
        bar={<StatusBar projectId={projectId} />}
      />
      {mode === "lihat" ? (
        <Suspense fallback={<Loading />}>
          <SceneView project={project} scene={scene} startBlockId={viewFrom} />
        </Suspense>
      ) : (
        <main className={cn("pt-1", TOOLBAR_SPACE)}>
          {scene.blocks.length === 0 ? (
            <EmptyScene onAdd={readOnly ? undefined : () => setSheet("picker")} />
          ) : (
            <>
            {!readOnly && scene.blocks.length > 1 && (
              <div className="flex items-center justify-between pr-2 pl-4">
                <p className="text-caption text-muted-foreground">{ordering ? tr("Tarik pegangan di kanan untuk memindah") : tr("$0 blok", scene.blocks.length)}</p>
                <button
                  type="button"
                  aria-pressed={ordering}
                  onClick={() => setOrdering(!ordering)}
                  className="min-h-11 rounded-lg px-2 text-note font-semibold text-brand active:opacity-60"
                >
                  {ordering ? doneLabel() : tr("Atur urutan")}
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
      <SceneInfoSheet open={sheet === "owner"} onClose={() => setSheet(null)} project={project} scene={scene} atOwner />
      <BlockPicker open={sheet === "picker"} onClose={() => setSheet(null)} onPick={add} />
      <ActionSheet
        open={!!actionsFor}
        onClose={() => setActionsFor(null)}
        title={actionsFor ? nameOf(actionsFor) : ""}
        actions={actionsFor ? blockActions(actionsFor) : []}
      />
      <PromptSheet
        open={follow?.sheet === "label"}
        onClose={() => setFollow(null)}
        title={tr("Ganti label")}
        label={tr("Label blok (opsional)")}
        initial={follow?.block.label ?? ""}
        placeholder={follow ? blockRegistry[follow.block.type].label : undefined}
        optional
        onSubmit={(label) => follow && store().updateBlock(follow.block.id, (b) => void (b.label = label))}
      />
      <ActionSheet
        open={follow?.sheet === "position"}
        onClose={() => setFollow(null)}
        title={tr("Pindah ke posisi…")}
        description={follow ? tr("$0 mengambil tempat blok yang dipilih.", nameOf(follow.block)) : undefined}
        actions={
          follow
            ? scene.blocks
                .map((b, i) => ({ id: b.id, label: `${i + 1}. ${nameOf(b)}`, onSelect: () => moveTo(follow.block, i) }))
                .filter((a) => a.id !== follow.block.id)
            : []
        }
      />
    </div>
  );
}
