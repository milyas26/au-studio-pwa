import { uiCount, tr } from "@/lib/ui-language";
import { useState } from "react";
import { ChevronDown, ChevronRight, Clock, MapPin, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useWorkspaceStore } from "@/stores/workspace-store";
import type { Chapter, Project, Scene } from "@/types/story";
import { navigate } from "~/lib/router";
import { cn } from "~/lib/cn";
import { ActionSheet } from "~/ui/action-sheet";
import { PromptSheet } from "~/ui/prompt-sheet";
import { ConfirmSheet } from "~/ui/confirm-sheet";
import { storyTimeLabel } from "~/lib/format";
import { PovAvatar } from "~/features/scene/pov-avatar";
import { chapterLabel } from "./chapter-label";
import { SceneInfoSheet } from "~/features/scene/scene-info-sheet";

type Target = { kind: "chapter"; chapter: Chapter } | { kind: "scene"; chapter: Chapter; scene: Scene };
type Open = { sheet: "actions" | "rename" | "delete" | "info"; target: Target } | null;

/** Where and when, as small labelled bits under the title. */
function SceneMeta({ scene }: { scene: Scene }) {
  const time = storyTimeLabel(scene.storyTime);
  return (
    <span className="mt-1 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5 text-caption text-muted-foreground">
      {scene.location && (
        <span className="flex min-w-0 items-center gap-1">
          <MapPin aria-hidden className="size-3.5 shrink-0" />
          <span className="truncate">{scene.location}</span>
        </span>
      )}
      {time && (
        <span className="flex items-center gap-1">
          <Clock aria-hidden className="size-3.5 shrink-0" />
          {time}
        </span>
      )}
      <span className="tabular-nums">{uiCount(scene.blocks.length, "blok")}</span>
    </span>
  );
}

function MoreButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className="flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground active:bg-accent">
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
    const sceneId = store().addScene(chapterId);
    if (sceneId) navigate({ name: "scene", projectId: project.id, sceneId });
  };
  const addChapter = () => {
    const chapterId = store().addChapter();
    if (chapterId) toast.success(tr("Bab baru ditambahkan"), { description: tr("Lengkap dengan Scene 1.") });
  };

  const target = open?.target;
  const actions =
    target?.kind === "chapter"
      ? [
          { label: tr("Ganti nama bab"), icon: <Pencil />, onSelect: () => setOpen({ sheet: "rename", target }) },
          ...(project.chapters.length > 1 ? [{ label: tr("Hapus bab"), icon: <Trash2 />, destructive: true, onSelect: () => setOpen({ sheet: "delete", target }) }] : []),
        ]
      : target?.kind === "scene"
        ? [
            { label: tr("Judul & info scene"), icon: <Pencil />, hint: tr("Ringkasan, lokasi, waktu, pemilik HP"), onSelect: () => setOpen({ sheet: "info", target }) },
            ...(target.chapter.scenes.length > 1 ? [{ label: tr("Hapus scene"), icon: <Trash2 />, destructive: true, onSelect: () => setOpen({ sheet: "delete", target }) }] : []),
          ]
        : [];

  return (
    <div className="space-y-5 px-4">
      {project.chapters.map((chapter, ci) => {
        const isFolded = folded.has(chapter.id);
        const listId = `chapter-${chapter.id}`;
        return (
          <section key={chapter.id} aria-labelledby={`${listId}-title`}>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => toggle(chapter.id)}
                aria-expanded={!isFolded}
                aria-controls={listId}
                className="flex min-h-11 min-w-0 flex-1 items-center gap-1.5 rounded-lg px-1 text-left active:opacity-60"
              >
                <ChevronDown aria-hidden className={cn("size-4 shrink-0 text-muted-foreground transition-transform", isFolded && "-rotate-90")} />
                <span id={`${listId}-title`} className="min-w-0 truncate text-caption font-semibold uppercase tracking-wide text-muted-foreground">
                  {chapterLabel(chapter.title, ci + 1)}
                </span>
                <span className="shrink-0 text-caption text-muted-foreground tabular-nums">{uiCount(chapter.scenes.length, "scene")}</span>
              </button>
              {!readOnly && <MoreButton label={tr("Aksi untuk bab $0", chapter.title)} onClick={() => setOpen({ sheet: "actions", target: { kind: "chapter", chapter } })} />}
            </div>
            {!isFolded && (
              <ul id={listId} className="divide-y overflow-hidden rounded-2xl bg-surface shadow-soft">
                {chapter.scenes.map((scene, si) => (
                  <li key={scene.id} className="flex items-stretch">
                    <button
                      type="button"
                      onClick={() => navigate({ name: "scene", projectId: project.id, sceneId: scene.id })}
                      className="flex min-h-16 min-w-0 flex-1 items-center gap-3 py-3 pl-3.5 text-left active:bg-accent"
                    >
                      <PovAvatar project={project} sceneId={scene.id} />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="flex min-w-0 items-baseline gap-1.5">
                          <span className="shrink-0 text-caption font-medium text-muted-foreground tabular-nums">{si + 1}.</span>
                          <span className="truncate text-lead font-medium">{scene.title || tr("Scene tanpa judul")}</span>
                        </span>
                        {scene.summary && <span className="line-clamp-2 text-note leading-snug text-muted-foreground">{scene.summary}</span>}
                        <SceneMeta scene={scene} />
                      </span>
                      {readOnly && <ChevronRight aria-hidden className="mr-3 size-4.5 shrink-0 text-muted-foreground/60" />}
                    </button>
                    {!readOnly && (
                      <span className="flex items-center pr-1.5">
                        <MoreButton label={tr("Aksi untuk $0", scene.title)} onClick={() => setOpen({ sheet: "actions", target: { kind: "scene", chapter, scene } })} />
                      </span>
                    )}
                  </li>
                ))}
                {!readOnly && (
                  <li>
                    <button type="button" onClick={() => addScene(chapter.id)} aria-label={tr("Scene baru di $0", chapterLabel(chapter.title, ci + 1))} className="flex min-h-12 w-full items-center gap-3 pl-3.5 text-left text-lead font-semibold text-brand active:bg-accent">
                      <span aria-hidden className="flex w-10 justify-center">
                        <Plus className="size-5" strokeWidth={2.4} />
                      </span>
                      {tr("Scene baru")}
                    </button>
                  </li>
                )}
              </ul>
            )}
          </section>
        );
      })}
      {!readOnly && (
        <button type="button" onClick={addChapter} className="flex min-h-11 items-center gap-1.5 rounded-lg px-1 text-body font-medium text-muted-foreground active:opacity-60">
          <Plus aria-hidden className="size-4.5" />
          {tr("Bab baru")}
        </button>
      )}

      <ActionSheet
        open={open?.sheet === "actions"}
        onClose={close}
        title={target?.kind === "chapter" ? target.chapter.title : target?.kind === "scene" ? target.scene.title : ""}
        actions={actions}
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
