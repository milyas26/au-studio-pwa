import { uiCount, tr } from "@/lib/ui-language";
import { Check, Plus } from "lucide-react";
import { useWorkspaceStore } from "@/stores/workspace-store";
import type { Project } from "@/types/story";
import { navigate, whenSettled } from "~/lib/router";
import { cn } from "~/lib/cn";
import { Sheet } from "~/ui/sheet";
import { chapterLabel } from "~/features/workspace/chapter-label";
import { leaveThen } from "~/features/drafts/drafts";

/**
 * Tap the scene's title (Lite 11): every chapter and scene, the current one ticked, and a new
 * scene in this chapter. Picking another scene replaces the page, so Kembali still leaves to the
 * workspace. Whose phone the scene shows is set in Info scene.
 */
export function SceneSwitcher({ open, onClose, project, sceneId, readOnly }: { open: boolean; onClose: () => void; project: Project; sceneId: string; readOnly: boolean }) {
  const chapter = project.chapters.find((c) => c.scenes.some((s) => s.id === sceneId));

  const go = (id: string) => {
    onClose();
    // Another scene: unsaved edits ask first (as the studio does), once the switcher has closed.
    if (id !== sceneId) setTimeout(() => whenSettled(() => leaveThen(() => navigate({ name: "scene", projectId: project.id, sceneId: id }, { replace: true }), project.id)), 0);
  };
  const addScene = () => {
    if (!chapter) return;
    const id = useWorkspaceStore.getState().addScene(chapter.id);
    if (id) go(id);
  };

  return (
    <Sheet open={open} onClose={onClose} title={tr("Pindah scene")} className="max-h-[85%]">
      {project.chapters.map((ch, ci) => (
        <section key={ch.id} aria-labelledby={`sw-${ch.id}`} className="mb-4">
          <h3 id={`sw-${ch.id}`} className="pb-1 text-caption font-medium uppercase tracking-wide text-muted-foreground">
            {chapterLabel(ch.title, ci + 1)}
          </h3>
          <ul className="divide-y overflow-hidden rounded-2xl border bg-surface">
            {ch.scenes.map((s) => {
              const current = s.id === sceneId;
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => go(s.id)}
                    aria-current={current ? "page" : undefined}
                    className="flex min-h-11 w-full items-center gap-3 px-4 py-2.5 text-left active:bg-accent"
                  >
                    <span className="min-w-0 flex-1">
                      <span className={cn("block truncate text-body", current && "font-semibold text-brand")}>{s.title || tr("Scene tanpa judul")}</span>
                      <span className="block text-caption text-muted-foreground">{uiCount(s.blocks.length, "blok")}</span>
                    </span>
                    {current && <Check aria-hidden className="size-5 text-brand" />}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {!readOnly && chapter && (
        <button type="button" onClick={addScene} className="flex min-h-11 w-full items-center gap-2 rounded-xl px-1 text-body font-medium text-brand active:opacity-60">
          <Plus aria-hidden className="size-5" />
          {tr("Scene baru di $0", chapterLabel(chapter.title, project.chapters.indexOf(chapter) + 1))}
        </button>
      )}
    </Sheet>
  );
}
