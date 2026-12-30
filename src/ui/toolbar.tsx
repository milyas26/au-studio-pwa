import type { ReactNode } from "react";
import { cn } from "~/lib/cn";

/** The bar at the bottom of a page with its one or two main actions as full buttons (Button size="bar"). Takes its own room: nothing is under it. */
export function BottomBar({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("border-t bg-background pb-[var(--safe-bottom)]", className)}>
      <div className="flex items-center gap-2.5 px-4 py-2">{children}</div>
    </div>
  );
}
