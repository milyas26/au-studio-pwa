import { useState } from "react";
import { BookOpen, Plus } from "lucide-react";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { useAccountStore } from "@/features/account/account-store";
import type { Project } from "@/types/story";
import { navigate } from "~/lib/router";
import { timeAgo } from "~/lib/format";
import { TopBar } from "~/ui/top-bar";
import { Button } from "~/ui/button";
import { EmptyState } from "~/ui/empty-state";
import { Avatar } from "~/features/account/avatar";
import { SignInButton } from "~/features/account/sign-in";
import { lazyWhenOpen } from "~/ui/lazy-when-open";
import { SyncStatusText } from "~/features/sync/sync-status";

// Opened by a tap, so they load then (Lite 02 budget).
const AccountSheet = lazyWhenOpen(() => import("~/features/account/account-sheet").then((m) => m.AccountSheet));
const SignInSheet = lazyWhenOpen(() => import("~/features/account/sign-in").then((m) => m.SignInSheet));
const NewWorkspaceSheet = lazyWhenOpen(() => import("~/features/workspace/new-workspace-sheet").then((m) => m.NewWorkspaceSheet));

const COVERS = ["#4059d9", "#d84038", "#3fae8c", "#9b6bdf", "#e8a33c", "#d9578f", "#4aa8c7"];
const coverOf = (id: string) => COVERS[[...id].reduce((s, c) => s + c.charCodeAt(0), 0) % COVERS.length];

function WorkspaceCard({ project }: { project: Project }) {
  const scenes = project.chapters.reduce((n, c) => n + c.scenes.length, 0);
  return (
    <li>
      <button
        type="button"
        onClick={() => navigate({ name: "workspace", projectId: project.id, tab: "cerita" })}
        className="flex w-full items-center gap-3 rounded-2xl bg-surface px-3.5 py-3 text-left shadow-soft active:bg-accent"
      >
        <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-xl text-[17px] font-bold text-white" style={{ background: coverOf(project.id) }}>
          {project.title.trim()[0]?.toUpperCase() ?? "A"}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14px] font-semibold">{project.title}</span>
          <span className="block truncate text-[12px] text-muted-foreground">
            {project.chapters.length} bab · {scenes} scene · {timeAgo(project.updatedAt)}
          </span>
          <span className="block text-[12px] text-muted-foreground empty:hidden">
            <SyncStatusText projectId={project.id} />
          </span>
        </span>
      </button>
    </li>
  );
}

/** Beranda: the account's workspaces and the way to start a new one. */
export function HomeScreen() {
  const order = useWorkspaceStore((s) => s.projectOrder);
  const projects = useWorkspaceStore((s) => s.projects);
  const session = useAccountStore((s) => s.session);
  const accountLoading = useAccountStore((s) => s.status === "loading");
  const [sheet, setSheet] = useState<"new" | "sign-in" | "account" | null>(null);
  const list = order.map((id) => projects[id]).filter(Boolean);
  const close = () => setSheet(null);

  const accountButton = session ? (
    <button type="button" onClick={() => setSheet("account")} className="flex size-11 items-center justify-center rounded-full active:opacity-70" aria-label={`Akun ${session.account.name}`}>
      <Avatar name={session.account.name} src={session.account.avatarUrl} size={30} />
    </button>
  ) : null; // Guests get one sign-in button: the card below.

  return (
    <>
      <TopBar title="AU Studio" large action={accountButton} />
      <main className="px-4 pb-[calc(96px+var(--safe-bottom))]">
        {!session && !accountLoading && (
          <section aria-labelledby="guest-title" className="mb-5 rounded-2xl bg-brand-soft p-4">
            <h2 id="guest-title" className="text-[15px] font-semibold">
              Tulis AU dari HP
            </h2>
            <p className="mt-1 mb-3 text-[13px] text-foreground/80">Masuk untuk membuat workspace. Ceritamu tersimpan di akun dan bisa dilanjutkan di laptop.</p>
            <SignInButton />
          </section>
        )}
        {list.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="size-7" />}
            title="Belum ada workspace"
            text="Mulai dari template yang sudah berisi chat, atau dari kosong."
            action={
              <Button size="lg" onClick={() => setSheet(session ? "new" : "sign-in")}>
                Workspace baru
              </Button>
            }
          />
        ) : (
          <section aria-labelledby="ws-title">
            <h2 id="ws-title" className="px-1 pb-2 text-[12px] font-medium uppercase tracking-wide text-muted-foreground">
              Workspace
            </h2>
            <ul className="space-y-2.5">
              {list.map((p) => (
                <WorkspaceCard key={p.id} project={p} />
              ))}
            </ul>
          </section>
        )}
      </main>
      {list.length > 0 && (
        <div className="fixed lite-fixed-x bottom-0 z-10 bg-gradient-to-t from-background via-background/95 to-transparent px-4 pt-6 pb-[calc(16px+var(--safe-bottom))]">
          <Button size="lg" onClick={() => setSheet(session ? "new" : "sign-in")}>
            <Plus aria-hidden className="size-5" strokeWidth={2.4} />
            Workspace baru
          </Button>
        </div>
      )}
      <NewWorkspaceSheet open={sheet === "new"} onClose={close} />
      <SignInSheet open={sheet === "sign-in"} onClose={close} onSignedIn={() => setSheet("new")} />
      <AccountSheet open={sheet === "account"} onClose={close} />
    </>
  );
}
