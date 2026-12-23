import { tr, uiCount } from "@/lib/ui-language";
import { lazy, Suspense, useEffect } from "react";
import type { Project } from "@/types/story";
import { navigate, whenSettled } from "~/lib/router";
import { TopBar } from "~/ui/top-bar";
import { WorkspaceNotFound } from "~/ui/not-found";
import { Loading } from "~/ui/loading";
import { ReadOnlyBadge } from "~/features/workspace/read-only-note";
import { StatusBar } from "~/features/sync/status-bar";
import { scenesOwned, useWorkspace } from "~/features/workspace/use-workspace";

// The studio's character editor loads only when a character is opened.
const StudioCharacterEditor = lazy(() => import("~/features/characters/studio-character-editor"));

/** How often a character speaks: chats they are in and messages they sent. */
function usage(project: Project, id: string) {
  const chats = project.conversations.filter((c) => c.participantIds.includes(id)).length;
  let messages = 0;
  for (const ch of project.chapters)
    for (const sc of ch.scenes)
      for (const b of sc.blocks) if ("messages" in b.data && Array.isArray(b.data.messages)) messages += (b.data.messages as { senderId?: string }[]).filter((m) => m.senderId === id).length;
  return { chats, messages };
}

/**
 * One character (Lite 17): everything the studio keeps for them (picture, name, colour, profile,
 * social accounts, phone, contacts, relationships), edited with the studio's own editor.
 */
export function CharacterScreen({ projectId, characterId }: { projectId: string; characterId: string }) {
  const { project, readOnly } = useWorkspace(projectId);
  const character = project?.characters.find((c) => c.id === characterId);
  const gone = !!project && !character;

  // Deleted from its own editor: back to the list instead of "tidak ditemukan".
  useEffect(() => {
    if (!gone) return;
    // Deleted from the studio's dialog: its history entry goes first (studio-overlays).
    const t = setTimeout(() => whenSettled(() => navigate({ name: "workspace", projectId, tab: "karakter" }, { replace: true })), 0);
    return () => clearTimeout(t);
  }, [gone, projectId]);

  if (!project) return <WorkspaceNotFound />;
  if (!character) return null;

  const name = character.displayName || character.name;
  const owned = scenesOwned(project, character.id);
  const { chats, messages } = usage(project, character.id);

  return (
    <>
      <TopBar
        title={name}
        back={tr("Karakter")}
        action={readOnly && <ReadOnlyBadge />}
        bar={<StatusBar projectId={projectId} />}
      />
      <main className="pb-[calc(24px+var(--safe-bottom))]">
        <p className="mx-3 mt-1 flex items-center gap-1.5 text-caption text-muted-foreground">
          {owned > 0 && <span className="rounded-full bg-brand-soft px-2 py-0.5 font-semibold text-brand">{tr("Pemilik HP")}</span>}
          {tr("Di cerita ini:")} {uiCount(chats, "chat")} · {uiCount(messages, "pesan")}
        </p>
        <Suspense fallback={<Loading />}>
          <StudioCharacterEditor project={project} character={character} readOnly={readOnly} />
        </Suspense>
      </main>
    </>
  );
}
