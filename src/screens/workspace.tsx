import { tr } from "@/lib/ui-language";
import { useState } from "react";
import { BookText, MoreHorizontal, Users } from "lucide-react";
import { navigate, type WorkspaceTab } from "~/lib/router";
import { TopBar } from "~/ui/top-bar";
import { TabBar } from "~/ui/tab-bar";
import { WorkspaceNotFound } from "~/ui/not-found";
import { useWorkspace } from "~/features/workspace/use-workspace";
import { ReadOnlyBadge } from "~/features/workspace/read-only-note";
import { StoryTab } from "~/features/workspace/story-tab";
import { CharactersTab } from "~/features/workspace/characters-tab";
import { leaveThen } from "~/features/drafts/drafts";
import { StatusBar } from "~/features/sync/status-bar";
import { RenameWorkspaceSheet } from "~/features/workspace/rename-workspace-sheet";
import { MoreTab } from "~/features/workspace/more-tab";

const TABS = [
  { id: "cerita" as const, get label() { return tr("Cerita"); }, icon: <BookText /> },
  { id: "karakter" as const, get label() { return tr("Karakter"); }, icon: <Users /> },
  { id: "lainnya" as const, get label() { return tr("Lainnya"); }, icon: <MoreHorizontal /> },
];

/** A workspace: the only level with a tab bar (Arsitektur navigasi). Scenes and editors open full screen. */
export function WorkspaceScreen({ projectId, tab }: { projectId: string; tab: WorkspaceTab }) {
  const { project, readOnly } = useWorkspace(projectId);
  const [renaming, setRenaming] = useState(false);
  if (!project) return <WorkspaceNotFound />;
  return (
    <>
      <TopBar
        title={project.title}
        titleButton={readOnly ? undefined : { onClick: () => setRenaming(true), label: tr("Ganti nama workspace, sekarang $0", project.title), edit: true }}
        back={tr("Beranda")} onBack={() => leaveThen(() => navigate({ name: "home" }), projectId)}
        action={readOnly && <ReadOnlyBadge />}
        bar={<StatusBar projectId={projectId} />}
      />
      <RenameWorkspaceSheet open={renaming} onClose={() => setRenaming(false)} project={project} />
      <main className="pt-2 pb-[calc(88px+var(--safe-bottom))]">
        {tab === "cerita" && <StoryTab project={project} readOnly={readOnly} />}
        {tab === "karakter" && <CharactersTab project={project} readOnly={readOnly} />}
        {tab === "lainnya" && <MoreTab project={project} readOnly={readOnly} />}
      </main>
      {/* Switching tabs replaces the page in history: Kembali leaves the workspace, not the tab. */}
      <TabBar items={TABS} current={tab} onSelect={(t) => navigate({ name: "workspace", projectId, tab: t }, { replace: true })} />
    </>
  );
}
