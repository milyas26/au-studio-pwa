import { doneLabel, tr, uiCount } from "@/lib/ui-language";
import { useEffect, useState } from "react";
import { ArrowDownUp, Copy, Eye, EyeOff, Info, MoreHorizontal, Plus, Tag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { getCharacter, getScenePov } from "@/stores/selectors";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { useUnsaved } from "@/features/drafts/unsaved";
import type { StoryBlock, StoryBlockType } from "@/types/story";
import { blockRegistry } from "@/features/content-blocks/registry";
import { navigate, openLayer } from "~/lib/router";
import { haptic } from "~/platform";
import { TopBar } from "~/ui/top-bar";
import { lazyWhenOpen } from "~/ui/lazy-when-open";
import { BottomBar } from "~/ui/toolbar";
import { Button } from "~/ui/button";
import { PartNotFound, WorkspaceNotFound } from "~/ui/not-found";
import { ActionSheet } from "~/ui/action-sheet";
import { PromptSheet } from "~/ui/prompt-sheet";
import { useGuestGate } from "@/features/account/guest-gate";
import { findScene, useWorkspace } from "~/features/workspace/use-workspace";
import { chapterLabel } from "~/features/workspace/chapter-label";
import { noteScene } from "~/features/workspace/last-scene";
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
import { useSyncLabel } from "~/features/sync/sync-status";
import { saveWorkspace } from "~/features/drafts/drafts";

// The phone (simulator apps) loads only when a block needs it.
const PreviewSheet = lazyWhenOpen(() => import("~/features/view/preview-sheet").then((m) => m.default));

/** A scene: its blocks. A block's picture is behind the eye in its editor (Pratinjau). */
export function SceneScreen({ projectId, sceneId }: { projectId: string; sceneId: string }) {
  const { project, readOnly } = useWorkspace(projectId);
  const found = findScene(project, sceneId);
  const [sheet, setSheet] = useState<"switch" | "picker" | "owner" | "info" | "actions" | null>(null);
  const [actionsFor, setActionsFor] = useState<StoryBlock | null>(null);
  /** From that menu: another sheet about the same block. */
  const [follow, setFollow] = useState<{ sheet: "label" | "position"; block: StoryBlock } | null>(null);
  /** A block only the studio can edit: its picture opens instead. */
  const [preview, setPreview] = useState<StoryBlock | null>(null);
  const [ordering, setOrdering] = useState(false);

  const sceneExists = !!found;
  useEffect(() => {
    if (sceneExists) noteScene(projectId, sceneId);
  }, [sceneExists, projectId, sceneId]);

  // Kembali (the phone's own too) leaves Atur urutan, not the scene.
  useEffect(() => (ordering ? openLayer(() => setOrdering(false)) : undefined), [ordering]);

  const { any: unsaved } = useUnsaved(projectId);
  const sync = useSyncLabel(projectId)?.status;

  if (!project) return <WorkspaceNotFound />;
  if (!found) return <PartNotFound what="Scene" project={project} to={{ name: "workspace", projectId, tab: "cerita" }} action={tr("Buka workspace")} />;
  const { scene } = found;
  const chapterAt = project.chapters.findIndex((c) => c.scenes.some((s) => s.id === sceneId));
  const owner = getCharacter(project, getScenePov(project, sceneId).id);
  // These have their own way out, in the row over the bar: saving again is not it.
  const blocked = sync === "conflict" || sync === "signed-out" || sync === "error";
  const saveHere = unsaved && !blocked && !readOnly;
  const store = useWorkspaceStore.getState;

  const open = (block: StoryBlock, supported: boolean) => {
    if (!supported) return setPreview(block);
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
    toast(hidden ? tr("$0 disembunyikan dari simulator", nameOf(block)) : tr("$0 tampil lagi di simulator", nameOf(block)), { id: "lite-hidden" });
  };

  const duplicateScene = () => {
    const scenes = () => store().projects[projectId]?.chapters.reduce((n, c) => n + c.scenes.length, 0);
    const before = scenes();
    store().duplicateScene(sceneId);
    // Nothing copied: past a limit, and its own sheet or page says so.
    if (scenes() === before) return;
    haptic("light");
    toast.success(tr("Scene diduplikat"));
  };

  /** The "…" menu of a block. Opening it is a tap on its row. */
  const blockActions = (block: StoryBlock) => {
    return [
      { label: tr("Ganti nama blok"), icon: <Tag />, onSelect: () => setFollow({ sheet: "label", block }) },
      ...(scene.blocks.length > 1 ? [{ label: tr("Atur urutan"), icon: <ArrowDownUp />, onSelect: () => setOrdering(true) }] : []),
      { label: tr("Duplikat"), icon: <Copy />, onSelect: () => duplicate(block) },
      block.hidden
        ? { label: tr("Tampilkan di simulator"), icon: <Eye />, onSelect: () => setHidden(block, false) }
        : { label: tr("Sembunyikan dari simulator"), icon: <EyeOff />, onSelect: () => setHidden(block, true) },
      { label: tr("Hapus blok"), icon: <Trash2 />, destructive: true, onSelect: () => remove(block) },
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

  const title = scene.title || tr("Scene tanpa judul");
  const count = scene.blocks.length ? uiCount(scene.blocks.length, "blok") : tr("belum ada blok");
  return (
    <div className="flex min-h-dvh flex-col">
      {ordering ? (
        <TopBar
          large
          title={tr("Atur urutan")}
          back={title}
          onBack={() => setOrdering(false)}
          action={
            <button type="button" onClick={() => setOrdering(false)} className="min-h-11 rounded-lg px-2.5 text-lead font-semibold text-brand active:opacity-60">
              {doneLabel()}
            </button>
          }
        />
      ) : (
        <TopBar
          large
          title={title}
          subtitle={owner ? `${tr("HP $0$1", owner.displayName || owner.name, "")}, ${count}` : count}
          titleButton={{ onClick: () => setSheet("switch"), label: tr("Scene $0. Ketuk untuk pindah scene", scene.title) }}
          back={project.title}
          action={
            readOnly ? (
              <ReadOnlyBadge />
            ) : (
              <>
                {project.characters.length > 0 && (
                  <button type="button" onClick={() => setSheet("owner")} aria-haspopup="dialog" className="flex size-11 shrink-0 items-center justify-center rounded-full active:opacity-60">
                    <PovAvatar project={project} sceneId={sceneId} size={36} plain />
                    <span className="sr-only">{tr("Ganti pemilik HP")}</span>
                  </button>
                )}
                <button type="button" onClick={() => setSheet("actions")} aria-label={tr("Aksi untuk $0", scene.title)} aria-haspopup="dialog" className="flex size-11 shrink-0 items-center justify-center rounded-full active:bg-accent">
                  <MoreHorizontal aria-hidden className="size-6" />
                </button>
              </>
            )
          }
        />
      )}
      {ordering ? (
        <main className="flex-1">
          <p className="px-4 pt-1 pb-2 text-body text-muted-foreground">{tr("Tarik pegangannya, atau ketuk blok untuk memilih posisi.")}</p>
          <ReorderList project={project} blocks={scene.blocks} onMove={(from, to) => store().moveBlock(sceneId, from, to)} onPick={(block) => setFollow({ sheet: "position", block })} />
        </main>
      ) : (
        <>
          <main className="flex-1 pt-1 pb-4">
            {scene.blocks.length === 0 ? (
              <EmptyScene />
            ) : (
              <ul aria-label={tr("Blok di $0", scene.title)}>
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
          </main>
          <div className="sticky bottom-0 z-20">
            {/* Unsaved edits are Simpan in the bar itself. */}
            <StatusBar projectId={projectId} editor dock={readOnly ? "last" : "over-tabs"} />
            {!readOnly && (
              <BottomBar>
                <Button size="bar" variant={saveHere || blocked ? "neutral" : "primary"} data-haptic="light" onClick={() => setSheet("picker")}>
                  <Plus aria-hidden strokeWidth={2.2} />
                  {tr("Tambah blok")}
                </Button>
                {saveHere && (
                  <Button size="bar" onClick={() => saveWorkspace(projectId)} disabled={sync === "saving"}>
                    {tr("Simpan")}
                  </Button>
                )}
              </BottomBar>
            )}
          </div>
        </>
      )}
      <SceneSwitcher open={sheet === "switch"} onClose={() => setSheet(null)} project={project} sceneId={sceneId} readOnly={readOnly} />
      <SceneInfoSheet open={sheet === "owner" || sheet === "info"} onClose={() => setSheet(null)} project={project} scene={scene} atOwner={sheet === "owner"} />
      <ActionSheet
        open={sheet === "actions"}
        onClose={() => setSheet(null)}
        title={title}
        description={chapterLabel(project.chapters[chapterAt].title, chapterAt + 1)}
        actions={[
          { label: tr("Judul, waktu, dan pemilik HP"), icon: <Info />, onSelect: () => setSheet("info") },
          ...(scene.blocks.length > 1
            ? [{ label: tr("Atur urutan blok"), icon: <ArrowDownUp />, onSelect: () => setOrdering(true) }]
            : []),
          { label: tr("Duplikat scene"), icon: <Copy />, onSelect: duplicateScene },
        ]}
      />
      {preview && <PreviewSheet open onClose={() => setPreview(null)} project={project} scene={scene} block={preview} />}
      <BlockPicker open={sheet === "picker"} onClose={() => setSheet(null)} onPick={add} />
      <ActionSheet
        open={!!actionsFor}
        onClose={() => setActionsFor(null)}
        title={actionsFor ? nameOf(actionsFor) : ""}
        description={actionsFor ? tr("Blok $0 dari $1", indexOf(actionsFor) + 1, scene.blocks.length) : undefined}
        actions={actionsFor ? blockActions(actionsFor) : []}
      />
      <PromptSheet
        open={follow?.sheet === "label"}
        onClose={() => setFollow(null)}
        title={tr("Ganti nama blok")}
        label={tr("Nama blok (opsional)")}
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
