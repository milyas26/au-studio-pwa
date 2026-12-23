import { tr } from "@/lib/ui-language";
import { useWorkspaceStore } from "@/stores/workspace-store";
import type { Project } from "@/types/story";
import { PromptSheet } from "~/ui/prompt-sheet";

/** The workspace's name, from its header or tab Lainnya. */
export function RenameWorkspaceSheet({ open, onClose, project }: { open: boolean; onClose: () => void; project: Project }) {
  return (
    <PromptSheet
      open={open}
      onClose={onClose}
      title={tr("Ganti nama workspace")}
      label={tr("Nama workspace")}
      initial={project.title}
      onSubmit={(title) => useWorkspaceStore.getState().updateProject(project.id, (p) => void (p.title = title))}
    />
  );
}
