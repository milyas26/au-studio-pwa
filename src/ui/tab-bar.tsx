import { tr } from "@/lib/ui-language";
import type { ReactNode } from "react";
import { cn } from "~/lib/cn";

export interface TabItem<T extends string> {
  id: T;
  label: string;
  icon: ReactNode;
}

/** The bottom tab bar of a workspace (Cerita, Karakter, Lainnya). Shown only at that level, never over a scene. Inside PageBottom. */
export function TabBar<T extends string>({ items, current, onSelect }: { items: TabItem<T>[]; current: T; onSelect: (id: T) => void }) {
  return (
    <nav aria-label={tr("Bagian workspace")} className="border-t bg-background/95 pb-[var(--safe-bottom)] backdrop-blur-md">
      <ul className="flex">
        {items.map((item) => {
          const active = item.id === current;
          return (
            <li key={item.id} className="flex-1">
              <button
                type="button"
                data-haptic="select"
                onClick={() => onSelect(item.id)}
                aria-current={active ? "page" : undefined}
                className={cn("flex min-h-12 w-full flex-col items-center justify-center gap-0.5 text-caption font-medium", active ? "text-brand" : "text-muted-foreground active:text-foreground")}
              >
                <span aria-hidden className="[&>svg]:size-6">
                  {item.icon}
                </span>
                {item.label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
