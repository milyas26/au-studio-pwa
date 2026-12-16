import { useState } from "react";
import { Download, Loader2, Share } from "lucide-react";
import { toast } from "sonner";
import type { OutputSize } from "@/features/simulator/preview/output-sizes";
import { canShareFiles, downloadFile, haptic, shareFile, type SaveResult } from "~/platform";
import { cn } from "~/lib/cn";
import { Segmented } from "~/ui/segmented";
import { offerInstallOnce } from "~/features/install/offer";
import { LITE_SIZES, type LiteSizeId } from "./sizes";

type Action = "share" | "download";

/**
 * The bottom of Lihat and Pratinjau: the download size (an iOS segmented control) and two
 * buttons, Bagikan (the phone's share sheet) and Unduh (straight to the device). A browser that
 * can't share files gets Unduh alone.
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
      haptic("success");
      if (result === "saved") toast.success("Gambar diunduh", { description: `${shot.size.width}×${shot.size.height} px` });
      offerInstallOnce();
    } catch (err) {
      console.error("Gagal membuat gambar", err);
      toast.error("Gambar gagal dibuat", { description: "Coba lagi. Bila tetap gagal, tutup tab lain lalu ulangi." });
    } finally {
      setBusy(null);
    }
  };

  const button = (action: Action, filled: boolean) => (
    <button
      type="button"
      onClick={() => run(action)}
      disabled={!!busy}
      className={cn(
        "flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl text-[15px] font-semibold active:opacity-70 disabled:opacity-50",
        filled ? "bg-brand text-brand-foreground" : "bg-brand-soft text-brand",
      )}
    >
      {busy === action ? <Loader2 aria-hidden className="size-[18px] animate-spin" /> : action === "share" ? <Share aria-hidden className="size-[18px]" /> : <Download aria-hidden className="size-[18px]" />}
      {action === "share" ? "Bagikan" : "Unduh"}
    </button>
  );

  return (
    <div className="flex shrink-0 flex-col gap-2.5 px-4 pt-2 pb-3">
      <Segmented label="Ukuran gambar" options={LITE_SIZES.map((o) => ({ id: o.id, label: o.label, description: o.uses }))} value={sizeId} onChange={onSize} />
      <div className="flex gap-2.5">
        {share && button("share", true)}
        {button("download", !share)}
      </div>
      {busy && (
        <p role="status" className="sr-only">
          Membuat gambar…
        </p>
      )}
    </div>
  );
}
