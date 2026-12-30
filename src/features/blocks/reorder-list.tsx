import { tr } from "@/lib/ui-language";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { GripVertical } from "lucide-react";
import { AppIcon } from "@/components/app-icon/AppIcon";
import { blockRegistry, getBlockAppId } from "@/features/content-blocks/registry";
import type { Project, StoryBlock } from "@/types/story";
import { haptic } from "~/platform";
import { cn } from "~/lib/cn";

const ROW = 60;
/** This close to the top or bottom of the screen (its bars included), dragging scrolls the list. */
const EDGE = 110;

/**
 * Atur urutan (Lite 29): each row has a handle, and only the handle drags, so scrolling the list
 * never moves a block by accident (no press-and-hold). The order is the reading order, the same
 * as the studio's block list; each block keeps its own time. Keyboard: arrow keys on a handle.
 * Without dragging: a tap on the row itself asks for its new position (WCAG 2.5.7).
 */
export function ReorderList({ project, blocks, onMove, onPick }: { project: Project; blocks: StoryBlock[]; onMove: (from: number, to: number) => void; onPick: (block: StoryBlock) => void }) {
  const [drag, setDrag] = useState<{ index: number; dy: number } | null>(null);
  const start = useRef({ y: 0, scroll: 0 });
  const pointer = useRef(0);
  const target = drag ? Math.max(0, Math.min(blocks.length - 1, drag.index + Math.round(drag.dy / ROW))) : -1;

  // A tick at every row it passes, as in the phone's own lists.
  const passed = useRef(-1);
  useEffect(() => {
    if (target >= 0 && passed.current >= 0 && target !== passed.current) haptic("select");
    passed.current = target;
  }, [target]);

  const down = (index: number) => (e: PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = { y: e.clientY, scroll: window.scrollY };
    pointer.current = e.clientY;
    setDrag({ index, dy: 0 });
    haptic("light");
  };
  /** The row under the finger, however far the list has scrolled; never past the list's ends. */
  const last = blocks.length - 1;
  const follow = () => {
    const dy = pointer.current - start.current.y + window.scrollY - start.current.scroll;
    setDrag((d) => d && { ...d, dy: Math.max(-d.index * ROW, Math.min((last - d.index) * ROW, dy)) });
  };
  const move = (e: PointerEvent) => {
    if (!drag) return;
    pointer.current = e.clientY;
    follow();
  };
  const followRef = useRef(follow);
  useEffect(() => void (followRef.current = follow));
  const dragged = drag !== null;
  useEffect(() => {
    if (!dragged) return;
    let frame = requestAnimationFrame(function step() {
      const y = pointer.current;
      const over = y < EDGE ? y - EDGE : Math.max(0, y - (window.innerHeight - EDGE));
      if (over) {
        window.scrollBy(0, over / 8);
        followRef.current();
      }
      frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [dragged]);
  const up = () => {
    if (drag && target !== drag.index) {
      onMove(drag.index, target);
      haptic("light");
    }
    setDrag(null);
  };
  const keys = (index: number) => (e: KeyboardEvent) => {
    const to = e.key === "ArrowUp" ? index - 1 : e.key === "ArrowDown" ? index + 1 : -1;
    if (to < 0 || to >= blocks.length) return;
    e.preventDefault();
    onMove(index, to);
    // Focus follows the block to its new place.
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-reorder-handle="${blocks[index].id}"]`)?.focus());
  };

  /** Where each row shows while one is dragged: the dragged one under the finger, the others making room. */
  const offset = (i: number) => {
    if (!drag) return 0;
    if (i === drag.index) return drag.dy;
    if (drag.index < target && i > drag.index && i <= target) return -ROW;
    if (drag.index > target && i < drag.index && i >= target) return ROW;
    return 0;
  };

  return (
    <ol aria-label={tr("Urutan blok")} className="pb-4">
      {blocks.map((b, i) => {
        const label = b.label || blockRegistry[b.type].label;
        const dragging = drag?.index === i;
        return (
          <li
            key={b.id}
            style={{ height: ROW, transform: `translateY(${offset(i)}px)` }}
            className={cn(
              "relative flex items-center",
              dragging ? "z-10 bg-surface shadow-float" : drag && "transition-transform duration-150",
            )}
          >
            <button
              type="button"
              onClick={() => onPick(b)}
              aria-label={tr("$0, posisi $1 dari $2. Ketuk untuk memilih posisi lain", label, i + 1, blocks.length)}
              className="flex h-full min-w-0 flex-1 items-center gap-3 pl-4 text-left active:bg-accent"
            >
              <AppIcon app={getBlockAppId(b, project)} size={40} className="shrink-0" />
              <span className="min-w-0 flex-1 truncate text-lead font-semibold">{label}</span>
            </button>
            <button
              type="button"
              data-reorder-handle={b.id}
              aria-label={tr("Geser $0, posisi $1 dari $2. Panah atas atau bawah untuk memindah.", label, i + 1, blocks.length)}
              onPointerDown={down(i)}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={() => setDrag(null)}
              onKeyDown={keys(i)}
              className="flex h-full w-14 shrink-0 cursor-grab touch-none items-center justify-center text-control active:cursor-grabbing active:text-brand"
            >
              <GripVertical aria-hidden className="size-6" />
            </button>
          </li>
        );
      })}
    </ol>
  );
}
