import { useState, type ReactNode } from "react";
import { toast, useSonner } from "sonner";
import { cn } from "~/lib/cn";

/**
 * A notification that comes while a sheet is open, shown in the sheet: the notifications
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
    <div aria-live="polite" className="shrink-0">
      {t && (
        <div className={cn("mx-4 mb-2 flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-note", t.type === "error" ? "bg-destructive/10" : "bg-secondary")}>
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{text(t.title)}</p>
            {t.description && <p className="text-muted-foreground">{text(t.description)}</p>}
          </div>
          {action && (
            <button
              type="button"
              className="min-h-11 shrink-0 rounded-lg px-2 font-semibold text-brand active:opacity-60"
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
