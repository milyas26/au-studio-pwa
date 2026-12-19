import { tr } from "@/lib/ui-language";
import { useState } from "react";
import { toast } from "sonner";
import { useAccountStore, useEntitlements } from "@/features/account/account-store";
import { formatDate } from "@/features/account/clock";
import { PLANS, PRELAUNCH, type PlanId } from "@/features/account/plans";
import { navigate } from "~/lib/router";
import { signOut, openExternal } from "~/platform";
import { Sheet } from "~/ui/sheet";
import { Button } from "~/ui/button";
import { ListGroup, ListRow } from "~/ui/list";
import { Avatar } from "./avatar";

/** The signed-in account from Beranda: who it is, and Keluar. Deleting the account is in a workspace's Lainnya tab. */
export function AccountSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const session = useAccountStore((s) => s.session);
  const offline = useAccountStore((s) => s.offline);
  const [busy, setBusy] = useState(false);
  const ent = useEntitlements();
  if (!session) return null;
  const planName = ent.tier === "free" ? "Free" : (PLANS[ent.pass?.plan as PlanId]?.name ?? "Pro");
  const planLine = PRELAUNCH ? tr("Semua gratis selama prelaunch") : ent.endsAt ? tr("$0, sampai $1", planName, formatDate(ent.endsAt)) : planName;
  const { account } = session;
  return (
    <Sheet open={open} onClose={onClose} title={tr("Akun")}>
      <div className="flex items-center gap-3 py-2">
        <Avatar name={account.name} src={account.avatarUrl} size={44} />
        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold">{account.name}</p>
          <p className="truncate text-[12px] text-muted-foreground">{account.email}</p>
        </div>
      </div>
      {offline && <p className="mb-2 rounded-xl bg-warning/15 px-3 py-2 text-[12px]">{tr("Offline. Perubahan disimpan di HP dan dikirim ke akun saat tersambung.")}</p>}
      <ListGroup className="-mx-4 mt-2">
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
      <Button
        variant="danger"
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
    </Sheet>
  );
}
