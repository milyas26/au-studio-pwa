import { tr, uiCount } from "@/lib/ui-language";
import { Users } from "lucide-react";
import type { Character, Project } from "@/types/story";
import { navigate } from "~/lib/router";
import { FlatList, FlatRow } from "~/ui/flat-list";
import { Button } from "~/ui/button";
import { EmptyState } from "~/ui/empty-state";
import { Avatar } from "~/features/account/avatar";
import { CharacterSheet } from "~/features/characters/character-sheet";
import { avatarSrc } from "~/features/characters/avatar-src";
import { Portrait } from "~/features/characters/portrait";
import { scenesOwned } from "./use-workspace";

/** Tab Karakter: whose phones the story shows, with large pictures, then everyone else. */
export function CharactersTab({ project, readOnly, adding, setAdding }: { project: Project; readOnly: boolean; adding: boolean; setAdding: (v: boolean) => void }) {
  const people = project.characters.map((c) => ({ c, owned: scenesOwned(project, c.id) }));
  const owners = people.filter((p) => p.owned > 0);
  const others = people.filter((p) => p.owned === 0);
  const open = (c: Character) => navigate({ name: "character", projectId: project.id, characterId: c.id });
  const name = (c: Character) => c.displayName || c.name;
  return (
    <div className="space-y-5 pt-3">
      {project.characters.length === 0 && (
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
      )}
      {owners.length > 0 && (
        <section>
          <h2 className="px-4 pb-2 text-title font-bold">{tr("Pemilik HP")}</h2>
          <ul className="grid grid-cols-2 gap-x-3 gap-y-4 px-4">
            {owners.map(({ c, owned }) => (
              <li key={c.id} className="min-w-0">
                <button type="button" onClick={() => open(c)} className="flex w-full flex-col rounded-xl text-left active:opacity-70">
                  <Portrait project={project} character={c} className="aspect-[7/6] w-full" />
                  <span className="mt-2 w-full truncate text-lead font-semibold">{name(c)}</span>
                  <span className="text-body text-muted-foreground">{uiCount(owned, "scene")}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {others.length > 0 && (
        <FlatList title={owners.length > 0 ? tr("Karakter lain") : undefined}>
          {others.map(({ c }) => (
            <FlatRow
              key={c.id}
              leading={<Avatar name={name(c)} src={avatarSrc(project, c)} color={c.color} size={44} />}
              title={name(c)}
              subtitle={c.username && `@${c.username}`}
              onClick={() => open(c)}
            />
          ))}
        </FlatList>
      )}
      <CharacterSheet open={adding} onClose={() => setAdding(false)} project={project} />
    </div>
  );
}
