import { tr } from "@/lib/ui-language";
import { useState } from "react";
import { toast } from "sonner";
import { ThemeEditor } from "@/components/theme-editor";
import { useAccountStore, useEntitlements } from "@/features/account/account-store";
import { formatDate } from "@/features/account/clock";
import { PLANS, PRELAUNCH, type PlanId } from "@/features/account/plans";
import { navigate, whenSettled } from "~/lib/router";
import { deleteAccount, signOut, openExternal } from "~/platform";
import { Sheet } from "~/ui/sheet";
import { Button } from "~/ui/button";
import { ConfirmSheet } from "~/ui/confirm-sheet";
import { ListGroup, ListRow } from "~/ui/list";
import { AppSettings } from "./app-settings";
import { Avatar } from "./avatar";

/**
 * From Beranda: the account (who it is, its plan, Keluar, Hapus akun) and the app's own settings.
 * Guests get the settings alone. What belongs to one workspace is in its tab Lainnya.
 */
export function AccountSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const session = useAccountStore((s) => s.session);
  const offline = useAccountStore((s) => s.offline);
  const [busy, setBusy] = useState(false);
  const [theming, setTheming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const ent = useEntitlements();
  const planName = ent.tier === "free" ? "Free" : (PLANS[ent.pass?.plan as PlanId]?.name ?? "Pro");
  const planLine = PRELAUNCH ? tr("Semua gratis selama prelaunch") : ent.endsAt ? tr("$0, sampai $1", planName, formatDate(ent.endsAt)) : planName;
  const account = session?.account;
  // After this sheet's history entry is gone, so another sheet starts clean.
  const leave = (then: () => void) => {
    onClose();
    setTimeout(() => whenSettled(then), 0);
  };

  return (
    <>
      <Sheet open={open} onClose={onClose} title={account ? tr("Akun") : tr("Setelan aplikasi")}>
        {account && (
          <>
            <div className="flex items-center gap-3 py-2">
              <Avatar name={account.name} src={account.avatarUrl} size={44} />
              <div className="min-w-0">
                <p className="truncate text-lead font-semibold">{account.name}</p>
                <p className="truncate text-caption text-muted-foreground">{account.email}</p>
              </div>
            </div>
            {offline && <p className="mb-2 rounded-xl bg-warning/15 px-3 py-2 text-caption">{tr("Offline. Perubahan disimpan di HP dan dikirim ke akun saat tersambung.")}</p>}
            <ListGroup className="-mx-4 mt-2 mb-4">
              <ListRow
                title={tr("Paket")}
                subtitle={planLine}
                onClick={() => {
                  onClose();
                  navigate({ name: "plans" });
                }}
              />
              <ListRow title={tr("Buka studio di laptop")} subtitle="app.hubbit.city" onClick={() => openExternal("https://app.hubbit.city")} />
            </ListGroup>
          </>
        )}
        <AppSettings signedIn={!!account} onTheme={() => leave(() => setTheming(true))} leave={leave} />
        {account && (
          <>
            <Button
              variant="secondary"
              size="lg"
              className="mt-5"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                const done = await signOut().catch(() => false);
                setBusy(false);
                if (done) {
                  onClose();
                  toast(tr("Kamu sudah keluar"), { description: tr("Workspace tetap ada di akunmu.") });
                }
              }}
            >
              {busy ? tr("Menyimpan lalu keluar…") : tr("Keluar")}
            </Button>
            <button type="button" onClick={() => leave(() => setDeleting(true))} disabled={busy} className="mt-3 min-h-11 w-full text-body text-destructive active:opacity-60 disabled:opacity-50">
              {tr("Hapus akun")}
            </button>
          </>
        )}
      </Sheet>
      <Sheet open={theming} onClose={() => setTheming(false)} title={tr("Tema tampilan")}>
        <ThemeEditor />
      </Sheet>
      <ConfirmSheet
        open={deleting}
        onClose={() => !busy && setDeleting(false)}
        busy={busy}
        title={tr("Hapus akun?")}
        description={tr("Akun dan semua workspace-nya dihapus. Dalam 30 hari kamu masih bisa memulihkannya dengan masuk lagi. Kamu mungkin diminta masuk dengan Google sekali lagi.")}
        confirmLabel={busy ? tr("Menghapus…") : tr("Hapus akun")}
        onConfirm={async () => {
          setBusy(true);
          try {
            if ((await deleteAccount()) === "deleted") {
              setDeleting(false);
              toast(tr("Akun dihapus"), { description: tr("Masuk lagi dalam 30 hari untuk memulihkannya.") });
            }
          } catch (e) {
            toast.error(e instanceof Error ? e.message : tr("Gagal menghapus akun."));
          } finally {
            setBusy(false);
          }
        }}
      />
    </>
  );
}
