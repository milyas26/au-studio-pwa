import type { ButtonHTMLAttributes } from "react";
import { cn } from "~/lib/cn";

/** A pill in a row that scrolls sideways (ChipRow). Drawn 32pt tall, takes taps 44pt tall. */
export function Chip({ on, className, children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { on?: boolean }) {
  return (
    <button type="button" className={cn("group flex min-h-11 shrink-0 items-center", className)} {...props}>
      <span
        className={cn(
          "flex min-h-8 min-w-12 items-center justify-center rounded-full px-3 text-note font-semibold whitespace-nowrap tabular-nums transition-colors",
          on ? "bg-brand text-brand-foreground" : "bg-secondary text-foreground/80 group-active:bg-accent",
        )}
      >
        {children}
      </span>
    </button>
  );
}

export const chipRow = "flex gap-1.5 overflow-x-auto overscroll-x-contain px-4 [scrollbar-width:none]";
