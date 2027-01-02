import { uiCount, tr } from "@/lib/ui-language";
import { useState } from "react";
import { ArrowDown, ArrowUp, BookPlus, ChevronDown, ChevronRight, Copy, FolderInput, Info, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { getCharacter, getScenePov } from "@/stores/selectors";
import { useWorkspaceStore } from "@/stores/workspace-store";
import type { Chapter, Project, Scene } from "@/types/story";
import { navigate } from "~/lib/router";
import { cn } from "~/lib/cn";
import { haptic } from "~/platform";
import { ActionSheet } from "~/ui/action-sheet";
import { Button } from "~/ui/button";
import { EmptyPlace } from "~/ui/empty-place";
import { PromptSheet } from "~/ui/prompt-sheet";
import { ConfirmSheet } from "~/ui/confirm-sheet";
import { PovAvatar } from "~/features/scene/pov-avatar";
import { chapterLabel } from "./chapter-label";
import { lastSceneId } from "./last-scene";
import { findScene } from "./use-workspace";
import { SceneInfoSheet } from "~/features/scene/scene-info-sheet";

type Target = { kind: "chapter"; chapter: Chapter } | { kind: "scene"; chapter: Chapter; scene: Scene };
type Open = { sheet: "actions" | "rename" | "delete" | "info" | "chapter"; target: Target } | null;

/** The one line under a scene's title: its summary, else where it happens, else how much is in it. */
const about = (scene: Scene) => scene.summary || scene.location || uiCount(scene.blocks.length, "blok");

/** Back to the scene opened last on this phone. Not there until one has been. */
function ContinueCard({ project }: { project: Project }) {
  const found = findScene(project, lastSceneId(project.id) ?? "");
  if (!found) return null;
  const { scene } = found;
  const owner = getCharacter(project, getScenePov(project, scene.id).id);
  const wallpaper = owner?.device?.lockWallpaperAssetId ?? owner?.device?.homeWallpaperAssetId ?? project.settings.wallpaperAssetId;
  const picture = project.assets.find((a) => a.id === wallpaper)?.src;
  const blocks = uiCount(scene.blocks.length, "blok");
  return (
    <button
      type="button"
      onClick={() => navigate({ name: "scene", projectId: project.id, sceneId: scene.id })}
      className="mx-4 flex min-h-22 w-[calc(100%-32px)] items-center gap-3.5 overflow-hidden rounded-xl bg-brand-soft pr-3 pl-3.5 text-left active:brightness-97"
    >
      {/* The top of the owner's phone, with their wallpaper. */}
      <span aria-hidden className="flex w-13 shrink-0 self-stretch pt-3">
        <span className="relative w-full overflow-hidden rounded-t-[10px] border-[2.5px] border-b-0 border-foreground bg-surface">
          {picture && <img src={picture} alt="" className="absolute inset-0 size-full object-cover" />}
          <span className="absolute top-1 left-1/2 h-1.5 w-4 -translate-x-1/2 rounded-full bg-foreground" />
        </span>
      </span>
      <span className="flex min-w-0 flex-1 flex-col py-2.5">
        <span className="text-body font-semibold text-brand">{tr("Lanjutkan")}</span>
        <span className="truncate text-title font-bold">{scene.title || tr("Scene tanpa judul")}</span>
        <span className="truncate text-body text-muted-foreground">{owner ? `${tr("HP $0$1", owner.displayName || owner.name, "")}, ${blocks}` : blocks}</span>
      </span>
      <ChevronRight aria-hidden className="size-5 shrink-0 text-brand" strokeWidth={2.2} />
    </button>
  );
}

/** At the end of a chapter: an empty place in its list of scenes. */
function AddScene({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className="flex min-h-16 w-full items-center gap-3 px-4 text-left text-lead font-medium text-brand active:bg-accent">
      <EmptyPlace />
      {tr("Scene baru")}
    </button>
  );
}

function MoreButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className="flex size-11 shrink-0 items-center justify-center rounded-full text-control active:bg-accent">
      <MoreHorizontal aria-hidden className="size-5" />
    </button>
  );
}

