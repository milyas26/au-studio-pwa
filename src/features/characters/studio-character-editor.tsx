import { TooltipProvider } from "@/components/ui/tooltip";
import { CharacterDetail, type DetailTab } from "@/features/characters/characters-view";
import { DEMO_READONLY } from "@/features/story-editor/demo-readonly";
import type { Character, Project } from "@/types/story";
import { useStudioOverlays } from "~/features/editor/studio-overlays";
import type { CharacterPart } from "~/lib/routes";
import { cn } from "~/lib/cn";
import "~/features/editor/studio-editor.css";

const TAB: Record<CharacterPart, DetailTab> = { profil: "profile", akun: "accounts", ponsel: "phone", kontak: "contacts", hubungan: "relationships" };

/**
 * One part of the studio's character editor (CharacterDetail), the same fields as on the laptop:
 * its tab row is hidden, the character's page has a row for each (screens/character.tsx), and its
 * header (picture, name, colour) shows only with Profil. Laid out for the phone by
 * studio-editor.css; locked in the demo. Loaded only when a part opens.
 */
export default function StudioCharacterEditor({ project, character, part, readOnly }: { project: Project; character: Character; part: CharacterPart; readOnly: boolean }) {
  useStudioOverlays();
  return (
    <TooltipProvider delayDuration={300}>
      {/* CharacterDetail disables its own fields when read-only, so its accounts still open for reading. */}
      <div data-part={part} className={cn("lite-studio-editor lite-form lite-character min-w-0", readOnly && DEMO_READONLY)}>
        <CharacterDetail character={character} project={project} tab={TAB[part]} onTab={() => {}} readOnly={readOnly} />
      </div>
    </TooltipProvider>
  );
}
