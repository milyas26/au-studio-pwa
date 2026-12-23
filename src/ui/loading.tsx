import { tr } from "@/lib/ui-language";
import { LoaderCircle } from "lucide-react";
import { TopBar } from "./top-bar";

/** A part of a screen still loading (the phone in Lihat, an editor): a small spinner in its place, only once it takes a moment (`late`, styles.css). */
export function Loading() {
  return (
    <div className="late flex h-full min-h-32 items-center justify-center" role="status" aria-label={tr("Memuat")}>
      <LoaderCircle aria-hidden className="size-6 animate-spin text-muted-foreground" />
    </div>
  );
}

/** A whole screen still loading: Kembali works meanwhile. */
export function ScreenLoading() {
  return (
    <div className="late">
      <TopBar title="" back={tr("Kembali")} />
      <Loading />
    </div>
  );
}

/** A sheet still loading: a spinner over the screen it will open on. */
export function SheetLoading() {
  return (
    <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center">
      <div className="late rounded-2xl bg-surface p-2 shadow-soft [&>*]:size-12 [&>*]:min-h-0">
        <Loading />
      </div>
    </div>
  );
}
