import { useState, type ReactNode } from "react";
import { CircleAlert, CircleCheck } from "lucide-react";
import { toast, useSonner } from "sonner";

/**
 * A notification that comes while a sheet is open: a toast over the sheet's lower end, moving nothing.
 * It is drawn in the sheet: the notifications
 * themselves are under it, dimmed and out of reach (a modal <dialog> is above everything else).
 * Only ones raised since the sheet opened; "Versi baru tersedia" stays until answered, so it waits.
 */
export function SheetNotice() {
  const { toasts } = useSonner();
  // Sonner hands a new listener the ones still showing too.
  const [before] = useState(() => new Set(toast.getToasts().map((x) => x.id)));
  const t = toasts.find((x) => x.duration !== Infinity && !before.has(x.id));
  const text = (node: ReactNode | (() => ReactNode)) => (typeof node === "function" ? node() : node);
  const action = t?.action && typeof t.action === "object" && "onClick" in t.action ? t.action : undefined;
  return (
    <div aria-live="polite" className="relative z-10 h-0 shrink-0">
      {t && (
        <div
          key={t.id}
          className="pointer-events-none absolute inset-x-4 bottom-3 flex items-center gap-3 rounded-xl border bg-popover px-3.5 py-2.5 text-note text-popover-foreground shadow-float [animation:fade-in_180ms_ease-out] in-[dialog:has([data-sheet-footer])]:bottom-20"
        >
          {t.type === "success" && <CircleCheck aria-hidden className="size-5 shrink-0" />}
          {t.type === "error" && <CircleAlert aria-hidden className="size-5 shrink-0 text-destructive" />}
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{text(t.title)}</p>
            {t.description && <p className="text-muted-foreground">{text(t.description)}</p>}
          </div>
          {action && (
            <button
              type="button"
              className="pointer-events-auto min-h-11 shrink-0 rounded-lg px-2 font-semibold text-brand active:opacity-60"
              onClick={(e) => {
                action.onClick(e);
                toast.dismiss(t.id);
              }}
            >
              {action.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
