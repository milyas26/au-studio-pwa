import type { Project, Scene, StoryBlock } from "@/types/story";
import { Sheet } from "~/ui/sheet";
import SceneView from "./scene-view";

/**
 * Pratinjau from a block's editor: the block as the phone draws it and as it downloads (the same
 * view as Lihat, the studio's simulator and capture), so the writer checks the design without
 * leaving the editor. It follows every edit; Unduh works here too.
 */
export default function PreviewSheet({ open, onClose, project, scene, block }: { open: boolean; onClose: () => void; project: Project; scene: Scene; block: StoryBlock }) {
  return (
    <Sheet open={open} onClose={onClose} title="Pratinjau" description={block.hidden ? "Blok ini disembunyikan, jadi tidak ikut diunduh." : undefined} className="h-[94%]">
      <SceneView project={project} scene={{ ...scene, blocks: [{ ...block, hidden: false }] }} single className="-mx-4 -mb-4 h-full" />
    </Sheet>
  );
}
