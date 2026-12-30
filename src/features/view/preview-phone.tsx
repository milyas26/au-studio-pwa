import { useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type Ref } from "react";
import type { Project, StoryBlock } from "@/types/story";
import { SimulatorRoot } from "@/features/simulator/SimulatorRoot";
import { SimulatorStoryProvider } from "@/features/simulator/adapters/story-context";
import { StoryEditTarget } from "@/features/simulator/adapters/story-edit";
import { buildSimulatorData } from "@/features/simulator/adapters/workspace-adapter";
import { useFollowSelection } from "@/features/simulator/adapters/use-follow-selection";
import { setInteractionProject } from "@/features/simulator/core/interaction-memory";
import { useCropY, useSimulatorStore } from "@/features/simulator/core/simulator-store";
import { useBezel } from "@/features/simulator/core/use-bezel";
import { getOutputSize, PHONE_SIZE, rememberCustomSize, startCropY, type OutputSize } from "@/features/simulator/preview/output-sizes";
import { CropBox } from "@/features/simulator/preview/CropBox";
import { blockFileName } from "@/features/simulator/preview/file-names";
import { safeFileName } from "@/features/simulator/preview/file-names-core";
import { useLiteSize } from "./sizes";
import { capturePhone } from "./capture-phone";

/** The phone's scale that fits the element (the studio panel's useFitScale). */
function useFitScale(outerW: number, outerH: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.6);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setScale(Math.max(0.2, Math.min(1, (width - 8) / outerW, (height - 8) / outerH)));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [outerW, outerH]);
  return { ref, scale };
}

/** Takes the picture of what the phone shows now (Bagikan and Unduh, in the sheet's header). */
export type Capture = () => Promise<{ blob: Blob; name: string; size: OutputSize } | null>;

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
  captureRef,
}: {
  project: Project;
  sceneId: string;
  block: StoryBlock;
  captureRef: Ref<Capture>;
}) {
  const chapterId = project.chapters.find((c) => c.scenes.some((s) => s.id === sceneId))?.id;
  const overrides = useSimulatorStore((s) => s.deviceOverrides);
  const built = useMemo(() => buildSimulatorData(project, { chapterId, sceneId, blockId: block.id }, overrides), [project, chapterId, sceneId, block.id, overrides]);
  useFollowSelection(project, block, sceneId);
  useEffect(() => setInteractionProject(project.id), [project.id]);
  // A notification's banner hides itself after a few seconds; keep it while its block is shown.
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
  const { outerW, outerH } = useBezel();
  const { ref, scale } = useFitScale(outerW, outerH);
  const phoneRef = useRef<HTMLDivElement>(null);
  // While the picture is taken the story can't be arranged, so no selection frame ends up in it.
  const [capturing, setCapturing] = useState(false);
  const capture: Capture = async () => {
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

  useImperativeHandle(captureRef, () => capture);

  const story = { project, revealed: built.revealed, owner: project.characters.find((c) => c.id === built.ownerId), storyTime: built.storyTime };

  return (
    <div ref={ref} className="relative flex h-full items-center justify-center overflow-hidden">
      <div ref={phoneRef} className="relative" style={{ width: outerW * scale, height: outerH * scale }}>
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
  );
}
