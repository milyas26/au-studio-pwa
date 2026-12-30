import type { ComponentType } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { DiscordServersSection } from "@/features/projects/discord-servers";
import { FacebookGroupsSection } from "@/features/projects/facebook-groups";
import { ChatLookSection, PhoneSettingsSection, StoryDetailsSection } from "@/features/projects/workspace-settings";
import { DEMO_READONLY } from "@/features/story-editor/demo-readonly";
import type { Project } from "@/types/story";
import { useStudioOverlays } from "~/features/editor/studio-overlays";
import type { SettingsSection } from "~/lib/routes";
import { cn } from "~/lib/cn";
import "~/features/editor/studio-editor.css";

const SECTIONS: Record<SettingsSection, ComponentType<{ project: Project }>> = {
  cerita: StoryDetailsSection,
  ponsel: PhoneSettingsSection,
  chat: ChatLookSection,
  discord: DiscordServersSection,
  facebook: FacebookGroupsSection,
};

/** The studio's own settings form (its Detail page, one part at a time), laid out for the phone by studio-editor.css. */
export default function StudioSettings({ project, section, readOnly }: { project: Project; section: SettingsSection; readOnly: boolean }) {
  const Section = SECTIONS[section];
  useStudioOverlays();
  return (
    <TooltipProvider delayDuration={300}>
      <fieldset disabled={readOnly} className={cn("lite-studio-editor lite-form lite-settings min-w-0 px-4 pt-2", readOnly && DEMO_READONLY)}>
        <Section project={project} />
      </fieldset>
    </TooltipProvider>
  );
}
