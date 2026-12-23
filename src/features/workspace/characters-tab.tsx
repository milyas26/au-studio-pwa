import { tr } from "@/lib/ui-language";
import { useState } from "react";
import { Users } from "lucide-react";
import type { Project } from "@/types/story";
import { navigate } from "~/lib/router";
import { ListGroup, ListRow } from "~/ui/list";
import { Button } from "~/ui/button";
import { EmptyState } from "~/ui/empty-state";
import { Avatar } from "~/features/account/avatar";
import { CharacterSheet } from "~/features/characters/character-sheet";
import { avatarSrc } from "~/features/characters/avatar-src";
import { AddButton } from "~/ui/toolbar";
import { scenesOwned } from "./use-workspace";

/** Tab Karakter: who is in the story. Detail (accounts, relationships) stays in the studio. */
export function CharactersTab({ project, readOnly }: { project: Project; readOnly: boolean }) {
  const [adding, setAdding] = useState(false);
  const about = (id: string, username?: string) => {
    const owned = scenesOwned(project, id);
    return [owned > 0 && tr("Pemilik HP di $0 scene", owned), username && `@${username}`].filter(Boolean).join(" · ") || undefined;
  };
  return (
    <div className="space-y-4">
      {project.characters.length === 0 ? (
        <EmptyState
          icon={<Users className="size-7" />}
          title={tr("Belum ada karakter")}
          text={tr("Karakter dibutuhkan untuk chat: setiap pesan dikirim oleh satu karakter.")}
          action={
            !readOnly && (
              <Button onClick={() => setAdding(true)}>
                {tr("Karakter baru")}
              </Button>
            )
          }
        />
      ) : (
        <>
          <ListGroup>
            {project.characters.map((c) => (
              <ListRow
                key={c.id}
                leading={<Avatar name={c.displayName || c.name} src={avatarSrc(project, c)} color={c.color} size={34} />}
                title={c.displayName || c.name}
                subtitle={about(c.id, c.username)}
                onClick={() => navigate({ name: "character", projectId: project.id, characterId: c.id })}
              />
            ))}
          </ListGroup>
          {!readOnly && (
            <div className="px-4">
              <AddButton onClick={() => setAdding(true)}>{tr("Karakter baru")}</AddButton>
            </div>
          )}
        </>
      )}
      <CharacterSheet open={adding} onClose={() => setAdding(false)} project={project} />
    </div>
  );
}
