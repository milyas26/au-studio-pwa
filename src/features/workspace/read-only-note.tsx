import { Eye } from "lucide-react";

/** The demo can be read and downloaded, not changed (same rule as the studio). */
export function ReadOnlyNote() {
  return (
    <p className="mx-4 mb-3 flex items-start gap-2 rounded-2xl bg-secondary px-3.5 py-3 text-[14px]">
      <Eye aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <span>Workspace demo hanya untuk dilihat dan diunduh. Buat workspace sendiri dari Beranda untuk menulis.</span>
    </p>
  );
}
