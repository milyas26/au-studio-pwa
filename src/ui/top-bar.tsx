import { tr } from "@/lib/ui-language";
import type { ReactNode } from "react";
import { ChevronLeft, Pencil } from "lucide-react";
import { goBack } from "~/lib/router";
import { cn } from "~/lib/cn";

/**
 * The header of every screen: Kembali on the left (a word, not only an arrow), the title,
 * and at most one action on the right. Sits under the status bar (safe area).
 */
export function TopBar({
  title,
  back,
  onBack = goBack,
  action,
  brand,
  titleButton,
  compactBack,
  large,
  subtitle,
  bar,
}: {
  title: ReactNode;
  /** Label of the back button; none on top-level screens. */
  back?: string;
  onBack?: () => void;
  action?: ReactNode;
  /** The app's logo on the left, level with the action (Beranda). The title is then for screen readers only. */
  brand?: ReactNode;
  /** The title opens something: a choice (the scene switcher), or with `edit` its own text to change. */
  titleButton?: { onClick: () => void; label: string; edit?: boolean };
  /** Only the arrow shows (the label is still read out): for headers with a title button and an action. */
  compactBack?: boolean;
  /** The title large and beside the arrow: a workspace and its pages. */
  large?: boolean;
  /** A small line under a `large` title. */
  subtitle?: ReactNode;
  /** A row under the header that stays with it (StatusBar). */
  bar?: ReactNode;
}) {
  const arrowOnly = compactBack || large;
  const chevron = (
    <svg aria-hidden viewBox="0 0 12 12" className="size-3.5 shrink-0 text-muted-foreground">
      <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
  const titleEl = titleButton ? (
    <h1 className="flex min-w-0">
    <button
      type="button"
      onClick={titleButton.onClick}
      aria-label={titleButton.label}
      aria-haspopup="dialog"
      className={cn("flex min-h-11 min-w-0 items-center rounded-lg px-1 active:opacity-60", large ? "gap-2 font-bold" : "gap-1 font-semibold")}
    >
      <span className="min-w-0 text-left">
        <span className="flex min-w-0 items-center gap-1.5 leading-tight">
          <span className="truncate pb-0.5">{title}</span>
          {subtitle && chevron}
        </span>
        {subtitle && <span className="block truncate text-note leading-tight font-normal text-muted-foreground">{subtitle}</span>}
      </span>
      {titleButton.edit ? (
        <Pencil aria-hidden className={cn("shrink-0 text-muted-foreground", large ? "size-4.5" : "size-3.5")} />
      ) : (
        !subtitle && chevron
      )}
    </button>
    </h1>
  ) : (
    <h1 className={cn("truncate", large ? "px-1 font-bold" : "font-semibold", brand && "sr-only")}>{title}</h1>
  );
  return (
    <header className="sticky top-0 z-20 bg-background/92 pt-[var(--safe-top)] backdrop-blur-md">
      <div className={cn("@container flex items-center gap-1 px-1.5", subtitle ? "min-h-15" : "min-h-12")}>
        <div className={cn("flex min-w-0 items-center", arrowOnly ? "shrink-0" : "flex-1 basis-0")}>
          {brand && <span className="flex min-w-0 pl-2.5">{brand}</span>}
          {back && (
            <button
              type="button"
              onClick={onBack}
              aria-label={arrowOnly ? tr("Kembali ke $0", back) : undefined}
              className={cn("flex min-h-11 min-w-0 items-center gap-0.5 rounded-lg active:opacity-60", large ? "text-foreground" : "text-brand", arrowOnly ? "min-w-11 justify-center" : "pr-2")}
            >
              <ChevronLeft aria-hidden className="size-6 shrink-0" strokeWidth={2.2} />
              {!arrowOnly && <span className="truncate text-body">{back}</span>}
            </button>
          )}
        </div>
        <div className={cn("flex min-w-0", large ? "text-head" : "text-lead", arrowOnly ? "flex-1" : "max-w-[60%] justify-center")}>{titleEl}</div>
        <div className={cn("flex min-w-0 items-center justify-end", arrowOnly ? "shrink-0" : "flex-1 basis-0")}>{action}</div>
      </div>
      {bar}
    </header>
  );
}
