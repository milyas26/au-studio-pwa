import { tr } from "@/lib/ui-language";
import { useState } from "react";
import { Check, ChevronDown, Crop, Download, Loader2, Share, X } from "lucide-react";
import { toast } from "sonner";
import { track } from "@/lib/analytics";
import { RadioGroup } from "@/components/ui/radio-group";
import { getOutputSize, isCustomSize, type OutputSize } from "@/features/simulator/preview/output-sizes";
import { canShareFiles, downloadFile, haptic, shareFile, type SaveResult } from "~/platform";
import { cn } from "~/lib/cn";
import { Button } from "~/ui/button";
import { Sheet } from "~/ui/sheet";
import { offerInstallOnce } from "~/features/install/offer";
import { liteSizeOptions, type LiteSizeId } from "./sizes";

type Action = "share" | "download";

/** The size's shape, drawn small. */
function Shape({ size, on }: { size: OutputSize; on: boolean }) {
  const k = 20 / Math.max(size.width, size.height);
  return (
    <span aria-hidden className="flex size-6 shrink-0 items-center justify-center">
      <span className={cn("rounded-[4px] border-2", on ? "border-brand" : "border-control")} style={{ width: size.width * k, height: size.height * k }} />
    </span>
  );
}

export function SizeSheet({ open, onClose, sizeId, onSize }: { open: boolean; onClose: () => void; sizeId: LiteSizeId; onSize: (id: LiteSizeId) => void }) {
  return (
    <Sheet open={open} onClose={onClose} title={tr("Ukuran gambar")}>
      <RadioGroup aria-label={tr("Ukuran gambar")} className="-mx-4 flex flex-col">
        {liteSizeOptions(sizeId).map((o) => {
          const on = o.id === sizeId;
          return (
            <button
              key={o.label}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => {
                onSize(o.id);
                onClose();
              }}
              className="flex min-h-13 w-full items-center gap-4 px-4 py-2 text-left active:bg-accent"
            >
              <Shape size={getOutputSize(o.id)} on={on} />
              <span className={cn("shrink-0 text-lead font-medium", on && "font-semibold text-brand")}>{o.label}</span>
              <span className="min-w-0 flex-1 text-right text-body text-muted-foreground">{o.uses}</span>
              {on && <Check aria-hidden className="size-5 shrink-0 text-brand" />}
            </button>
          );
        })}
      </RadioGroup>
    </Sheet>
  );
}

const PILL = "min-h-11 rounded-full px-4 [&>svg]:size-5 [&>svg]:shrink-0";

/**
 * Every button of Pratinjau in the sheet's header row, so the phone gets the rest of the sheet:
 * close, the picture's size (opens SizeSheet), Bagikan (the phone's share sheet) and Unduh
 * (straight to the device). A browser that can't share files has no Bagikan.
 */
export function ExportBar({
  sizeId,
  onPickSize,
  onClose,
  capture,
}: {
  sizeId: LiteSizeId;
  onPickSize: () => void;
  onClose: () => void;
  /** Takes the picture: the PNG, its file name and the size it was made at. */
  capture: () => Promise<{ blob: Blob; name: string; size: OutputSize } | null>;
}) {
  const [busy, setBusy] = useState<Action | null>(null);
  const [share] = useState(canShareFiles);
  const current = liteSizeOptions(sizeId).find((o) => o.id === sizeId);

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

  return (
    <div className="flex items-center gap-1.5 pt-1 pr-3 pl-1 min-[360px]:gap-2">
      <Button size="icon" variant="ghost" onClick={onClose} aria-label={tr("Tutup")} className="-mr-1">
        <X aria-hidden className="size-6" />
      </Button>
      <Button variant="neutral" onClick={onPickSize} aria-haspopup="dialog" aria-label={tr("Ukuran gambar: $0", current?.label ?? "")} className={cn(PILL, "min-w-0 gap-1.5 px-3.5")}>
        {/* "Atur sendiri" needs the icon's room; the crop box then shows the size. */}
        {!isCustomSize(getOutputSize(sizeId)) && <Crop aria-hidden className="max-[359px]:hidden" />}
        <span className="truncate">{current?.label}</span>
        <ChevronDown aria-hidden className="text-muted-foreground" />
      </Button>
      <span className="flex-1" />
      {share && (
        <Button size="icon" variant="neutral" onClick={() => run("share")} disabled={!!busy} aria-label={tr("Bagikan")}>
          {busy === "share" ? <Loader2 aria-hidden className="size-5 animate-spin" /> : <Share aria-hidden className="size-5" />}
        </Button>
      )}
      <Button onClick={() => run("download")} disabled={!!busy} className={cn(PILL, "shrink-0 text-lead max-[359px]:text-body")}>
        {busy === "download" ? <Loader2 aria-hidden className="animate-spin" /> : <Download aria-hidden />}
        {tr("Unduh")}
      </Button>
      {busy && (
        <p role="status" className="sr-only">
          {tr("Membuat gambar…")}
        </p>
      )}
    </div>
  );
}
