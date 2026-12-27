import { tr } from "@/lib/ui-language";
import { useMemo, useState } from "react";
import { Eye } from "lucide-react";
import type { Project, Scene, StoryBlock } from "@/types/story";
import { DoneButton } from "./done-button";
import { lazyWhenOpen } from "~/ui/lazy-when-open";

const PreviewSheet = lazyWhenOpen(() => import("~/features/view/preview-sheet").then((m) => m.default));

const icon = "flex size-11 shrink-0 items-center justify-center rounded-lg text-brand active:opacity-60";

/** The right side of a block editor's header: Pratinjau (the phone, as it downloads) and Selesai. */
export function EditorActions({ project, scene, block, readOnly }: { project: Project; scene: Scene; block: StoryBlock; readOnly: boolean }) {
  const [preview, setPreview] = useState(false);
  // The story skips a hidden block, but its own preview is asked for by name: shown there as if it weren't hidden.
  const shown = useMemo<Project>(() => {
    if (!preview || !block.hidden) return project;
    const show = (b: StoryBlock) => (b.id === block.id ? { ...b, hidden: false } : b);
    return { ...project, chapters: project.chapters.map((c) => ({ ...c, scenes: c.scenes.map((s) => (s.id === scene.id ? { ...s, blocks: s.blocks.map(show) } : s)) })) };
  }, [preview, project, scene.id, block]);
  return (
    <>
      <button
        type="button"
        onClick={() => setPreview(true)}
        aria-label={tr("Pratinjau")}
        aria-haspopup="dialog"
        className={icon}
      >
        <Eye aria-hidden className="size-6" />
      </button>
      <DoneButton projectId={project.id} readOnly={readOnly} />
      <PreviewSheet
        open={preview}
        onClose={() => setPreview(false)}
        project={shown}
        scene={scene}
        block={block}
      />
    </>
  );
}
