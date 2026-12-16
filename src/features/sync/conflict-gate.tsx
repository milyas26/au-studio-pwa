import { lazy, Suspense } from "react";
import { useSyncStore } from "@/features/sync/sync-store";

const ConflictSheet = lazy(() => import("./conflict-sheet").then((m) => ({ default: m.ConflictSheet })));

/** The conflict sheet's code loads only when a workspace actually has a conflict. */
export function ConflictGate() {
  const id = useSyncStore((s) => s.conflictProjectId);
  if (!id) return null;
  return (
    <Suspense fallback={null}>
      <ConflictSheet />
    </Suspense>
  );
}
