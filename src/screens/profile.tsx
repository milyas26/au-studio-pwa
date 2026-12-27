import { useEffect, useState, type ReactNode } from "react";
import { Download, ExternalLink, FileText, Globe, HardDrive, Laptop, MessageSquareText, Palette, ShieldCheck, Sparkles, UserX } from "lucide-react";
import { toast } from "sonner";
import { ThemeEditor } from "@/components/theme-editor";
import { useAccountStore, useEntitlements } from "@/features/account/account-store";
import { formatDate } from "@/features/account/clock";
import { LEGAL_LINKS as LEGAL } from "@/features/account/legal-links";
import { PLANS, PRELAUNCH, type PlanId } from "@/features/account/plans";
import { tr } from "@/lib/ui-language";
import { Avatar } from "~/features/account/avatar";
import { openInstallGuide } from "~/features/install/install-guide";
import { goBack, navigate, whenSettled } from "~/lib/router";
import { deleteAccount, openExternal, signOut } from "~/platform";
import { installKind, promptInstall } from "~/platform/pwa";
import { keepStorage, storageKept } from "~/platform/storage";
import { Button } from "~/ui/button";
import { ConfirmSheet } from "~/ui/confirm-sheet";
import { LanguageMenu } from "~/ui/language-menu";
import { lazyWhenOpen } from "~/ui/lazy-when-open";
import { ListGroup, ListRow, RowIcon } from "~/ui/list";
import { Sheet } from "~/ui/sheet";
import { TopBar } from "~/ui/top-bar";

const FeedbackSheet = lazyWhenOpen(() => import("~/features/account/feedback-sheet").then((m) => m.FeedbackSheet));

const external = <ExternalLink aria-hidden className="size-4" />;
const icon = (node: ReactNode) => <RowIcon>{node}</RowIcon>;

/**
 * Profil, from Beranda: the account (who it is, its plan, Keluar, Hapus akun), the app's own
 * settings, and links out. Guests get the settings and links alone. What belongs to one
 * workspace is in its tab Lainnya.
 */
