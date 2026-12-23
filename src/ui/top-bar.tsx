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
  /** A row under the header that stays with it (StatusBar). */
  bar?: ReactNode;
}) {
  const titleEl = titleButton ? (
    <h1 className="flex min-w-0">
    <button
      type="button"
      onClick={titleButton.onClick}
      aria-label={titleButton.label}
      aria-haspopup="dialog"
      className="flex min-h-11 min-w-0 items-center gap-1 rounded-lg px-1 font-semibold active:opacity-60"
    >
      <span className="truncate">{title}</span>
      {titleButton.edit ? (
        <Pencil aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
      ) : (
      <svg aria-hidden viewBox="0 0 12 12" className="size-3 shrink-0 text-muted-foreground">
        <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      )}
    </button>
    </h1>
  ) : (
    <h1 className={cn("truncate font-semibold", brand && "sr-only")}>{title}</h1>
  );
  return (
    <header className="sticky top-0 z-20 bg-background/92 pt-[var(--safe-top)] backdrop-blur-md">
      <div className="@container flex min-h-12 items-center gap-1 px-1.5">
        <div className={cn("flex min-w-0 items-center", compactBack ? "shrink-0" : "flex-1 basis-0")}>
          {brand && <span className="flex min-w-0 pl-2.5">{brand}</span>}
          {back && (
            <button
              type="button"
              onClick={onBack}
              aria-label={compactBack ? tr("Kembali ke $0", back) : undefined}
              className={cn("flex min-h-11 min-w-0 items-center gap-0.5 rounded-lg text-brand active:opacity-60", compactBack ? "min-w-11 justify-center" : "pr-2")}
            >
              <ChevronLeft aria-hidden className="size-6 shrink-0" strokeWidth={2.2} />
              {!compactBack && <span className="truncate text-body">{back}</span>}
            </button>
          )}
        </div>
        <div className={cn("flex min-w-0 text-lead", compactBack ? "flex-1" : "max-w-[60%] justify-center")}>{titleEl}</div>
        <div className={cn("flex min-w-0 items-center justify-end", compactBack ? "shrink-0" : "flex-1 basis-0")}>{action}</div>
      </div>
      {bar}
    </header>
  );
}
