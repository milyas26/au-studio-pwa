import { uiCount } from "@/lib/ui-language";
import { AppIcon } from "@/components/app-icon/AppIcon";
import { appIconLabels, type AppIconId } from "@/components/app-icon/app-icon-ids";
import { blockRegistry, getBlockAppId } from "@/features/content-blocks/registry";
import type { Project, Scene } from "@/types/story";

const MAX = 6;

/** The apps a scene uses, in the order they first appear. Loaded on its own: it brings the block registry. */
export default function SceneApps({ project, scene }: { project: Project; scene: Scene }) {
  // A block from a newer studio may be of a type this build doesn't know.
  const apps = [...new Set(scene.blocks.filter((b) => b.type in blockRegistry).map((b) => getBlockAppId(b, project)))];
  const names = apps.map((a: AppIconId) => appIconLabels[a]).join(", ");
  return (
    <p className="flex flex-wrap items-center gap-1.5 text-lead">
      {apps.slice(0, MAX).map((app) => (
        <AppIcon key={app} app={app} size={22} />
      ))}
      <span className="sr-only">{names}.</span>
      <span className="ml-1 tabular-nums">
        {apps.length > MAX && `+${apps.length - MAX} · `}
        {uiCount(scene.blocks.length, "blok")}
      </span>
    </p>
  );
}
