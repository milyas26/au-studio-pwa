import { tr } from "@/lib/ui-language";
import { useRef, useState, type PointerEvent } from "react";
import { Copy, EyeOff, MoreHorizontal, Trash2 } from "lucide-react";
import { AppIcon } from "@/components/app-icon/AppIcon";
import { blockRegistry, getBlockAppId } from "@/features/content-blocks/registry";
import type { Project, StoryBlock } from "@/types/story";
import { haptic } from "~/platform";
import { cn } from "~/lib/cn";
import { isLiteBlock } from "./supported";

const ACTIONS_W = 152;

/** A block saved by a newer studio may lack a field its summary reads: show nothing rather than crash the list. */
function safeSummary(block: StoryBlock, project: Project): string {
  try {
    return (blockRegistry[block.type].summarize as (b: StoryBlock, p: Project) => string)(block, project);
  } catch {
    return "";
  }
}

/**
 * One block in the scene list: app icon, type, a line of its content. Swipe left shows Duplikat
 * and Hapus (shortcuts: the "…" button has every action, for screen readers and people who don't swipe).
 * A type this Lite build doesn't know (a newer studio) shows "Edit di desktop" and opens in Lihat.
 */
export function BlockRow({
  block,
  project,
  readOnly,
  onOpen,
  onMore,
  onDuplicate,
  onDelete,
}: {
  block: StoryBlock;
  project: Project;
  readOnly: boolean;
  onOpen: () => void;
  onMore: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const def = blockRegistry[block.type];
  const supported = isLiteBlock(block.type);
  const [dx, setDx] = useState(0);
  /** A finger is moving the row: no easing then, so it follows the finger. */
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ x: number; y: number; base: number; horizontal?: boolean } | null>(null);
  const moved = useRef(false);
  const canSwipe = !readOnly && supported;

  const onDown = (e: PointerEvent) => {
    if (!canSwipe || e.pointerType === "mouse") return;
    drag.current = { x: e.clientX, y: e.clientY, base: dx };
    moved.current = false;
  };
  const onMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const mx = e.clientX - d.x;
    const my = e.clientY - d.y;
    if (d.horizontal === undefined && Math.abs(mx) + Math.abs(my) > 8) d.horizontal = Math.abs(mx) > Math.abs(my);
    if (!d.horizontal) return;
    moved.current = true;
    setDragging(true);
    setDx(Math.max(-ACTIONS_W, Math.min(0, d.base + mx)));
  };
  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    setDragging(false);
    if (!d?.horizontal) return;
    const open = dx < -ACTIONS_W / 3;
    if (open && d.base === 0) haptic("light");
    setDx(open ? -ACTIONS_W : 0);
  };

  const summary = safeSummary(block, project);

  return (
    <li className="relative overflow-hidden bg-surface">
      {canSwipe && (
        // Hidden while the row is closed: its red would show through the row's sub-pixel edge.
        <div className={cn("absolute inset-y-0 right-0 flex", dx === 0 && !dragging && "invisible")} style={{ width: ACTIONS_W }} aria-hidden={dx === 0}>
          <button
            type="button"
            tabIndex={dx === 0 ? -1 : 0}
            onClick={() => {
              setDx(0);
              onDuplicate();
            }}
            className="flex flex-1 flex-col items-center justify-center gap-0.5 bg-secondary text-caption font-medium"
          >
            <Copy aria-hidden className="size-5" />
            {tr("Duplikat")}
          </button>
          <button
            type="button"
            tabIndex={dx === 0 ? -1 : 0}
            onClick={() => {
              setDx(0);
              onDelete();
            }}
            className="flex flex-1 flex-col items-center justify-center gap-0.5 bg-destructive text-caption font-medium text-destructive-foreground"
          >
            <Trash2 aria-hidden className="size-5" />
            {tr("Hapus")}
          </button>
        </div>
      )}
      <div
        className={cn("relative flex items-center bg-surface", !dragging && "transition-transform duration-200")}
        style={{ transform: `translateX(${dx}px)`, touchAction: "pan-y" }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <button
          type="button"
          onClick={() => {
            if (moved.current) return;
            if (dx !== 0) return setDx(0);
            onOpen();
          }}
          // No "…" button (read-only, or a type for the desktop): the text keeps its distance from the edge itself.
          className={cn("flex min-h-12 min-w-0 flex-1 items-center gap-3 py-2 pl-4 text-left active:bg-accent", !readOnly && supported ? "pr-1" : "pr-4")}
        >
          <AppIcon app={getBlockAppId(block, project)} size={32} className={cn("shrink-0", (!supported || block.hidden) && "opacity-50")} />
          <span className="min-w-0 flex-1">
            <span className={cn("block truncate text-body font-medium", (!supported || block.hidden) && "text-muted-foreground")}>{block.label || def.label}</span>
            {block.hidden && (
              <span className="flex items-center gap-1 text-caption font-medium text-muted-foreground">
                <EyeOff aria-hidden className="size-3.5 shrink-0" />
                {tr("Disembunyikan dari Lihat")}
              </span>
            )}
            <span className="block truncate text-caption text-muted-foreground">{supported ? summary : tr("Edit di desktop · $0", summary)}</span>
          </span>
        </button>
        {!readOnly && supported && (
          <button
            type="button"
            onClick={onMore}
            aria-label={tr("Aksi untuk $0", block.label || def.label)}
            className="mr-1 flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground active:bg-accent"
          >
            <MoreHorizontal aria-hidden className="size-5" />
          </button>
        )}
      </div>
    </li>
  );
}
