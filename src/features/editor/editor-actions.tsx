import { tr } from "@/lib/ui-language";
import { useState } from "react";
import { Eye } from "lucide-react";
import type { Project, Scene, StoryBlock } from "@/types/story";
import { DoneButton } from "./done-button";
import { lazyWhenOpen } from "~/ui/lazy-when-open";

const PreviewSheet = lazyWhenOpen(() => import("~/features/view/preview-sheet").then((m) => m.default));

const icon = "flex size-11 shrink-0 items-center justify-center rounded-lg text-brand active:opacity-60";

/** The right side of a block editor's header: Pratinjau (the phone, as it downloads) and Selesai. */
export function EditorActions({ project, scene, block, readOnly }: { project: Project; scene: Scene; block: StoryBlock; readOnly: boolean }) {
  const [preview, setPreview] = useState(false);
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
        project={project}
        scene={scene}
        block={block}
      />
    </>
  );
}
