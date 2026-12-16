import { BookText, MoreHorizontal, Users } from "lucide-react";
import { navigate, type WorkspaceTab } from "~/lib/router";
import { TopBar } from "~/ui/top-bar";
import { TabBar } from "~/ui/tab-bar";
import { NotFound } from "~/ui/not-found";
import { useWorkspace } from "~/features/workspace/use-workspace";
import { ReadOnlyNote } from "~/features/workspace/read-only-note";
import { StoryTab } from "~/features/workspace/story-tab";
import { CharactersTab } from "~/features/workspace/characters-tab";
import { MoreTab } from "~/features/workspace/more-tab";

const TABS = [
  { id: "cerita" as const, label: "Cerita", icon: <BookText /> },
  { id: "karakter" as const, label: "Karakter", icon: <Users /> },
  { id: "lainnya" as const, label: "Lainnya", icon: <MoreHorizontal /> },
];

/** A workspace: the only level with a tab bar (Arsitektur navigasi). Scenes and editors open full screen. */
export function WorkspaceScreen({ projectId, tab }: { projectId: string; tab: WorkspaceTab }) {
  const { project, readOnly } = useWorkspace(projectId);
  if (!project) return <NotFound />;
  return (
    <>
      <TopBar title={project.title} back="Beranda" onBack={() => navigate({ name: "home" })} />
      <main className="pt-2 pb-[calc(88px+var(--safe-bottom))]">
        {readOnly && tab !== "lainnya" && <ReadOnlyNote />}
        {tab === "cerita" && <StoryTab project={project} readOnly={readOnly} />}
        {tab === "karakter" && <CharactersTab project={project} readOnly={readOnly} />}
        {tab === "lainnya" && <MoreTab project={project} readOnly={readOnly} />}
      </main>
      {/* Switching tabs replaces the page in history: Kembali leaves the workspace, not the tab. */}
      <TabBar items={TABS} current={tab} onSelect={(t) => navigate({ name: "workspace", projectId, tab: t }, { replace: true })} />
    </>
  );
}
