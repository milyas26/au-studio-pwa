import { cn } from "~/lib/cn";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("") || "?";

/** A person or a character: their picture, or their initials on their colour. */
export function Avatar({ name, src, color = "var(--brand)", size = 40, className }: { name: string; src?: string | null; color?: string; size?: number; className?: string }) {
  const style = { width: size, height: size, fontSize: Math.round(size * 0.4) };
  if (src) return <img src={src} alt="" style={style} className={cn("shrink-0 rounded-full object-cover", className)} />;
  return (
    <span aria-hidden style={{ ...style, background: color }} className={cn("flex shrink-0 items-center justify-center rounded-full font-semibold text-white", className)}>
      {initials(name)}
    </span>
  );
}
