import type { ReactNode } from "react";

/** An empty screen always says what to do next, with one clear action (Prinsip UX clean). */
export function EmptyState({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-8 py-14 text-center">
      {icon && <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">{icon}</div>}
      <h2 className="text-[18px] font-semibold">{title}</h2>
      {text && <p className="mt-1.5 max-w-72 text-[15px] text-muted-foreground">{text}</p>}
      {action && <div className="mt-5 w-full max-w-72">{action}</div>}
    </div>
  );
}
