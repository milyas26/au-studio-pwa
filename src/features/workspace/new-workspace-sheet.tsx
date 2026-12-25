import { tr } from "@/lib/ui-language";
import { useState } from "react";
import { FilePlus2, Trash2 } from "lucide-react";
import { AppIconStack } from "@/components/app-icon/AppIconStack";
import { useEntitlements } from "@/features/account/account-store";
import { isLocalOnly } from "@/features/account/guest-gate";
import { PRELAUNCH } from "@/features/account/plans";
import { getBlockAppId } from "@/features/content-blocks/registry";
import { isDemoProject, ownProjectCount, useWorkspaceStore } from "@/stores/workspace-store";
import { STARTER_TEMPLATES, type StarterTemplateId } from "@/lib/templates/starter-templates";
import type { Project } from "@/types/story";
import { navigate } from "~/lib/router";
import { timeAgo } from "~/lib/format";
import { haptic } from "~/platform";
import { Button } from "~/ui/button";
import { Sheet } from "~/ui/sheet";
import { deleteQuestion, deleteWorkspace } from "./delete-workspace";

/**
 * Opens the first scene of a workspace just made: the shortest way to a first picture. The
 * workspace itself goes under it, so Kembali leads there (where its name can be changed).
 */
function openFirstScene(projectId: string) {
  const project = useWorkspaceStore.getState().projects[projectId];
  const sceneId = project?.chapters[0]?.scenes[0]?.id;
  haptic("success");
  navigate({ name: "workspace", projectId, tab: "cerita" });
  if (sceneId) navigate({ name: "scene", projectId, sceneId });
}

/** Each template with the apps its blocks use, so they can be told apart at a glance. */
const TEMPLATES = STARTER_TEMPLATES.map((t) => {
  const p = t.create();
  // Not spread: a template's title is read when shown, in the language chosen by then.
  return { template: t, apps: [...new Set(p.chapters.flatMap((c) => c.scenes.flatMap((s) => s.blocks.map((b) => getBlockAppId(b, p)))))] };
});

const heading = "mb-1.5 text-caption font-medium uppercase tracking-wide text-muted-foreground";

/** From a starter template (characters and blocks ready to edit) or empty. */
function Choices() {
  const fromTemplate = (id: StarterTemplateId) => {
    const projectId = useWorkspaceStore.getState().createFromTemplate(id);
    if (projectId) openFirstScene(projectId);
  };
  const empty = () => {
    const projectId = useWorkspaceStore.getState().createProject();
    if (projectId) openFirstScene(projectId);
  };
  return (
    <>
      <h3 className={`mt-2 ${heading}`}>{tr("Dari template")}</h3>
      <ul className="divide-y overflow-hidden rounded-xl bg-surface">
        {TEMPLATES.map(({ template: t, apps }) => (
          <li key={t.id}>
            <button type="button" onClick={() => fromTemplate(t.id)} className="flex min-h-13 w-full items-center gap-3 px-3.5 py-2.5 text-left active:bg-accent">
              <span aria-hidden className="flex shrink-0">
                <AppIconStack apps={apps} size={40} />
              </span>
              <span className="min-w-0">
                <span className="block text-body font-semibold">{t.title}</span>
                <span className="block text-caption text-muted-foreground">{tr(t.summary)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <h3 className={`mt-5 ${heading}`}>{tr("Atau")}</h3>
      <button type="button" onClick={empty} className="flex min-h-12 w-full items-center gap-3 rounded-xl bg-surface px-3.5 py-2.5 text-left active:bg-accent">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-[24%] bg-secondary">
          <FilePlus2 aria-hidden className="size-5" />
        </span>
        <span>
          <span className="block text-body font-semibold">{tr("Workspace kosong")}</span>
          <span className="block text-caption text-muted-foreground">{tr("Bab 1 dan Scene 1, siap diisi.")}</span>
        </span>
      </button>
    </>
  );
}

/** No room left: the workspaces that count, oldest edit first (the likeliest to go), each with its delete button. */
function Full({ onDelete, onPlans }: { onDelete: (id: string) => void; onPlans?: () => void }) {
  const order = useWorkspaceStore((s) => s.projectOrder);
  const projects = useWorkspaceStore((s) => s.projects);
  const own = order
    .filter((id) => projects[id] && !isDemoProject(id) && !isLocalOnly(id))
    .map((id) => projects[id])
    .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt));
  return (
    <>
      <ul className="mt-2 divide-y overflow-hidden rounded-2xl border bg-surface">
        {own.map((p) => (
          <li key={p.id} className="flex items-center gap-2 pl-4">
            <span className="min-w-0 flex-1 py-2.5">
              <span className="line-clamp-2 text-body font-medium">{p.title}</span>
              <span className="block text-caption text-muted-foreground">
                {tr("Diubah")} {timeAgo(p.updatedAt)}
              </span>
            </span>
            <button type="button" onClick={() => onDelete(p.id)} aria-label={tr("Hapus workspace $0", p.title)} className="flex size-12 shrink-0 items-center justify-center text-destructive active:opacity-60">
              <Trash2 aria-hidden className="size-5" />
            </button>
          </li>
        ))}
      </ul>
      {onPlans && (
        <Button size="lg" variant="secondary" className="mt-3" onClick={onPlans}>
          {tr("Lihat paket")}
        </Button>
      )}
    </>
  );
}

/** Workspace baru. At the limit it says so before anything is picked, and makes room right here. */
export function NewWorkspaceSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { tier, projectLimit, canCreateProject } = useEntitlements();
  const order = useWorkspaceStore((s) => s.projectOrder);
  const used = ownProjectCount(order);
  const full = !canCreateProject(used);
  // The question replaces the list in the same sheet: sheets never stack.
  const [deleting, setDeleting] = useState<string | null>(null);
  const project: Project | undefined = useWorkspaceStore((s) => (deleting ? s.projects[deleting] : undefined));
  const close = () => {
    setDeleting(null);
    onClose();
  };

  if (project) {
    const q = deleteQuestion(project);
    return (
      <Sheet open={open} onClose={close} title={q.title} description={q.description} hideClose>
        <div className="flex flex-col gap-2 pt-2">
          <Button
            size="lg"
            variant="danger"
            onClick={() => {
              setDeleting(null);
              deleteWorkspace(project.id);
            }}
          >
            {q.confirmLabel}
          </Button>
          <Button size="lg" variant="secondary" onClick={() => setDeleting(null)}>
            {tr("Batal")}
          </Button>
        </div>
      </Sheet>
    );
  }

  const count = Number.isFinite(projectLimit) ? " " + tr("$0 dari $1 workspace terpakai.", used, projectLimit) : "";
  return (
    <Sheet
      open={open}
      onClose={close}
      title={full ? tr("Kamu sudah punya $0 workspace", used) : tr("Workspace baru")}
      description={
        full
          ? tr("Maksimal $0 workspace$1.", projectLimit, PRELAUNCH ? " " + tr("selama prelaunch") : "") + " " + tr("Hapus satu untuk membuat yang baru.")
          : tr("Mulai dari template yang sudah berisi karakter dan chat, atau dari kosong.") + count
      }
    >
      {full ? <Full onDelete={setDeleting} onPlans={PRELAUNCH || tier === "pro" ? undefined : () => navigate({ name: "plans" })} /> : <Choices />}
    </Sheet>
  );
}
