import { tr } from "@/lib/ui-language";
import { useState } from "react";
import { Lock } from "lucide-react";
import { useAccountStore } from "@/features/account/account-store";
import { navigate, whenSettled } from "~/lib/router";
import { Button } from "~/ui/button";
import { lazyWhenOpen } from "~/ui/lazy-when-open";
import { Sheet } from "~/ui/sheet";

const SignInSheet = lazyWhenOpen(() => import("~/features/account/sign-in").then((m) => m.SignInSheet));
const NewWorkspaceSheet = lazyWhenOpen(() => import("./new-workspace-sheet").then((m) => m.NewWorkspaceSheet));

/**
 * The demo can be read and downloaded, not changed (same rule as the studio). Shown as a lock
 * in the header (not an eye: that is Pratinjau) instead of a note over the content; a tap explains
 * it and leads on to a workspace of one's own.
 */
export function ReadOnlyBadge() {
  const [sheet, setSheet] = useState<"info" | "sign-in" | "new" | null>(null);
  const close = () => setSheet(null);
  /** After the sheet's history entry is gone (as ActionSheet does). */
  const then = (next: () => void) => {
    close();
    setTimeout(() => whenSettled(next), 0);
  };
  return (
    <>
      <button
        type="button"
        onClick={() => setSheet("info")}
        aria-label={tr("Workspace demo, hanya dilihat. Ketuk untuk info")}
        aria-haspopup="dialog"
        className="flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground active:opacity-60"
      >
        <Lock aria-hidden className="size-5" />
      </button>
      <Sheet open={sheet === "info"} onClose={close} title={tr("Workspace demo")}>
        <p className="text-body leading-relaxed">{tr("Workspace demo hanya untuk dilihat dan diunduh. Editornya bisa dibuka untuk melihat cara menulisnya, tapi isinya tidak bisa diubah.")}</p>
        <div className="flex flex-col gap-2 pt-4">
          <Button size="lg" onClick={() => then(() => setSheet(useAccountStore.getState().session ? "new" : "sign-in"))}>
            {tr("Buat ceritamu sendiri")}
          </Button>
          <Button size="lg" variant="secondary" onClick={() => then(() => navigate({ name: "home" }))}>
            {tr("Ke Beranda")}
          </Button>
        </div>
      </Sheet>
      <SignInSheet open={sheet === "sign-in"} onClose={close} onSignedIn={() => setSheet("new")} />
      <NewWorkspaceSheet open={sheet === "new"} onClose={close} />
    </>
  );
}
