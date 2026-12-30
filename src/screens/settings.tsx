import { tr } from "@/lib/ui-language";
import { lazy, Suspense } from "react";
import type { SettingsSection } from "~/lib/routes";
import { TopBar } from "~/ui/top-bar";
import { Page } from "~/ui/page";
import { WorkspaceNotFound } from "~/ui/not-found";
import { Loading } from "~/ui/loading";
import { ReadOnlyBadge } from "~/features/workspace/read-only-note";
import { StatusBar } from "~/features/sync/status-bar";
import { useWorkspace } from "~/features/workspace/use-workspace";
import { settingsTitle } from "~/features/workspace/settings-pages";

// The studio's forms load only when one of these pages opens.
const StudioSettings = lazy(() => import("~/features/workspace/studio-settings"));

/** One group of a workspace's settings, from tab Lainnya or from the block that needs it. */
export function SettingsScreen({ projectId, section }: { projectId: string; section: SettingsSection }) {
  const { project, readOnly } = useWorkspace(projectId);
  if (!project) return <WorkspaceNotFound />;
  return (
    <Page
      header={<TopBar large title={settingsTitle(section)} back={tr("Lainnya")} action={readOnly && <ReadOnlyBadge />} />}
      bottom={<StatusBar projectId={projectId} dock="last" />}
    >
      <Suspense fallback={<Loading />}>
        <StudioSettings project={project} section={section} readOnly={readOnly} />
      </Suspense>
    </Page>
  );
}
