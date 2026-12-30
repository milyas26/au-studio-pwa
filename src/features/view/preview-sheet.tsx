import { tr } from "@/lib/ui-language";
import { useRef, useState } from "react";
import type { Project, Scene, StoryBlock } from "@/types/story";
import { Sheet } from "~/ui/sheet";
import { ExportBar, SizeSheet } from "./export-bar";
import { PreviewPhone, type Capture } from "./preview-phone";
import { useLiteSize } from "./sizes";

/**
 * Pratinjau of a block: the studio's live iPhone with the block on it and the crop box of the
 * chosen size. All its buttons share the header row, so the phone is as large as the sheet
 * allows. It sits over the block's editor and follows every edit.
 */
export default function PreviewSheet({ open, onClose, project, scene, block }: { open: boolean; onClose: () => void; project: Project; scene: Scene; block: StoryBlock }) {
  const [sizeId, setSizeId] = useLiteSize();
  const [sizes, setSizes] = useState(false);
  const capture = useRef<Capture>(null);
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={tr("Pratinjau")}
      description={block.hidden ? tr("Blok ini disembunyikan dari simulator.") : undefined}
      className="sheet-plain h-[94%]"
      header={<ExportBar sizeId={sizeId} onPickSize={() => setSizes(true)} onClose={onClose} capture={async () => (await capture.current?.()) ?? null} />}
    >
      <div className="-mx-4 -mb-4 h-full">
        <PreviewPhone project={project} sceneId={scene.id} block={block} captureRef={capture} />
      </div>
      {/* Here, not in the header: pulling this one down must not pull the preview with it. */}
      <SizeSheet open={sizes} onClose={() => setSizes(false)} sizeId={sizeId} onSize={setSizeId} />
    </Sheet>
  );
}
