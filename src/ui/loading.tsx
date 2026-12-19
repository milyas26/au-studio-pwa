import { tr } from "@/lib/ui-language";
import { LoaderCircle } from "lucide-react";

/** A part of a screen still loading (the phone in Lihat, an editor): a small spinner in its place. */
export function Loading() {
  return (
    <div className="flex h-full min-h-32 items-center justify-center" role="status" aria-label={tr("Memuat")}>
      <LoaderCircle aria-hidden className="size-6 animate-spin text-muted-foreground" />
    </div>
  );
}
