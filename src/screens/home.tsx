import { uiCount, tr } from "@/lib/ui-language";
import { LanguageButton } from "@/components/language-button";
import { TutorialButton } from "@/components/tutorial-button";
import { useState, type ReactNode } from "react";
import { cn } from "~/lib/cn";
import { BookOpen, ChevronRight, CirclePlus, Eye, Plus } from "lucide-react";
import { isDemoProject, useWorkspaceStore } from "@/stores/workspace-store";
import { useAccountStore } from "@/features/account/account-store";
import type { Project } from "@/types/story";
import { navigate } from "~/lib/router";
import { timeAgo } from "~/lib/format";
import { TopBar } from "~/ui/top-bar";
import { Logo } from "~/ui/logo";
import { Button } from "~/ui/button";
import { EmptyState } from "~/ui/empty-state";
import { Avatar } from "~/features/account/avatar";
import { avatarSrc } from "~/features/characters/avatar-src";
import { FeatureStrip, GuestHero } from "~/features/home/guest-hero";
import { useFinishingSignIn } from "~/platform";
import { lazyWhenOpen } from "~/ui/lazy-when-open";
import { SyncStatusText } from "~/features/sync/sync-status";

// Opened by a tap, so they load then (Lite 02 budget).
const AccountSheet = lazyWhenOpen(() => import("~/features/account/account-sheet").then((m) => m.AccountSheet));
const SignInSheet = lazyWhenOpen(() => import("~/features/account/sign-in").then((m) => m.SignInSheet));
const NewWorkspaceSheet = lazyWhenOpen(() => import("~/features/workspace/new-workspace-sheet").then((m) => m.NewWorkspaceSheet));

const COVERS = ["#4059d9", "#d84038", "#3fae8c", "#9b6bdf", "#e8a33c", "#d9578f", "#4aa8c7"];
/** A steady colour per workspace (djb2 over the id, so neighbours rarely share one). */
const coverOf = (id: string) => COVERS[Math.abs([...id].reduce((h, c) => (h * 33) ^ c.charCodeAt(0), 5381)) % COVERS.length];

