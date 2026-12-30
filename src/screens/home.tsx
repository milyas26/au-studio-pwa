import { uiCount, tr } from "@/lib/ui-language";
import { LanguageMenu } from "~/ui/language-menu";
import { TutorialButton } from "@/components/tutorial-button";
import { useState, type ReactNode } from "react";
import { cn } from "~/lib/cn";
import { AlertTriangle, Archive, ArchiveRestore, BookOpen, ChevronRight, CirclePlus, Copy, Eye, MoreHorizontal, Plus, Settings, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { isDemoProject, useWorkspaceStore } from "@/stores/workspace-store";
import { useAccountStore } from "@/features/account/account-store";
import type { Project } from "@/types/story";
import { navigate } from "~/lib/router";
import { timeAgo } from "~/lib/format";
import { TopBar } from "~/ui/top-bar";
import { ActionSheet } from "~/ui/action-sheet";
import { ConfirmSheet } from "~/ui/confirm-sheet";
import { Logo } from "~/ui/logo";
import { Button } from "~/ui/button";
import { EmptyState } from "~/ui/empty-state";
import { Avatar } from "~/features/account/avatar";
import { avatarSrc } from "~/features/characters/avatar-src";
import { deleteQuestion, deleteWorkspace } from "~/features/workspace/delete-workspace";
import { FeatureStrip, GuestHero } from "~/features/home/guest-hero";
import { useFinishingSignIn } from "~/platform";
import { lazyWhenOpen } from "~/ui/lazy-when-open";
import { useUnsaved } from "@/features/drafts/unsaved";
import { SyncStatusText, useSyncLabel } from "~/features/sync/sync-status";

// Opened by a tap, so they load then (Lite 02 budget).
const SignInSheet = lazyWhenOpen(() => import("~/features/account/sign-in").then((m) => m.SignInSheet));
const NewWorkspaceSheet = lazyWhenOpen(() => import("~/features/workspace/new-workspace-sheet").then((m) => m.NewWorkspaceSheet));

const COVERS = ["#4059d9", "#d84038", "#3fae8c", "#9b6bdf", "#e8a33c", "#d9578f", "#4aa8c7"];
/** A steady colour per workspace (djb2 over the id, so neighbours rarely share one). */
const coverOf = (id: string) => COVERS[Math.abs([...id].reduce((h, c) => (h * 33) ^ c.charCodeAt(0), 5381)) % COVERS.length];

/** The workspace's cover picture, or its first letter on its colour. Upright like a book's. */
function Cover({ project, size = "row" }: { project: Project; size?: "row" | "card" }) {
  const box = {
    row: "h-18 w-13.5 rounded-lg text-head",
    // Smaller on a narrow phone, so the title keeps its room.
    card: "h-[min(7.75rem,30vw)] w-[min(5.75rem,22.5vw)] rounded-[10px] text-hero",
  }[size];
  const src = project.coverAssetId ? project.assets.find((a) => a.id === project.coverAssetId)?.src : undefined;
  if (src) return <img src={src} alt="" className={cn("shrink-0 object-cover", box)} />;
  const color = coverOf(project.id);
  return (
    <span
      aria-hidden
      className={cn("flex shrink-0 items-center justify-center font-bold text-white", box)}
      style={{ background: `linear-gradient(145deg, color-mix(in oklch, ${color}, white 18%), color-mix(in oklch, ${color}, black 18%))` }}
    >
      {project.title.trim()[0]?.toUpperCase() ?? "A"}
    </span>
  );
}

/** Up to three of the story's people, overlapping: who the story is about, at a glance. */
function Cast({ project }: { project: Project }) {
  const cast = project.characters.slice(0, 3);
  if (cast.length === 0) return null;
  return (
    <span aria-hidden className="flex shrink-0 -space-x-1.5">
      {cast.map((c) => (
        <Avatar key={c.id} name={c.displayName || c.name} src={avatarSrc(project, c)} color={c.color} size={18} className="text-[8px] ring-2 ring-surface" />
      ))}
    </span>
  );
}

const sceneCount = (project: Project) => project.chapters.reduce((n, c) => n + c.scenes.length, 0);
const aboutOf = (project: Project) => project.description.trim() || project.genre.trim();
const open = (project: Project) => navigate({ name: "workspace", projectId: project.id, tab: "cerita" });

/** Edits not saved yet, else where the saved ones are. Trouble in the account goes first, as in StatusBar. */
function WorkspaceStatus({ projectId }: { projectId: string }) {
  const { any } = useUnsaved(projectId);
  const status = useSyncLabel(projectId)?.status;
  if (!any || status === "conflict" || status === "error" || status === "signed-out") return <SyncStatusText projectId={projectId} />;
  return (
    <span className="inline-flex items-center gap-1 font-medium text-foreground">
      <AlertTriangle aria-hidden className="size-3.5 text-warning" />
      {tr("Belum disimpan")}
    </span>
  );
}

/** Chapters, scenes and characters, after the cast. */
function Counts({ project, className }: { project: Project; className?: string }) {
  return (
    <span className={cn("flex min-w-0 items-center gap-1.5 text-caption text-muted-foreground", className)}>
      <Cast project={project} />
      <span className="truncate">
        {uiCount(project.chapters.length, "bab")} · {uiCount(sceneCount(project), "scene")} · {uiCount(project.characters.length, "karakter")}
      </span>
    </span>
  );
}

/** "…" of one workspace: what can be done to it without opening it. */
function MoreButton({ project, onClick, className }: { project: Project; onClick: () => void; className?: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={tr("Aksi untuk $0", project.title)} aria-haspopup="dialog" className={cn("flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground active:bg-accent", className)}>
      <MoreHorizontal aria-hidden className="size-5" />
    </button>
  );
}

/** What is wrong with a workspace's saving; when nothing is, `children`: when it was written in. */
function StatusOr({ projectId, children }: { projectId: string; children: ReactNode }) {
  return (
    <span className="min-w-0 truncate text-caption text-muted-foreground">
      <span className="peer empty:hidden">
        <WorkspaceStatus projectId={projectId} />
      </span>
      <span className="hidden peer-empty:inline">{children}</span>
    </span>
  );
}

/** The workspace written in last: the one most people open next, so it gets the room. */
function ContinueCard({ project, onMore }: { project: Project; onMore: () => void }) {
  const about = aboutOf(project);
  return (
    <section aria-labelledby="ws-continue">
      <SectionTitle id="ws-continue">{tr("Lanjutkan")}</SectionTitle>
      <div className="relative">
        <button type="button" onClick={() => open(project)} className="flex w-full flex-col gap-3 rounded-2xl border bg-surface p-3 text-left active:bg-accent">
          <span className="flex w-full gap-3.5">
            <Cover project={project} size="card" />
            <span className="flex min-w-0 flex-1 flex-col gap-1 pt-1">
              <span className="line-clamp-2 pr-8 text-title leading-snug font-bold">{project.title}</span>
              <StatusOr projectId={project.id}>
                {tr("Diubah")} {timeAgo(project.updatedAt)}
              </StatusOr>
              {about && <span className="line-clamp-2 text-body leading-snug">{about}</span>}
            </span>
          </span>
          <span className="flex w-full items-center justify-between gap-2">
            {/* On a narrow phone the numbers need the faces' room. */}
            <Counts project={project} className="max-[350px]:[&>[aria-hidden]]:hidden" />
            <span className="flex min-h-8 shrink-0 items-center gap-0.5 rounded-full bg-brand-soft pr-2 pl-3.5 text-body font-semibold text-brand dark:text-foreground">
              {tr("Buka")}
              <ChevronRight aria-hidden className="size-4" strokeWidth={2.4} />
            </span>
          </span>
        </button>
        <MoreButton project={project} onClick={onMore} className="absolute top-1 right-1" />
      </div>
    </section>
  );
}

/** A workspace straight on the page: cover, title, what it is about, and who is in it. Without `onMore` it is the example, to read only. */
function WorkspaceRow({ project, onMore }: { project: Project; onMore?: () => void }) {
  const about = aboutOf(project);
  return (
    <li className="flex items-center">
      <button type="button" onClick={() => open(project)} className="flex min-w-0 flex-1 items-center gap-3.5 py-2.5 pl-4 text-left active:bg-accent">
        <Cover project={project} />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-lead font-semibold">{project.title}</span>
          {about && <span className="truncate text-body">{about}</span>}
          <span className="flex min-w-0 items-center gap-1.5">
            <Cast project={project} />
            {onMore ? (
              <StatusOr projectId={project.id}>
                {timeAgo(project.updatedAt)} · {uiCount(sceneCount(project), "scene")}
              </StatusOr>
            ) : (
              <ReadOnly />
            )}
          </span>
        </span>
        {!onMore && <ChevronRight aria-hidden className="mr-4 size-5 shrink-0 text-muted-foreground" />}
      </button>
      {onMore && <MoreButton project={project} onClick={onMore} className="mr-1.5" />}
    </li>
  );
}

function ReadOnly() {
  return (
    <span className="flex shrink-0 items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-caption font-semibold text-brand dark:text-foreground">
      <Eye aria-hidden className="size-3" />
      {tr("Hanya lihat")}
    </span>
  );
}

function SectionTitle({ id, children, hint }: { id: string; children: ReactNode; hint?: string }) {
  return (
    <div className="pb-2">
      <h2 id={id} className="text-title font-semibold tracking-tight">
        {children}
      </h2>
      {hint && <p className="text-note text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** One titled group of workspaces: rows the full width of the screen, no card around them. */
function WorkspaceGroup({ id, title, hint, children }: { id: string; title: string; hint?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <SectionTitle id={id} hint={hint}>
        {title}
      </SectionTitle>
      <ul className="-mx-4">{children}</ul>
    </section>
  );
}

/** Signed in, nothing written yet: the first workspace, one tap away. */
function FirstWorkspace({ onNew }: { onNew: () => void }) {
  return (
    <button type="button" onClick={onNew} className="flex w-full items-center gap-3.5 rounded-2xl bg-brand-soft p-4 text-left active:brightness-95">
      <span aria-hidden className="flex size-13 shrink-0 items-center justify-center rounded-[14px] bg-brand text-brand-foreground">
        <Plus className="size-6" strokeWidth={2.4} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-lead font-semibold">{tr("Buat workspace pertamamu")}</span>
        <span className="block text-note text-foreground/70">{tr("Mulai dari template yang sudah berisi chat, atau dari kosong.")}</span>
      </span>
    </button>
  );
}

const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? "";

/** Beranda: pick up the last workspace, open another, or start one. */
export function HomeScreen() {
  const order = useWorkspaceStore((s) => s.projectOrder);
  const projects = useWorkspaceStore((s) => s.projects);
  const session = useAccountStore((s) => s.session);
  const accountLoading = useAccountStore((s) => s.status === "loading");
  const finishing = useFinishingSignIn();
  const [sheet, setSheet] = useState<"new" | "sign-in" | null>(null);
  const [more, setMore] = useState<{ project: Project; sheet: "actions" | "delete" } | null>(null);
  const list = order.map((id) => projects[id]).filter(Boolean);
  const mine = list.filter((p) => !isDemoProject(p.id));
  const demos = list.filter((p) => isDemoProject(p.id));
  const byLatest = [...mine].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const [latest, ...others] = byLatest.filter((p) => p.status !== "archived");
  // Put away on either device: at the end, out of "Lanjutkan" (the studio keeps them under Arsip).
  const archived = byLatest.filter((p) => p.status === "archived");
  const close = () => setSheet(null);
  const startNew = () => setSheet(session ? "new" : "sign-in");
  const duplicate = (id: string) => {
    // None: no room for one more, and the limit's own message says so.
    if (useWorkspaceStore.getState().duplicateProject(id)) toast.success(tr("Workspace diduplikasi"));
  };
  const setArchived = (id: string, archive: boolean) => {
    useWorkspaceStore.getState().setProjectStatus(id, archive ? "archived" : "draft");
    toast.success(archive ? tr("Workspace diarsipkan") : tr("Dikeluarkan dari arsip"));
  };
  const showGuest = finishing || (!session && !accountLoading);

  const accountButton = session ? (
    <button type="button" onClick={() => navigate({ name: "profile" })} className="flex size-11 items-center justify-center rounded-full active:opacity-70" aria-label={tr("Akun $0", session.account.name)}>
      <Avatar name={session.account.name} src={session.account.avatarUrl} size={30} />
    </button>
  ) : showGuest && !finishing ? (
    // Guests sign in from the hero; the app's settings and legal pages are on this one.
    <button type="button" onClick={() => navigate({ name: "profile" })} className="flex size-11 items-center justify-center rounded-full text-muted-foreground active:opacity-70" aria-label={tr("Setelan aplikasi")}>
      <Settings aria-hidden className="size-5" />
    </button>
  ) : null;

  return (
    <>
      <TopBar title="AU Studio" brand={<Logo />} action={<><TutorialButton labelClassName="@max-[19.5rem]:hidden" />{/* Signed in, it is in Akun. */}{showGuest && <LanguageMenu />}{accountButton}</>} />
      <main className={cn("space-y-7 px-4 pt-1", showGuest ? "pb-[calc(24px+var(--safe-bottom))]" : "pb-[calc(88px+var(--safe-bottom))]")}>
        {session && !finishing && <p className="-mt-1 px-1 text-body text-muted-foreground">{tr("Halo,")} {firstName(session.account.name)}</p>}
        {showGuest && <GuestHero demo={demos[0]} finishing={finishing} />}
        {session && !finishing && mine.length === 0 && <FirstWorkspace onNew={startNew} />}
        {latest && <ContinueCard project={latest} onMore={() => setMore({ project: latest, sheet: "actions" })} />}
        {others.length > 0 && (
          <WorkspaceGroup id="ws-mine" title={tr("Workspace lainnya")}>
            {others.map((p) => (
              <WorkspaceRow key={p.id} project={p} onMore={() => setMore({ project: p, sheet: "actions" })} />
            ))}
          </WorkspaceGroup>
        )}
        {archived.length > 0 && (
          <WorkspaceGroup id="ws-archive" title={tr("Arsip")}>
            {archived.map((p) => (
              <WorkspaceRow key={p.id} project={p} onMore={() => setMore({ project: p, sheet: "actions" })} />
            ))}
          </WorkspaceGroup>
        )}
        {demos.length > 0 && (
          <WorkspaceGroup id="ws-demo" title={tr("Contoh cerita")} hint={tr("Hasil jadi dari AU Studio, untuk dilihat.")}>
            {demos.map((p) => (
              <WorkspaceRow key={p.id} project={p} />
            ))}
          </WorkspaceGroup>
        )}
        {showGuest && <FeatureStrip />}
        {list.length === 0 && !showGuest && (
          <EmptyState icon={<BookOpen className="size-7" />} title={tr("Belum ada workspace")} text={tr("Mulai dari template yang sudah berisi chat, atau dari kosong.")} action={<Button onClick={startNew}>{tr("Workspace baru")}</Button>} />
        )}
      </main>
      {list.length > 0 && !showGuest && (
        <div className="fixed lite-fixed-x bottom-0 z-10 bg-gradient-to-t from-background from-60% to-transparent px-4 pt-4 pb-[calc(12px+var(--safe-bottom))]">
          <Button size="lg" onClick={startNew} className="min-h-12 rounded-2xl text-lead shadow-[0_6px_20px_color-mix(in_oklch,var(--brand),transparent_70%)]">
            <CirclePlus aria-hidden className="size-5.5" />
            {tr("Workspace baru")}
          </Button>
        </div>
      )}
      <ActionSheet
        open={more?.sheet === "actions"}
        onClose={() => setMore(null)}
        title={more?.project.title ?? ""}
        actions={more ? [
          { label: tr("Duplikat"), icon: <Copy />, onSelect: () => duplicate(more.project.id) },
          more.project.status === "archived"
            ? { label: tr("Keluarkan dari arsip"), icon: <ArchiveRestore />, onSelect: () => setArchived(more.project.id, false) }
            : { label: tr("Arsipkan"), icon: <Archive />, hint: tr("Pindah ke bagian Arsip di Beranda"), onSelect: () => setArchived(more.project.id, true) },
          { label: tr("Hapus workspace"), icon: <Trash2 />, destructive: true, onSelect: () => setMore({ project: more.project, sheet: "delete" }) }] : []}
      />
      <ConfirmSheet
        open={more?.sheet === "delete"}
        onClose={() => setMore(null)}
        {...deleteQuestion(more?.project)}
        onConfirm={() => {
          setMore(null);
          if (more) deleteWorkspace(more.project.id);
        }}
      />
      <NewWorkspaceSheet open={sheet === "new"} onClose={close} />
      <SignInSheet open={sheet === "sign-in"} onClose={close} onSignedIn={() => setSheet("new")} />
    </>
  );
}
