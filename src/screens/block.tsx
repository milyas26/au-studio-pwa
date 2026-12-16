import { useEffect } from "react";
import { blockRegistry } from "@/features/content-blocks/registry";
import { isChatBlock, type StoryBlock } from "@/types/story";
import { goBack, navigate } from "~/lib/router";
import { TopBar } from "~/ui/top-bar";
import { NotFound } from "~/ui/not-found";
import { findScene, useWorkspace } from "~/features/workspace/use-workspace";
import { isLiteBlock } from "~/features/blocks/supported";
import { NarrationEditor } from "~/features/editor/narration-editor";
import { ChatEditor } from "~/features/editor/chat-editor";
import { FORM_FIELDS, FormEditor } from "~/features/editor/form-editor";

/**
 * A block's editor (Lite 14 to Lite 16): narration has its own, the chat apps share one. Any
 * other type (made in the studio) has no editor here: a link to it opens the scene instead.
 */
export function BlockScreen({ projectId, sceneId, blockId }: { projectId: string; sceneId: string; blockId: string }) {
  const { project, readOnly } = useWorkspace(projectId);
  const found = findScene(project, sceneId);
  const block: StoryBlock | undefined = found?.scene.blocks.find((b) => b.id === blockId);
  const unsupported = !!block && !isLiteBlock(block.type);

  useEffect(() => {
    if (unsupported) navigate({ name: "scene", projectId, sceneId }, { replace: true });
  }, [unsupported, projectId, sceneId]);

  if (!project || !found) return <NotFound what="Scene" />;
  if (!block) return <NotFound what="Blok" />;
  if (unsupported) return null;

  if (isChatBlock(block)) {
    return (
      <div className="flex min-h-full flex-col">
        <ChatEditor project={project} sceneId={sceneId} block={block} readOnly={readOnly} />
      </div>
    );
  }
  if (block.type !== "narration" && !FORM_FIELDS[block.type]) return null;
  return (
    <div className="flex min-h-full flex-col">
      <TopBar
        title={block.label || blockRegistry[block.type].label}
        back={found.scene.title || "Scene"}
        action={
          <button type="button" onClick={goBack} className="min-h-11 rounded-lg px-3 text-[16px] font-semibold text-brand active:opacity-60">
            Selesai
          </button>
        }
      />
      {block.type === "narration" ? <NarrationEditor block={block} readOnly={readOnly} /> : <FormEditor project={project} block={block} readOnly={readOnly} />}
    </div>
  );
}
