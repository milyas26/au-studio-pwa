import { useState } from "react";
import { toast } from "sonner";
import { useAccountStore } from "@/features/account/account-store";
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
  if (!session) return null;
  const { account } = session;
  return (
    <Sheet open={open} onClose={onClose} title="Akun">
      <div className="flex items-center gap-3 py-2">
        <Avatar name={account.name} src={account.avatarUrl} size={52} />
        <div className="min-w-0">
          <p className="truncate text-[17px] font-semibold">{account.name}</p>
          <p className="truncate text-[14px] text-muted-foreground">{account.email}</p>
        </div>
      </div>
      {offline && <p className="mb-2 rounded-xl bg-warning/15 px-3 py-2 text-[14px]">Offline. Perubahan disimpan di HP dan dikirim ke akun saat tersambung.</p>}
      <ListGroup className="-mx-4 mt-2">
        <ListRow title="Buka studio di laptop" subtitle="app.hubbit.city" onClick={() => openExternal("https://app.hubbit.city")} />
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
            toast("Kamu sudah keluar", { description: "Workspace tetap ada di akunmu." });
          }
        }}
      >
        {busy ? "Menyimpan lalu keluar…" : "Keluar"}
      </Button>
    </Sheet>
  );
}
