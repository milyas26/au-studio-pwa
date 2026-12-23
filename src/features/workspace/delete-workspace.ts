import { tr } from "@/lib/ui-language";
import { toast } from "sonner";
import { useWorkspaceStore } from "@/stores/workspace-store";
import type { Project } from "@/types/story";

/** The question before deleting a workspace, the same in tab Lainnya, on Beranda and in Workspace baru. */
export const deleteQuestion = (project: Project | undefined) => ({
  title: tr("Hapus $0?", project?.title ?? ""),
  description: tr("Workspace dihapus dari HP ini dan dari akunmu, beserta semua bab, scene, dan karakternya. Dalam 30 hari masih bisa dipulihkan dari sampah di studio desktop."),
  confirmLabel: tr("Hapus workspace"),
});

export function deleteWorkspace(id: string) {
  useWorkspaceStore.getState().deleteProject(id);
  toast(tr("Workspace dihapus"));
}
