import { useState } from "react";
import { ChevronDown, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useWorkspaceStore } from "@/stores/workspace-store";
import type { Chapter, Project, Scene } from "@/types/story";
import { navigate } from "~/lib/router";
import { cn } from "~/lib/cn";
import { Button } from "~/ui/button";
import { ActionSheet } from "~/ui/action-sheet";
import { PromptSheet } from "~/ui/prompt-sheet";
import { ConfirmSheet } from "~/ui/confirm-sheet";

type Target = { kind: "chapter"; chapter: Chapter } | { kind: "scene"; chapter: Chapter; scene: Scene };
type Open = { sheet: "actions" | "rename" | "delete"; target: Target } | null;

/** "Bab 2 · Hujan" — or just "Bab 2" when that is the title already. */
const chapterLabel = (title: string, n: number) => (/^bab\s*\d+$/i.test(title.trim()) || !title.trim() ? `Bab ${n}` : `Bab ${n} · ${title}`);

const sceneLine = (scene: Scene) => [`${scene.blocks.length} blok`, scene.location].filter(Boolean).join(" · ");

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
    if (chapterId) toast.success("Bab baru ditambahkan", { description: "Lengkap dengan Scene 1." });
  };

  const target = open?.target;
  const actions =
    target?.kind === "chapter"
      ? [
          { label: "Tambah scene", icon: <Plus />, onSelect: () => addScene(target.chapter.id) },
          { label: "Ganti nama bab", icon: <Pencil />, onSelect: () => setOpen({ sheet: "rename", target }) },
          ...(project.chapters.length > 1 ? [{ label: "Hapus bab", icon: <Trash2 />, destructive: true, onSelect: () => setOpen({ sheet: "delete", target }) }] : []),
        ]
      : target?.kind === "scene"
        ? [
            { label: "Ganti nama scene", icon: <Pencil />, onSelect: () => setOpen({ sheet: "rename", target }) },
            ...(target.chapter.scenes.length > 1 ? [{ label: "Hapus scene", icon: <Trash2 />, destructive: true, onSelect: () => setOpen({ sheet: "delete", target }) }] : []),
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
                <span id={`${listId}-title`} className="truncate text-[13px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {chapterLabel(chapter.title, ci + 1)}
                </span>
              </button>
              {!readOnly && <MoreButton label={`Aksi untuk bab ${chapter.title}`} onClick={() => setOpen({ sheet: "actions", target: { kind: "chapter", chapter } })} />}
            </div>
            {!isFolded && (
              <ul id={listId} className="divide-y overflow-hidden rounded-2xl bg-surface shadow-soft">
                {chapter.scenes.map((scene) => (
                  <li key={scene.id} className="flex items-center">
                    <button
                      type="button"
                      onClick={() => navigate({ name: "scene", projectId: project.id, sceneId: scene.id })}
                      className="flex min-h-14 min-w-0 flex-1 flex-col justify-center px-4 py-2.5 text-left active:bg-accent"
                    >
                      <span className="truncate text-[16px]">{scene.title || "Scene tanpa judul"}</span>
                      <span className="truncate text-[14px] text-muted-foreground">{sceneLine(scene)}</span>
                    </button>
                    {!readOnly && (
                      <span className="pr-1.5">
                        <MoreButton label={`Aksi untuk ${scene.title}`} onClick={() => setOpen({ sheet: "actions", target: { kind: "scene", chapter, scene } })} />
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
      {!readOnly && (
        <Button variant="secondary" size="lg" onClick={addChapter}>
          <Plus aria-hidden className="size-5" />
          Bab baru
        </Button>
      )}

      <ActionSheet
        open={open?.sheet === "actions"}
        onClose={close}
        title={target?.kind === "chapter" ? target.chapter.title : target?.kind === "scene" ? target.scene.title : ""}
        actions={actions}
      />
      <PromptSheet
        open={open?.sheet === "rename"}
        onClose={close}
        title={target?.kind === "chapter" ? "Ganti nama bab" : "Ganti nama scene"}
        label="Nama"
        initial={target?.kind === "chapter" ? target.chapter.title : target?.kind === "scene" ? target.scene.title : ""}
        onSubmit={(title) => {
          if (target?.kind === "chapter") store().updateChapter(target.chapter.id, (c) => void (c.title = title));
          if (target?.kind === "scene") store().updateScene(target.scene.id, (s) => void (s.title = title));
        }}
      />
      <ConfirmSheet
        open={open?.sheet === "delete"}
        onClose={close}
        title={target?.kind === "chapter" ? `Hapus ${target.chapter.title}?` : `Hapus ${target?.kind === "scene" ? target.scene.title : ""}?`}
        description={
          target?.kind === "chapter"
            ? `Semua scene dan blok di bab ini ikut terhapus (${target.chapter.scenes.length} scene).`
            : `Semua blok di scene ini ikut terhapus (${target?.kind === "scene" ? target.scene.blocks.length : 0} blok).`
        }
        confirmLabel={target?.kind === "chapter" ? "Hapus bab" : "Hapus scene"}
        onConfirm={() => {
          if (target?.kind === "chapter") store().deleteChapter(target.chapter.id);
          if (target?.kind === "scene") store().deleteScene(target.scene.id);
          close();
          toast("Dihapus");
        }}
      />
    </div>
  );
}
