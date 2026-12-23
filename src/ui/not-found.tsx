import { tr } from "@/lib/ui-language";
import type { ReactNode } from "react";
import { SearchX } from "lucide-react";
import { useAccountStore } from "@/features/account/account-store";
import { useSyncStore } from "@/features/sync/sync-store";
import type { Project } from "@/types/story";
import { SignInButton } from "~/features/account/sign-in";
import { navigate, type Route } from "~/lib/router";
import { Button } from "./button";
import { EmptyState } from "./empty-state";
import { Loading } from "./loading";
import { TopBar } from "./top-bar";

const home = () => navigate({ name: "home" }, { replace: true });

/** What was asked for isn't here: why, the way on (`action`), and Beranda. */
function Missing({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <>
      <TopBar title={tr("Tidak ditemukan")} back={tr("Beranda")} onBack={home} />
      <main>
        <EmptyState
          icon={<SearchX className="size-7" />}
          title={title}
          text={text}
          action={
            <div className="flex w-64 flex-col gap-2">
              {action}
              <Button size="lg" variant={action ? "plain" : "primary"} onClick={home}>
                {tr("Ke Beranda")}
              </Button>
            </div>
          }
        />
      </main>
    </>
  );
}

/** A workspace that isn't on this phone: it may be in the account (sign in), or still on its way from it. */
export function WorkspaceNotFound() {
  const signedIn = useAccountStore((s) => !!s.session);
  const checking = useAccountStore((s) => s.status === "loading");
  const pulling = useSyncStore((s) => !s.active || s.pulling);
  if (checking || (signedIn && pulling))
    return (
      <>
        <TopBar title="Workspace" back={tr("Beranda")} onBack={home} />
        <main>
          <Loading />
        </main>
      </>
    );
  return signedIn ? (
    <Missing title={tr("$0 tidak ditemukan", "Workspace")} text={tr("Mungkin sudah dihapus, ada di akun lain, atau belum terunduh ke HP ini.")} />
  ) : (
    <Missing title={tr("$0 tidak ditemukan", "Workspace")} text={tr("Kalau workspace ini ada di akunmu, masuk dulu untuk membukanya.")} action={<SignInButton primary />} />
  );
}

/** A scene, block or character gone from a workspace that is here: `to` is the closest place that still exists. */
export function PartNotFound({ what, project, to, action }: { what: string; project: Project; to: Route; action: string }) {
  return (
    <Missing
      title={tr("$0 tidak ditemukan", what)}
      text={tr("Mungkin sudah dihapus. Workspace “$0” masih ada.", project.title)}
      action={
        <Button size="lg" onClick={() => navigate(to, { replace: true })}>
          {action}
        </Button>
      }
    />
  );
}

/** An address Lite doesn't know. */
export function LostScreen() {
  return <Missing title={tr("Halaman tidak ditemukan")} text={tr("Alamatnya mungkin salah ketik atau sudah tidak dipakai.")} />;
}
