import { tr } from "../../../../app/src/lib/ui-language.ts";
import { toast } from "sonner";
import { installKind, promptInstall } from "~/platform/pwa";

const KEY = "au-lite:install-offered";

/**
 * Ajakan instal (Lite 21): once, after the first picture is saved, never on arrival. Shown at most
 * once per phone, whether it was taken or closed. Android gets its install dialog; iOS has none,
 * so it gets the steps. Already installed (standalone): `installKind` is null and nothing shows.
 */
export function offerInstallOnce() {
  const kind = installKind();
  if (!kind || localStorage.getItem(KEY)) return;
  localStorage.setItem(KEY, new Date().toISOString());
  setTimeout(() => {
    if (kind === "prompt") {
      toast(tr("Pasang AU Studio di layar utama?"), {
        description: tr("Buka langsung dari ikon, tanpa cari tab browser."),
        duration: 12000,
        action: { label: tr("Pasang"), onClick: () => void promptInstall() },
      });
    } else {
      toast(tr("Simpan AU Studio di layar utama"), {
        description: tr("Ketuk Bagikan di bawah, lalu pilih “Tambah ke Layar Utama”."),
        duration: 12000,
      });
    }
  }, 1200);
}