export function ProfileScreen() {
  const session = useAccountStore((s) => s.session);
  const offline = useAccountStore((s) => s.offline);
  const loading = useAccountStore((s) => s.status === "loading");
  const [sheet, setSheet] = useState<"theme" | "feedback" | "delete" | null>(null);
  const [busy, setBusy] = useState(false);
  const [install, setInstall] = useState(installKind);
  const ent = useEntitlements();
  const planName = ent.tier === "free" ? "Free" : (PLANS[ent.pass?.plan as PlanId]?.name ?? "Pro");
  const planLine = PRELAUNCH ? tr("Semua gratis selama prelaunch") : ent.endsAt ? tr("$0, sampai $1", planName, formatDate(ent.endsAt)) : planName;
  const account = session?.account;
  const close = () => setSheet(null);

  const leaveAccount = async () => {
    setBusy(true);
    const done = await signOut().catch(() => false);
    setBusy(false);
    if (!done) return;
    goBack();
    toast(tr("Kamu sudah keluar"), { description: tr("Workspace tetap ada di akunmu.") });
  };

  const removeAccount = async () => {
    setBusy(true);
    try {
      if ((await deleteAccount()) === "deleted") {
        close();
        // After the sheet's own history entry is gone, or Kembali would only take that away.
        setTimeout(() => whenSettled(goBack), 0);
        toast(tr("Akun dihapus"), { description: tr("Masuk lagi dalam 30 hari untuk memulihkannya.") });
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : tr("Gagal menghapus akun."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <TopBar title={account || loading ? tr("Profil") : tr("Setelan aplikasi")} back={tr("Beranda")} />
      <main className="space-y-6 pt-2 pb-[calc(32px+var(--safe-bottom))]">
        {account && (
          <div className="space-y-3 px-4">
            <div className="flex items-center gap-3.5 px-1">
              <Avatar name={account.name} src={account.avatarUrl} size={56} />
              <div className="min-w-0">
                <p className="truncate text-title font-semibold">{account.name}</p>
                <p className="truncate text-note text-muted-foreground">{account.email}</p>
              </div>
            </div>
            {offline && <p className="rounded-xl bg-warning/15 px-3 py-2 text-caption">{tr("Offline. Perubahan disimpan di HP dan dikirim ke akun saat tersambung.")}</p>}
          </div>
        )}

        {account && (
          <ListGroup title={tr("Akun")}>
            <ListRow leading={icon(<Sparkles />)} title={tr("Paket")} subtitle={planLine} onClick={() => navigate({ name: "plans" })} />
          </ListGroup>
        )}

        <ListGroup title={tr("Pengaturan")}>
          <li className="flex min-h-12 items-center gap-3 px-4 text-body">
            {icon(<Globe />)}
            <span className="min-w-0 flex-1">{tr("Bahasa aplikasi")}</span>
            <LanguageMenu full />
          </li>
          <ListRow leading={icon(<Palette />)} title={tr("Tema tampilan")} subtitle={tr("Atur warna dan motif sendiri")} onClick={() => setSheet("theme")} />
          {install && (
            <ListRow
              leading={icon(<Download />)}
              title={tr("Pasang di layar utama")}
              subtitle={tr("Buka langsung dari ikon")}
              onClick={() => (install === "ios" ? openInstallGuide() : void promptInstall().then(() => setInstall(installKind())))}
            />
          )}
        </ListGroup>

        <Storage signedIn={!!account} />

        <ListGroup title={tr("Lainnya")} footer={tr("Karakter detail, aset, field lanjutan, dan ekspor banyak blok ada di studio desktop.")}>
          <ListRow leading={icon(<Laptop />)} title={tr("Buka studio di laptop")} subtitle="app.hubbit.city" chevron={false} trailing={external} onClick={() => openExternal("https://app.hubbit.city")} />
          {account && <ListRow leading={icon(<MessageSquareText />)} title={tr("Kirim feedback")} subtitle={tr("Ide atau masalah, langsung ke tim")} onClick={() => setSheet("feedback")} />}
          <ListRow leading={icon(<ShieldCheck />)} title={tr("Kebijakan privasi")} chevron={false} trailing={external} onClick={() => openExternal(LEGAL.privacy.href)} />
          <ListRow leading={icon(<FileText />)} title={tr("Syarat layanan")} chevron={false} trailing={external} onClick={() => openExternal(LEGAL.terms.href)} />
        </ListGroup>

        {account && (
          <div className="space-y-3 px-4">
            <Button variant="secondary" size="lg" disabled={busy} onClick={() => void leaveAccount()}>
              {busy && sheet !== "delete" ? tr("Menyimpan lalu keluar…") : tr("Keluar")}
            </Button>
            <button type="button" onClick={() => setSheet("delete")} disabled={busy} className="flex min-h-11 w-full items-center justify-center gap-2 text-body text-destructive active:opacity-60 disabled:opacity-50">
              <UserX aria-hidden className="size-4.5" />
              {tr("Hapus akun")}
            </button>
          </div>
        )}
      </main>

      <Sheet open={sheet === "theme"} onClose={close} title={tr("Tema tampilan")}>
        <ThemeEditor />
      </Sheet>
      <FeedbackSheet open={sheet === "feedback"} onClose={close} />
      <ConfirmSheet
        open={sheet === "delete"}
        onClose={() => !busy && close()}
        busy={busy}
        title={tr("Hapus akun?")}
        description={tr("Akun dan semua workspace-nya dihapus. Dalam 30 hari kamu masih bisa memulihkannya dengan masuk lagi. Kamu mungkin diminta masuk dengan Google sekali lagi.")}
        confirmLabel={busy ? tr("Menghapus…") : tr("Hapus akun")}
        onConfirm={() => void removeAccount()}
      />
    </>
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
  const ask = async () => {
    const ok = !!(await keepStorage(true));
    setKept(ok);
    if (ok) toast.success(tr("Browser tidak akan menghapus data di HP ini"));
    else toast(tr("Browser belum mengizinkan"), { description: tr("Pasang AU Studio di layar utama supaya datanya lebih aman.") });
  };
  return (
    <ListGroup
      title={tr("Penyimpanan")}
      footer={
        kept
          ? undefined
          : signedIn
            ? tr("Browser bisa menghapus data di HP ini bila AU Studio lama tidak dibuka. Workspace yang sudah tersinkron tetap ada di akunmu.")
            : tr("Browser bisa menghapus data di HP ini bila AU Studio lama tidak dibuka. Pasang AU Studio di layar utama supaya lebih aman.")
      }
    >
      {kept ? (
        <ListRow leading={icon(<HardDrive />)} title={tr("Penyimpanan di HP ini")} trailing={tr("Aman")} />
      ) : (
        <ListRow leading={icon(<HardDrive />)} title={tr("Cegah browser menghapus data")} onClick={() => void ask()} />
      )}
    </ListGroup>
  );
}
