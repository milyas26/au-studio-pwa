import { useState } from "react";
import { Monitor, Pencil } from "lucide-react";
import type { Project } from "@/types/story";
import { TopBar } from "~/ui/top-bar";
import { Button } from "~/ui/button";
import { NotFound } from "~/ui/not-found";
import { Avatar } from "~/features/account/avatar";
import { avatarSrc } from "~/features/characters/avatar-src";
import { CharacterSheet } from "~/features/characters/character-sheet";
import { ReadOnlyBadge } from "~/features/workspace/read-only-note";
import { phoneOwnerId, useWorkspace } from "~/features/workspace/use-workspace";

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
 * One character (Lite 17): name, picture and colour, which Lite edits, and what the studio keeps
 * for them (accounts, relationships, profile), which Lite shows but never changes.
 */
export function CharacterScreen({ projectId, characterId }: { projectId: string; characterId: string }) {
  const { project, readOnly } = useWorkspace(projectId);
  const [editing, setEditing] = useState(false);
  const character = project?.characters.find((c) => c.id === characterId);
  if (!project || !character) return <NotFound what="Karakter" />;

  const name = character.displayName || character.name;
  const pov = phoneOwnerId(project) === character.id;
  const { chats, messages } = usage(project, character.id);
  const accounts = character.accounts?.length ?? 0;
  const relations = character.relationships?.length ?? 0;
  const studioOnly = [accounts && `${accounts} akun sosmed`, relations && `${relations} hubungan`, character.bio && "bio"].filter(Boolean).join(", ");


  return (
    <>
      <TopBar title={name} back="Karakter" action={readOnly && <ReadOnlyBadge />} />
      <main className="pb-[calc(24px+var(--safe-bottom))]">
        <div className="flex flex-col items-center px-4 pt-4 pb-6 text-center">
          <Avatar name={name} src={avatarSrc(project, character)} color={character.color} size={80} />
          <h2 className="mt-3 text-[20px] font-bold leading-tight">{name}</h2>
          {character.username && <p className="text-[13px] text-muted-foreground">@{character.username}</p>}
          {pov && <p className="mt-1 rounded-full bg-brand-soft px-3 py-1 text-[12px] font-semibold text-brand">Pemilik HP</p>}
          {!readOnly && (
            <Button variant="secondary" className="mt-4" onClick={() => setEditing(true)}>
              <Pencil aria-hidden className="size-4" /> Ubah nama, foto, warna
            </Button>
          )}
        </div>

        <ul className="mx-4 divide-y overflow-hidden rounded-2xl bg-surface shadow-soft">
          <li className="flex min-h-12 items-center gap-3 px-4 py-2.5 text-[14px]">
            <span className="min-w-0 flex-1">Di cerita ini</span>
            <span className="text-muted-foreground">
              {chats} chat · {messages} pesan
            </span>
          </li>
        </ul>

        <p className="mx-4 mt-4 flex items-start gap-2 rounded-2xl bg-secondary px-3.5 py-3 text-[12px]">
          <Monitor aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <span>
            {studioOnly ? `${name} juga punya ${studioOnly} dari studio desktop. ` : ""}
            Akun sosmed, hubungan, dan profil lengkap diatur di studio desktop; mengubah karakter di HP tidak menghapusnya.
          </span>
        </p>
      </main>
      <CharacterSheet open={editing} onClose={() => setEditing(false)} project={project} character={character} />
    </>
  );
}
