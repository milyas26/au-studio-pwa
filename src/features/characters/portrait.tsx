import type { Character, Project } from "@/types/story";
import { cn } from "~/lib/cn";
import { Avatar } from "~/features/account/avatar";
import { avatarSrc } from "./avatar-src";

/** A character's picture as a rounded card; without one, their initials on their colour. `className` sets its size. */
export function Portrait({ project, character: c, className }: { project: Project; character: Character; className?: string }) {
  const src = avatarSrc(project, c);
  if (src) return <img src={src} alt="" className={cn("rounded-xl object-cover", className)} />;
  return (
    <span aria-hidden style={{ background: `color-mix(in oklch, ${c.color} 22%, var(--surface))` }} className={cn("flex items-center justify-center rounded-xl", className)}>
      <Avatar name={c.displayName || c.name} color={c.color} size={64} />
    </span>
  );
}
