import { SearchX } from "lucide-react";
import { navigate } from "~/lib/router";
import { Button } from "./button";
import { EmptyState } from "./empty-state";
import { TopBar } from "./top-bar";

/** A link to something that isn't on this phone (deleted, another account, signed out). */
export function NotFound({ what = "Workspace" }: { what?: string }) {
  return (
    <>
      <TopBar title={`${what} tidak ditemukan`} back="Beranda" onBack={() => navigate({ name: "home" }, { replace: true })} />
      <main>
        <EmptyState
          icon={<SearchX className="size-7" />}
          title={`${what} tidak ditemukan`}
          text="Mungkin sudah dihapus, ada di akun lain, atau kamu belum masuk."
          action={
            <Button size="lg" onClick={() => navigate({ name: "home" }, { replace: true })}>
              Ke Beranda
            </Button>
          }
        />
      </main>
    </>
  );
}
