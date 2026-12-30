import { tr } from "@/lib/ui-language";
import { useEffect, useState, type ReactNode } from "react";
import { HardDrive, MessageCircle, NotebookPen, Pencil, Server, Smartphone, Trash2, Users } from "lucide-react";
import { useAccountStore } from "@/features/account/account-store";
import type { Project } from "@/types/story";
import { navigate } from "~/lib/router";
import type { SettingsSection } from "~/lib/routes";
import { keepStorage, storageKept } from "~/platform/storage";
import { FlatList, FlatRow } from "~/ui/flat-list";
import { ConfirmSheet } from "~/ui/confirm-sheet";
import { deleteQuestion, deleteWorkspace } from "./delete-workspace";
import { settingsTitle } from "./settings-pages";
import { RenameWorkspaceSheet } from "./rename-workspace-sheet";
import { SyncStatusText } from "~/features/sync/sync-status";

/**
 * Tab Lainnya: the workspace's name and details, what is inside its phones (a page each), this
 * phone's storage, and deleting the workspace, last.
 * The account, its plan and links out are on Akun, from Beranda.
 */
export function MoreTab({ project, readOnly }: { project: Project; readOnly: boolean }) {
  const signedIn = useAccountStore((s) => !!s.session);
  const [sheet, setSheet] = useState<"rename" | "delete" | null>(null);
  const close = () => setSheet(null);
  const openSettings = (section: SettingsSection) => navigate({ name: "settings", projectId: project.id, section });
  const settings: { section: SettingsSection; node: ReactNode; about: string }[] = [
    { section: "ponsel", node: <Smartphone />, about: tr("Wallpaper, baterai, jam, bahasa ponsel") },
    { section: "chat", node: <MessageCircle />, about: tr("Ukuran teks, status baca, tanggal") },
    { section: "discord", node: <Server />, about: tr("$0 server", project.discordServers?.length ?? 0) },
    { section: "facebook", node: <Users />, about: tr("$0 grup", project.facebookGroups?.length ?? 0) },
  ];

  return (
    <div className="space-y-6 pt-1">
      <FlatList footer={<SyncStatusText projectId={project.id} />}>
        <FlatRow leading={<Pencil />} title={tr("Nama")} subtitle={project.title} onClick={readOnly ? undefined : () => setSheet("rename")} label={tr("Ganti nama workspace, sekarang $0", project.title)} />
        {!readOnly && <FlatRow leading={<NotebookPen />} title={settingsTitle("cerita")} subtitle={tr("Genre, deskripsi, catatan plot")} onClick={() => openSettings("cerita")} />}
      </FlatList>

      {!readOnly && (
        <FlatList title={tr("Di dalam HP")}>
          {settings.map(({ section, node, about }) => (
            <FlatRow key={section} leading={node} title={settingsTitle(section)} subtitle={about} onClick={() => openSettings(section)} />
          ))}
        </FlatList>
      )}

      <StorageRow signedIn={signedIn} />

      {!readOnly && (
        <FlatList>
          <FlatRow leading={<Trash2 />} title={tr("Hapus workspace")} destructive onClick={() => setSheet("delete")} chevron={false} />
        </FlatList>
      )}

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
    <FlatList title={tr("Penyimpanan")} footer={footer}>
      <FlatRow
        leading={<HardDrive />}
        title={tr("Data di HP ini")}
        subtitle={kept ? tr("Disimpan permanen") : `${tr("Bisa dihapus browser")}. ${tr("Minta simpan")}`}
        onClick={kept ? undefined : () => void keepStorage(true).then((v) => setKept(!!v))}
      />
    </FlatList>
  );
}
