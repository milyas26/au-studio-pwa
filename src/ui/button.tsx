import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "~/lib/cn";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "plain";
type Size = "md" | "lg" | "icon";

const variants: Record<Variant, string> = {
  primary: "bg-brand text-brand-foreground active:brightness-95 disabled:opacity-50",
  secondary: "bg-secondary text-secondary-foreground active:bg-accent disabled:opacity-50",
  ghost: "text-foreground active:bg-accent disabled:opacity-40",
  danger: "bg-destructive/10 text-destructive active:bg-destructive/15 disabled:opacity-50",
  plain: "text-brand active:opacity-60 disabled:opacity-40",
};

const sizes: Record<Size, string> = {
  md: "min-h-11 px-4 text-[15px] rounded-xl",
  lg: "min-h-13 px-5 text-[16px] rounded-2xl w-full",
  icon: "size-11 rounded-full shrink-0",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

/** Every tap target is at least 44pt tall (Prinsip UX clean). */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", className, type = "button", ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        "inline-flex select-none items-center justify-center gap-2 font-semibold transition-[background-color,opacity,filter] disabled:pointer-events-none",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
});
