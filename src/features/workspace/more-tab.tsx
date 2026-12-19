import { LanguageButton } from "@/components/language-button";
import { tr } from "@/lib/ui-language";
import { useEffect, useState } from "react";
import { ExternalLink, HardDrive, Laptop, Pencil, Trash2, UserX } from "lucide-react";
import { toast } from "sonner";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { useAccountStore } from "@/features/account/account-store";
import type { Project } from "@/types/story";
import { navigate } from "~/lib/router";
import { LEGAL_LINKS as LEGAL } from "@/features/account/legal-links";
import { deleteAccount, openExternal } from "~/platform";
import { keepStorage, storageKept } from "~/platform/storage";
import { ListGroup, ListRow } from "~/ui/list";
import { PromptSheet } from "~/ui/prompt-sheet";
import { ConfirmSheet } from "~/ui/confirm-sheet";
import { Avatar } from "~/features/account/avatar";
import { SyncStatusText } from "~/features/sync/sync-status";

const icon = (node: React.ReactNode) => <span className="flex size-8 items-center justify-center rounded-lg bg-secondary text-foreground [&>svg]:size-4.5">{node}</span>;

/**
 * Tab Lainnya: the workspace's name, deleting it, the account, and links out. No plans, prices
 * or upgrade prompts here (PD-17: crucial features only). Plans and paying are on /harga, from the Akun sheet.
 */
export function MoreTab({ project, readOnly }: { project: Project; readOnly: boolean }) {
  const session = useAccountStore((s) => s.session);
  const [sheet, setSheet] = useState<"rename" | "delete" | "delete-account" | null>(null);
  const [busy, setBusy] = useState(false);
  const close = () => setSheet(null);

  return (
    <div className="space-y-6">
      <ListGroup title="Workspace" footer={<SyncStatusText projectId={project.id} />}>
        <ListRow leading={icon(<Pencil />)} title={tr("Nama")} trailing={project.title} onClick={readOnly ? undefined : () => setSheet("rename")} chevron={!readOnly} label={tr("Ganti nama workspace, sekarang $0", project.title)} />
        {!readOnly && <ListRow leading={icon(<Trash2 />)} title={tr("Hapus workspace")} destructive onClick={() => setSheet("delete")} chevron={false} />}
      </ListGroup>

      {session && (
        <ListGroup title={tr("Akun")}>
          <ListRow leading={<Avatar name={session.account.name} src={session.account.avatarUrl} size={32} />} title={session.account.name} subtitle={session.account.email} />
          <ListRow leading={icon(<UserX />)} title={tr("Hapus akun")} destructive onClick={() => setSheet("delete-account")} chevron={false} />
        </ListGroup>
      )}

      <ListGroup title={tr("Pengaturan")}>
        <li className="flex items-center justify-between gap-3 px-4 text-[15px]">
          {tr("Bahasa studio")}
          <LanguageButton />
        </li>
        {!readOnly && (
          <li>
            <label className="flex min-h-12 items-center justify-between gap-3 px-4 text-[15px]">
              {tr("Bahasa ponsel")}
              <select
                className="min-h-11 bg-transparent text-brand"
                value={project.settings.language}
                onChange={(event) => {
                  const language = event.target.value;
                  if (language === "id" || language === "en") {
                    useWorkspaceStore.getState().updateProject(project.id, (p) => void (p.settings.language = language));
                  }
                }}
              >
                <option value="id">Bahasa Indonesia</option>
                <option value="en">English</option>
              </select>
            </label>
          </li>
        )}
      </ListGroup>

      <StorageRow signedIn={!!session} />
      <ListGroup title={tr("Lainnya")} footer={tr("Karakter detail, aset, field lanjutan, dan ekspor banyak blok ada di studio desktop.")}>
        <ListRow leading={icon(<Laptop />)} title={tr("Buka studio di laptop")} subtitle="app.hubbit.city" trailing={<ExternalLink aria-hidden className="size-4" />} chevron={false} onClick={() => openExternal("https://app.hubbit.city")} />
        <ListRow title={tr("Kebijakan privasi")} chevron={false} trailing={<ExternalLink aria-hidden className="size-4" />} onClick={() => openExternal(LEGAL.privacy.href)} />
        <ListRow title={tr("Syarat layanan")} chevron={false} trailing={<ExternalLink aria-hidden className="size-4" />} onClick={() => openExternal(LEGAL.terms.href)} />
      </ListGroup>

      <PromptSheet
        open={sheet === "rename"}
        onClose={close}
        title={tr("Ganti nama workspace")}
        label={tr("Nama workspace")}
        initial={project.title}
        onSubmit={(title) => useWorkspaceStore.getState().updateProject(project.id, (p) => void (p.title = title))}
      />
      <ConfirmSheet
        open={sheet === "delete"}
        onClose={close}
        title={tr("Hapus $0?", project.title)}
        description={tr("Workspace dihapus dari HP ini dan dari akunmu, beserta semua bab, scene, dan karakternya. Dalam 30 hari masih bisa dipulihkan dari sampah di studio desktop.")}
        confirmLabel={tr("Hapus workspace")}
        onConfirm={() => {
          close();
          navigate({ name: "home" }, { replace: true });
          useWorkspaceStore.getState().deleteProject(project.id);
          toast(tr("Workspace dihapus"));
        }}
      />
      <ConfirmSheet
        open={sheet === "delete-account"}
        onClose={() => !busy && close()}
        busy={busy}
        title={tr("Hapus akun?")}
        description={tr("Akun dan semua workspace-nya dihapus. Dalam 30 hari kamu masih bisa memulihkannya dengan masuk lagi. Kamu mungkin diminta masuk dengan Google sekali lagi.")}
        confirmLabel={busy ? tr("Menghapus…") : tr("Hapus akun")}
        onConfirm={async () => {
          setBusy(true);
          try {
            const result = await deleteAccount();
            if (result === "deleted") {
              close();
              navigate({ name: "home" }, { replace: true });
              toast(tr("Akun dihapus"), { description: tr("Masuk lagi dalam 30 hari untuk memulihkannya.") });
            }
          } catch (e) {
            toast.error(e instanceof Error ? e.message : tr("Gagal menghapus akun."));
          } finally {
            setBusy(false);
          }
        }}
      />
    </div>
  );
}

