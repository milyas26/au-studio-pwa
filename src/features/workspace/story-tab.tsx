import { uiCount, tr } from "@/lib/ui-language";
import { useState } from "react";
import { ChevronDown, ChevronRight, Clock, Info, MapPin, MoreHorizontal, Pencil, Plus, Smartphone, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { getCharacter, getScenePov } from "@/stores/selectors";
import type { Chapter, Project, Scene } from "@/types/story";
import { navigate } from "~/lib/router";
import { cn } from "~/lib/cn";
import { ActionSheet } from "~/ui/action-sheet";
import { PromptSheet } from "~/ui/prompt-sheet";
import { AddButton } from "~/ui/toolbar";
import { ConfirmSheet } from "~/ui/confirm-sheet";
import { storyTimeLabel } from "~/lib/format";
import { Avatar } from "~/features/account/avatar";
import { avatarSrc } from "~/features/characters/avatar-src";
import { SceneInfoSheet } from "~/features/scene/scene-info-sheet";

type Target = { kind: "chapter"; chapter: Chapter } | { kind: "scene"; chapter: Chapter; scene: Scene };
type Open = { sheet: "actions" | "rename" | "delete" | "info"; target: Target } | null;

/** "Bab 2 · Hujan". A title that already starts with "Bab 2" is shown as it is (no "Bab 2 · Bab 2 · Hujan"). */
const chapterLabel = (title: string, n: number) => {
  const t = title.trim();
  if (!t) return tr("Bab $0", n);
  return /^bab\s*\d+\b/i.test(t) ? t : tr("Bab $0 · $1", n, t);
};

/** Where and when, as small labelled bits under the title. */
function SceneMeta({ scene }: { scene: Scene }) {
  const time = storyTimeLabel(scene.storyTime);
  return (
    <span className="mt-1 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5 text-[12px] text-muted-foreground">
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

/** Whose phone the scene shows, as their picture with a small phone badge. Faded when it follows an earlier scene. */
function PovAvatar({ project, scene }: { project: Project; scene: Scene }) {
  const pov = getScenePov(project, scene.id);
  const c = getCharacter(project, pov.id);
  if (!c) {
    return (
      <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground">
        <Smartphone className="size-4.5" />
      </span>
    );
  }
  const name = c.displayName || c.name;
  return (
    <span className="relative shrink-0" title={tr("HP $0$1", name, pov.inherited ? " " + tr("(ikut scene sebelumnya)") : "")}>
      <Avatar name={name} src={avatarSrc(project, c)} color={c.color} size={40} className={cn(pov.inherited && "opacity-55")} />
      <span aria-hidden className="absolute -right-0.5 -bottom-0.5 flex size-[18px] items-center justify-center rounded-full bg-surface ring-2 ring-surface">
        <Smartphone className="size-3 text-muted-foreground" />
      </span>
      <span className="sr-only">{tr("Sudut pandang: $0$1.", name, pov.inherited ? tr(", ikut scene sebelumnya") : "")}</span>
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
          { label: tr("Tambah scene"), icon: <Plus />, onSelect: () => addScene(target.chapter.id) },
          { label: tr("Ganti nama bab"), icon: <Pencil />, onSelect: () => setOpen({ sheet: "rename", target }) },
          ...(project.chapters.length > 1 ? [{ label: tr("Hapus bab"), icon: <Trash2 />, destructive: true, onSelect: () => setOpen({ sheet: "delete", target }) }] : []),
        ]
      : target?.kind === "scene"
        ? [
            { label: tr("Info scene"), icon: <Info />, hint: tr("Judul, ringkasan, lokasi, waktu, sudut pandang"), onSelect: () => setOpen({ sheet: "info", target }) },
            { label: tr("Ganti nama scene"), icon: <Pencil />, onSelect: () => setOpen({ sheet: "rename", target }) },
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
                <span id={`${listId}-title`} className="min-w-0 truncate text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {chapterLabel(chapter.title, ci + 1)}
                </span>
                <span className="shrink-0 text-[12px] text-muted-foreground/70 tabular-nums">{uiCount(chapter.scenes.length, "scene")}</span>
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
                      <PovAvatar project={project} scene={scene} />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="flex min-w-0 items-baseline gap-1.5">
                          <span className="shrink-0 text-[12px] font-medium text-muted-foreground tabular-nums">{si + 1}.</span>
                          <span className="truncate text-[15px] font-medium">{scene.title || tr("Scene tanpa judul")}</span>
                        </span>
                        {scene.summary && <span className="line-clamp-2 text-[13px] leading-snug text-muted-foreground">{scene.summary}</span>}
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
              </ul>
            )}
          </section>
        );
      })}
      {!readOnly && (
        <div className="px-4">
          <AddButton onClick={addChapter}>{tr("Bab baru")}</AddButton>
        </div>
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
        title={target?.kind === "chapter" ? tr("Ganti nama bab") : tr("Ganti nama scene")}
        label={tr("Nama")}
        initial={target?.kind === "chapter" ? target.chapter.title : target?.kind === "scene" ? target.scene.title : ""}
        onSubmit={(title) => {
          if (target?.kind === "chapter") store().updateChapter(target.chapter.id, (c) => void (c.title = title));
          if (target?.kind === "scene") store().updateScene(target.scene.id, (s) => void (s.title = title));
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
