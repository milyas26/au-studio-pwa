import { tr } from "@/lib/ui-language";
import { useEffect, useId, useRef, useState } from "react";
import { FilePlus2, Trash2 } from "lucide-react";
import { AppIconStack } from "@/components/app-icon/AppIconStack";
import { useEntitlements } from "@/features/account/account-store";
import { isLocalOnly } from "@/features/account/guest-gate";
import { PRELAUNCH } from "@/features/account/plans";
import { getBlockAppId } from "@/features/content-blocks/registry";
import { isDemoProject, ownProjectCount, useWorkspaceStore } from "@/stores/workspace-store";
import { STARTER_TEMPLATES } from "@/lib/templates/starter-templates";
import type { Project } from "@/types/story";
import { navigate } from "~/lib/router";
import { timeAgo } from "~/lib/format";
import { haptic } from "~/platform";
import { Button } from "~/ui/button";
import { Sheet, SheetFooter } from "~/ui/sheet";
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

type Template = (typeof TEMPLATES)[number];
/** What the new workspace starts from, picked in the list but not made yet. */
type Pick = Template | "empty";

/** From a starter template (characters and blocks ready to edit) or empty. Picking makes nothing yet. */
function Choices({ onPick }: { onPick: (pick: Pick) => void }) {
  return (
    <>
      <h3 className={`mt-2 ${heading}`}>{tr("Dari template")}</h3>
      <ul className="divide-y overflow-hidden rounded-xl bg-surface">
        {TEMPLATES.map((pick) => {
          const { template: t, apps } = pick;
          return (
            <li key={t.id}>
              <button type="button" onClick={() => onPick(pick)} className="flex min-h-13 w-full items-center gap-3 px-3.5 py-2.5 text-left active:bg-accent">
                <span aria-hidden className="flex shrink-0">
                  <AppIconStack apps={apps} size={40} />
                </span>
                <span className="min-w-0">
                  <span className="block text-body font-semibold">{t.title}</span>
                  <span className="block text-caption text-muted-foreground">{tr(t.summary)}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <h3 className={`mt-5 ${heading}`}>{tr("Atau")}</h3>
      <button type="button" onClick={() => onPick("empty")} className="flex min-h-12 w-full items-center gap-3 rounded-xl bg-surface px-3.5 py-2.5 text-left active:bg-accent">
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

/** The last step: the title, which every workspace needs (a template suggests its own), then it is made. */
function TitleForm({ pick, onBack }: { pick: Pick; onBack: () => void }) {
  const template = pick === "empty" ? undefined : pick.template;
  const [title, setTitle] = useState(template?.title ?? "");
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  // An empty one needs typing; a template can be confirmed as it is, so no keyboard over it.
  useEffect(() => {
    if (!template) input.current?.focus();
  }, [template]);
  const trimmed = title.trim();
  const create = () => {
    if (!trimmed) return;
    const store = useWorkspaceStore.getState();
    const projectId = template ? store.createFromTemplate(template.id, { title: trimmed }) : store.createProject({ title: trimmed });
    if (projectId) openFirstScene(projectId);
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        create();
      }}
      className="pt-1"
    >
      <label htmlFor={id} className="mb-1.5 block text-caption font-medium text-muted-foreground">
        {tr("Judul AU (wajib)")}
      </label>
      <input
        ref={input}
        id={id}
        value={title}
        required
        maxLength={80}
        onChange={(e) => setTitle(e.target.value)}
        enterKeyHint="done"
        autoComplete="off"
        className="mb-4 min-h-11 w-full rounded-xl border bg-background px-3.5 text-body outline-none focus:border-brand"
      />
      <SheetFooter>
        <div className="flex flex-col gap-2">
          <Button size="lg" type="submit" disabled={!trimmed}>
            {tr("Buat workspace")}
          </Button>
          <Button size="lg" variant="secondary" onClick={onBack}>
            {tr("Kembali")}
          </Button>
        </div>
      </SheetFooter>
    </form>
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
  const [pick, setPick] = useState<Pick | null>(null);
  const close = () => {
    setDeleting(null);
    setPick(null);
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

  if (pick && !full) {
    return (
      <Sheet
        open={open}
        onClose={close}
        title={pick === "empty" ? tr("Workspace kosong") : tr("Pakai template \"$0\"?", pick.template.title)}
        description={pick === "empty" ? tr("Bab 1 dan Scene 1, siap diisi.") : tr("Karakter dan chat contohnya disalin ke workspace baru. Semuanya bisa kamu ganti.")}
      >
        <TitleForm pick={pick} onBack={() => setPick(null)} />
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
      {full ? <Full onDelete={setDeleting} onPlans={PRELAUNCH || tier === "pro" ? undefined : () => navigate({ name: "plans" })} /> : <Choices onPick={setPick} />}
    </Sheet>
  );
}
