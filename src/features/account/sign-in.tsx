import { tr } from "@/lib/ui-language";
import { useState } from "react";
import { ExternalLink, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { copyPageLink, inAppBrowser, openInBrowser, signIn, useFinishingSignIn } from "~/platform";
import { Button } from "~/ui/button";
import { Sheet } from "~/ui/sheet";

export function GoogleMark() {
  return (
    <svg aria-hidden viewBox="0 0 48 48" className="size-5">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

type SignInButtonProps = { onSignedIn?: () => void; label?: string; /** Filled brand blue, the screen's main action. */ primary?: boolean };

/**
 * "Masuk dengan Google". In another app's browser (Instagram, X…) the phone's own browser comes
 * first, since the Google account is already there; signing in here stays possible.
 */
export function SignInButton(props: SignInButtonProps) {
  const [inApp] = useState(inAppBrowser);
  const finishing = useFinishingSignIn();
  return inApp && !finishing ? <InAppSignIn {...props} /> : <GoogleSignInButton {...props} />;
}

function InAppSignIn({ onSignedIn }: SignInButtonProps) {
  const [tried, setTried] = useState(false);
  const copy = async () => {
    if (await copyPageLink()) toast.success(tr("Tautan disalin"));
    else toast.error(tr("Tautan tidak bisa disalin di sini."));
  };
  return (
    <div className="space-y-2.5">
      <Button
        size="lg"
        className="min-h-12 rounded-2xl"
        onClick={() => {
          setTried(true);
          openInBrowser();
        }}
      >
        <ExternalLink aria-hidden className="size-5" />
        {tr("Buka di browser untuk masuk")}
      </Button>
      <div role="status" className="text-center text-note text-muted-foreground">
        {tried ? (
          <>
            {tr("Belum terbuka? Buka menu aplikasi ini (⋯ atau ⋮), lalu pilih buka di browser.")}
            <button type="button" onClick={() => void copy()} className="mx-auto block min-h-11 px-2 font-semibold text-brand active:opacity-60">
              {tr("Salin tautan")}
            </button>
          </>
        ) : (
          tr("Kamu membuka ini dari dalam aplikasi lain. Di browser HP, akun Google-mu biasanya sudah siap dipakai.")
        )}
      </div>
      <GoogleSignInButton onSignedIn={onSignedIn} label={tr("Masuk di sini saja")} />
    </div>
  );
}

/** Popup in a browser tab, redirect on go.hubbit.city and from the home screen. */
function GoogleSignInButton({ onSignedIn, label = tr("Masuk dengan Google"), primary }: SignInButtonProps) {
  const [busy, setBusy] = useState(false);
  // Back from Google's redirect: the sign-in is still being finished.
  const finishing = useFinishingSignIn();
  const working = busy || finishing;
  const run = async () => {
    setBusy(true);
    try {
      const result = await signIn();
      if (result === "signed-in") {
        toast.success(tr("Berhasil masuk"));
        onSignedIn?.();
      }
      // "redirecting": the page is leaving for Google; it comes back signed in (platform completeSignIn).
      if (result !== "redirecting") setBusy(false);
    } catch (e) {
      setBusy(false);
      toast.error(e instanceof Error ? e.message : tr("Gagal masuk. Coba lagi."));
    }
  };
  return (
    <Button
      size="lg"
      variant={primary ? "primary" : "secondary"}
      onClick={run}
      disabled={working}
      aria-busy={working}
      className={primary ? "min-h-12 rounded-2xl text-lead shadow-[0_6px_20px_color-mix(in_oklch,var(--brand),transparent_70%)]" : "border bg-surface text-foreground"}
    >
      {working ? (
        <Loader2 aria-hidden className="size-5 animate-spin" />
      ) : primary ? (
        <span className="flex size-7 items-center justify-center rounded-full bg-white">
          <GoogleMark />
        </span>
      ) : (
        <GoogleMark />
      )}
      <span aria-live="polite">{finishing ? tr("Sedang masuk…") : busy ? tr("Membuka Google…") : label}</span>
    </Button>
  );
}

/**
 * Asked when a guest tries to create something. On Lite, writing needs an account (PD-14):
 * the phone and the studio then show the same workspaces.
 */
export function SignInSheet({
  open,
  onClose,
  title = tr("Masuk untuk membuat workspace"),
  description = tr("Workspace tersimpan di akunmu, jadi bisa dilanjutkan di laptop lewat app.hubbit.city."),
  onSignedIn,
  note = tr("Gratis. Tanpa akun, kamu tetap bisa melihat dan mengunduh workspace demo."),
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  onSignedIn?: () => void;
  /** Under the button; null for none. */
  note?: string | null;
}) {
  return (
    <Sheet open={open} onClose={onClose} title={title} description={description}>
      <div className="space-y-3 pt-2">
        <SignInButton
          onSignedIn={() => {
            onClose();
            onSignedIn?.();
          }}
        />
        {note && <p className="text-center text-caption text-muted-foreground">{note}</p>}
      </div>
    </Sheet>
  );
}
