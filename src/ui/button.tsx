import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "~/lib/cn";

type Variant = "primary" | "secondary" | "neutral" | "ghost" | "danger" | "destructive" | "plain";
type Size = "md" | "lg" | "bar" | "fit" | "icon" | "pill" | "round";

const variants: Record<Variant, string> = {
  primary: "bg-brand text-brand-foreground active:brightness-95 disabled:opacity-50",
  // iOS "gray": a grey fill with the tint colour for the label.
  secondary: "bg-secondary text-brand active:bg-accent disabled:opacity-50",
  // Beside a primary button (BottomBar): there, but not asking for the tap.
  neutral: "bg-secondary text-foreground active:bg-accent disabled:opacity-50",
  ghost: "text-foreground active:bg-accent disabled:opacity-40",
  danger: "bg-destructive/10 text-destructive active:bg-destructive/15 disabled:opacity-50",
  // The one button that deletes, in a question about it (ConfirmSheet).
  destructive: "bg-destructive text-destructive-foreground active:brightness-95 disabled:opacity-50",
  plain: "text-brand active:opacity-60 disabled:opacity-40",
};

const sizes: Record<Size, string> = {
  // iOS button sizes: medium 36pt, large 44pt with 12pt corners.
  md: "min-h-9 px-3.5 text-body rounded-[10px]",
  lg: "min-h-11 px-5 text-lead rounded-xl w-full",
  // In a BottomBar: they share its width.
  bar: "min-h-12 min-w-0 flex-1 px-2 py-1 text-lead leading-tight rounded-xl [&>svg]:size-5 [&>svg]:shrink-0",
  // As tall as lg, as wide as its label: beside text (the save bar).
  fit: "min-h-11 px-5 text-lead rounded-xl shrink-0",
  icon: "size-11 rounded-full shrink-0",
  // Several in one row (Pratinjau): drawn 36pt, tapped at 44, the touch area reaching 4pt past each edge.
  pill: "relative min-h-9 px-3 text-body rounded-full after:absolute after:-inset-1 [&>svg]:size-4 [&>svg]:shrink-0",
  round: "relative size-9 rounded-full shrink-0 after:absolute after:-inset-1 [&>svg]:size-4",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

/** Buttons drawn like iOS's (filled, gray, tinted red, plain); large ones are 44pt tall. */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", className, type = "button", ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      data-haptic={variant === "primary" || variant === "destructive" ? "light" : undefined}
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