/** Tab Cerita: chapters (folding) and their scenes. A scene opens its own screen. */
export function StoryTab({ project, readOnly }: { project: Project; readOnly: boolean }) {
  const [folded, setFolded] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<Open>(null);
  const store = useWorkspaceStore.getState;
  const close = () => setOpen(null);

  const toggle = (id: string) =>
    setFolded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const addScene = (chapterId: string) => {
    // Shown in the list, not opened: writers got lost when it opened by itself.
    if (store().addScene(chapterId)) toast.success(tr("Scene baru ditambahkan"), { description: tr("Ketuk scene-nya untuk mulai menulis.") });
  };
  const addChapter = () => {
    const chapterId = store().addChapter();
    if (chapterId) toast.success(tr("Bab baru ditambahkan"), { description: tr("Ketuk Scene 1 di dalamnya untuk mulai menulis.") });
  };

  const movedTo = (title: string, index: number) => {
    haptic("light");
    toast(tr("$0 pindah ke posisi $1", title, index + 1), { id: "lite-moved" });
  };
  const moveChapter = (chapter: Chapter, to: number) => {
    store().moveChapter(project.chapters.indexOf(chapter), to);
    movedTo(chapter.title || tr("Bab"), to);
  };
  const moveScene = (chapter: Chapter, scene: Scene, to: number) => {
    store().moveScene(scene.id, chapter.id, to);
    movedTo(scene.title || tr("Scene tanpa judul"), to);
  };
  const sceneCount = () => store().projects[project.id]?.chapters.reduce((n, c) => n + c.scenes.length, 0);
  const duplicateScene = (scene: Scene) => {
    const before = sceneCount();
    store().duplicateScene(scene.id);
    // Nothing copied: past a limit, and its own sheet or page says so.
    if (sceneCount() === before) return;
    haptic("light");
    toast.success(tr("Scene diduplikat"));
  };

  const target = open?.target;
  const chapterAt = target ? project.chapters.findIndex((c) => c.id === target.chapter.id) : -1;
  const sceneAt = target?.kind === "scene" ? target.chapter.scenes.findIndex((s) => s.id === target.scene.id) : -1;
  const actions =
    target?.kind === "chapter"
      ? [
          { label: tr("Ganti nama bab"), icon: <Pencil />, onSelect: () => setOpen({ sheet: "rename", target }) },
          ...(chapterAt > 0 ? [{ label: tr("Naikkan bab"), icon: <ArrowUp />, onSelect: () => moveChapter(target.chapter, chapterAt - 1) }] : []),
          ...(chapterAt < project.chapters.length - 1 ? [{ label: tr("Turunkan bab"), icon: <ArrowDown />, onSelect: () => moveChapter(target.chapter, chapterAt + 1) }] : []),
          ...(project.chapters.length > 1 ? [{ label: tr("Hapus bab"), icon: <Trash2 />, destructive: true, onSelect: () => setOpen({ sheet: "delete", target }) }] : []),
        ]
      : target?.kind === "scene"
        ? [
            { label: tr("Judul & info scene"), icon: <Info />, hint: tr("Ringkasan, lokasi, waktu, cuaca, pemilik HP"), onSelect: () => setOpen({ sheet: "info", target }) },
            { label: tr("Duplikat scene"), icon: <Copy />, onSelect: () => duplicateScene(target.scene) },
            ...(sceneAt > 0 ? [{ label: tr("Pindah ke atas"), icon: <ArrowUp />, onSelect: () => moveScene(target.chapter, target.scene, sceneAt - 1) }] : []),
            ...(sceneAt < target.chapter.scenes.length - 1 ? [{ label: tr("Pindah ke bawah"), icon: <ArrowDown />, onSelect: () => moveScene(target.chapter, target.scene, sceneAt + 1) }] : []),
            ...(project.chapters.length > 1 ? [{ label: tr("Pindah ke bab lain…"), icon: <FolderInput />, onSelect: () => setOpen({ sheet: "chapter", target }) }] : []),
            ...(target.chapter.scenes.length > 1 ? [{ label: tr("Hapus scene"), icon: <Trash2 />, destructive: true, onSelect: () => setOpen({ sheet: "delete", target }) }] : []),
          ]
        : [];

  return (
    <div className="pt-1">
      <ContinueCard project={project} />
      {project.chapters.map((chapter, ci) => {
        const isFolded = folded.has(chapter.id);
        const listId = `chapter-${chapter.id}`;
        return (
          <section key={chapter.id} aria-labelledby={`${listId}-title`} className="pt-5">
            <h2 className="flex items-center pr-1.5 pl-2">
              <button
                type="button"
                onClick={() => toggle(chapter.id)}
                aria-expanded={!isFolded}
                aria-controls={isFolded ? undefined : listId}
                className="flex min-h-11 min-w-0 flex-1 items-center gap-1.5 rounded-lg px-1 text-left active:opacity-60"
              >
                <ChevronDown aria-hidden className={cn("size-5 shrink-0 text-muted-foreground transition-transform", isFolded && "-rotate-90")} />
                <span id={`${listId}-title`} className="line-clamp-2 min-w-0 flex-1 text-title font-bold leading-snug">
                  {chapterLabel(chapter.title, ci + 1)}
                </span>
                {isFolded && <span className="shrink-0 pr-1 text-body text-muted-foreground tabular-nums">{uiCount(chapter.scenes.length, "scene")}</span>}
              </button>
              {!readOnly && <MoreButton label={tr("Aksi untuk bab $0", chapter.title)} onClick={() => setOpen({ sheet: "actions", target: { kind: "chapter", chapter } })} />}
            </h2>
            {!isFolded && (
              <ul id={listId}>
                {chapter.scenes.map((scene) => (
                  <li key={scene.id} className="flex items-stretch">
                    <button
                      type="button"
                      onClick={() => navigate({ name: "scene", projectId: project.id, sceneId: scene.id })}
                      className={cn("flex min-h-18 min-w-0 flex-1 items-center gap-3 py-3 pl-4 text-left active:bg-accent", readOnly && "pr-3")}
                    >
                      <PovAvatar project={project} sceneId={scene.id} size={44} plain />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-lead font-semibold">{scene.title || tr("Scene tanpa judul")}</span>
                        <span className="truncate text-body text-muted-foreground">{about(scene)}</span>
                      </span>
                      {readOnly && <ChevronRight aria-hidden className="size-5 shrink-0 text-control" />}
                    </button>
                    {!readOnly && (
                      <span className="flex items-center pr-1.5 pl-1">
                        <MoreButton label={tr("Aksi untuk $0", scene.title)} onClick={() => setOpen({ sheet: "actions", target: { kind: "scene", chapter, scene } })} />
                      </span>
                    )}
                  </li>
                ))}
                {chapter.scenes.length === 0 && (
                  <li className="px-4 pt-1 pb-3 pl-10 text-body text-muted-foreground">
                    {readOnly ? tr("Bab ini belum punya scene.") : tr("Bab ini belum punya scene. Tambahkan scene pertama, atau pindahkan dari bab lain.")}
                  </li>
                )}
                {!readOnly && (
                  <li>
                    <AddScene onClick={() => addScene(chapter.id)} label={tr("Scene baru di $0", chapterLabel(chapter.title, ci + 1))} />
                  </li>
                )}
              </ul>
            )}
          </section>
        );
      })}
      {/* Apart from the last chapter and drawn as a button: a chapter is not one more scene. */}
      {!readOnly && (
        <div className="mx-4 mt-6 border-t pt-4">
          <Button size="lg" variant="neutral" onClick={addChapter} className="min-h-12">
            <BookPlus aria-hidden className="size-5" />
            {tr("Bab baru")}
          </Button>
        </div>
      )}

      <ActionSheet
        open={open?.sheet === "actions"}
        onClose={close}
        title={target?.kind === "chapter" ? target.chapter.title : target?.kind === "scene" ? target.scene.title : ""}
        actions={actions}
      />
      <ActionSheet
        open={open?.sheet === "chapter"}
        onClose={close}
        title={tr("Pindah ke bab")}
        description={target?.kind === "scene" ? target.scene.title : undefined}
        actions={
          target?.kind === "scene"
            ? project.chapters
                .map((c, i) => ({ id: c.id, label: chapterLabel(c.title, i + 1), hint: uiCount(c.scenes.length, "scene"), count: c.scenes.length }))
                .filter((c) => c.id !== target.chapter.id)
                .map((c) => ({
                  ...c,
                  onSelect: () => {
                    store().moveScene(target.scene.id, c.id, c.count);
                    haptic("light");
                    toast(tr("$0 pindah ke $1", target.scene.title || tr("Scene tanpa judul"), c.label), { id: "lite-moved" });
                  },
                }))
            : []
        }
      />
      <SceneInfoSheet open={open?.sheet === "info"} onClose={close} project={project} scene={target?.kind === "scene" ? target.scene : undefined} />
      <PromptSheet
        open={open?.sheet === "rename"}
        onClose={close}
        title={tr("Ganti nama bab")}
        label={tr("Nama")}
        initial={target?.kind === "chapter" ? target.chapter.title : ""}
        onSubmit={(title) => {
          if (target?.kind === "chapter") store().updateChapter(target.chapter.id, (c) => void (c.title = title));
        }}
      />
      <ConfirmSheet
        open={open?.sheet === "delete"}
        onClose={close}
        title={target?.kind === "chapter" ? tr("Hapus $0?", target.chapter.title) : tr("Hapus $0?", target?.kind === "scene" ? target.scene.title : "")}
        description={
          target?.kind === "chapter"
            ? tr("Semua scene dan blok di bab ini ikut terhapus ($0 scene).", target.chapter.scenes.length)
            : tr("Semua blok di scene ini ikut terhapus ($0 blok).", target?.kind === "scene" ? target.scene.blocks.length : 0)
        }
        confirmLabel={target?.kind === "chapter" ? tr("Hapus bab") : tr("Hapus scene")}
        onConfirm={() => {
          if (target?.kind === "chapter") store().deleteChapter(target.chapter.id);
          if (target?.kind === "scene") store().deleteScene(target.scene.id);
          close();
          toast(tr("Dihapus"));
        }}
      />
    </div>
  );
}
