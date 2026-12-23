import { tr } from "@/lib/ui-language";
import type { Project, Scene, StoryBlock } from "@/types/story";
import { Sheet } from "~/ui/sheet";
import { PreviewPhone } from "./preview-phone";

/**
 * Pratinjau of a block: the studio's live iPhone with the block on it, the crop box of the
 * chosen size, Bagikan and Unduh. It sits over the block's editor;
 * its close button says Edit, since closing it shows the editor. It follows every edit.
 */
export default function PreviewSheet({
  open,
  onClose,
  project,
  scene,
  block,
}: {
  open: boolean;
  onClose: () => void;
  project: Project;
  scene: Scene;
  block: StoryBlock;
}) {
  return (
    <Sheet open={open} onClose={onClose} title={tr("Pratinjau")} description={block.hidden ? tr("Blok ini disembunyikan, jadi tidak ikut diunduh.") : undefined} className={"sheet-plain h-[94%]"} closeLabel="Edit" centered>
      <div className="-mx-4 -mb-4 h-full">
        <PreviewPhone project={project} sceneId={scene.id} block={block} />
      </div>
    </Sheet>
  );
}
