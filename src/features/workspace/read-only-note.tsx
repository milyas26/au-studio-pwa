import { tr } from "@/lib/ui-language";
import { useState } from "react";
import { House, Lock } from "lucide-react";
import { navigate, whenSettled } from "~/lib/router";
import { Sheet } from "~/ui/sheet";
import { ListGroup, ListRow } from "~/ui/list";

/**
 * The demo can be read and downloaded, not changed (same rule as the studio). Shown as a lock
 * in the header (not an eye: that is Pratinjau) instead of a note over the content; a tap explains it.
 */
export function ReadOnlyBadge() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={tr("Workspace demo, hanya dilihat. Ketuk untuk info")}
        aria-haspopup="dialog"
        className="flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground active:opacity-60"
      >
        <Lock aria-hidden className="size-5" />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={tr("Workspace demo")}>
        <p className="text-[14px] leading-relaxed">
          {tr("Workspace demo hanya untuk dilihat dan diunduh. Editornya bisa dibuka untuk melihat cara menulisnya, tapi isinya tidak bisa diubah. Buat workspace sendiri dari Beranda untuk menulis.")}
        </p>
        <ListGroup className="-mx-4 mt-4">
          <ListRow
            leading={<House aria-hidden className="size-5 text-brand" />}
            title={tr("Ke Beranda")}
            onClick={() => {
              setOpen(false);
              // After the sheet's history entry is gone (as ActionSheet does).
              setTimeout(() => whenSettled(() => navigate({ name: "home" })), 0);
            }}
          />
        </ListGroup>
      </Sheet>
    </>
  );
}
