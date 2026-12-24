import { tr, setUiLanguage, uiLanguage } from "@/lib/ui-language";
import { useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { LEGAL_LINKS as LEGAL } from "@/features/account/legal-links";
import { openInstallGuide } from "~/features/install/install-guide";
import { openExternal } from "~/platform";
import { installKind, promptInstall } from "~/platform/pwa";
import { keepStorage, storageKept } from "~/platform/storage";
import { ListGroup, ListRow } from "~/ui/list";

const external = <ExternalLink aria-hidden className="size-4" />;

/** What belongs to the app on this phone, not to one workspace: for the account and for guests alike. */
export function AppSettings({ signedIn, onTheme, leave }: { signedIn: boolean; onTheme: () => void; /** Closes the sheet this is in, then runs what comes next. */ leave: (then: () => void) => void }) {
  const [install, setInstall] = useState(installKind);
  return (
    <div className="space-y-4">
      <ListGroup className="-mx-4">
        <li>
          <label className="flex min-h-12 items-center justify-between gap-3 px-4 text-body">
            {tr("Bahasa aplikasi")}
            <select
              className="min-h-11 bg-transparent text-brand"
              value={uiLanguage()}
              onChange={(e) =>
                void setUiLanguage(e.target.value === "en" ? "en" : "id").catch(() => toast.error(tr("Bahasa Inggris belum bisa dimuat. Periksa koneksimu dan coba lagi.")))
              }
            >
              <option value="id">Indonesia</option>
              <option value="en">English</option>
            </select>
          </label>
        </li>
        <ListRow title={tr("Tema tampilan")} subtitle={tr("Atur warna dan motif sendiri")} onClick={onTheme} />
        {install && (
          <ListRow
            title={tr("Pasang di layar utama")}
            subtitle={tr("Buka langsung dari ikon")}
            onClick={() => (install === "ios" ? leave(openInstallGuide) : void promptInstall().then(() => setInstall(installKind())))}
          />
        )}
      </ListGroup>
      <Storage signedIn={signedIn} />
      <ListGroup className="-mx-4">
        <ListRow title={tr("Kebijakan privasi")} chevron={false} trailing={external} onClick={() => openExternal(LEGAL.privacy.href)} />
        <ListRow title={tr("Syarat layanan")} chevron={false} trailing={external} onClick={() => openExternal(LEGAL.terms.href)} />
      </ListGroup>
    </div>
  );
}

/**
 * Whether this phone keeps Lite's data (Lite 21). Not kept: the browser may clear it when space
 * runs low or Lite goes unused for weeks; a tap asks again. Workspaces in the account stay there.
 */
function Storage({ signedIn }: { signedIn: boolean }) {
  const [kept, setKept] = useState<boolean | undefined>();
  useEffect(() => {
    let live = true;
    void storageKept().then((v) => live && setKept(v));
    return () => {
      live = false;
    };
  }, []);
  if (kept === undefined) return null;
  if (kept)
    return (
      <ListGroup className="-mx-4">
        <ListRow title={tr("Penyimpanan di HP ini")} trailing={tr("Aman")} />
      </ListGroup>
    );
  const ask = async () => {
    const ok = !!(await keepStorage(true));
    setKept(ok);
    if (ok) toast.success(tr("Browser tidak akan menghapus data di HP ini"));
    else toast(tr("Browser belum mengizinkan"), { description: tr("Pasang AU Studio di layar utama supaya datanya lebih aman.") });
  };
  return (
    <ListGroup
      className="-mx-4"
      footer={
        signedIn
          ? tr("Browser bisa menghapus data di HP ini bila AU Studio lama tidak dibuka. Workspace yang sudah tersinkron tetap ada di akunmu.")
          : tr("Browser bisa menghapus data di HP ini bila AU Studio lama tidak dibuka. Pasang AU Studio di layar utama supaya lebih aman.")
      }
    >
      <ListRow title={tr("Cegah browser menghapus data")} onClick={() => void ask()} />
    </ListGroup>
  );
}
