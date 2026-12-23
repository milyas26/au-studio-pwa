import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Project, StoryBlock } from "@/types/story";
import { SimulatorRoot } from "@/features/simulator/SimulatorRoot";
import { SimulatorStoryProvider } from "@/features/simulator/adapters/story-context";
import { StoryEditTarget } from "@/features/simulator/adapters/story-edit";
import { buildSimulatorData } from "@/features/simulator/adapters/workspace-adapter";
import { useFollowSelection } from "@/features/simulator/adapters/use-follow-selection";
import { setInteractionProject } from "@/features/simulator/core/interaction-memory";
import { useCropY, useSimulatorStore } from "@/features/simulator/core/simulator-store";
import { DEVICE } from "@/features/simulator/core/tokens";
import { getOutputSize, PHONE_SIZE, rememberCustomSize, startCropY } from "@/features/simulator/preview/output-sizes";
import { CropBox } from "@/features/simulator/preview/CropBox";
import { blockFileName } from "@/features/simulator/preview/file-names";
import { safeFileName } from "@/features/simulator/preview/file-names-core";
import { useLiteSize } from "./sizes";
import { ExportBar } from "./export-bar";
import { capturePhone } from "./capture-phone";

const OUTER_W = DEVICE.width + DEVICE.bezel * 2;
const OUTER_H = DEVICE.height + DEVICE.bezel * 2;

/** The phone's scale that fits the element (the studio panel's useFitScale). */
function useFitScale() {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.6);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setScale(Math.max(0.2, Math.min(1, (width - 8) / OUTER_W, (height - 8) / OUTER_H)));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, scale };
}

/**
 * Pratinjau of one block, as the studio shows it: the whole iPhone, live (scroll it, tap it),
 * and for a size other than the phone's own the studio's crop box over it: the part that
 * downloads, moved up or down by its grip. Unduh takes the screen as it is now, cut to the box
 * (the studio's downloadCurrentScreen).
 */
export function PreviewPhone({
  project,
  sceneId,
  block,
  nav,
}: {
  project: Project;
  sceneId: string;
  block: StoryBlock;
  /** Shown between the phone and the export bar (Lihat: moving between blocks). */
  nav?: ReactNode;
}) {
  const chapterId = project.chapters.find((c) => c.scenes.some((s) => s.id === sceneId))?.id;
  const overrides = useSimulatorStore((s) => s.deviceOverrides);
  const built = useMemo(() => buildSimulatorData(project, { chapterId, sceneId, blockId: block.id }, overrides), [project, chapterId, sceneId, block.id, overrides]);
  useFollowSelection(project, block, sceneId);
  useEffect(() => setInteractionProject(project.id), [project.id]);
  // A notification's banner hides itself after a few seconds; keep it while its block is shown (as Lihat does).
  const notificationId = block.type === "notification" ? block.id : undefined;
  useEffect(() => {
    if (!notificationId) return;
    const keep = () => {
      const s = useSimulatorStore.getState();
      if (s.mode !== "lock" && s.peekNotificationId !== notificationId) s.peekNotification(notificationId);
    };
    keep();
    return useSimulatorStore.subscribe((s) => void (s.peekNotificationId === null && keep()));
  }, [notificationId]);

  const [sizeId, setSizeId] = useLiteSize();
  const size = getOutputSize(sizeId);
  const cropStart = startCropY(block.type, size);
  const cropY = useCropY(block.id, cropStart);
  const { ref, scale } = useFitScale();
  const phoneRef = useRef<HTMLDivElement>(null);
  // While the picture is taken the story can't be arranged, so no selection frame ends up in it.
  const [capturing, setCapturing] = useState(false);
  const capture = async () => {
    const root = phoneRef.current?.querySelector<HTMLElement>(".sim-root");
    if (!root) return null;
    setCapturing(true);
    try {
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const blob = await capturePhone(root, size, cropY);
      return { blob, name: `${safeFileName(blockFileName(project, block.id) ?? "au-studio")}.png`, size };
    } finally {
      setCapturing(false);
    }
  };

  const story = { project, revealed: built.revealed, owner: project.characters.find((c) => c.id === built.ownerId), storyTime: built.storyTime };

  return (
    // A phone on its side: the picture on the left, the controls beside it instead of under it.
    <div className="flex h-full flex-col sideways:flex-row">
      <div ref={ref} className="relative flex min-h-0 min-w-0 flex-1 items-center justify-center overflow-hidden">
        <div ref={phoneRef} className="relative" style={{ width: OUTER_W * scale, height: OUTER_H * scale }}>
          {/* The block shown here is the one whose story stickers can be moved (the studio uses its editor selection). */}
          <StoryEditTarget.Provider value={capturing ? null : block.id}>
            <SimulatorStoryProvider value={story}>
              <SimulatorRoot data={built.data} scale={scale} outputSize={size} />
            </SimulatorStoryProvider>
          </StoryEditTarget.Provider>
          {/* Outside the screen element, so it is never in the picture. */}
          {size.id !== PHONE_SIZE.id && (
            <CropBox
              size={size}
              cropY={cropY}
              scale={scale}
              onChange={(y) => useSimulatorStore.getState().setCrop(block.id, y)}
              onResize={(next, y) => {
                rememberCustomSize(next);
                setSizeId(next.id);
                // A polaroid is composed again around the middle: its area stays centred.
                if (cropStart === undefined) useSimulatorStore.getState().setCrop(block.id, y);
              }}
            />
          )}
        </div>
      </div>

      <div className="shrink-0 sideways:flex sideways:w-2/3 sideways:flex-col sideways:justify-center">
        {nav}
        <ExportBar sizeId={sizeId} onSize={setSizeId} capture={capture} />
      </div>
    </div>
  );
}
