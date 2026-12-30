import { useEffect, useState } from "react";
import { BadgeCheck, Download, ExternalLink, FileText, Globe, HardDrive, Laptop, MessageSquareText, Palette, ShieldCheck, Vibrate } from "lucide-react";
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
import { deleteAccount, haptic, hapticsOn, hasHaptics, openExternal, setHaptics, signOut } from "~/platform";
import { installKind, promptInstall } from "~/platform/pwa";
import { keepStorage, storageKept } from "~/platform/storage";
import { Button } from "~/ui/button";
import { ConfirmSheet } from "~/ui/confirm-sheet";
import { FlatList, FlatRow } from "~/ui/flat-list";
import { LanguageMenu } from "~/ui/language-menu";
import { lazyWhenOpen } from "~/ui/lazy-when-open";
import { Sheet } from "~/ui/sheet";
import { TopBar } from "~/ui/top-bar";

const FeedbackSheet = lazyWhenOpen(() => import("~/features/account/feedback-sheet").then((m) => m.FeedbackSheet));

const external = <ExternalLink aria-hidden className="size-5" />;
/** A hint that may take two lines on a narrow phone, instead of being cut. */
const hint = (text: string) => <span className="whitespace-normal">{text}</span>;

/**
 * Akun, from Beranda: the account (who it is, its plan, Keluar, Hapus akun), the app's own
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
  const storage = useStorage();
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
      <TopBar large title={account || loading ? tr("Akun") : tr("Setelan aplikasi")} back={tr("Beranda")} />
      <main className="space-y-6 pt-2 pb-[calc(24px+var(--safe-bottom))]">
        {account && (
          <div>
            <div className="flex items-center gap-3.5 px-4 pb-2">
              <Avatar name={account.name} src={account.avatarUrl} size={56} />
              <div className="min-w-0">
                <p className="truncate text-head font-bold leading-tight">{account.name}</p>
                <p className="truncate text-body text-muted-foreground">{account.email}</p>
              </div>
            </div>
            {offline && <p className="mx-4 mb-2 rounded-xl bg-warning/15 px-3 py-2 text-note">{tr("Offline. Perubahan disimpan di HP dan dikirim ke akun saat tersambung.")}</p>}
            <FlatList>
              <FlatRow leading={<BadgeCheck />} title={tr("Paket")} subtitle={planLine} onClick={() => navigate({ name: "plans" })} />
            </FlatList>
          </div>
        )}

        <FlatList title={tr("Tampilan")}>
          <FlatRow leading={<Globe />} title={tr("Bahasa")} trailing={<LanguageMenu full />} />
          {hasHaptics() && <HapticsRow />}
          <FlatRow leading={<Palette />} title={tr("Tema")} subtitle={tr("Atur warna dan motif sendiri")} onClick={() => setSheet("theme")} />
        </FlatList>

        {(install || storage.kept !== undefined) && (
          <FlatList title={tr("Di HP ini")}>
            {install && (
              <FlatRow
                leading={<Download />}
                title={tr("Pasang di layar utama")}
                subtitle={tr("Buka langsung dari ikon")}
                onClick={() => (install === "ios" ? openInstallGuide() : void promptInstall().then(() => setInstall(installKind())))}
              />
            )}
            {storage.kept !== undefined && (
              <FlatRow
                leading={<HardDrive />}
                title={tr("Data di HP ini")}
                subtitle={hint(storage.kept ? tr("Disimpan permanen") : `${tr("Bisa dihapus browser")}. ${tr("Minta simpan")}`)}
                onClick={storage.kept ? undefined : () => void storage.ask()}
              />
            )}
          </FlatList>
        )}

        <FlatList title={tr("Bantuan")}>
          {account && <FlatRow leading={<MessageSquareText />} title={tr("Kirim feedback")} subtitle={hint(tr("Ide atau masalah, langsung ke tim"))} onClick={() => setSheet("feedback")} />}
          <FlatRow leading={<Laptop />} title={tr("Buka studio di laptop")} chevron={false} trailing={external} onClick={() => openExternal("https://app.hubbit.city")} />
          <FlatRow leading={<ShieldCheck />} title={tr("Kebijakan privasi")} chevron={false} trailing={external} onClick={() => openExternal(LEGAL.privacy.href)} />
          <FlatRow leading={<FileText />} title={tr("Syarat layanan")} chevron={false} trailing={external} onClick={() => openExternal(LEGAL.terms.href)} />
        </FlatList>

        {account && (
          <div className="space-y-2 px-4">
            <Button variant="neutral" size="lg" className="min-h-12" disabled={busy} onClick={() => void leaveAccount()}>
              {busy && sheet !== "delete" ? tr("Menyimpan lalu keluar…") : tr("Keluar")}
            </Button>
            <button type="button" onClick={() => setSheet("delete")} disabled={busy} className="flex min-h-11 w-full items-center justify-center text-lead font-medium text-destructive active:opacity-60 disabled:opacity-50">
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

/** Vibrations on or off; only where the phone is known to give them. Turning it on is felt at once. */
function HapticsRow() {
  const [on, setOn] = useState(hapticsOn);
  const toggle = () => {
    setHaptics(!on);
    setOn(!on);
    if (!on) haptic("success"); // the clearest one: a way to check that this phone vibrates
  };
  return <FlatRow leading={<Vibrate />} title={tr("Getaran")} subtitle={hint(tr("Saat memilih dan menyimpan"))} label={tr("Getaran")} checked={on} onClick={toggle} />;
}

/**
 * Whether this phone keeps Lite's data (Lite 21); undefined while not known, or when the browser
 * cannot say. Not kept: the browser may clear it when space runs low or Lite goes unused for
 * weeks; `ask` asks again. Workspaces in the account stay there.
 */
function useStorage() {
  const [kept, setKept] = useState<boolean | undefined>();
  useEffect(() => {
    let live = true;
    void storageKept().then((v) => live && setKept(v));
    return () => {
      live = false;
    };
  }, []);
  const ask = async () => {
    const ok = !!(await keepStorage(true));
    setKept(ok);
    if (ok) toast.success(tr("Browser tidak akan menghapus data di HP ini"));
    else toast(tr("Browser belum mengizinkan"), { description: tr("Pasang AU Studio di layar utama supaya datanya lebih aman.") });
  };
  return { kept, ask };
}
