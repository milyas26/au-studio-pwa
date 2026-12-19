import { tr } from "@/lib/ui-language";
import { FilePlus2, Sparkles } from "lucide-react";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { STARTER_TEMPLATES, type StarterTemplateId } from "@/lib/templates/starter-templates";
import { navigate } from "~/lib/router";
import { haptic } from "~/platform";
import { Sheet } from "~/ui/sheet";

/** Opens the first scene of a workspace just made: the shortest way to a first picture. */
function openFirstScene(projectId: string) {
  const project = useWorkspaceStore.getState().projects[projectId];
  const sceneId = project?.chapters[0]?.scenes[0]?.id;
  haptic("success");
  navigate(sceneId ? { name: "scene", projectId, sceneId } : { name: "workspace", projectId, tab: "cerita" });
}

/** Workspace baru: from a starter template (characters and blocks ready to edit) or empty. */
export function NewWorkspaceSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const fromTemplate = (id: StarterTemplateId) => {
    const projectId = useWorkspaceStore.getState().createFromTemplate(id);
    if (projectId) openFirstScene(projectId);
  };
  const empty = () => {
    const projectId = useWorkspaceStore.getState().createProject();
    if (projectId) openFirstScene(projectId);
  };
  return (
    <Sheet open={open} onClose={onClose} title={tr("Workspace baru")} description={tr("Mulai dari template yang sudah berisi karakter dan chat, atau dari kosong.")}>
      <h3 className="mt-2 mb-1.5 text-[12px] font-medium uppercase tracking-wide text-muted-foreground">{tr("Dari template")}</h3>
      <ul className="divide-y overflow-hidden rounded-xl bg-surface">
        {STARTER_TEMPLATES.map((t) => (
          <li key={t.id}>
            <button type="button" onClick={() => fromTemplate(t.id)} className="flex min-h-13 w-full items-center gap-3 px-3.5 py-2.5 text-left active:bg-accent">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                <Sparkles aria-hidden className="size-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-[14px] font-semibold">{t.title}</span>
                <span className="block text-[12px] text-muted-foreground">{tr(t.summary)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <h3 className="mt-5 mb-1.5 text-[12px] font-medium uppercase tracking-wide text-muted-foreground">{tr("Atau")}</h3>
      <button type="button" onClick={empty} className="flex min-h-12 w-full items-center gap-3 rounded-xl bg-surface px-3.5 py-2.5 text-left active:bg-accent">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary">
          <FilePlus2 aria-hidden className="size-5" />
        </span>
        <span>
          <span className="block text-[14px] font-semibold">{tr("Workspace kosong")}</span>
          <span className="block text-[12px] text-muted-foreground">{tr("Bab 1 dan Scene 1, siap diisi.")}</span>
        </span>
      </button>
    </Sheet>
  );
}
