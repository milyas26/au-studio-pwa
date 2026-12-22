import { tr } from "@/lib/ui-language";
import { lazy, Suspense, useEffect } from "react";
import { setOpenCharacters } from "@/components/form/open-characters";
import { blockRegistry } from "@/features/content-blocks/registry";
import type { StoryBlock } from "@/types/story";
import { goBack, navigate } from "~/lib/router";
import { leaveThen } from "~/features/drafts/drafts";
import { TopBar } from "~/ui/top-bar";
import { NotFound } from "~/ui/not-found";
import { Loading } from "~/ui/loading";
import { findScene, useWorkspace } from "~/features/workspace/use-workspace";
import { isLiteBlock } from "~/features/blocks/supported";
import { EditorActions } from "~/features/editor/editor-actions";
import { ReadOnlyBadge } from "~/features/workspace/read-only-note";

// The studio's editors load only when a block is opened.
const StudioEditor = lazy(() => import("~/features/editor/studio-editor"));

// "Tambah karakter baru" in the editor opens tab Karakter. It is a step of writing the block, not
// leaving it: no question, and the edits stay as an unsaved draft.
setOpenCharacters((projectId) => navigate({ name: "workspace", projectId, tab: "karakter" }));

/**
 * A block's editor: for every type the studio's own (Simple/Advanced, the same fields as on the
 * laptop), so all blocks are edited one way. Pratinjau shows the block as it downloads.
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
  if (!block) return <NotFound what={tr("Blok")} />;
  if (unsupported) return null;

  return (
    <div className="flex min-h-full flex-col">
      <TopBar
        title={block.label || blockRegistry[block.type].label}
        back={found.scene.title || "Scene"}
        onBack={() => leaveThen(goBack, projectId, block.id)}
        compactBack
        action={
          <>
            {readOnly && <ReadOnlyBadge />}
            <EditorActions project={project} scene={found.scene} block={block} />
          </>
        }
      />
      <Suspense fallback={<Loading />}>
        <StudioEditor project={project} block={block} sceneId={sceneId} readOnly={readOnly} />
      </Suspense>
    </div>
  );
}
