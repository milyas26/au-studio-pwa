import { tr } from "@/lib/ui-language";
import { useEffect, useState, type ReactNode } from "react";
import { HardDrive, MessageCircle, NotebookPen, Pencil, Server, Smartphone, Trash2, Users } from "lucide-react";
import { useAccountStore } from "@/features/account/account-store";
import type { Project } from "@/types/story";
import { navigate } from "~/lib/router";
import type { SettingsSection } from "~/lib/routes";
import { keepStorage, storageKept } from "~/platform/storage";
import { ListGroup, ListRow, RowIcon } from "~/ui/list";
import { ConfirmSheet } from "~/ui/confirm-sheet";
import { deleteQuestion, deleteWorkspace } from "./delete-workspace";
import { settingsTitle } from "./settings-pages";
import { RenameWorkspaceSheet } from "./rename-workspace-sheet";
import { SyncStatusText } from "~/features/sync/sync-status";

const icon = (node: ReactNode) => <RowIcon>{node}</RowIcon>;

/**
 * Tab Lainnya: the workspace's name, deleting it, its settings (a page each), and this phone's storage.
 * The account, its plan and links out are on Profil, from Beranda.
 */
export function MoreTab({ project, readOnly }: { project: Project; readOnly: boolean }) {
  const signedIn = useAccountStore((s) => !!s.session);
  const [sheet, setSheet] = useState<"rename" | "delete" | null>(null);
  const close = () => setSheet(null);
  const settings: { section: SettingsSection; node: ReactNode; about: string }[] = [
    { section: "cerita", node: <NotebookPen />, about: tr("Genre, deskripsi, catatan plot") },
    { section: "ponsel", node: <Smartphone />, about: tr("Wallpaper, baterai, jam, bahasa ponsel") },
    { section: "chat", node: <MessageCircle />, about: tr("Ukuran teks, status baca, tanggal") },
    { section: "discord", node: <Server />, about: tr("$0 server", project.discordServers?.length ?? 0) },
    { section: "facebook", node: <Users />, about: tr("$0 grup", project.facebookGroups?.length ?? 0) },
  ];

  return (
    <div className="space-y-6">
      <ListGroup title="Workspace" footer={<SyncStatusText projectId={project.id} />}>
        <ListRow leading={icon(<Pencil />)} title={tr("Nama")} trailing={project.title} onClick={readOnly ? undefined : () => setSheet("rename")} chevron={!readOnly} label={tr("Ganti nama workspace, sekarang $0", project.title)} />
        {!readOnly && <ListRow leading={icon(<Trash2 className="text-destructive" />)} title={tr("Hapus workspace")} destructive onClick={() => setSheet("delete")} chevron={false} />}
      </ListGroup>

      {!readOnly && (
        <ListGroup title={tr("Pengaturan")}>
          {settings.map(({ section, node, about }) => (
            <ListRow key={section} leading={icon(node)} title={settingsTitle(section)} subtitle={about} onClick={() => navigate({ name: "settings", projectId: project.id, section })} />
          ))}
        </ListGroup>
      )}

      <StorageRow signedIn={signedIn} />

      <RenameWorkspaceSheet open={sheet === "rename"} onClose={close} project={project} />
      <ConfirmSheet
        open={sheet === "delete"}
        onClose={close}
        {...deleteQuestion(project)}
        onConfirm={() => {
          close();
          navigate({ name: "home" }, { replace: true });
          deleteWorkspace(project.id);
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
