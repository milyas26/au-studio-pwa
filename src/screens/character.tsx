import { tr, uiCount } from "@/lib/ui-language";
import { lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { AtSign, Contact, HeartHandshake, MoreHorizontal, Smartphone, Trash2, UserRound } from "lucide-react";
import { useWorkspaceStore } from "@/stores/workspace-store";
import type { Character, Project } from "@/types/story";
import { navigate, whenSettled } from "~/lib/router";
import type { CharacterPart } from "~/lib/routes";
import { TopBar } from "~/ui/top-bar";
import { Page } from "~/ui/page";
import { FlatList, FlatRow } from "~/ui/flat-list";
import { ActionSheet } from "~/ui/action-sheet";
import { ConfirmSheet } from "~/ui/confirm-sheet";
import { WorkspaceNotFound } from "~/ui/not-found";
import { Loading } from "~/ui/loading";
import { ReadOnlyBadge } from "~/features/workspace/read-only-note";
import { StatusBar } from "~/features/sync/status-bar";
import { Portrait } from "~/features/characters/portrait";
import { partTitle } from "~/features/characters/parts";
import { scenesOwned, useWorkspace } from "~/features/workspace/use-workspace";

// The studio's character editor loads only when one of the parts is opened.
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

/** The character's own page: who they are, and a row for each part that can be edited. */
function Overview({ project, character: c }: { project: Project; character: Character }) {
  const owned = scenesOwned(project, c.id);
  const { chats, messages } = usage(project, c.id);
  const rows: { part: CharacterPart; icon: ReactNode; about: string }[] = [
    { part: "profil", icon: <UserRound />, about: tr("Nama, nomor, bio, kepribadian") },
    { part: "akun", icon: <AtSign />, about: tr("$0 akun", c.accounts.length) },
    { part: "ponsel", icon: <Smartphone />, about: tr("Wallpaper, jam dunia, latar chat") },
    { part: "kontak", icon: <Contact />, about: tr("Nama yang tersimpan di HP-nya") },
    { part: "hubungan", icon: <HeartHandshake />, about: tr("$0 orang", c.relationships.length) },
  ];
  return (
    <>
      <div className="flex items-center gap-4 px-4 pt-2 pb-4">
        <Portrait project={project} character={c} className="h-35 w-28 shrink-0" />
        <div className="min-w-0 flex-1">
          <h2 className="text-display font-bold leading-tight wrap-anywhere">{c.name || c.displayName}</h2>
          {c.username && <p className="mt-1 text-lead text-muted-foreground wrap-anywhere">@{c.username}</p>}
          <p className="mt-1.5 text-body text-muted-foreground">
            {owned > 0 && `${tr("HP-nya dipakai di $0.", uiCount(owned, "scene"))} `}
            {tr("Di cerita ini:")} {uiCount(chats, "chat")}, {uiCount(messages, "pesan")}.
          </p>
        </div>
      </div>
      <FlatList>
        {rows.map(({ part, icon, about }) => (
          <FlatRow key={part} leading={icon} title={partTitle(part)} subtitle={about} onClick={() => navigate({ name: "character", projectId: project.id, characterId: c.id, part })} />
        ))}
      </FlatList>
    </>
  );
}

/**
 * One character (Lite 17): an overview, and a page for each part the studio keeps for them
 * (profile, social accounts, phone, contacts, relationships), edited with the studio's own editor.
 */
export function CharacterScreen({ projectId, characterId, part }: { projectId: string; characterId: string; part?: CharacterPart }) {
  const { project, readOnly } = useWorkspace(projectId);
  const [sheet, setSheet] = useState<"actions" | "delete" | null>(null);
  const character = project?.characters.find((c) => c.id === characterId);
  const gone = !!project && !character;

  // Deleted: back to the list instead of "tidak ditemukan".
  useEffect(() => {
    if (!gone) return;
    // The sheet's history entry goes first.
    const t = setTimeout(() => whenSettled(() => navigate({ name: "workspace", projectId, tab: "karakter" }, { replace: true })), 0);
    return () => clearTimeout(t);
  }, [gone, projectId]);

  if (!project) return <WorkspaceNotFound />;
  if (!character) return null;
  const name = character.displayName || character.name;

  return (
    <Page
      header={
        <TopBar
          large
          title={part ? partTitle(part) : tr("Karakter")}
          back={part ? name : tr("Karakter")}
          action={
            readOnly ? (
              <ReadOnlyBadge />
            ) : (
              !part && (
                <button type="button" onClick={() => setSheet("actions")} aria-label={tr("Aksi untuk $0", name)} aria-haspopup="dialog" className="flex size-11 items-center justify-center rounded-full active:bg-accent">
                  <MoreHorizontal aria-hidden className="size-6" />
                </button>
              )
            )
          }
        />
      }
      bottom={<StatusBar projectId={projectId} dock="last" />}
    >
      {part ? (
        <Suspense fallback={<Loading />}>
          <StudioCharacterEditor project={project} character={character} part={part} readOnly={readOnly} />
        </Suspense>
      ) : (
        <Overview project={project} character={character} />
      )}
      <ActionSheet
        open={sheet === "actions"}
        onClose={() => setSheet(null)}
        title={name}
        actions={[{ label: tr("Hapus karakter"), icon: <Trash2 />, destructive: true, onSelect: () => setSheet("delete") }]}
      />
      <ConfirmSheet
        open={sheet === "delete"}
        onClose={() => setSheet(null)}
        title={tr("Hapus $0?", name)}
        description={tr("Karakter ini dikeluarkan dari semua percakapan. Pesan dan post yang sudah ditulis tetap ada, tapi pengirimnya jadi kosong.")}
        confirmLabel={tr("Hapus karakter")}
        onConfirm={() => {
          setSheet(null);
          useWorkspaceStore.getState().deleteCharacter(character.id);
        }}
      />
    </Page>
  );
}
