import { tr } from "@/lib/ui-language";
import { SearchX } from "lucide-react";
import { navigate } from "~/lib/router";
import { Button } from "./button";
import { EmptyState } from "./empty-state";
import { TopBar } from "./top-bar";

/** A link to something that isn't on this phone (deleted, another account, signed out). */
export function NotFound({ what = "Workspace" }: { what?: string }) {
  return (
    <>
      <TopBar title={tr("$0 tidak ditemukan", what)} back={tr("Beranda")} onBack={() => navigate({ name: "home" }, { replace: true })} />
      <main>
        <EmptyState
          icon={<SearchX className="size-7" />}
          title={tr("$0 tidak ditemukan", what)}
          text={tr("Mungkin sudah dihapus, ada di akun lain, atau kamu belum masuk.")}
          action={
            <Button onClick={() => navigate({ name: "home" }, { replace: true })}>
              {tr("Ke Beranda")}
            </Button>
          }
        />
      </main>
    </>
  );
}
