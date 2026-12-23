import { cn } from "~/lib/cn";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("") || "?";

const channel = (hex: string) => {
  const c = parseInt(hex, 16) / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
/** White initials where they read well on the colour (4.5:1), else near-black. Colours that aren't #rrggbb are the brand blue. */
const inkOn = (color: string) => {
  const m = /^#(..)(..)(..)$/.exec(color);
  if (!m) return "#fff";
  const luminance = 0.2126 * channel(m[1]) + 0.7152 * channel(m[2]) + 0.0722 * channel(m[3]);
  return 1.05 / (luminance + 0.05) >= 4.5 ? "#fff" : "#1c1c1e";
};

/** A person or a character: their picture, or their initials on their colour. */
export function Avatar({ name, src, color = "var(--brand)", size = 40, className }: { name: string; src?: string | null; color?: string; size?: number; className?: string }) {
  const style = { width: size, height: size, fontSize: Math.round(size * 0.4) };
  if (src) return <img src={src} alt="" style={style} className={cn("shrink-0 rounded-full object-cover", className)} />;
  return (
    <span aria-hidden style={{ ...style, background: color, color: inkOn(color) }} className={cn("flex shrink-0 items-center justify-center rounded-full font-semibold", className)}>
      {initials(name)}
    </span>
  );
}
