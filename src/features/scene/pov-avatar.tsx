import { tr } from "@/lib/ui-language";
import { Smartphone } from "lucide-react";
import { getCharacter, getScenePov } from "@/stores/selectors";
import type { Project } from "@/types/story";
import { cn } from "~/lib/cn";
import { Avatar } from "~/features/account/avatar";
import { avatarSrc } from "~/features/characters/avatar-src";

/** Whose phone the scene shows, as their picture with a small phone badge. Faded when it follows an earlier scene. */
export function PovAvatar({ project, sceneId, size = 40 }: { project: Project; sceneId: string; size?: 30 | 40 }) {
  const pov = getScenePov(project, sceneId);
  const c = getCharacter(project, pov.id);
  if (!c) {
    return (
      <span aria-hidden className="flex shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground" style={{ width: size, height: size }}>
        <Smartphone className="size-4.5" />
      </span>
    );
  }
  const name = c.displayName || c.name;
  return (
    <span className="relative shrink-0" title={tr("HP $0$1", name, pov.inherited ? " " + tr("(ikut scene sebelumnya)") : "")}>
      <Avatar name={name} src={avatarSrc(project, c)} color={c.color} size={size} className={cn(pov.inherited && "opacity-55")} />
      <span aria-hidden className={cn("absolute flex items-center justify-center rounded-full bg-surface ring-2 ring-surface", size === 40 ? "-right-0.5 -bottom-0.5 size-[18px]" : "-right-1 -bottom-1 size-[15px]")}>
        <Smartphone className={cn("text-muted-foreground", size === 40 ? "size-3" : "size-2.5")} />
      </span>
      <span className="sr-only">{tr("Pemilik HP: $0$1.", name, pov.inherited ? tr(", ikut scene sebelumnya") : "")}</span>
    </span>
  );
}