/**
 * Whether this phone keeps Lite's data (Lite 21). Not kept: the browser may clear it when space
 * runs low or Lite goes unused for weeks; a tap asks again. Workspaces in the account stay there.
 */
function StorageRow({ signedIn }: { signedIn: boolean }) {
  const [kept, setKept] = useState<boolean | undefined | null>(null);
  useEffect(() => {
    let live = true;
    void storageKept().then((v) => live && setKept(v));
    return () => {
      live = false;
    };
  }, []);
  if (kept === null || kept === undefined) return null;
  const footer = kept
    ? undefined
    : signedIn
      ? tr("Browser bisa menghapus data di HP ini bila AU Studio lama tidak dibuka. Workspace yang sudah tersinkron tetap ada di akunmu.")
      : tr("Browser bisa menghapus data di HP ini bila AU Studio lama tidak dibuka. Pasang AU Studio di layar utama supaya lebih aman.");
  return (
    <ListGroup title={tr("Penyimpanan")} footer={footer}>
      <ListRow
        leading={icon(<HardDrive />)}
        title={tr("Data di HP ini")}
        subtitle={kept ? tr("Disimpan permanen") : tr("Bisa dihapus browser")}
        chevron={false}
        trailing={kept ? tr("Aman") : tr("Minta simpan")}
        onClick={kept ? undefined : () => void keepStorage(true).then((v) => setKept(!!v))}
      />
    </ListGroup>
  );
}
