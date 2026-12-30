import { tr } from "@/lib/ui-language";
import { Smartphone } from "lucide-react";
import { getCharacter, getScenePov } from "@/stores/selectors";
import type { Project } from "@/types/story";
import { cn } from "~/lib/cn";
import { Avatar } from "~/features/account/avatar";
import { avatarSrc } from "~/features/characters/avatar-src";

/** Whose phone the scene shows, as their picture with a small phone badge (not when `plain`: in a list it would repeat on every row). Faded when it follows an earlier scene. */
export function PovAvatar({ project, sceneId, size = 30, plain }: { project: Project; sceneId: string; size?: 30 | 36 | 40 | 44; plain?: boolean }) {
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
      {!plain && (
        <span aria-hidden className="absolute -right-1 -bottom-1 flex size-[15px] items-center justify-center rounded-full bg-surface ring-2 ring-surface">
          <Smartphone className="size-2.5 text-muted-foreground" />
        </span>
      )}
      <span className="sr-only">{tr("Pemilik HP: $0$1.", name, pov.inherited ? tr(", ikut scene sebelumnya") : "")}</span>
    </span>
  );
}
