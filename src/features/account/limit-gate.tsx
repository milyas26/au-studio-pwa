import { tr } from "@/lib/ui-language";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { resumeAfterSignIn, useGuestGate } from "@/features/account/guest-gate";
import { GUEST_MAX_BLOCKS } from "@/features/account/guest-limits";
import { moveToAccount } from "@/features/sync/engine";
import { whenSettled } from "~/lib/router";
import { Button } from "~/ui/button";
import { lazyWhenOpen } from "~/ui/lazy-when-open";
import { Sheet } from "~/ui/sheet";

const SignInSheet = lazyWhenOpen(() => import("./sign-in").then((m) => m.SignInSheet));

/**
 * The studio's guest limits (one chapter, one scene, five blocks), said on the phone: they hold
 * for a workspace that is not in an account. Without this an action past them does nothing at all.
 * Signed out: sign in. Signed in, with a draft kept on this phone: move it to the account.
 * Either way the action that was asked for runs after. Mounted once (main.tsx).
 */
export function LimitGateHost() {
  const { open, mode, reason, projectId, setOpen } = useGuestGate();
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);

  // The sheet the action was picked in (Tambah blok) closes first.
  useEffect(() => {
    if (!open) return;
    let stale = false;
    const t = setTimeout(() => whenSettled(() => !stale && setShown(true)), 0);
    return () => {
      stale = true;
      clearTimeout(t);
      setShown(false);
    };
  }, [open]);

  const close = () => !busy && setOpen(false);
  const move = async () => {
    if (!projectId) return;
    setBusy(true);
    try {
      if (await moveToAccount([projectId])) {
        toast.success(tr("Workspace sekarang tersimpan di akunmu"));
        resumeAfterSignIn();
      } else {
        toast.error(tr("Belum terkirim ke akun. Tulisanmu tetap ada di HP ini."));
        setOpen(false);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <SignInSheet
        open={shown && mode === "guest"}
        onClose={() => setOpen(false)}
        onSignedIn={resumeAfterSignIn}
        title={reason === "workspace" ? tr("Masuk untuk membuat workspace") : tr("Masuk untuk lanjut menulis")}
        description={tr("Tanpa akun, satu workspace hanya bisa berisi 1 bab, 1 scene, dan $0 blok. Tulisanmu ikut pindah ke akun.", GUEST_MAX_BLOCKS)}
        note={null}
      />
      <Sheet
        open={shown && mode === "local"}
        onClose={close}
        hideClose
        title={tr("Pindahkan ke akun untuk lanjut menulis")}
        description={tr("Workspace ini hanya ada di HP ini, jadi batasnya 1 bab, 1 scene, dan $0 blok.", GUEST_MAX_BLOCKS)}
      >
        <div className="flex flex-col gap-2 pt-2">
          <Button size="lg" onClick={() => void move()} disabled={busy} aria-busy={busy}>
            {busy && <Loader2 aria-hidden className="size-5 animate-spin" />}
            {tr("Pindahkan ke akun")}
          </Button>
          <Button size="lg" variant="secondary" onClick={close} disabled={busy}>
            {tr("Nanti saja")}
          </Button>
        </div>
      </Sheet>
    </>
  );
}
