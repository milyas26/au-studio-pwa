import { useState } from "react";
import { UserPlus, Users } from "lucide-react";
import type { Project } from "@/types/story";
import { navigate } from "~/lib/router";
import { ListGroup, ListRow } from "~/ui/list";
import { Button } from "~/ui/button";
import { EmptyState } from "~/ui/empty-state";
import { Avatar } from "~/features/account/avatar";
import { CharacterSheet } from "~/features/characters/character-sheet";
import { avatarSrc } from "~/features/characters/avatar-src";
import { phoneOwnerId } from "./use-workspace";

/** Tab Karakter: who is in the story. Detail (accounts, relationships) stays in the studio. */
export function CharactersTab({ project, readOnly }: { project: Project; readOnly: boolean }) {
  const [adding, setAdding] = useState(false);
  const pov = phoneOwnerId(project);
  return (
    <div className="space-y-4">
      {project.characters.length === 0 ? (
        <EmptyState
          icon={<Users className="size-7" />}
          title="Belum ada karakter"
          text="Karakter dibutuhkan untuk chat: setiap pesan dikirim oleh satu karakter."
          action={
            !readOnly && (
              <Button size="lg" onClick={() => setAdding(true)}>
                Karakter baru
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
                subtitle={c.id === pov ? "Pemilik HP" : c.username ? `@${c.username}` : undefined}
                onClick={() => navigate({ name: "character", projectId: project.id, characterId: c.id })}
              />
            ))}
          </ListGroup>
          {!readOnly && (
            <div className="px-4">
              <Button variant="secondary" size="lg" onClick={() => setAdding(true)}>
                <UserPlus aria-hidden className="size-5" />
                Karakter baru
              </Button>
            </div>
          )}
        </>
      )}
      <CharacterSheet open={adding} onClose={() => setAdding(false)} project={project} />
    </div>
  );
}
