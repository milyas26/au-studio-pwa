import { tr, uiLanguage } from "@/lib/ui-language";
import { useMemo, useState, type ComponentType } from "react";
import { Input } from "@/components/ui/input";
import { TooltipProvider } from "@/components/ui/tooltip";
import { blockEditors } from "@/features/content-blocks/editors";
import { CreateCharacterContext, type CreateCharacterRequest } from "@/components/form/create-character";
import { ManageInWorkspaceContext } from "@/features/content-blocks/editors/manage-in-workspace";
import { blockRegistry, getBlockAppId } from "@/features/content-blocks/registry";
import { blockAdvancedCount } from "@/features/content-blocks/advanced-registry";
import { modeAvailability, tutorialUrl } from "@/features/content-blocks/families";
import { BlockModeBar } from "@/features/story-editor/block-mode-bar";
import { BlockModeProvider, useBlockMode, useBlockModeStore } from "@/features/story-editor/block-mode";
import { DEMO_READONLY } from "@/features/story-editor/demo-readonly";
import { useWorkspaceStore } from "@/stores/workspace-store";
import type { Project, StoryBlock } from "@/types/story";
import { CharacterSheet } from "~/features/characters/character-sheet";
import { cn } from "~/lib/cn";
import { navigate } from "~/lib/router";
import { useStudioOverlays } from "./studio-overlays";
import "./studio-editor.css";

type Editor = ComponentType<{ block: StoryBlock; project: Project; update: (recipe: (data: StoryBlock["data"]) => void) => void }>;

/**
 * The studio's own editor for a block (block-card.tsx without the card): the same fields,
 * Simple/Advanced switch and defaults as on the laptop, so every block type can be written on
 * the phone and comes out the same in the picture. Loaded only when a block needs it.
 */
export default function StudioEditor({ project, block, sceneId, readOnly }: { project: Project; block: StoryBlock; sceneId: string; readOnly: boolean }) {
  const Editor = blockEditors[block.type] as Editor;
  const def = blockRegistry[block.type];
  const mode = useBlockMode(block.id);
  const editorMode = modeAvailability(block.type) === "available" ? mode : "advanced";
  const setMode = useBlockModeStore((s) => s.setMode);
  const modeValue = useMemo(() => ({ mode: editorMode, openAdvanced: () => setMode(block.id, "advanced", { remember: false }) }), [editorMode, setMode, block.id]);
  const [newCharacter, setNewCharacter] = useState<CreateCharacterRequest | null>(null);
  const updateBlock = useWorkspaceStore.getState().updateBlock;
  useStudioOverlays();

  return (
    // The studio's editors use tooltips (Tip), which need the provider the studio puts in main.tsx.
    <TooltipProvider delayDuration={300}>
    <div className="lite-studio-editor lite-block-editor px-4 pt-2 pb-[calc(24px+var(--safe-bottom)+var(--keyboard))]">
      <BlockModeBar
        blockId={block.id}
        type={block.type}
        name={def.label}
        tutorialHref={tutorialUrl(block.type, { app: getBlockAppId(block, project), lang: uiLanguage() })}
        activeCount={blockAdvancedCount(block, project, sceneId)}
      />
      <fieldset disabled={readOnly} className={cn("min-w-0", readOnly && DEMO_READONLY)}>
        <Input
          aria-label={tr("Label blok")}
          value={block.label}
          placeholder={tr("Label (opsional), mis. \"$0 pertama\"", def.label)}
          onChange={(e) => updateBlock(block.id, (b) => void (b.label = e.target.value))}
          className="mb-4"
        />
        <BlockModeProvider value={modeValue}>
          <CreateCharacterContext value={readOnly ? null : setNewCharacter}>
            {/* No question on the way: the draft stays, and Kembali leads back to this block. */}
            <ManageInWorkspaceContext value={readOnly ? null : (section) => navigate({ name: "settings", projectId: project.id, section })}>
              <Editor block={block} project={project} update={(recipe) => updateBlock(block.id, (b) => recipe(b.data))} />
            </ManageInWorkspaceContext>
          </CreateCharacterContext>
        </BlockModeProvider>
      </fieldset>
    </div>
    <CharacterSheet
      open={!!newCharacter}
      onClose={() => setNewCharacter(null)}
      project={project}
      title={newCharacter?.title}
      onSaved={newCharacter?.onCreated}
    />
    </TooltipProvider>
  );
}
