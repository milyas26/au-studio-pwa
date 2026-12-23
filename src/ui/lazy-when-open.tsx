import { lazy, Suspense, useState, type ComponentType } from "react";
import { SheetLoading } from "./loading";

/**
 * A sheet whose code loads the first time it opens, not with the screen under it (Lite 02 budget).
 * Once loaded it stays mounted, so closing animates and opening again is instant.
 */
export function lazyWhenOpen<P extends { open: boolean }>(load: () => Promise<ComponentType<P>>) {
  const Lazy = lazy(() => load().then((C) => ({ default: C })));
  return function WhenOpen(props: P) {
    const [seen, setSeen] = useState(props.open);
    // Remember that it opened (state from an earlier render, the pattern React documents).
    if (props.open && !seen) setSeen(true);
    if (!seen) return null;
    return (
      <Suspense fallback={props.open ? <SheetLoading /> : null}>
        <Lazy {...props} />
      </Suspense>
    );
  };
}
