import { tr } from "@/lib/ui-language";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { openLayer } from "~/lib/router";
import { cn } from "~/lib/cn";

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
  closeLabel = tr("Tutup"),
  centered,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
  /** The header button that closes it: "Tutup", or what closing leads to ("Edit" over an editor). */
  closeLabel?: string;
  /** A navigation-bar header (iOS): the title centred, the close button bold on the right. */
  centered?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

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
        e.preventDefault();
        onClose();
      }}
      // A tap on the dimmed backdrop (the dialog element itself, outside its content) closes it.
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      {open && (
        <>
          <div className="flex shrink-0 justify-center pt-2" aria-hidden>
            <span className="h-1.5 w-10 rounded-full bg-border" />
          </div>
          {centered ? (
            <div className="grid min-h-11 shrink-0 grid-cols-[1fr_auto_1fr] items-center px-2">
              <span />
              <h2 id={titleId} className="truncate text-[15px] font-semibold">
                {title}
              </h2>
              <button type="button" onClick={onClose} className="min-h-11 justify-self-end rounded-lg px-2 text-[15px] font-semibold text-brand active:opacity-60">
                {closeLabel}
              </button>
              {description && (
                <p id={descId} className="col-span-3 -mt-1 pb-1 text-center text-[12px] text-muted-foreground">
                  {description}
                </p>
              )}
            </div>
          ) : (
            <div className={cn("flex shrink-0 gap-2 px-4 pt-1 pb-2", description ? "items-start" : "items-center")}>
              <div className="min-w-0 flex-1">
                <h2 id={titleId} className="text-[15px] font-semibold leading-snug">
                  {title}
                </h2>
                {description && (
                  <p id={descId} className="mt-0.5 text-[12px] text-muted-foreground">
                    {description}
                  </p>
                )}
              </div>
              <button type="button" onClick={onClose} className="-mr-2 min-h-11 shrink-0 rounded-lg px-2 text-[14px] text-brand active:opacity-60">
                {closeLabel}
              </button>
            </div>
          )}
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4">{children}</div>
          {footer && <div className="shrink-0 border-t px-4 pt-3 pb-[calc(12px+var(--safe-bottom))]">{footer}</div>}
          {!footer && <div className="shrink-0 pb-[var(--safe-bottom)]" />}
        </>
      )}
    </dialog>
  );
}

/** A sheet's bottom action that belongs to a form inside it: stays visible while the form scrolls. */
export function SheetFooter({ children }: { children: ReactNode }) {
  return <div className="sticky bottom-0 -mx-4 mt-4 -mb-4 border-t bg-surface px-4 pt-3 pb-3">{children}</div>;
}
