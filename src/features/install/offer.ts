import { tr } from "../../../../app/src/lib/ui-language.ts";
import { toast } from "sonner";
import { openInstallGuide } from "./install-guide";
import { installKind, promptInstall } from "~/platform/pwa";

const KEY = "au-lite:install-offered";

/**
 * Ajakan instal (Lite 21): once, after the first picture is saved, never on arrival. Shown at most
 * once per phone, whether it was taken or closed. Android gets its install dialog; iOS has none,
 * so its button opens the steps (install-guide). Later: the Akun sheet on Beranda. Already installed (standalone): `installKind` is null and nothing shows.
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
      toast(tr("Pasang AU Studio di layar utama?"), {
        description: tr("Buka langsung dari ikon, tanpa cari tab browser."),
        duration: 12000,
        action: { label: tr("Lihat caranya"), onClick: openInstallGuide },
      });
    }
  }, 1200);
}
