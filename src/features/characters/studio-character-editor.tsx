import { useState } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CharacterDetail, type DetailTab } from "@/features/characters/characters-view";
import { DEMO_READONLY } from "@/features/story-editor/demo-readonly";
import type { Character, Project } from "@/types/story";
import { useStudioOverlays } from "~/features/editor/studio-overlays";
import { cn } from "~/lib/cn";
import "~/features/editor/studio-editor.css";

/**
 * The studio's character editor on the phone (CharacterDetail): picture, name and colour, then
 * Profil, Media sosial, Ponsel, Kontak and Hubungan, the same fields as on the laptop. Laid out
 * for the phone by studio-editor.css; locked in the demo (all but the tabs). Loaded only when a character opens.
 */
export default function StudioCharacterEditor({ project, character, readOnly }: { project: Project; character: Character; readOnly: boolean }) {
  const [tab, setTab] = useState<DetailTab>("profile");
  useStudioOverlays();
  return (
    <TooltipProvider delayDuration={300}>
      {/* CharacterDetail disables its own fields when read-only, so its tabs can still be switched. */}
      <div className={cn("lite-studio-editor lite-character min-w-0", readOnly && DEMO_READONLY)}>
        <CharacterDetail character={character} project={project} tab={tab} onTab={setTab} readOnly={readOnly} />
      </div>
    </TooltipProvider>
  );
}
