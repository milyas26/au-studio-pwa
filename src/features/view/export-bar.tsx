import { tr } from "@/lib/ui-language";
import { useState } from "react";
import { Download, Loader2, Share } from "lucide-react";
import { toast } from "sonner";
import { track } from "@/lib/analytics";
import type { OutputSize } from "@/features/simulator/preview/output-sizes";
import { canShareFiles, downloadFile, haptic, shareFile, type SaveResult } from "~/platform";
import { cn } from "~/lib/cn";
import { Segmented } from "~/ui/segmented";
import { offerInstallOnce } from "~/features/install/offer";
import { liteSizeOptions, type LiteSizeId } from "./sizes";

type Action = "share" | "download";

/**
 * The bottom of Lihat and Pratinjau: the download size (an iOS segmented control) over a toolbar
 * with Bagikan (the phone's share sheet) on the left and Unduh (straight to the device) on the
 * right. A browser that can't share files gets Unduh alone.
 */
export function ExportBar({
  sizeId,
  onSize,
  capture,
}: {
  sizeId: LiteSizeId;
  onSize: (id: LiteSizeId) => void;
  /** Takes the picture: the PNG, its file name and the size it was made at. */
  capture: () => Promise<{ blob: Blob; name: string; size: OutputSize } | null>;
}) {
  const [busy, setBusy] = useState<Action | null>(null);
  const [share] = useState(canShareFiles);

  const run = async (action: Action) => {
    if (busy) return;
    setBusy(action);
    try {
      const shot = await capture();
      if (!shot) return;
      const file = new File([shot.blob], shot.name, { type: "image/png" });
      const result: SaveResult = action === "share" ? await shareFile(file) : downloadFile(file);
      if (result === "cancelled") return;
      track("export", { count: 1, size: shot.size.id, via: result === "shared" ? "share" : "download" });
      haptic("success");
      if (result === "saved") toast.success(tr("Gambar diunduh"), { description: `${shot.size.width}×${shot.size.height} px` });
      offerInstallOnce();
    } catch (err) {
      console.error(tr("Gagal membuat gambar"), err);
      toast.error(tr("Gambar gagal dibuat"), { description: tr("Coba lagi. Bila tetap gagal, tutup tab lain lalu ulangi.") });
    } finally {
      setBusy(null);
    }
  };

  const button = (action: Action) => (
    <button
      type="button"
      onClick={() => run(action)}
      disabled={!!busy}
      className="flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-lead font-semibold text-brand active:opacity-50 disabled:opacity-40"
    >
      {busy === action ? <Loader2 aria-hidden className="size-5 animate-spin" /> : action === "share" ? <Share aria-hidden className="size-5" /> : <Download aria-hidden className="size-5" />}
      {action === "share" ? tr("Bagikan") : tr("Unduh")}
    </button>
  );

  return (
    <div className="lite-export-bar shrink-0">
      <div className="px-4 pt-1 pb-2">
        <Segmented label={tr("Ukuran gambar")} options={liteSizeOptions(sizeId).map((o) => ({ id: o.id, label: o.label, description: o.uses }))} value={sizeId} onChange={onSize} />
      </div>
      {/* An iOS toolbar: a hairline on top, its actions as tinted text at the two ends. */}
      <div className={cn("flex min-h-12 items-center border-t px-2", share ? "justify-between" : "justify-end")}>
        {share && button("share")}
        {button("download")}
      </div>
      {busy && (
        <p role="status" className="sr-only">
          {tr("Membuat gambar…")}
        </p>
      )}
    </div>
  );
}
