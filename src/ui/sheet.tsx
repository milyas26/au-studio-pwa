import { tr } from "@/lib/ui-language";
import { useEffect, useId, useRef, type PointerEvent, type ReactNode } from "react";
import { X } from "lucide-react";
import { openLayer } from "~/lib/router";
import { cn } from "~/lib/cn";
import { haptic } from "~/platform";
import { SheetNotice } from "./sheet-notice";

/** Dragged this far down, or flicked this fast (px per ms), a sheet closes. */
const CLOSE_AT = 96;
const FLICK = 0.5;

/** Pulling the sheet down by its header closes it, as its handle promises; let go early and it springs back. */
function useSwipeDown(close: () => void) {
  const dialog = useRef<HTMLDialogElement>(null);
  const drag = useRef<{ y: number; at: number; moving: boolean } | null>(null);
  const slide = (to: string, then?: () => void) => {
    const el = dialog.current;
    if (!el) return;
    el.style.transition = "transform 180ms ease-out";
    el.style.transform = to;
    setTimeout(() => {
      then?.();
      // Also when it stays open (its owner may refuse to close): back in place.
      setTimeout(() => el.removeAttribute("style"), 30);
    }, 180);
  };
  const end = (e: PointerEvent, cancelled = false) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.moving) return;
    const dy = e.clientY - d.y;
    if (!cancelled && (dy > CLOSE_AT || (dy > 24 && dy / Math.max(1, e.timeStamp - d.at) > FLICK))) {
      haptic("select");
      slide("translateY(100%)", close);
    } else slide("translateY(0)");
  };
  const swipe = {
    onPointerDown: (e: PointerEvent) => {
      if (e.isPrimary && e.button === 0) drag.current = { y: e.clientY, at: e.timeStamp, moving: false };
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const d = drag.current;
      if (!d || !dialog.current) return;
      const dy = e.clientY - d.y;
      if (!d.moving) {
        if (dy < 8) return; // still a tap, maybe on Tutup
        d.moving = true;
        e.currentTarget.setPointerCapture(e.pointerId);
      }
      dialog.current.style.transform = `translateY(${Math.max(0, dy)}px)`;
    },
    onPointerUp: (e: PointerEvent) => end(e),
    onPointerCancel: (e: PointerEvent) => end(e, true),
  };
  return { dialog, swipe };
}

/**
 * A bottom sheet. One at a time (Prinsip UX clean): opening one closes nothing else, so callers
 * never stack them. Built on <dialog>, which gives focus trapping, Escape and the screen
 * reader's modal; the system back (Android button, browser back) closes it too (lib/router onBack).
 */
export function Sheet({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  className,
  closeLabel,
  header,
  hideClose,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
  /** The header button that closes it, in words when closing leads somewhere ("Edit" over an editor, "Batal"); else a cross. */
  closeLabel?: string;
  /** Its own header row, with its own close button, instead of the title (which screen readers still get). */
  header?: ReactNode;
  /** No close button in the header: for a question whose own buttons include staying (Batal). */
  hideClose?: boolean;
}) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const titleId = useId();
  const descId = useId();
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);
  const { dialog: ref, swipe } = useSwipeDown(onClose);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // The first button is then the answer itself, maybe a destructive one: start on the question.
      titleRef.current?.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open, ref]);

  useEffect(() => {
    if (!open) return;
    return openLayer(() => closeRef.current());
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={cn("sheet", className)}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onCancel={(e) => {
        // React passes on the cancel of a sheet opened over this one (Ukuran over Pratinjau), or of a file picker in it.
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        onClose();
      }}
      // A tap on the dimmed backdrop (the dialog element itself, outside its content) closes it.
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      {open && (
        <>
          <div className="shrink-0 touch-none select-none" {...swipe}>
            <div className="flex justify-center pt-2" aria-hidden>
              <span className="h-1.5 w-10 rounded-full bg-border" />
            </div>
            {header ? (
              <>
                <h2 id={titleId} className="sr-only">
                  {title}
                </h2>
                {header}
              </>
            ) : (
              <div className={cn("flex items-center gap-2 px-4", hideClose && "pt-2")}>
                <h2 id={titleId} ref={hideClose ? titleRef : undefined} tabIndex={hideClose ? -1 : undefined} className="min-w-0 flex-1 py-1.5 text-title font-bold leading-snug outline-none">
                  {title}
                </h2>
                {!hideClose &&
                  (closeLabel ? (
                    <button type="button" onClick={onClose} className="-mr-2 min-h-11 shrink-0 rounded-lg px-2 text-lead font-semibold text-brand active:opacity-60">
                      {closeLabel}
                    </button>
                  ) : (
                    <button type="button" onClick={onClose} aria-label={tr("Tutup")} className="-mr-2.5 flex size-11 shrink-0 items-center justify-center rounded-full active:bg-accent">
                      <X aria-hidden className="size-6" />
                    </button>
                  ))}
              </div>
            )}
            {description && (
              <p id={descId} className={cn("px-4 text-note text-muted-foreground", header ? "mt-1 text-center" : hideClose ? "mt-1" : "-mt-1.5")}>
                {description}
              </p>
            )}
            <div className="h-2" />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4">{children}</div>
          <SheetNotice />
          {footer && <div className="shrink-0 border-t px-4 pt-3 pb-[calc(12px+var(--safe-bottom))]">{footer}</div>}
          {!footer && <div className="shrink-0 pb-[var(--safe-bottom)]" />}
        </>
      )}
    </dialog>
  );
}

/** A sheet's bottom action that belongs to a form inside it: stays visible while the form scrolls. */
export function SheetFooter({ children }: { children: ReactNode }) {
  return <div data-sheet-footer className="sticky -bottom-4 -mx-4 mt-4 -mb-4 border-t bg-surface px-4 pt-3 pb-3">{children}</div>;
}
