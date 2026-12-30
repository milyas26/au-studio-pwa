import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "~/lib/cn";

/** A list straight on the page: no card, rows the full width of the screen, a heading over it when it needs one. */
export function FlatList({ title, children, footer }: { title?: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <section>
      {title && <h2 className="px-4 pb-1 text-title font-bold">{title}</h2>}
      <ul>{children}</ul>
      {footer && <div className="px-4 pt-1 text-note text-muted-foreground">{footer}</div>}
    </section>
  );
}

/** One row of a FlatList: an icon or a picture, a title with an optional second line. The whole row is one tap target. */
export function FlatRow({
  leading,
  title,
  subtitle,
  trailing,
  onClick,
  chevron = !!onClick,
  destructive,
  label,
}: {
  leading?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  /** At the row's end: a value, a menu, or where a link goes. */
  trailing?: ReactNode;
  onClick?: () => void;
  chevron?: boolean;
  destructive?: boolean;
  /** Accessible name when the visible text isn't enough. */
  label?: string;
}) {
  const body = (
    <>
      {leading && <span className="flex shrink-0 items-center [&>svg]:size-6">{leading}</span>}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-lead font-medium">{title}</span>
        {subtitle && <span className="truncate text-body text-muted-foreground">{subtitle}</span>}
      </span>
      {trailing && <span className="flex shrink-0 items-center text-control">{trailing}</span>}
      {chevron && <ChevronRight aria-hidden className="size-5 shrink-0 text-control" />}
    </>
  );
  const cls = cn("flex min-h-15 w-full items-center gap-4 px-4 py-2 text-left", destructive && "text-destructive");
  return (
    <li>
      {onClick ? (
        <button type="button" onClick={onClick} aria-label={label} className={cn(cls, "active:bg-accent")}>
          {body}
        </button>
      ) : (
        <div className={cls}>{body}</div>
      )}
    </li>
  );
}