/** The workspace's cover picture, or its first letter on its colour. */
function Cover({ project, size = "md" }: { project: Project; size?: "md" | "lg" }) {
  const box = size === "lg" ? "size-16 rounded-[18px] text-[24px]" : "size-13 rounded-[14px] text-[20px]";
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

/** Chapters, scenes and characters, after the cast. */
function Counts({ project }: { project: Project }) {
  return (
    <span className="flex min-w-0 items-center gap-1.5 text-[12px] text-muted-foreground">
      <Cast project={project} />
      <span className="truncate">
        {uiCount(project.chapters.length, "bab")} · {uiCount(sceneCount(project), "scene")} · {uiCount(project.characters.length, "karakter")}
      </span>
    </span>
  );
}

/** The workspace written in last: the one most people open next, so it gets the room. */
function ContinueCard({ project }: { project: Project }) {
  const about = aboutOf(project);
  return (
    <section aria-labelledby="ws-continue">
      <SectionTitle id="ws-continue">{tr("Lanjutkan")}</SectionTitle>
      <button type="button" onClick={() => open(project)} className="flex w-full flex-col gap-3 rounded-2xl bg-surface p-4 text-left shadow-soft active:bg-accent">
        <span className="flex w-full items-center gap-3.5">
          <Cover project={project} size="lg" />
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="truncate text-[17px] font-semibold leading-snug">{project.title}</span>
            <span className="text-[12px] text-muted-foreground">
              {tr("Diubah")} {timeAgo(project.updatedAt)}
              <span className="empty:hidden before:content-['_·_']">
                <SyncStatusText projectId={project.id} />
              </span>
            </span>
          </span>
        </span>
        {about && <span className="line-clamp-2 text-[13px] text-foreground/80">{about}</span>}
        <span className="flex items-center justify-between gap-3 border-t pt-3">
          <Counts project={project} />
          <span className="flex shrink-0 items-center gap-0.5 text-[14px] font-semibold text-brand">
            {tr("Buka")}
            <ChevronRight aria-hidden className="size-4" strokeWidth={2.4} />
          </span>
        </span>
      </button>
    </section>
  );
}

function WorkspaceRow({ project, demo }: { project: Project; demo?: boolean }) {
  const about = aboutOf(project);
  return (
    <li>
      <button type="button" onClick={() => open(project)} className="flex w-full items-center gap-3 px-3.5 py-3 text-left active:bg-accent">
        <Cover project={project} size={demo ? "lg" : "md"} />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex items-center gap-2">
            <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{project.title}</span>
            {demo ? (
              <span className="flex shrink-0 items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand">
                <Eye aria-hidden className="size-3" />
                {tr("Hanya lihat")}
              </span>
            ) : (
              <span className="shrink-0 text-[12px] text-muted-foreground">{timeAgo(project.updatedAt)}</span>
            )}
          </span>
          {about && <span className={cn("text-[13px] text-foreground/75", demo ? "line-clamp-2" : "truncate")}>{about}</span>}
          <Counts project={project} />
          {!demo && (
            <span className="text-[12px] text-muted-foreground empty:hidden">
              <SyncStatusText projectId={project.id} />
            </span>
          )}
        </span>
        <ChevronRight aria-hidden className="size-4.5 shrink-0 text-muted-foreground/60" />
      </button>
    </li>
  );
}

function SectionTitle({ id, children, hint }: { id: string; children: ReactNode; hint?: string }) {
  return (
    <div className="px-1 pb-2">
      <h2 id={id} className="text-[17px] font-semibold tracking-tight">
        {children}
      </h2>
      {hint && <p className="text-[13px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** One titled group of workspaces: one rounded card, hairline separators. */
function WorkspaceGroup({ id, title, hint, children }: { id: string; title: string; hint?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <SectionTitle id={id} hint={hint}>
        {title}
      </SectionTitle>
      <ul className="divide-y overflow-hidden rounded-2xl bg-surface shadow-soft">{children}</ul>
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
        <span className="block text-[16px] font-semibold">{tr("Buat workspace pertamamu")}</span>
        <span className="block text-[13px] text-foreground/70">{tr("Mulai dari template yang sudah berisi chat, atau dari kosong.")}</span>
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
  const [sheet, setSheet] = useState<"new" | "sign-in" | "account" | null>(null);
  const list = order.map((id) => projects[id]).filter(Boolean);
  const mine = list.filter((p) => !isDemoProject(p.id));
  const demos = list.filter((p) => isDemoProject(p.id));
  const [latest, ...others] = [...mine].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const close = () => setSheet(null);
  const startNew = () => setSheet(session ? "new" : "sign-in");
  const showGuest = finishing || (!session && !accountLoading);

  const accountButton = session ? (
    <button type="button" onClick={() => setSheet("account")} className="flex size-11 items-center justify-center rounded-full active:opacity-70" aria-label={tr("Akun $0", session.account.name)}>
      <Avatar name={session.account.name} src={session.account.avatarUrl} size={30} />
    </button>
  ) : null; // Guests sign in from the hero.

  return (
    <>
      <TopBar title="AU Studio" brand={<Logo />} action={<><TutorialButton /><LanguageButton />{accountButton}</>} />
      <main className={cn("space-y-7 px-4 pt-1", showGuest ? "pb-[calc(24px+var(--safe-bottom))]" : "pb-[calc(88px+var(--safe-bottom))]")}>
        {session && !finishing && <p className="-mt-1 px-1 text-[14px] text-muted-foreground">{tr("Halo,")} {firstName(session.account.name)}</p>}
        {showGuest && <GuestHero demo={demos[0]} finishing={finishing} />}
        {session && !finishing && mine.length === 0 && <FirstWorkspace onNew={startNew} />}
        {latest && <ContinueCard project={latest} />}
        {others.length > 0 && (
          <WorkspaceGroup id="ws-mine" title={tr("Workspace lainnya")}>
            {others.map((p) => (
              <WorkspaceRow key={p.id} project={p} />
            ))}
          </WorkspaceGroup>
        )}
        {demos.length > 0 && (
          <WorkspaceGroup id="ws-demo" title={tr("Contoh cerita")} hint={tr("Hasil jadi dari AU Studio, untuk dilihat.")}>
            {demos.map((p) => (
              <WorkspaceRow key={p.id} project={p} demo />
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
          <Button size="lg" onClick={startNew} className="min-h-12 rounded-2xl text-[16px] shadow-[0_6px_20px_color-mix(in_oklch,var(--brand),transparent_70%)]">
            <CirclePlus aria-hidden className="size-5.5" />
            {tr("Workspace baru")}
          </Button>
        </div>
      )}
      <NewWorkspaceSheet open={sheet === "new"} onClose={close} />
      <SignInSheet open={sheet === "sign-in"} onClose={close} onSignedIn={() => setSheet("new")} />
      <AccountSheet open={sheet === "account"} onClose={close} />
    </>
  );
}
