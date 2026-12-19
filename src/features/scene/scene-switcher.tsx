import { uiCount, tr } from "@/lib/ui-language";
import { Check, Plus } from "lucide-react";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { getPovCharacterId } from "@/stores/selectors";
import type { Project } from "@/types/story";
import { navigate, whenSettled } from "~/lib/router";
import { cn } from "~/lib/cn";
import { Sheet } from "~/ui/sheet";
import { Avatar } from "~/features/account/avatar";
import { leaveThen } from "~/features/drafts/drafts";
import { avatarSrc } from "~/features/characters/avatar-src";

/**
 * Tap the scene's title (Lite 11): every chapter and scene, the current one ticked, a new scene
 * in this chapter, and whose phone the scene shows (POV). Picking another scene replaces the
 * page, so Kembali still leaves to the workspace.
 */
export function SceneSwitcher({ open, onClose, project, sceneId, readOnly }: { open: boolean; onClose: () => void; project: Project; sceneId: string; readOnly: boolean }) {
  const chapter = project.chapters.find((c) => c.scenes.some((s) => s.id === sceneId));
  const scene = chapter?.scenes.find((s) => s.id === sceneId);
  const pov = getPovCharacterId(project, sceneId);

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
  const setPov = (characterId: string) => useWorkspaceStore.getState().updateScene(sceneId, (s) => void (s.povCharacterId = characterId));

  return (
    <Sheet open={open} onClose={onClose} title={tr("Pindah scene")} className="max-h-[85%]">
      {!readOnly && project.characters.length > 0 && (
        <section aria-labelledby="pov-title" className="mb-5">
          <h3 id="pov-title" className="pb-1 text-[12px] font-medium uppercase tracking-wide text-muted-foreground">
            {tr("Pemilik ponsel di")} {scene?.title ?? tr("scene ini")}
          </h3>
          <div role="radiogroup" aria-labelledby="pov-title" className="scrollbar-none -mx-4 flex gap-1 overflow-x-auto px-3 pb-1">
            {project.characters.map((c) => {
              const active = c.id === pov;
              return (
                <button
                  key={c.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setPov(c.id)}
                  className="flex w-18 shrink-0 flex-col items-center gap-1 rounded-xl px-1 py-1.5 active:bg-accent"
                >
                  <span className={cn("rounded-full p-0.5", active ? "ring-2 ring-brand" : "ring-2 ring-transparent")}>
                    <Avatar name={c.displayName || c.name} src={avatarSrc(project, c)} color={c.color} size={36} />
                  </span>
                  <span className={cn("w-full truncate text-center text-[12px]", active ? "font-semibold text-brand" : "text-muted-foreground")}>{c.displayName || c.name}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}
      {project.chapters.map((ch, ci) => (
        <section key={ch.id} aria-labelledby={`sw-${ch.id}`} className="mb-4">
          <h3 id={`sw-${ch.id}`} className="pb-1 text-[12px] font-medium uppercase tracking-wide text-muted-foreground">
            {tr("Bab")} {ci + 1}
            {ch.title && !/^bab\s*\d+$/i.test(ch.title.trim()) ? ` · ${ch.title}` : ""}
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
                      <span className={cn("block truncate text-[14px]", current && "font-semibold text-brand")}>{s.title || tr("Scene tanpa judul")}</span>
                      <span className="block text-[12px] text-muted-foreground">{uiCount(s.blocks.length, "blok")}</span>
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
        <button type="button" onClick={addScene} className="flex min-h-11 w-full items-center gap-2 rounded-xl px-1 text-[14px] font-medium text-brand active:opacity-60">
          <Plus aria-hidden className="size-5" />
          {tr("Scene baru di")} {chapter.title || tr("bab ini")}
        </button>
      )}
    </Sheet>
  );
}
