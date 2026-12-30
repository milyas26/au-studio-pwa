import { tr } from "@/lib/ui-language";
import { useState } from "react";
import { Plus, Users } from "lucide-react";
import type { Character, Project } from "@/types/story";
import { navigate } from "~/lib/router";
import { FlatList, FlatRow } from "~/ui/flat-list";
import { EmptyState } from "~/ui/empty-state";
import { Avatar } from "~/features/account/avatar";
import { CharacterSheet } from "~/features/characters/character-sheet";
import { avatarSrc } from "~/features/characters/avatar-src";

/** Tab Karakter, as in the studio: the main characters, then the supporting ones, each with its own add button. */
export function CharactersTab({ project, readOnly }: { project: Project; readOnly: boolean }) {
  const [adding, setAdding] = useState(false);
  // Kept while the sheet closes, so its title doesn't change on the way out.
  const [role, setRole] = useState<Character["role"]>("main");
  const groups = [
    { role: "main", title: tr("Karakter utama") },
    { role: "supporting", title: tr("Karakter pendukung") },
  ] as const;
  const name = (c: Character) => c.displayName || c.name;
  const empty = project.characters.length === 0;
  if (empty && readOnly) return <EmptyState icon={<Users className="size-7" />} title={tr("Belum ada karakter")} />;
  return (
    <div className="space-y-6 pt-3">
      {empty && <p className="px-4 text-body text-muted-foreground">{tr("Karakter dibutuhkan untuk chat: setiap pesan dikirim oleh satu karakter.")}</p>}
      {groups.map((g) => {
        const people = project.characters.filter((c) => c.role === g.role);
        if (readOnly && people.length === 0) return null;
        return (
          <div key={g.role}>
            <FlatList title={g.title}>
              {people.map((c) => (
                <FlatRow
                  key={c.id}
                  leading={<Avatar name={name(c)} src={avatarSrc(project, c)} color={c.color} size={44} />}
                  title={name(c)}
                  subtitle={c.username && `@${c.username}`}
                  onClick={() => navigate({ name: "character", projectId: project.id, characterId: c.id })}
                />
              ))}
            </FlatList>
            {!readOnly && (
              <div className="px-4 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setRole(g.role);
                    setAdding(true);
                  }}
                  aria-label={`${tr("Tambah karakter")}: ${g.title}`}
                  className="flex min-h-12 w-full items-center gap-3 rounded-xl border border-dashed border-control px-3 text-left text-body font-medium text-muted-foreground active:bg-accent"
                >
                  <Plus aria-hidden className="size-5 shrink-0" />
                  {tr("Tambah karakter")}
                </button>
              </div>
            )}
          </div>
        );
      })}
      <CharacterSheet
        open={adding}
        onClose={() => setAdding(false)}
        project={project}
        role={role}
        title={role === "main" ? tr("Karakter utama baru") : tr("Karakter pendukung baru")}
      />
    </div>
  );
}
