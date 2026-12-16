import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { ChevronLeft, ChevronRight, Download, Eye, Loader2, Share } from "lucide-react";
import { toast } from "sonner";
import type { Project, Scene, StoryBlock } from "@/types/story";
import { blockRegistry } from "@/features/content-blocks/registry";
import { SimulatorRoot } from "@/features/simulator/SimulatorRoot";
import { SimulatorStoryProvider } from "@/features/simulator/adapters/story-context";
import { buildSimulatorData } from "@/features/simulator/adapters/workspace-adapter";
import { useFollowSelection } from "@/features/simulator/adapters/use-follow-selection";
import { setInteractionProject } from "@/features/simulator/core/interaction-memory";
import { useCropY, useSimulatorStore } from "@/features/simulator/core/simulator-store";
import { chatEndTop } from "@/features/simulator/core/app-scroll";
import { isChatBlock } from "@/types/story";
import { DEVICE } from "@/features/simulator/core/tokens";
import { cropFor, getOutputSize, PREVIEW_CROP_TOP } from "@/features/simulator/preview/output-sizes";
import { canShareFiles, haptic, saveFile } from "~/platform";
import { cn } from "~/lib/cn";
import { EmptyState } from "~/ui/empty-state";
import { captureCurrentScreen } from "@/features/simulator/preview/capture-story";
import { blockFileName } from "@/features/simulator/preview/file-names";
import { safeFileName } from "@/features/simulator/preview/file-names-core";
import { LITE_SIZES, useLiteSize } from "./sizes";
import { offerInstallOnce } from "~/features/install/offer";

/** How far a finger moves sideways before the next block comes (px). */
const SWIPE = 56;

/** The space the phone screen gets: the width minus margins, the height between the header and the bar under it. */
function useFit(cropHeight: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.75);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setScale(Math.max(0.3, Math.min(1, (width - 32) / DEVICE.width, (height - 8) / cropHeight)));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [cropHeight]);
  return { ref, scale };
}

/**
 * Mode Lihat (Lite 18): each block as the phone shows it, cut to the size it downloads at (PD-16:
 * what you see is the PNG). One simulator for the whole scene; swiping (or Sebelumnya/Berikutnya)
 * moves it to the next block, so a long scene costs no more than a short one. The phone is
 * `inert`: taps inside it would move it away from the block, and the shot would no longer match.
 */
