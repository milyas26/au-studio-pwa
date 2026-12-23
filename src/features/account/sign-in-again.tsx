import { tr } from "@/lib/ui-language";
import { toast } from "sonner";
import { create } from "zustand";
import { lazyWhenOpen } from "~/ui/lazy-when-open";

const SignInSheet = lazyWhenOpen(() => import("./sign-in").then((m) => m.SignInSheet));

const useSignInAgain = create<{ open: boolean }>(() => ({ open: false }));

/** The session ended while the account's workspaces are still here: sign in again, without leaving the screen. */
export const signInAgain = () => {
  toast.dismiss("sync-failed");
  useSignInAgain.setState({ open: true });
};

/** Its sheet; mounted once (main.tsx). */
export function SignInAgainHost() {
  const open = useSignInAgain((s) => s.open);
  return (
    <SignInSheet
      open={open}
      onClose={() => useSignInAgain.setState({ open: false })}
      title={tr("Sesi berakhir")}
      description={tr("Masuk lagi dengan akun yang sama. Tulisanmu tetap ada di HP ini dan dikirim ke akun setelah masuk.")}
      note={null}
    />
  );
}
