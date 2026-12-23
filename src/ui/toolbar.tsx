import type { ReactNode } from "react";
import { CirclePlus } from "lucide-react";
import { cn } from "~/lib/cn";

/**
 * The bar at the bottom of a screen, the way iOS draws it (Notes, Reminders): translucent, a
 * hairline on top, its actions as tinted text. Pages that use it leave room for it
 * (TOOLBAR_SPACE) so nothing ends up under it.
 */
export function BottomToolbar({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("fixed lite-fixed-x bottom-0 z-10 border-t bg-background/90 pb-[var(--safe-bottom)] backdrop-blur-md", className)}>
      <div className="flex min-h-12 items-center justify-between px-3">{children}</div>
    </div>
  );
}

/** Space a page keeps free at its end for the toolbar. */
export const TOOLBAR_SPACE = "pb-[calc(64px+var(--safe-bottom))]";

/** A "new item" action: a filled plus and a label in the tint colour (iOS Reminders' New Reminder, Add List). */
export function AddButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="-ml-1 flex min-h-11 items-center gap-1.5 rounded-lg px-1 text-lead font-semibold text-brand active:opacity-50">
      <CirclePlus aria-hidden className="size-[22px] fill-brand text-background" strokeWidth={2.4} />
      {children}
    </button>
  );
}
