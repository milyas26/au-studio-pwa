import { tr } from "@/lib/ui-language";
import { useEffect, useState } from "react";
import { Eye } from "lucide-react";
import type { Project, Scene, StoryBlock } from "@/types/story";
import { goBack } from "~/lib/router";
import { saveThen } from "~/features/drafts/drafts";
import { lazyWhenOpen } from "~/ui/lazy-when-open";

const PreviewSheet = lazyWhenOpen(() => import("~/features/view/preview-sheet").then((m) => m.default));

/** The block a tap in the scene list opened: its editor starts with Pratinjau over it. */
let previewOnOpen: string | null = null;

/** A block opened from the scene list shows Pratinjau first; Edit (closing it) shows the editor. */
export function openWithPreview(blockId: string) {
  previewOnOpen = blockId;
}

const icon = "flex size-11 shrink-0 items-center justify-center rounded-lg text-brand active:opacity-60";

/** The right side of a block editor's header: Pratinjau (the phone, as it downloads) and Selesai (saves, then back to the scene). */
export function EditorActions({ project, scene, block }: { project: Project; scene: Scene; block: StoryBlock }) {
  const [first, setFirst] = useState(() => previewOnOpen === block.id);
  const [preview, setPreview] = useState(first);
  // Used once: coming back to this editor later (or a reload) opens the editor itself.
  useEffect(() => {
    if (previewOnOpen === block.id) previewOnOpen = null;
  }, [block.id]);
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
      <button type="button" onClick={() => saveThen(goBack, project.id)} className="min-h-11 rounded-lg px-2.5 text-[14px] font-semibold text-brand active:opacity-60">
        {tr("Selesai")}
      </button>
      <PreviewSheet
        open={preview}
        onClose={() => {
          setPreview(false);
          setFirst(false);
        }}
        project={project}
        scene={scene}
        block={block}
        instant={first}
      />
    </>
  );
}
