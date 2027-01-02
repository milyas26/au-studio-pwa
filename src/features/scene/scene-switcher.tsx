import { tr } from "@/lib/ui-language";
import { useEffect, useRef } from "react";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { useWorkspaceStore } from "@/stores/workspace-store";
import type { Project } from "@/types/story";
import { navigate, whenSettled } from "~/lib/router";
import { cn } from "~/lib/cn";
import { EmptyPlace } from "~/ui/empty-place";
import { Sheet } from "~/ui/sheet";
import { chapterLabel } from "~/features/workspace/chapter-label";
import { findScene } from "~/features/workspace/use-workspace";
import { PovAvatar } from "./pov-avatar";
import { leaveThen } from "~/features/drafts/drafts";

/**
 * Tap the scene's title (Lite 11): every chapter and scene with whose phone it is on, the current
 * one marked, and a new scene at the end of this chapter (added to the list, not opened). Picking another scene replaces the page, so Kembali still leaves to the
 * workspace. Whose phone the scene shows is set in Info scene.
 */
export function SceneSwitcher({ open, onClose, project, sceneId, readOnly }: { open: boolean; onClose: () => void; project: Project; sceneId: string; readOnly: boolean }) {
  const chapter = project.chapters.find((c) => c.scenes.some((s) => s.id === sceneId));

  const show = (id: string) => navigate({ name: "scene", projectId: project.id, sceneId: id }, { replace: true });
  const go = (id: string) => {
    onClose();
    if (id === sceneId) return;
    // Another scene: unsaved edits ask first (as the studio does), once the switcher has closed.
    // Not for a scene never saved yet: Buang perubahan would delete the very scene being opened.
    const saved = useWorkspaceStore.getState().saved[project.id];
    const isNew = !!saved && !findScene(saved, id);
    setTimeout(() => whenSettled(() => (isNew ? show(id) : leaveThen(() => show(id), project.id))), 0);
  };
  const addScene = () => {
    if (chapter && useWorkspaceStore.getState().addScene(chapter.id)) toast.success(tr("Scene baru ditambahkan"), { description: tr("Ketuk scene-nya untuk mulai menulis.") });
  };

  // In a long story the open scene may be far down the list.
  const here = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (open) here.current?.scrollIntoView({ block: "center" });
  }, [open]);

  const row = "flex min-h-14 w-full items-center gap-3 rounded-xl py-2 pr-3 pl-2 text-left text-lead";
  return (
    <Sheet open={open} onClose={onClose} title={tr("Pindah scene")} className="max-h-[88%]">
      {project.chapters.map((ch, ci) => (
        <section key={ch.id} aria-labelledby={`sw-${ch.id}`} className={cn(ci > 0 && "mt-2 border-t pt-2")}>
          <h3 id={`sw-${ch.id}`} className="pt-1.5 pb-1.5 text-body font-bold">
            {chapterLabel(ch.title, ci + 1)}
          </h3>
          <ul className="-mx-2">
            {ch.scenes.map((s) => {
              const current = s.id === sceneId;
              return (
                <li key={s.id}>
                  <button
                    ref={current ? here : undefined}
                    type="button"
                    onClick={() => go(s.id)}
                    aria-current={current ? "page" : undefined}
                    className={cn(row, current ? "bg-brand-soft font-bold text-brand" : "font-medium active:bg-accent")}
                  >
                    <PovAvatar project={project} sceneId={s.id} size={40} plain />
                    <span className="min-w-0 flex-1 truncate">{s.title || tr("Scene tanpa judul")}</span>
                    {current && <Check aria-hidden className="size-6 shrink-0" />}
                  </button>
                </li>
              );
            })}
            {!readOnly && ch.id === chapter?.id && (
              <li>
                <button type="button" onClick={addScene} aria-label={tr("Scene baru di $0", chapterLabel(ch.title, ci + 1))} className={cn(row, "font-medium text-brand active:bg-accent")}>
                  <EmptyPlace size={40} />
                  {tr("Scene baru")}
                </button>
              </li>
            )}
          </ul>
        </section>
      ))}
    </Sheet>
  );
}
