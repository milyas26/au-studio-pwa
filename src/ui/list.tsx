import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "~/lib/cn";

/** A grouped list, iOS style: rounded card, hairline separators. */
export function ListGroup({ title, children, footer, className }: { title?: string; children: ReactNode; footer?: ReactNode; className?: string }) {
  return (
    <section className={cn("px-4", className)}>
      {title && <h2 className="px-1 pb-1.5 text-caption font-medium uppercase tracking-wide text-muted-foreground">{title}</h2>}
      <ul className="divide-y overflow-hidden rounded-2xl bg-surface shadow-soft">{children}</ul>
      {footer && <p className="px-1 pt-1.5 text-caption text-muted-foreground">{footer}</p>}
    </section>
  );
}

/** A row's leading icon on a small rounded square. */
export const RowIcon = ({ children }: { children: ReactNode }) => (
  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-foreground [&>svg]:size-4.5">{children}</span>
);

/** One row: a leading visual, a title with an optional second line, a trailing detail. The whole row is one tap target. */
export function ListRow({
  leading,
  title,
  subtitle,
  trailing,
  onClick,
  chevron = !!onClick,
  destructive,
  disabled,
  label,
}: {
  leading?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  trailing?: ReactNode;
  onClick?: () => void;
  chevron?: boolean;
  destructive?: boolean;
  disabled?: boolean;
  /** Accessible name when the visible text isn't enough. */
  label?: string;
}) {
  const body = (
    <>
      {leading && <span className="flex shrink-0 items-center">{leading}</span>}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className={cn("truncate text-body", destructive && "text-destructive")}>{title}</span>
        {subtitle && <span className="truncate text-caption text-muted-foreground">{subtitle}</span>}
      </span>
      {trailing && <span className="shrink-0 text-note text-muted-foreground">{trailing}</span>}
      {chevron && <ChevronRight aria-hidden className="size-4.5 shrink-0 text-muted-foreground/70" />}
    </>
  );
  const cls = "flex min-h-11 w-full items-center gap-3 px-4 py-2.5 text-left";
  return (
    <li>
      {onClick ? (
        <button type="button" onClick={onClick} disabled={disabled} aria-label={label} className={cn(cls, "active:bg-accent disabled:opacity-50")}>
          {body}
        </button>
      ) : (
        <div className={cls}>{body}</div>
      )}
    </li>
  );
}
