import { tr } from "@/lib/ui-language";
import { Sheet } from "./sheet";
import { Button } from "./button";

/** "Hapus scene ini?" with the consequence spelled out, and the destructive button last. */
export function ConfirmSheet({
  open,
  onClose,
  title,
  description,
  confirmLabel,
  onConfirm,
  busy,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
  busy?: boolean;
}) {
  return (
    <Sheet open={open} onClose={onClose} title={title} description={description} hideClose>
      <div className="flex flex-col gap-2 pt-2">
        <Button size="lg" variant="destructive" onClick={onConfirm} disabled={busy}>
          {confirmLabel}
        </Button>
        <Button size="lg" variant="secondary" onClick={onClose} disabled={busy}>
          {tr("Batal")}
        </Button>
      </div>
    </Sheet>
  );
}
