import type { ReactNode } from "react";

/**
 * A page whose bars take their own room: the header sticks to the top, `bottom` (the tab bar,
 * the save bar) to the bottom, and the content is never under either.
 */
export function Page({ header, children, bottom }: { header: ReactNode; children: ReactNode; bottom?: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      {header}
      <main className="flex-1 pb-6">{children}</main>
      <div className="sticky bottom-0 z-20">{bottom}</div>
    </div>
  );
}
