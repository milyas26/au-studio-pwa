import type { ReactNode } from "react";
import { Sheet } from "./sheet";
import { cn } from "~/lib/cn";
import { whenSettled } from "~/lib/router";

export interface Action {
  /** When two actions can have the same label (chapters). */
  id?: string;
  label: string;
  icon?: ReactNode;
  onSelect: () => void;
  destructive?: boolean;
  hint?: string;
}

/** A short list of actions for one thing (a scene, a block, a message). Closes, then runs the action. */
export function ActionSheet({ open, onClose, title, description, actions }: { open: boolean; onClose: () => void; title: string; description?: string; actions: Action[] }) {
  return (
    <Sheet open={open} onClose={onClose} title={title} description={description}>
      <ul className="divide-y overflow-hidden rounded-2xl border bg-surface">
        {actions.map((a) => (
          <li key={a.id ?? a.label}>
            <button
              type="button"
              onClick={() => {
                onClose();
                // After the sheet's history entry is gone, so an action that opens a page or another sheet starts clean.
                setTimeout(() => whenSettled(a.onSelect), 0);
              }}
              className={cn("flex min-h-11 w-full items-center gap-3 px-4 py-2.5 text-left text-body active:bg-accent", a.destructive && "text-destructive")}
            >
              {a.icon && (
                <span aria-hidden className="[&>svg]:size-5">
                  {a.icon}
                </span>
              )}
              <span className="min-w-0 flex-1">
                {a.label}
                {a.hint && <span className="block text-caption text-muted-foreground">{a.hint}</span>}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