export default function SceneView({
  project,
  scene,
  startBlockId,
  single,
  className,
}: {
  project: Project;
  scene: Scene;
  startBlockId?: string;
  /** One block only (Pratinjau from its editor): no moving to other blocks. */
  single?: boolean;
  className?: string;
}) {
  const blocks = useMemo(() => scene.blocks.filter((b) => !b.hidden), [scene.blocks]);
  const [index, setIndex] = useState(() => Math.max(0, blocks.findIndex((b) => b.id === startBlockId)));
  const at = Math.min(index, Math.max(0, blocks.length - 1));
  const block: StoryBlock | undefined = blocks[at];
  const chapterId = project.chapters.find((c) => c.scenes.some((s) => s.id === scene.id))?.id;

  const overrides = useSimulatorStore((s) => s.deviceOverrides);
  const built = useMemo(
    () => buildSimulatorData(project, { chapterId, sceneId: scene.id, blockId: block?.id }, overrides),
    [project, chapterId, scene.id, block?.id, overrides],
  );
  useFollowSelection(project, block, scene.id);
  // A notification shows as a banner, which the phone hides after a few seconds. Here it stays
  // while its block is on screen, so the picture always has it (the studio's preview shoots it at once).
  const notificationId = block?.type === "notification" ? block.id : undefined;
  useEffect(() => {
    if (!notificationId) return;
    const keep = () => {
      const s = useSimulatorStore.getState();
      if (s.mode !== "lock" && s.peekNotificationId !== notificationId) s.peekNotification(notificationId);
    };
    keep();
    return useSimulatorStore.subscribe((s) => void (s.peekNotificationId === null && keep()));
  }, [notificationId]);
  useEffect(() => setInteractionProject(project.id), [project.id]);

  const [sizeId, setSizeId] = useLiteSize();
  const [saving, setSaving] = useState(false);
  const [share] = useState(canShareFiles);
  const cropY = useCropY(block?.id);
  const crop = cropFor(getOutputSize(sizeId), cropY);
  const { ref, scale } = useFit(crop.height);
  const phoneRef = useRef<HTMLDivElement>(null);

  // A chat ends on its newest message, as in the download (captureStory pins it the same way).
  const chat = !!block && isChatBlock(block);
  useEffect(() => {
    if (!chat) return;
    let stop = false;
    const pin = () => {
      const scroller = phoneRef.current?.querySelector<HTMLElement>("[data-sim-scroller]");
      if (scroller && !stop) scroller.scrollTop = chatEndTop(scroller);
    };
    // The app mounts lazily and its pictures load after: pin again as it settles.
    const timers = [60, 250, 600, 1200].map((ms) => setTimeout(pin, ms));
    return () => {
      stop = true;
      timers.forEach(clearTimeout);
    };
  }, [chat, block?.id, sizeId, scale, built.data]);

  // Sideways drag: the phone follows the finger, and past SWIPE the next block comes.
  const [dx, setDx] = useState(0);
  const drag = useRef<{ x: number; y: number; cropY: number; horizontal?: boolean } | null>(null);
  /** The shot is shorter than the screen: dragging up or down picks which part (the studio's crop box). */
  const canCrop = crop.height < DEVICE.height - PREVIEW_CROP_TOP;
  const go = (to: number) => {
    if (to < 0 || to >= blocks.length || to === at) return;
    setIndex(to);
    haptic("light");
  };
  const onDown = (e: PointerEvent) => {
    drag.current = { x: e.clientX, y: e.clientY, cropY: crop.y };
  };
  const onMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const mx = e.clientX - d.x;
    const my = e.clientY - d.y;
    if (d.horizontal === undefined && Math.abs(mx) + Math.abs(my) > 8) d.horizontal = Math.abs(mx) > Math.abs(my);
    if (!d.horizontal) {
      if (canCrop && block) useSimulatorStore.getState().setCrop(block.id, Math.round(Math.min(DEVICE.height - crop.height, Math.max(PREVIEW_CROP_TOP, d.cropY - my / scale))));
      return;
    }
    // Resistance at the first and last block.
    const edge = (mx > 0 && at === 0) || (mx < 0 && at === blocks.length - 1);
    setDx(edge ? mx / 3 : mx);
  };
  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (d?.horizontal && Math.abs(dx) > SWIPE) go(dx < 0 ? at + 1 : at - 1);
    setDx(0);
  };

  /**
   * Unduh (Lite 19, PD-16): the block on screen, one PNG at the chosen size, through the phone's
   * share sheet where it has one (Simpan ke Foto, Instagram, TikTok), else a normal download.
   */
  const download = async () => {
    const root = phoneRef.current?.querySelector<HTMLElement>(".sim-root");
    if (!root || !block || saving) return;
    setSaving(true);
    try {
      const size = getOutputSize(sizeId);
      const blob = await captureCurrentScreen(root, size, crop.y);
      const name = `${safeFileName(blockFileName(project, block.id) ?? "au-studio")}.png`;
      const result = await saveFile(new File([blob], name, { type: "image/png" }));
      if (result !== "cancelled") {
        haptic("success");
        if (result === "saved") toast.success("Gambar diunduh", { description: `${size.width}×${size.height} px` });
        offerInstallOnce();
      }
    } catch (err) {
      console.error("Gagal membuat gambar", err);
      toast.error("Gambar gagal dibuat", { description: "Coba lagi. Bila tetap gagal, tutup tab lain lalu ulangi." });
    } finally {
      setSaving(false);
    }
  };

  if (!block) {
    return (
      <main>
        <EmptyState icon={<Eye className="size-7" />} title="Belum ada yang bisa dilihat" text="Tambah chat atau narasi di mode Tulis. Setiap blok tampil di sini seperti gambar yang akan diunduh." />
      </main>
    );
  }

  const story = { project, revealed: built.revealed, owner: project.characters.find((c) => c.id === built.ownerId), storyTime: built.storyTime };
  const label = block.label || blockRegistry[block.type].label;
  const many = blocks.length > 1;

  return (
    <main className={cn("flex h-[calc(100dvh-48px-var(--safe-top))] flex-col pb-[var(--safe-bottom)]", className)}>
      <div
        ref={ref}
        className="relative flex min-h-0 flex-1 touch-none select-none items-center justify-center overflow-hidden"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(at + 1);
          if (e.key === "ArrowLeft") go(at - 1);
        }}
        tabIndex={0}
        role="group"
        aria-roledescription="tampilan blok"
        aria-label={`${label}, blok ${at + 1} dari ${blocks.length}. Geser ke kiri atau kanan untuk blok lain, ke atas atau bawah untuk mengatur potongan.`}
      >
        <div
          className={cn("lite-phone shadow-float", dx === 0 && "transition-transform duration-200")}
          style={{ width: DEVICE.width * scale, height: crop.height * scale, transform: `translateX(${dx}px)` }}
        >
          {/* The capture classes (simulator.css): no island, status bar, home bar or composer, flat corners, no animation. */}
          <div ref={phoneRef} inert className="sim-capture sim-capture-flat absolute" style={{ left: -DEVICE.bezel * scale, top: -(DEVICE.bezel + crop.y) * scale }}>
            <SimulatorStoryProvider value={story}>
              <SimulatorRoot data={built.data} scale={scale} />
            </SimulatorStoryProvider>
          </div>
        </div>
      </div>

      {!single && (
      <div className="flex shrink-0 items-center gap-1 px-2 pt-1 pb-2">
        <button
          type="button"
          onClick={() => go(at - 1)}
          disabled={at === 0}
          aria-label="Blok sebelumnya"
          className="flex size-11 shrink-0 items-center justify-center rounded-full text-foreground active:bg-accent disabled:opacity-30"
        >
          <ChevronLeft aria-hidden className="size-6" />
        </button>
        <div className="min-w-0 flex-1 text-center">
          <p className="truncate text-[13px] font-medium">{label}</p>
          {many && blocks.length <= 20 ? (
            <div aria-hidden className="mt-1 flex items-center justify-center gap-1.5">
              {blocks.map((b, i) => (
                <span key={b.id} className={cn("h-1.5 rounded-full transition-all", i === at ? "w-4 bg-foreground" : "w-1.5 bg-foreground/25")} />
              ))}
            </div>
          ) : (
            <p className="text-[12px] text-muted-foreground tabular-nums">
              {at + 1} / {blocks.length}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => go(at + 1)}
          disabled={at === blocks.length - 1}
          aria-label="Blok berikutnya"
          className="flex size-11 shrink-0 items-center justify-center rounded-full text-foreground active:bg-accent disabled:opacity-30"
        >
          <ChevronRight aria-hidden className="size-6" />
        </button>
      </div>
      )}

      <div className={cn("flex shrink-0 flex-col gap-2 px-4 pb-3", single && "pt-2")}>
        <div role="radiogroup" aria-label="Ukuran gambar" className="flex rounded-xl bg-secondary p-0.5">
          {LITE_SIZES.map((o) => (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={sizeId === o.id}
              aria-label={`${o.label}, ${o.uses}`}
              onClick={() => setSizeId(o.id)}
              className={cn("min-h-11 flex-1 rounded-[10px] text-[13px] font-semibold tabular-nums", sizeId === o.id ? "bg-surface text-foreground shadow-soft" : "text-muted-foreground")}
            >
              {o.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={download}
          disabled={saving}
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-brand px-4 text-[14px] font-semibold text-brand-foreground active:brightness-95 disabled:opacity-60"
        >
          {saving ? <Loader2 aria-hidden className="size-5 animate-spin" /> : share ? <Share aria-hidden className="size-5" /> : <Download aria-hidden className="size-5" />}
          {saving ? "Membuat gambar…" : share ? "Bagikan PNG" : "Unduh PNG"}
        </button>
      </div>
    </main>
  );
}
